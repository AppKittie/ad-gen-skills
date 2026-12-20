// Videos: the phone screen plays out beat by beat and the video ends on the still. 30 fps H.264 + AAC.
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { SIZES, kit, out, project, lib, fileUrl, launch, openAd, loadSpecs, wordsFor, isFree, adFile, sceneMotion, ensure } from './page.mjs'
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
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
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

// mode: 'mp4' (default) | { strip: every } | { still: t }
const renderOne = async (browser, ad, sizeName, { lang, mute, mode = 'mp4' }) => {
  const size = SIZES[sizeName]
  const page = await browser.newPage({ viewport: { width: 1080, height: size.H }, deviceScaleFactor: 1 })
  try {
    // in an ad written as HTML the phone-screen styles live under .screen, and so do these
    const style = isFree(ad) ? STYLE.replace('<style>', '<style>.screen{').replace('</style>', '}</style>') : STYLE
    const { lines } = await openAd(page, ad, sizeName, wordsFor(ad, lang), style + motionCss(ad), lang)
    if (lines > 2) console.warn(`${ad.id} ${sizeName}: headline runs to ${lines} lines`)
    await page.addScriptTag({ content: runtime })
    // an ad written as HTML with no beats of its own is held until it is 7 s long
    const plan = await page.evaluate(([beats, hold, min]) => Motion.prepare(beats, { hold, min }), [beatsFor(ad), ad.video?.hold ?? 3, isFree(ad) && !ad.video ? 7 : 0])
    // research: no long-running video ad we studied was under 7 s
    if (plan.duration < 7 || plan.duration > 15) console.warn(`${ad.id} ${sizeName}: ${plan.duration.toFixed(2)} s is outside 7-15 s`)
    const cdp = await page.context().newCDPSession(page)
    const shot = async () =>
      Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1080, height: size.H, scale: 1 } })).data, 'base64')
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
      return `${out}strip-${tag}.png  (${plan.duration.toFixed(2)} s, ${plan.events.length} sounds)`
    }

    const dir = ensure(lang ? `${kit}lang/${lang}/video/${sizeName}/` : `${kit}video/${sizeName}/`)
    const wav = mute ? null : `${out}${tag}.wav`
    if (wav) writeSoundtrack(wav, plan.events, plan.duration)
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
    return `${dir}${ad.id}.mp4  ${plan.duration.toFixed(2)} s, ${drawn}/${frames} frames drawn, ${plan.events.length} sounds`
  } finally {
    await page.close()
  }
}

export const videos = async (ids, { size, lang, jobs = 1, mute, mode } = {}) => {
  const specs = loadSpecs(ids)
  const sizes = size ? [size] : Object.keys(SIZES)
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
