// Videos: the phone screen plays out beat by beat and the video ends on the still. 30 fps H.264 + AAC.
import { readFileSync, writeFileSync, existsSync, rmSync, renameSync } from 'node:fs'
import { dirname } from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { SIZES, kit, out, project, lib, fileUrl, launch, openAd, loadSpecs, wordsFor, isFree, adFile, sceneMotion, ensure, inProject, isApple } from './page.mjs'
import { webPage } from './stills.mjs'
import { DEFAULT_BEATS, freeBeats } from './choreo.mjs'
import { writeSoundtrack } from './sound.mjs'

const FPS = 30
const runtime = readFileSync(lib + 'motion-runtime.js', 'utf8')

// Video-only styles: pressed keys, taps, carets in the app's accent.
const STYLE = `<style>
.kb .k.m-pressed { background: #c4c8cf }
.calc .b.m-pressed { background: #737373 }
.calc .b.fn.m-pressed { background: #d9d9d9 }
.calc .b.op.m-pressed { background: #fcc78d }
.m-tapped { box-shadow: inset 0 0 0 999px rgba(60, 60, 67, .12) !important }
.notes .caret, .reminders .caret { background: var(--accent) }
.m-caret { height: 1.15em; vertical-align: -0.2em }
tr[style*="visibility: hidden"] > td { border-color: transparent }
</style>`

export const beatsFor = ad => ad.video?.beats ?? (isFree(ad) ? freeBeats(ad, readFileSync(adFile(ad), 'utf8')) : DEFAULT_BEATS[ad.layout](ad.screen))

// Scene and wallpaper motion from the library or scenes/, then the ad's own motion/<id>.css.
const motionCss = ad => {
  const own = `${project}motion/${ad.id}.css`
  const parts = [sceneMotion(ad.scene), ad.screen?.wallpaper ? sceneMotion(ad.screen.wallpaper) : '', existsSync(own) ? readFileSync(own, 'utf8') : '']
  return parts.filter(Boolean).map(c => `<style>${c}</style>`).join('')
}

const encoder = (file, audio) => {
  const a = [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    ...(audio ? ['-i', audio] : []),
    '-map', '0:v', ...(audio ? ['-map', '1:a'] : []),
    // H.264 wants even sides; a recorded page can come out odd
    '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-level:v', '4.1', '-g', String(FPS * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(audio ? ['-c:a', 'aac', '-b:a', '128k'] : []),
    '-movflags', '+faststart', file,
  ]
  const p = spawn('ffmpeg', a, { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((res, rej) => {
    p.on('error', () => rej(new Error('ffmpeg is not installed (ad-gen doctor says how)')))
    p.on('close', c => (c ? rej(new Error(`ffmpeg exited ${c} for ${file}`)) : res()))
  })
  return { stdin: p.stdin, done }
}
const write = (stream, buf) => new Promise(res => (stream.write(buf) ? res() : stream.once('drain', res)))

// The sound of every video marked sound (your voice in <ad-clip sound>), laid over the UI sounds where it plays.
const mixClips = (wav, clips) => {
  const heard = clips.filter(c => execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', inProject(c.src)]).toString().trim())
  for (const c of clips) if (!heard.includes(c)) console.warn(`${c.src} has no sound to mix`)
  if (!heard.length) return
  const inputs = heard.flatMap(c => ['-ss', String(c.from), '-t', String(c.seconds), '-i', inProject(c.src)])
  const lay = heard.map((c, i) => `[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${Math.round(c.t * 1000)}:all=1[c${i}]`)
  const graph = `${lay.join(';')};[0:a]${heard.map((_, i) => `[c${i}]`).join('')}amix=inputs=${heard.length + 1}:duration=first:normalize=0[a]`
  const mixed = wav.replace(/\.wav$/, '-mixed.wav')
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, ...inputs, '-filter_complex', graph, '-map', '[a]', '-ar', '48000', '-ac', '1', mixed])
  renameSync(mixed, wav)
}

// Runs in the page: how much of two pictures of the ad differs, as a share of its area.
const differs = async pngs => {
  const [a, b] = await Promise.all(pngs.map(async png => {
    const img = new Image()
    img.src = `data:image/png;base64,${png}`
    await img.decode()
    const pen = Object.assign(document.createElement('canvas'), { width: 270, height: Math.round((270 * img.height) / img.width) }).getContext('2d')
    pen.drawImage(img, 0, 0, pen.canvas.width, pen.canvas.height)
    return pen.getImageData(0, 0, pen.canvas.width, pen.canvas.height).data
  }))
  let n = 0
  for (let i = 0; i < a.length; i += 4) if (Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - b[i + k]))) > 48) n++
  return n / (a.length / 4)
}

