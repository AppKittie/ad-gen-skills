// What every command shares: the project folder, the brand, the ad page and the browser.
// The project is the folder you run ad-gen in: specs/, scenes/, motion/, assets/ and brand.json live there,
// and everything it makes goes to kit/ (deliverables) and out/ (review sheets and scratch).
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join, extname, resolve, isAbsolute } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { layout } from './layouts.mjs'
import { phone, hand, setBrand } from './parts.mjs'

// fileURLToPath, not URL.pathname, which turns a space in a folder's name into %20.
export const lib = fileURLToPath(new URL('.', import.meta.url))
export const skill = resolve(lib, '../..') + '/'
export const project = process.cwd() + '/'
export const kit = project + 'kit/'
export const out = project + 'out/'
const css = readFileSync(lib + 'kit.css', 'utf8')

// Width is fixed; the phone is 2x iOS points (2.25x in 9:16), centred, its top set per size. handY puts the thumb at
// the bottom edge of what each size shows of the screen.
export const SIZES = {
  feed: { H: 1350, headTop: 40, headBottom: 300, phoneTop: 318, S: 2, headSize: 70, handY: 1380 },
  story: { H: 1920, headTop: 262, headBottom: 570, phoneTop: 590, S: 2.25, headSize: 80, handY: 1840 },
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif' }
export const dataUri = file => `data:${MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'};base64,${readFileSync(file).toString('base64')}`
export const inProject = p => (isAbsolute(p) ? p : project + p)
// A path as a file:// URL for the browser. Folder names hold spaces, # and %, so a path is never pasted after "file://".
export const fileUrl = path => pathToFileURL(path).href

// brand.json: { name, domain, color, icon (path to the app icon or logo), iconShape: "app" | "round" }
export const brand = (() => {
  const file = project + 'brand.json'
  const b = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  const out = { name: 'Your app', domain: 'yourapp.com', color: '#2554e8', iconShape: 'app', ...b }
  if (b.icon) out.iconUri = dataUri(inProject(b.icon))
  setBrand(out)
  return out
})()

// A scene is the project's scenes/<name>.svg, else the library's. Its motion (video only) sits next to it as .css.
const sceneFile = name => [project + 'scenes/', skill + 'assets/scenes/', skill + 'assets/scenes/wallpapers/'].map(d => `${d}${name}.svg`).find(existsSync)
export const svg = name => {
  const file = sceneFile(name)
  if (!file) throw new Error(`no scene "${name}" in scenes/ or the library (ad-gen scenes lists them)`)
  return readFileSync(file, 'utf8').replace(/<\?xml[^>]*>/, '')
}
const scene = name => svg(name).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')
export const sceneMotion = name => {
  const file = sceneFile(name)?.replace(/\.svg$/, '.css')
  return file && existsSync(file) ? readFileSync(file, 'utf8') : ''
}

export const loadSpecs = (ids = []) => {
  if (!existsSync(project + 'specs')) throw new Error(`no specs/ folder in ${project}: run ad-gen from your ads folder (ad-gen new makes one)`)
  return readdirSync(project + 'specs')
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => ({ ...JSON.parse(readFileSync(project + 'specs/' + f, 'utf8')), _file: f }))
    .filter(s => !ids.length || ids.includes(s.id))
}

// The headline for a language: the spec's translations.<lang>, or the original.
export const headlineFor = (ad, lang) => (lang ? ad.translations?.[lang] : ad.headline)

// A screen recording becomes numbered JPEG frames once (ffmpeg), reused by stills and videos.
export const recordingFrames = (ad, fps = 30) => {
  const s = ad.screen
  const src = inProject(s.src)
  if (!existsSync(src)) throw new Error(`${ad.id}: no recording at ${s.src}`)
  const key = `${statSync(src).mtimeMs}|${s.from ?? 0}|${s.to ?? ''}|${fps}`
  const dir = `${out}frames/${ad.id}/`
  const stamp = dir + 'source.txt'
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== key) {
    mkdirSync(dir, { recursive: true })
    for (const f of readdirSync(dir)) if (f.endsWith('.jpg')) execFileSync('rm', [dir + f])
    const range = [...(s.from ? ['-ss', String(s.from)] : []), ...(s.to ? ['-to', String(s.to)] : [])]
    // run in the frames folder: in a full path, a % in a folder's name would be read as part of the frame pattern
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...range, '-i', src, '-vf', `fps=${fps},scale=884:-2`, '-q:v', '2', '%05d.jpg'], { cwd: dir })
    writeFileSync(stamp, key)
  }
  const count = readdirSync(dir).filter(f => f.endsWith('.jpg')).length
  if (!count) throw new Error(`${ad.id}: ffmpeg made no frames from ${s.src}`)
  return { url: fileUrl(dir), count, fps }
}

