// What every command shares: the project folder, the brand, the ad page and the browser.
// The project is the folder you run ad-gen in: specs/, ads/, assets/, research/ and brand.json live there,
// and everything it makes goes to kit/ (deliverables) and out/ (review sheets and scratch).
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, renameSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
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

// W x H is the canvas. safe: the top and bottom bands of 9:16 that Stories and Reels cover with their own buttons.
// The rest places a scene ad: the phone is 2x iOS points (2.25x in 9:16), centred, its top set per size, and handY
// puts the thumb at the bottom edge of what each size shows of the screen. appstore is an App Store screenshot
// (6.9"), the size of every screen in an Apple Search Ads set.
export const SIZES = {
  feed: { W: 1080, H: 1350, safe: [0, 0], headTop: 40, headBottom: 300, phoneTop: 318, S: 2, headSize: 70, handY: 1380 },
  story: { W: 1080, H: 1920, safe: [270, 380], headTop: 262, headBottom: 570, phoneTop: 590, S: 2.25, headSize: 80, handY: 1840 },
  appstore: { W: 1290, H: 2796, safe: [0, 0] },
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
// An Apple Search Ads set (spec "channel": "apple") is App Store screenshots; every other ad is a Meta/TikTok image.
export const isApple = ad => ad.channel === 'apple'
export const sizesFor = ad => (isApple(ad) ? ['appstore'] : ['feed', 'story'])
// An Apple set's files in a folder: one PNG per screen, <id>-1.png, <id>-2.png, … in screen order
export const shotFiles = (dir, id) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter(f => f.startsWith(`${id}-`) && /^\d+\.png$/.test(f.slice(id.length + 1)))
        .sort((a, b) => parseInt(a.slice(id.length + 1)) - parseInt(b.slice(id.length + 1)))
    : []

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

export const isVideo = p => /\.(mp4|mov|m4v|webm)$/i.test(p ?? '')

// A video becomes numbered JPEG frames once (ffmpeg), reused by stills and videos. from/to: the seconds of it to
// use. width: the frames' width; box: [w, h] instead scales them to cover that box.
export const clipFrames = (src, { from, to, fps = 30, width = 884, box } = {}) => {
  const file = inProject(src)
  if (!existsSync(file)) throw new Error(`no video at ${src}`)
  const scale = box ? `scale=${box[0]}:${box[1]}:force_original_aspect_ratio=increase:force_divisible_by=2` : `scale=${width}:-2`
  const key = `${file}|${statSync(file).mtimeMs}|${from ?? 0}|${to ?? ''}|${fps}|${scale}`
  const dir = `${out}frames/${createHash('sha1').update(key).digest('hex').slice(0, 12)}/`
  const stamp = dir + 'source.txt'
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== key) {
    mkdirSync(dir, { recursive: true })
    for (const f of readdirSync(dir)) if (f.endsWith('.jpg')) execFileSync('rm', [dir + f])
    const range = [...(from ? ['-ss', String(from)] : []), ...(to ? ['-to', String(to)] : [])]
    // run in the frames folder: in a full path, a % in a folder's name would be read as part of the frame pattern
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...range, '-i', file, '-vf', `fps=${fps},${scale}`, '-q:v', '2', '%05d.jpg'], { cwd: dir })
    writeFileSync(stamp, key)
  }
  const count = readdirSync(dir).filter(f => f.endsWith('.jpg')).length
  if (!count) throw new Error(`ffmpeg made no frames from ${src}`)
  return { url: fileUrl(dir), count, fps }
}
export const recordingFrames = ad => clipFrames(ad.screen.src, { from: ad.screen.from, to: ad.screen.to })