// mode: 'mp4' (default) | { strip: every } | { still: t }
const renderOne = async (browser, ad, sizeName, { lang, mute, mode = 'mp4' }) => {
  const size = SIZES[sizeName]
  const page = await browser.newPage({ viewport: { width: 1080, height: size.H }, deviceScaleFactor: 1 })
  try {
    const cdp = await page.context().newCDPSession(page)
    const shot = async () =>
      Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1080, height: size.H, scale: 1 } })).data, 'base64')
    // the picture the video has to end on, unless its still is an earlier scene (a scene ad's steam or snow may differ)
    let still = null
    if (mode === 'mp4' && isFree(ad)) {
      await openAd(page, ad, sizeName, wordsFor(ad, lang), '', lang)
      if (!(await page.evaluate(() => document.querySelector('.ad > [data-still]:not(:last-of-type)')))) still = await shot()
    }
    // in an ad written as HTML the phone-screen styles live under .screen, and so do these
    const style = isFree(ad) ? STYLE.replace('<style>', '<style>.screen{').replace('</style>', '}</style>') : STYLE
    const { lines } = await openAd(page, ad, sizeName, wordsFor(ad, lang), style + motionCss(ad), lang)
    if (lines > 2) console.warn(`${ad.id} ${sizeName}: headline runs to ${lines} lines`)
    await page.addScriptTag({ content: runtime })
    // an ad written as HTML is held until it is 7 s long
    const plan = await page.evaluate(([beats, hold, min]) => Motion.prepare(beats, { hold, min }), [beatsFor(ad), ad.video?.hold ?? 3, isFree(ad) ? 7 : 0])
    // research: no long-running video ad we studied was under 7 s
    if (plan.duration < 7 || plan.duration > 15) console.warn(`${ad.id} ${sizeName}: ${plan.duration.toFixed(2)} s is outside 7-15 s`)
    const seek = t => page.evaluate(t => Motion.seek(t), t)
    const tag = `${ad.id}-${sizeName}${lang ? '-' + lang : ''}`
    ensure(out)

    if (mode.still !== undefined) {
      await seek(Math.min(+mode.still, plan.duration - 1 / FPS))
      const file = `${out}still-${tag}-${mode.still}.png`
      writeFileSync(file, await shot())
      return file
    }
    if (mode.strip) {
      const times = []
      for (let t = 0; t < plan.duration - 0.01; t += mode.strip) times.push(+t.toFixed(2))
      times.push(+plan.duration.toFixed(2))
      const dir = `${out}strip-${tag}/`
      rmSync(dir, { recursive: true, force: true })
      ensure(dir)
      for (const t of times) {
        await seek(Math.min(t, plan.duration - 1 / FPS))
        writeFileSync(`${dir}${t.toFixed(2)}.png`, await shot())
      }
      const W = 240
      writeFileSync(
        `${dir}sheet.html`,
        `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:14px;background:#f2f4f8;font:600 13px -apple-system,system-ui;display:grid;grid-template-columns:repeat(8,${W}px);gap:10px}
        figure{margin:0}img{width:${W}px;display:block;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.2)}figcaption{margin-top:3px}</style>
        ${times.map(t => `<figure><img src="${t.toFixed(2)}.png"><figcaption>${t.toFixed(2)} s</figcaption></figure>`).join('')}`,
      )
      const sp = await browser.newPage({ viewport: { width: 8 * W + 7 * 10 + 28, height: 400 } })
      await sp.goto(fileUrl(`${dir}sheet.html`))
      await sp.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0))
      await sp.screenshot({ path: `${out}strip-${tag}.png`, fullPage: true })
      await sp.close()
      return `${out}strip-${tag}.png  (${plan.duration.toFixed(2)} s, ${plan.events.filter(e => e.kind !== 'clip').length} sounds)`
    }

    const dir = ensure(lang ? `${kit}lang/${lang}/video/${sizeName}/` : `${kit}video/${sizeName}/`)
    const wav = mute ? null : `${out}${tag}.wav`
    if (wav) {
      writeSoundtrack(wav, plan.events.filter(e => e.kind !== 'clip'), plan.duration)
      mixClips(wav, plan.events.filter(e => e.kind === 'clip'))
    }
    const enc = encoder(`${dir}${ad.id}.mp4`, wav)
    const frames = Math.round(plan.duration * FPS)
    let last = null
    let drawn = 0
    for (let i = 0; i < frames; i++) {
      const same = await seek(i / FPS)
      if (!same || !last) { last = await shot(); drawn++ }
      await write(enc.stdin, last)
    }
    enc.stdin.end()
    await enc.done
    if (wav) rmSync(wav)
    const off = still ? await page.evaluate(differs, [still, last].map(png => png.toString('base64'))) : 0
    if (off > 0.001) console.warn(`${ad.id} ${sizeName}: the video does not end on the still, ${(off * 100).toFixed(1)}% of the picture differs (compare ad-gen still ${ad.id} ${(plan.duration - 0.1).toFixed(1)} with kit/${sizeName}/${ad.id}.png)`)
    return `${dir}${ad.id}.mp4  ${plan.duration.toFixed(2)} s, ${drawn}/${frames} frames drawn, ${plan.events.filter(e => e.kind !== 'clip').length} sounds`
  } finally {
    await page.close()
  }
}