// `extra` goes at the end of the body: the video command adds its motion styles and runtime there.
export const pageHtml = (ad, sizeName, headline = ad.headline, extra = '') => {
  const size = SIZES[sizeName]
  const S = size.S
  const phoneW = (393 + 22) * S
  const x = (1080 - phoneW) / 2 + (ad.phoneShift?.[sizeName] ?? 0)
  const top = ad.phoneTop?.[sizeName] ?? size.phoneTop
  // an image in the screen's HTML (an icon, a logo) is a path in the project, like assets/slack.png
  const screen = layout(ad, { svg, brand, asset: p => dataUri(inProject(p)), frames: ad.layout === 'recording' ? recordingFrames(ad) : null })
    .replace(/\bsrc=(["'])(?!data:|https?:|file:|\/)([^"']+)\1/g, (_, q, p) => `src=${q}${fileUrl(project)}${p}${q}`)
  const handY = ad.handY?.[sizeName] ?? size.handY
  const [behind, front] = ad.hand === false ? ['', ''] : hand({ L: x, R: x + phoneW, y: handY, H: size.H, ...(ad.hand ?? {}) })
  const front2 = ad.front ? `<div class="props">${scene(ad.front)}</div>` : ''
  const hs = ad.headlineSize?.[sizeName] ?? (ad.headlineSize?.all ? Math.round((ad.headlineSize.all * size.headSize) / 70) : size.headSize)
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="canvas" style="height:${size.H}px;--brand:${brand.color}">
  <div class="scene">${scene(ad.scene)}</div>
  <div class="headzone" style="top:${ad.headTop?.[sizeName] ?? size.headTop}px;height:${(ad.headBottom?.[sizeName] ?? size.headBottom) - (ad.headTop?.[sizeName] ?? size.headTop)}px">
    <div class="headline ${ad.theme === 'dark' ? 'light' : ''}" style="font-size:${hs}px">${headline}</div>
  </div>
  ${behind}
  ${phone({ screen, S, x, y: top })}
  ${front}
  ${front2}
</div>${extra}</body></html>`
}

// The page is written to out/pages/ and opened from disk, so recordings and assets load as files.
export const openAd = async (page, ad, sizeName, headline, extra) => {
  const dir = out + 'pages/'
  mkdirSync(dir, { recursive: true })
  const file = `${dir}${ad.id}-${sizeName}.html`
  writeFileSync(file, pageHtml(ad, sizeName, headline, extra))
  await page.setViewportSize({ width: 1080, height: SIZES[sizeName].H })
  await page.goto(fileUrl(file), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  // A headline gets two lines. Longer ones (usually translations) step down in size until they fit.
  return page.evaluate(() => {
    const h = document.querySelector('.headline')
    const count = () => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight))
    let px = parseFloat(getComputedStyle(h).fontSize)
    while (count() > 2 && px > 52) h.style.fontSize = `${(px -= 3)}px`
    return { lines: count(), size: px }
  })
}

// Playwright from the skill's own node_modules (ad-gen doctor installs it), the project's, or a global one.
// The browser is Playwright's Chromium if it was downloaded, else the Google Chrome on this machine.
export const launch = async () => {
  const from = [lib + '../package.json', project + 'package.json', homedir() + '/package.json']
  let pw
  for (const base of from) {
    try {
      pw = createRequire(base)('playwright-core')
      break
    } catch {}
  }
  if (!pw) throw new Error('playwright-core is not installed: run `ad-gen doctor` (node <skill>/scripts/ad-gen.mjs doctor)')
  const { chromium } = pw
  try {
    return await chromium.launch()
  } catch {
    try {
      return await chromium.launch({ channel: 'chrome' })
    } catch {
      throw new Error('no browser: install Google Chrome, or run `npx playwright install chromium`')
    }
  }
}

export const parseArgs = argv => {
  const args = [...argv]
  const flag = (name, takes = true) => {
    const i = args.indexOf(name)
    if (i < 0) return undefined
    const v = takes ? args[i + 1] : true
    args.splice(i, takes ? 2 : 1)
    return v
  }
  return { args, flag }
}

export const ensure = dir => (mkdirSync(dir, { recursive: true }), dir)
export const listDir = dir => (existsSync(dir) ? readdirSync(dir) : [])
export { join }
