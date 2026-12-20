// What every command shares: the project folder, the brand, the ad page and the browser.
// The project is the folder you run ad-gen in: specs/, ads/, assets/, research/ and brand.json live there,
// and everything it makes goes to kit/ (deliverables) and out/ (review sheets and scratch).
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join, extname, resolve, isAbsolute } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { layout } from './layouts.mjs'
import { phone, hand, mark, setBrand } from './parts.mjs'

// fileURLToPath, not URL.pathname, which turns a space in a folder's name into %20.
export const lib = fileURLToPath(new URL('.', import.meta.url))
export const skill = resolve(lib, '../..') + '/'
export const project = process.cwd() + '/'
export const kit = project + 'kit/'
export const out = project + 'out/'
const css = readFileSync(lib + 'kit.css', 'utf8')
// kit.css has three parts: what every ad shares, the scene ad's canvas, and what is drawn inside a phone screen.
// An ad written as HTML gets the first, and the third only inside a phone, so its own class names stay its own.
const [sharedCss, , screenCss] = css.split(/\/\* ==== .* ==== \*\/\n/)

// Width is fixed. safe: the top and bottom bands of 9:16 that Stories and Reels cover with their own buttons.
// The rest places a scene ad: the phone is 2x iOS points (2.25x in 9:16), centred, its top set per size, and handY
// puts the thumb at the bottom edge of what each size shows of the screen.
export const SIZES = {
  feed: { H: 1350, safe: [0, 0], headTop: 40, headBottom: 300, phoneTop: 318, S: 2, headSize: 70, handY: 1380 },
  story: { H: 1920, safe: [270, 380], headTop: 262, headBottom: 570, phoneTop: 590, S: 2.25, headSize: 80, handY: 1840 },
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

// An ad is written as its own HTML in ads/<id>.html, or it is a scene ad: a spec that names a layout and a scene.
export const adFile = ad => `${project}ads/${ad.id}.html`
export const isFree = ad => !ad.layout && existsSync(adFile(ad))

// A language's words. A scene ad has one headline; an ad written as HTML has a text for each data-t name.
export const wordsFor = (ad, lang) => {
  const words = lang ? ad.translations?.[lang] : { headline: ad.headline }
  return typeof words === 'string' ? { headline: words } : words
}
export const headlineFor = (ad, lang) => wordsFor(ad, lang)?.headline

// research/references.json: the long-running ads this set follows, by id. { id, app, running_days, media, link, ... }
export const references = () => {
  const file = project + 'research/references.json'
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
}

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

// What a layout gets besides its screen: wallpapers, project images, the brand, a recording's frames.
const context = ad => ({ svg, brand, asset: p => dataUri(inProject(p)), frames: ad.layout === 'recording' ? recordingFrames(ad) : null })

// ---------- an ad written as HTML ----------
// Three tags stand for things that are hard to draw by hand; the rest of ads/<id>.html is the author's own.
//   <ad-phone src="assets/home.png" w="560">   a phone showing a screenshot. show=".6" cuts the phone off below 60%,
//                                              offset="120" scrolls the picture, bar="dark|light" bg="#fff" puts a
//                                              status bar above a picture that has none (a web page)
//   <ad-phone screen="alert" w="560">          a phone showing one of the spec's native screens (spec.screens.alert)
//   <ad-browser src="assets/site.png" w="920" url="yoursite.com" h="560">   a browser window around a screenshot
//   <ad-mark w="96">                           the brand's icon
// An attribute ending in -story (w-story="700") replaces its namesake in the 9:16 render. class, id and data-*
// pass through to what the tag becomes, so <ad-phone class="stage" data-in> is placed and arrives like any block.
const RESERVED = ['ad', 'canvas', 'phone', 'phone-box', 'phone-edge', 'screen', 'screen-clip', 'island', 'statusbar', 'mark', 'browser']
const attrsOf = (text, sizeName) => {
  const a = Object.fromEntries([...text.matchAll(/([\w-]+)(?:=(["'])(.*?)\2)?/g)].map(m => [m[1], m[3] ?? '']))
  if (sizeName === 'story') for (const k of Object.keys(a)) if (k.endsWith('-story')) a[k.slice(0, -6)] = a[k]
  return a
}
const kept = a => Object.entries(a).filter(([k]) => k.startsWith('data-') || k === 'id').map(([k, v]) => ` ${k}="${v}"`).join('')
const adPhone = (ad, a) => {
  const native = a.screen ? ad.screens?.[a.screen] : null
  if (a.screen && !native) throw new Error(`${ad.id}: <ad-phone screen="${a.screen}"> but the spec has no screens.${a.screen}`)
  if (!native && !a.src) throw new Error(`${ad.id}: <ad-phone> needs src (a screenshot) or screen (a name in the spec's screens)`)
  const one = native
    ? { id: `${ad.id}-${a.screen}`, layout: native.layout, screen: native }
    : // bar: the picture has no status bar of its own (a web page), so it starts under one that is drawn here
      { id: ad.id, layout: 'app', screen: { image: a.src, offset: +(a.offset ?? 0) - (a.bar ? 54 : 0), statusBar: a.bar || false, bg: a.bg } }
  const w = +(a.w || 540)
  const S = w / 415
  const show = +(a.show || 1)
  // a status bar drawn above a picture is opaque, so a scrolled picture never shows through behind the clock
  const screen = layout(one, context(one)).replace('<div class="statusbar" style="', `<div class="statusbar" style="${!native && a.bar && a.bg ? `background:${a.bg};` : ''}`)
  return `<div class="phone-box${show < 1 ? ' cut' : ''}${a.class ? ` ${a.class}` : ''}"${kept(a)} style="width:${w}px;height:${874 * S * show}px">${phone({ screen, S, x: 0, y: 0, frame: a.frame || undefined })}</div>`
}
const adBrowser = a =>
  `<div class="browser${a.class ? ` ${a.class}` : ''}"${kept(a)} style="width:${+(a.w || 920)}px"><div class="bar"><i></i><i></i><i></i><span>${a.url || brand.domain}</span></div><div class="site"${a.h ? ` style="height:${+a.h}px"` : ''}><img src="${a.src}" alt=""></div></div>`

const freeHtml = (ad, sizeName, extra) => {
  const size = SIZES[sizeName]
  const own = readFileSync(adFile(ad), 'utf8')
  const taken = [...own.matchAll(/\bclass=(["'])(.*?)\1/g)].flatMap(m => m[2].split(/\s+/)).find(c => RESERVED.includes(c))
  if (taken) throw new Error(`${ad.id}: ads/${ad.id}.html uses the class "${taken}", which the engine keeps for itself: give it another name`)
  const body = own.replace(/<ad-(phone|browser|mark)\b([^>]*)>(?:\s*<\/ad-\1>)?/g, (_, tag, rest) => {
    const a = attrsOf(rest, sizeName)
    return tag === 'phone' ? adPhone(ad, a) : tag === 'browser' ? adBrowser(a) : mark(+(a.w || 96)).replace('<span class="', `<span${kept(a)} class="${a.class ? `${a.class} ` : ''}`)
  })
  // <base>: a path in the ad (assets/icon.png) is a path in the project
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${fileUrl(project)}"><style>${sharedCss}.screen{${screenCss}}</style></head><body>
<div class="canvas ad" data-size="${sizeName}" style="--h:${size.H}px;--safe-top:${size.safe[0]}px;--safe-bottom:${size.safe[1]}px;--brand:${brand.color}">
${body}
</div>${extra}</body></html>`
}

// Runs in the page of an ad written as HTML. It puts a language's words in, steps the type of anything marked
// data-fit down until it fits its lines, and reports what a reader would trip on.
const settle = ({ words, safe, H }) => {
  const ad = document.querySelector('.ad')
  for (const [name, html] of Object.entries(words ?? {})) ad.querySelectorAll(`[data-t="${name}"]`).forEach(el => (el.innerHTML = html))
  const warn = { fit: [], off: [], over: [], small: [], zone: [], image: [], words: [] }
  // data-fit="2": two lines at most. A translation is often longer than the original. (kit.css lets a word that
  // is wider than the box break, which adds a line, so the type steps down until the word fits again.)
  for (const el of ad.querySelectorAll('[data-fit]')) {
    let px = parseFloat(getComputedStyle(el).fontSize)
    const floor = Math.max(px * 0.6, 24)
    const most = +el.dataset.fit || 2
    const lines = () => Math.round(el.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).lineHeight) || px * 1.2))
    const long = () => lines() > most
    while (long() && px > floor) el.style.fontSize = `${(px -= 2)}px`
    if (long()) warn.fit.push(`${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 32)} (${lines()} lines at ${Math.round(px)} px)`)
  }
  if (words) {
    const names = new Set([...ad.querySelectorAll('[data-t]')].map(el => el.dataset.t))
    for (const name of names) if (!(name in words)) warn.words.push(`no text for "${name}"`)
    for (const name of Object.keys(words)) if (!names.has(name)) warn.words.push(`"${name}" names nothing in the ad`)
  }
  const pictures = [...ad.querySelectorAll('.phone-box, .browser')].map(el => [el, el.getBoundingClientRect()])
  const walk = document.createTreeWalker(ad, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const node = walk.currentNode
    const el = node.parentElement
    // a phone's screen and a browser's page are pictures of a product, not the ad's own words
    if (!node.data.trim() || el.closest('.screen, .browser, style, script, [data-bleed]')) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none') continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1)
    if (!rects.length) continue
    const say = node.data.trim().replace(/\s+/g, ' ').slice(0, 32)
    // what is visible: the canvas, narrowed by every ancestor that hides its overflow
    const box = { l: 0, t: 0, r: 1080, b: H }
    for (let a = el; a && a !== ad; a = a.parentElement) {
      if (getComputedStyle(a).overflow === 'visible') continue
      const r = a.getBoundingClientRect()
      Object.assign(box, { l: Math.max(box.l, r.left), t: Math.max(box.t, r.top), r: Math.min(box.r, r.right), b: Math.min(box.b, r.bottom) })
    }
    if (rects.some(r => r.left < box.l - 1 || r.top < box.t - 1 || r.right > box.r + 1 || r.bottom > box.b + 1)) warn.off.push(say)
    const px = parseFloat(cs.fontSize)
    // words that run into a product picture they are not part of. A line's box is taller than its letters, so
    // it is trimmed to about where the ink is.
    const into = ([pic, p]) => !pic.contains(el) && rects.some(r => Math.min(r.right, p.right) - Math.max(r.left, p.left) > 6 && Math.min(r.bottom - px * 0.12, p.bottom) - Math.max(r.top + px * 0.15, p.top) > 6)
    if (!el.closest('[data-over]') && pictures.some(into)) warn.over.push(say)
    if (px < 24 && !el.closest('[data-fine]')) warn.small.push(`${say} (${Math.round(px)} px)`)
    if (rects.some(r => r.top < safe[0] || r.bottom > H - safe[1])) warn.zone.push(say)
  }
  for (const img of ad.querySelectorAll('img')) if (!img.complete || !img.naturalWidth) warn.image.push((img.getAttribute('src') ?? '').slice(0, 60))
  for (const k of Object.keys(warn)) warn[k] = [...new Set(warn[k])].slice(0, 4)
  return { lines: 0, warn }
}

// ---------- a scene ad ----------
// `extra` goes at the end of the body: the video command adds its motion styles and runtime there.
export const pageHtml = (ad, sizeName, headline = ad.headline, extra = '') => {
  if (isFree(ad)) return freeHtml(ad, sizeName, extra)
  if (!ad.layout) throw new Error(`${ad.id}: no ads/${ad.id}.html, and the spec names no layout`)
  const size = SIZES[sizeName]
  const S = size.S
  const phoneW = (393 + 22) * S
  const x = (1080 - phoneW) / 2 + (ad.phoneShift?.[sizeName] ?? 0)
  const top = ad.phoneTop?.[sizeName] ?? size.phoneTop
  // an image in the screen's HTML (an icon, a logo) is a path in the project, like assets/slack.png
  const screen = layout(ad, context(ad))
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
// `words` is a language's words (wordsFor); `lang` tells an ad written as HTML to swap them in.
export const openAd = async (page, ad, sizeName, words, extra, lang) => {
  const dir = out + 'pages/'
  mkdirSync(dir, { recursive: true })
  const file = `${dir}${ad.id}-${sizeName}.html`
  writeFileSync(file, pageHtml(ad, sizeName, words?.headline, extra))
  await page.setViewportSize({ width: 1080, height: SIZES[sizeName].H })
  await page.goto(fileUrl(file), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  if (isFree(ad)) return page.evaluate(settle, { words: lang ? words : null, safe: SIZES[sizeName].safe, H: SIZES[sizeName].H })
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