export const videos = async (ids, { size, lang, jobs = 1, mute, mode } = {}) => {
  // an Apple set is screenshots only: no video
  const specs = loadSpecs(ids).filter(ad => !isApple(ad))
  if (ids.length && !specs.length) console.warn(`${ids.join(', ')}: Apple sets have no video`)
  const sizes = size ? [size] : ['feed', 'story']
  const tasks = specs.flatMap(ad => sizes.map(sizeName => ({ ad, sizeName })))
  const browser = await launch()
  let failed = 0
  try {
    let next = 0
    const worker = async () => {
      while (next < tasks.length) {
        const { ad, sizeName } = tasks[next++]
        if (lang && !wordsFor(ad, lang)) { console.warn(`${ad.id}: no ${lang} in translations`); continue }
        try {
          console.log(`${ad.id} ${sizeName} ✓ ${await renderOne(browser, ad, sizeName, { lang, mute, mode })}`)
        } catch (e) {
          failed++
          console.error(`${ad.id} ${sizeName} ✗ ${e.message.split('\n')[0]}`)
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, worker))
  } finally {
    await browser.close()
  }
  return failed
}

// A screen recording of a live web page for a video ad, made frame by frame, so it plays smoothly whatever the
// machine: the page as a phone shows it (or a desktop browser with desk), driven by steps separated by ";":
//   wait 1.5                 hold for 1.5 s
//   scroll 900 2             scroll down 900 points over 2 s (negative: up)
//   type "#search" "tally"   tap the field and type, 13 characters a second
//   press Enter              press a key
//   click "text=Tally Forms" tap or click, then wait for the page to settle
//   goto https://…           open another page
export const record = async (url, file, { desk = false, steps = '', width, hide } = {}) => {
  const plan = steps.split(';').map(s => s.trim()).filter(Boolean).map(s => (s.match(/"[^"]*"|\S+/g) ?? []).map(w => w.replace(/^"|"$/g, '')))
  const browser = await launch()
  // sharp enough for a phone or a browser filling the ad's width
  const page = await webPage(browser, { desk, width, scale: desk ? 1.5 : 3 })
  ensure(dirname(inProject(file)))
  const enc = encoder(inProject(file), null)
  let frames = 0
  let last = null
  const shot = async () => (last = await page.screenshot({ type: 'png' }))
  const hold = async seconds => {
    for (let i = 0; i < Math.round(seconds * FPS); i++, frames++) await write(enc.stdin, last ?? (await shot()))
  }
  const settled = () => page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
    const keepOut = () => hide && page.addStyleTag({ content: `${hide} { display: none !important }` })
    await keepOut()
    await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'))
    await page.waitForTimeout(600)
    await shot()
    for (const [verb, a, b] of plan) {
      if (verb === 'wait') {
        await shot()
        await hold(+a || 1)
      } else if (verb === 'scroll') {
        const from = await page.evaluate(() => scrollY)
        const n = Math.max(1, Math.round((+b || 1.5) * FPS))
        for (let i = 1; i <= n; i++, frames++) {
          const p = i / n
          const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2
          await page.evaluate(y => scrollTo(0, y), from + (+a || 0) * e)
          await write(enc.stdin, await shot())
        }
      } else if (verb === 'type') {
        await page.click(a)
        await shot()
        await hold(0.3)
        let owed = 0
        for (const ch of b ?? '') {
          await page.keyboard.type(ch)
          await shot()
          owed += FPS / 13
          await hold(Math.floor(owed) / FPS)
          owed -= Math.floor(owed)
        }
      } else if (verb === 'press') {
        await page.keyboard.press(a)
        await settled()
        await page.waitForTimeout(300)
        await shot()
        await hold(0.3)
      } else if (verb === 'click') {
        await page.click(a)
        await settled()
        await keepOut()
        await page.waitForTimeout(400)
        await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'))
        await shot()
        await hold(0.3)
      } else if (verb === 'goto') {
        await page.goto(a, { waitUntil: 'networkidle', timeout: 60000 })
        await keepOut()
        await page.waitForTimeout(400)
        await shot()
        await hold(0.3)
      } else throw new Error(`record: unknown step "${verb}" (wait, scroll, type, press, click, goto)`)
    }
    await hold(0.5)
  } finally {
    enc.stdin.end()
    await enc.done.catch(() => {})
    await browser.close()
  }
  return `${file}  ${(frames / FPS).toFixed(1)} s`
}