// A reference as a picture: its saved image, or for a video eight of its frames in a sheet (made once).
export const refStill = r => {
  const file = r.file && project + r.file
  if (!file || !existsSync(file)) return null
  if (!isVideo(file)) return file
  const sheet = file.replace(/\.[^.]+$/, '-frames.jpg')
  if (!existsSync(sheet)) {
    const seconds = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString() || 8
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=${8 / seconds},scale=240:-2,tile=4x2:padding=6:color=white`, '-frames:v', '1', '-q:v', '3', sheet])
  }
  return sheet
}

// What a layout gets besides its screen: wallpapers, project images, the brand, a recording's frames.
const context = ad => ({ svg, brand, asset: p => dataUri(inProject(p)), frames: ad.layout === 'recording' ? recordingFrames(ad) : null })

// ---------- an ad written as HTML ----------
// Three tags stand for things that are hard to draw by hand; the rest of ads/<id>.html is the author's own.
//   <ad-phone src="assets/home.png" w="560">   a phone showing a screenshot. show=".6" cuts the phone off below 60%,
//                                              offset="120" scrolls the picture, bar="dark|light" bg="#fff" puts a
//                                              status bar above a picture that has none (a web page)
//   <ad-phone screen="alert" w="560">          a phone showing one of the spec's native screens (spec.screens.alert)
//   <ad-browser src="assets/site.png" w="920" url="yoursite.com" h="560">   a browser window around a screenshot;
//                                              offset="300" scrolls it, zoom="1.4" left="260" crops in (a sidebar off)
//   <ad-mark w="96">                           the brand's icon
//   <ad-clip src="assets/me.mp4" w="360" h="360" sound>   a video of your own (you talking, your footage), cropped
//                                              to fill the box; sound mixes its audio into the ad's video
// A src that is a video (.mp4, .mov, .webm) plays in the phone or the browser too; from="2" to="9" trim it, start="1"
// starts it a second into its scene, and the still shows its last frame.
// An attribute ending in -story (w-story="700") replaces its namesake in the 9:16 render. class, id and data-*
// pass through to what the tag becomes, so <ad-phone class="stage" data-in> is placed and arrives like any block.
const RESERVED = ['ad', 'canvas', 'phone', 'phone-box', 'phone-edge', 'screen', 'screen-clip', 'island', 'statusbar', 'mark', 'browser', 'clip']
const attrsOf = (text, sizeName) => {
  const a = Object.fromEntries([...text.matchAll(/([\w-]+)(?:=(["'])(.*?)\2)?/g)].map(m => [m[1], m[3] ?? '']))
  if (sizeName === 'story') for (const k of Object.keys(a)) if (k.endsWith('-story')) a[k.slice(0, -6)] = a[k]
  return a
}
const kept = a => Object.entries(a).filter(([k]) => k.startsWith('data-') || k === 'id').map(([k, v]) => ` ${k}="${v}"`).join('')
// What the video command needs to play a video in the ad (data-clip numbers them in page order) and to mix its sound.
const clipData = (a, n) => ` data-clip="${n}" data-src="${a.src}" data-from="${+(a.from || 0)}"${a.to ? ` data-to="${+a.to}"` : ''}${'sound' in a ? ' data-sound' : ''}`
const clipImg = (a, n, opts) => {
  const { url, count, fps } = clipFrames(a.src, { from: a.from, to: a.to, ...opts })
  return `<img class="clip-frames" src="${url}${String(count).padStart(5, '0')}.jpg" data-dir="${url}" data-count="${count}" data-fps="${fps}"${clipData(a, n)} alt="">`
}
const adPhone = (ad, a, n) => {
  const native = a.screen ? ad.screens?.[a.screen] : null
  if (a.screen && !native) throw new Error(`${ad.id}: <ad-phone screen="${a.screen}"> but the spec has no screens.${a.screen}`)
  if (!native && !a.src) throw new Error(`${ad.id}: <ad-phone> needs src (a screenshot or a video) or screen (a name in the spec's screens)`)
  const clip = !native && isVideo(a.src)
  const one = native
    ? { id: `${ad.id}-${a.screen}`, layout: native.layout, screen: native }
    : clip
      ? { id: ad.id, layout: 'recording', screen: { src: a.src, from: a.from, to: a.to, statusBar: a.bar || false, clock: a.clock } }
      : // bar: the picture has no status bar of its own (a web page), so it starts under one that is drawn here
        { id: ad.id, layout: 'app', screen: { image: a.src, offset: +(a.offset ?? 0) - (a.bar ? 54 : 0), statusBar: a.bar || false, bg: a.bg, clock: a.clock } }
  const w = +(a.w || 540)
  const S = w / 415
  const show = +(a.show || 1)
  // a status bar drawn above a picture is opaque, so a scrolled picture never shows through behind the clock
  let screen = layout(one, context(one)).replace('<div class="statusbar" style="', `<div class="statusbar" style="${!native && a.bar && a.bg ? `background:${a.bg};` : ''}`)
  // a recorded page starts under the drawn status bar, like a screenshot does
  if (clip) screen = screen.replace('<img class="frames"', `<img class="frames"${clipData(a, n)}${a.bar ? ' style="top:54px;height:798px;object-position:top"' : ''}`)
  return `<div class="phone-box${show < 1 ? ' cut' : ''}${a.class ? ` ${a.class}` : ''}"${kept(a)}${native ? ` data-screen="${a.screen}"` : ''} style="width:${w}px;height:${874 * S * show}px">${phone({ screen, S, x: 0, y: 0, frame: a.frame || undefined })}</div>`
}
const adBrowser = (a, n) => {
  const w = +(a.w || 920)
  const zoom = +(a.zoom || 1)
  // px of the page as shown: offset scrolls it, left (with zoom) moves the crop right
  const crop = a.offset || a.left || zoom !== 1 ? ` style="transform:translate(${-(+a.left || 0)}px,${-(+a.offset || 0)}px) scale(${zoom})"` : ''
  const picture = isVideo(a.src) ? clipImg(a, n, { width: Math.round(w * zoom) }).replace('<img ', `<img${crop} `) : `<img src="${a.src}"${crop} alt="">`
  return `<div class="browser${a.class ? ` ${a.class}` : ''}"${kept(a)} style="width:${w}px"><div class="bar"><i></i><i></i><i></i><span>${a.url || brand.domain}</span></div><div class="site"${a.h ? ` style="height:${+a.h}px"` : ''}>${picture}</div></div>`
}
const adClip = (a, n) => {
  if (!isVideo(a.src)) throw new Error(`<ad-clip> needs src, a video (.mp4, .mov, .webm)`)
  const w = +(a.w || 540)
  const h = +(a.h || w)
  return `<div class="clip${a.class ? ` ${a.class}` : ''}"${kept(a)} style="width:${w}px;height:${h}px">${clipImg(a, n, { box: [w, h] })}</div>`
}

const freeHtml = (ad, sizeName, extra) => {
  const size = SIZES[sizeName]
  const own = readFileSync(adFile(ad), 'utf8')
  const taken = [...own.matchAll(/\bclass=(["'])(.*?)\1/g)].flatMap(m => m[2].split(/\s+/)).find(c => RESERVED.includes(c))
  if (taken) throw new Error(`${ad.id}: ads/${ad.id}.html uses the class "${taken}", which the engine keeps for itself: give it another name`)
  let clips = 0
  const body = own
    .replace(/<ad-(phone|browser|clip|mark)\b([^>]*)>(?:\s*<\/ad-\1>)?/g, (_, tag, rest) => {
      const a = attrsOf(rest, sizeName)
      const n = isVideo(a.src) ? clips++ : null
      if (tag === 'phone') return adPhone(ad, a, n)
      if (tag === 'browser') return adBrowser(a, n)
      if (tag === 'clip') return adClip(a, n)
      return mark(+(a.w || 96)).replace('<span class="', `<span${kept(a)} class="${a.class ? `${a.class} ` : ''}`)
    })
    // scenes are numbered in page order, so the video can tell them apart
    .replace(/<([a-z][\w-]*)(\s[^>]*?\bdata-scene(?=[\s=>]))/gi, (() => { let i = 0; return (_, tag, rest) => `<${tag} data-sn="${i++}"${rest}` })())
  // <base>: a path in the ad (assets/icon.png) is a path in the project
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${fileUrl(project)}"><style>${sharedCss}.screen{${screenCss}}</style></head><body>
<div class="canvas ad" data-size="${sizeName}" style="--w:${size.W}px;--h:${size.H}px;--safe-top:${size.safe[0]}px;--safe-bottom:${size.safe[1]}px;--brand:${brand.color}">
${body}
</div>${extra}</body></html>`
}

// Runs in the page of an ad written as HTML. It puts a language's words in, steps the type of anything marked
// data-fit down until it fits its lines, and reports what a reader would trip on. An ad in scenes is checked one
// scene at a time and left showing the scene its still shows: the one marked data-still, else the last. An Apple
// set's screens (data-shot) are checked one at a time too; the still command then shows each in turn.
const settle = ({ words, safe, W, H }) => {
  const ad = document.querySelector('.ad')
  for (const [name, html] of Object.entries(words ?? {})) ad.querySelectorAll(`[data-t="${name}"]`).forEach(el => (el.innerHTML = html))
  const warn = { fit: [], off: [], edge: [], over: [], cover: [], touch: [], small: [], zone: [], image: [], words: [], search: [] }
  if (words) {
    const names = new Set([...ad.querySelectorAll('[data-t]')].map(el => el.dataset.t))
    for (const name of names) if (!(name in words)) warn.words.push(`no text for "${name}"`)
    for (const name of Object.keys(words)) if (!names.has(name)) warn.words.push(`"${name}" names nothing in the ad`)
  }
  const shots = [...ad.querySelectorAll(':scope > [data-shot]')]
  const scenes = shots.length ? shots : [...ad.querySelectorAll(':scope > [data-scene]')]
  for (const [i, scene] of (scenes.length ? scenes : [null]).entries()) {
    scenes.forEach(s => (s.style.display = s === scene ? '' : 'none'))
    const biggest = check(ad, warn, { safe, W, H, scene: scene ? `[${shots.length ? 'screen' : 'scene'} ${i + 1}] ` : '' })
    // a search result shows a screenshot at about a quarter of its width: its biggest words need 80 px to be read
    if (shots.length && i < 3 && biggest < 80) warn.search.push(`screen ${i + 1}: its biggest words are ${Math.round(biggest)} px`)
  }
  const still = scenes.find(s => 'still' in s.dataset) ?? scenes.at(-1)
  scenes.forEach(s => (s.style.display = s === still ? '' : 'none'))
  for (const img of ad.querySelectorAll('img')) if (!img.complete || !img.naturalWidth) warn.image.push((img.getAttribute('src') ?? '').slice(0, 60))
  for (const k of Object.keys(warn)) warn[k] = [...new Set(warn[k])].slice(0, 4)
  return { lines: 0, warn, shots: shots.length }
}
// What is on show of the ad (all of it, or one scene): type fitted, then every line of words checked. Returns the
// size of its biggest words.
const check = (ad, warn, { safe, W, H, scene }) => {
  let biggest = 0
  // data-fit="2": two lines at most. A translation is often longer than the original. (kit.css lets a word that
  // is wider than the box break, which adds a line, so the type steps down until the word fits again.)
  for (const el of ad.querySelectorAll('[data-fit]')) {
    if (!el.getClientRects().length) continue
    let px = parseFloat(getComputedStyle(el).fontSize)
    const floor = Math.max(px * 0.6, 24)
    const most = +el.dataset.fit || 2
    const lines = () => Math.round(el.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).lineHeight) || px * 1.2))
    const long = () => lines() > most
    while (long() && px > floor) el.style.fontSize = `${(px -= 2)}px`
    if (long()) warn.fit.push(`${scene}${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 32)} (${lines()} lines at ${Math.round(px)} px)`)
  }
  const pictures = [...ad.querySelectorAll('.phone-box, .browser')].map(el => [el, el.getBoundingClientRect()])
  const texts = []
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
    const say = scene + node.data.trim().replace(/\s+/g, ' ').slice(0, 32)
    // what is visible: the canvas, narrowed by every ancestor that hides its overflow
    const box = { l: 0, t: 0, r: W, b: H }
    for (let a = el; a && a !== ad; a = a.parentElement) {
      if (getComputedStyle(a).overflow === 'visible') continue
      const r = a.getBoundingClientRect()
      Object.assign(box, { l: Math.max(box.l, r.left), t: Math.max(box.t, r.top), r: Math.min(box.r, r.right), b: Math.min(box.b, r.bottom) })
    }
    const px = parseFloat(cs.fontSize)
    if (rects.some(r => r.left < box.l - 1 || r.top < box.t - 1 || r.right > box.r + 1 || r.bottom > box.b + 1)) warn.off.push(say)
    // the margins the layout rules ask for, on the canvas's sides; a giant figure may come closer on purpose
    else if (px < 200 && rects.some(r => r.left < 48 || r.right > W - 48)) warn.edge.push(say)
    // words that run into a product picture they are not part of. A line's box is taller than its letters, so
    // it is trimmed to about where the ink is.
    const into = ([pic, p]) => !pic.contains(el) && rects.some(r => Math.min(r.right, p.right) - Math.max(r.left, p.left) > 6 && Math.min(r.bottom - px * 0.12, p.bottom) - Math.max(r.top + px * 0.15, p.top) > 6)
    if (!el.closest('[data-over]') && pictures.some(into)) warn.over.push(say)
    const letters = ink(node, cs)
    if (!el.closest('[data-over]')) texts.push({ el, say, letters })
    if (px < 24 && !el.closest('[data-fine]')) warn.small.push(`${say} (${Math.round(px)} px)`)
    // only 9:16 has bands; elsewhere words past the edge are off the canvas, reported above
    if (safe[0] && letters.some(p => p.t < safe[0] || p.b > H - safe[1])) warn.zone.push(say)
    biggest = Math.max(biggest, px)
  }
  // two lines of words in each other's way: letters of different texts that share more than a sliver of ink
  texts.forEach((a, i) => {
    for (const b of texts.slice(i + 1)) {
      // the same words twice are an outline or a shadow; the lines of one heading are set tight on purpose
      const block = 'h1, h2, h3, p, [data-t]'
      if (a.say === b.say || (a.el.closest(block) && a.el.closest(block) === b.el.closest(block))) continue
      const hit = a.letters.some(p => b.letters.some(q => Math.min(p.r, q.r) - Math.max(p.l, q.l) > 3 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 3))
      if (hit) warn.touch.push(`${a.say}" runs into "${b.say.slice(scene.length)}`)
    }
    if (hidden(a, ad)) warn.cover.push(a.say)
  })
  return biggest
}
// Where each letter of a text is drawn, by its font's own measures: a line's box is much taller than its letters.
const ink = (node, cs) => {
  const ctx = (window.inkCanvas ??= document.createElement('canvas').getContext('2d'))
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  const range = document.createRange()
  const letters = []
  for (let i = 0; i < node.length; i++) {
    if (!/[\p{L}\p{N}]/u.test(node.data[i])) continue
    range.setStart(node, i)
    range.setEnd(node, i + 1)
    const r = range.getBoundingClientRect()
    if (r.width < 1) continue
    const m = ctx.measureText(cs.textTransform === 'uppercase' ? node.data[i].toUpperCase() : node.data[i])
    const scale = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)
    const base = r.top + m.fontBoundingBoxAscent * scale
    letters.push({ l: r.left + r.width * 0.1, r: r.right - r.width * 0.1, t: base - m.actualBoundingBoxAscent * scale, b: base + m.actualBoundingBoxDescent * scale })
  }
  return letters
}
// Whether something solid is drawn over a text's letters. A line through a word (an old price) is thinner than the
// two neighbouring points of five it takes to count.
const hidden = ({ el, letters }, ad) => {
  const solid = e => {
    const cs = getComputedStyle(e)
    for (let a = e; a && a !== ad; a = a.parentElement) if (+getComputedStyle(a).opacity < 0.5) return false
    if (cs.mixBlendMode !== 'normal') return false
    const clear = c => c === 'none' || c === 'transparent' || +(c.match(/^rgba\(.*,\s*([\d.]+)\)$/)?.[1] ?? 1) < 0.5
    if (e.ownerSVGElement) return !(clear(cs.fill) && clear(cs.stroke)) && !(+cs.fillOpacity < 0.5)
    return /^(img|video|canvas)$/i.test(e.tagName) || !clear(cs.backgroundColor)
  }
  const over = (x, y) => {
    const stack = document.elementsFromPoint(x, y)
    const at = stack.indexOf(el)
    return at > 0 && stack.slice(0, at).some(e => !e.contains(el) && solid(e))
  }
  return letters.some(({ l, r, t, b }) => {
    const points = [0.1, 0.3, 0.5, 0.7, 0.9].map(p => over((l + r) / 2, t + (b - t) * p))
    return points.some((p, i) => p && points[i + 1])
  })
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

// The page is written to out/pages/ and opened from disk, so recordings and assets load as files. A still's page and
// a video's differ, and two commands may run at once: each has its own file, put in place whole.
// `words` is a language's words (wordsFor); `lang` tells an ad written as HTML to swap them in.
export const openAd = async (page, ad, sizeName, words, extra, lang) => {
  const dir = out + 'pages/'
  mkdirSync(dir, { recursive: true })
  const file = `${dir}${ad.id}-${sizeName}${lang ? `-${lang}` : ''}${extra ? '-video' : ''}.html`
  writeFileSync(`${file}.${process.pid}`, pageHtml(ad, sizeName, words?.headline, extra))
  renameSync(`${file}.${process.pid}`, file)
  await page.setViewportSize({ width: SIZES[sizeName].W, height: SIZES[sizeName].H })
  await page.goto(fileUrl(file), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  if (isFree(ad)) {
    // settle runs in the page and calls the others, so all are sent there
    await page.evaluate(`Object.assign(window, { check: ${check}, ink: ${ink}, hidden: ${hidden} })`)
    return page.evaluate(settle, { words: lang ? words : null, safe: SIZES[sizeName].safe, W: SIZES[sizeName].W, H: SIZES[sizeName].H })
  }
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
