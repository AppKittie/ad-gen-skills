// Still images (4:5 feed, 9:16 story), the sheets to review them by, and screenshots of a web product.
import { readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { SIZES, kit, out, project, skill, fileUrl, launch, openAd, loadSpecs, wordsFor, references, refStill, ensure } from './page.mjs'

// Text on the screen that the thumb or a front prop paints over. Runs in the page: the hand's shapes are made
// hit-testable, then each line of text is probed at its ends and middle.
const covers = () => {
  document.querySelectorAll('.hand *, .props *').forEach(e => (e.style.pointerEvents = 'visiblePainted'))
  const H = document.querySelector('.canvas').getBoundingClientRect().height
  const hits = []
  const walk = document.createTreeWalker(document.querySelector('.screen'), NodeFilter.SHOW_TEXT)
  while (walk.nextNode() && hits.length < 4) {
    const n = walk.currentNode
    if (!n.data.trim() || n.parentElement.closest('.kb, .statusbar')) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    const hit = [...range.getClientRects()].some(r => {
      if (r.bottom > H - 4 || r.width < 3) return false
      const y = r.top + r.height / 2
      return [r.left + 2, (r.left + r.right) / 2, r.right - 2].some(x => document.elementFromPoint(x, y)?.closest('.hand, .props'))
    })
    if (hit) hits.push(n.data.trim().slice(0, 32))
  }
  document.querySelectorAll('.hand *, .props *').forEach(e => (e.style.pointerEvents = ''))
  return hits
}

// What the page found in an ad written as HTML, said so that the fix is plain.
const report = (where, warn) => {
  for (const s of warn.image) console.warn(`${where}: the image ${s} did not load`)
  for (const s of warn.words) console.warn(`${where}: translation: ${s}`)
  for (const s of warn.fit) console.warn(`${where}: "${s.replace(/ \((\d+ lines at \d+ px)\)$/, '" still does not fit: $1')}, the smallest data-fit goes (shorten it or give it more room)`)
  for (const s of warn.off) console.warn(`${where}: "${s}" runs off the canvas or is cut off`)
  for (const s of warn.edge ?? []) console.warn(`${where}: "${s}" is closer than 48 px to the canvas's side (keep 64 px, or mark it data-bleed)`)
  for (const s of warn.over) console.warn(`${where}: "${s}" runs into a phone or a browser (move it, or mark it data-over)`)
  for (const s of warn.small) console.warn(`${where}: "${s}" is too small to read on a phone (24 px at least, or mark it data-fine)`)
  for (const s of warn.zone) console.warn(`${where}: "${s}" sits where Stories and Reels put their buttons (pad with --safe-top and --safe-bottom)`)
}

export const stills = async (ids, { size, lang } = {}) => {
  const specs = loadSpecs(ids)
  const sizes = size ? [size] : Object.keys(SIZES)
  const browser = await launch()
  let failed = 0
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
    for (const ad of specs) {
      const words = wordsFor(ad, lang)
      if (lang && !words) { console.warn(`${ad.id}: no ${lang} in translations`); continue }
      try {
        for (const sizeName of sizes) {
          const dir = ensure(lang ? `${kit}lang/${lang}/${sizeName}/` : `${kit}${sizeName}/`)
          const where = `${ad.id} ${sizeName}${lang ? ' ' + lang : ''}`
          const { lines, size: px, warn } = await openAd(page, ad, sizeName, words, '', lang)
          if (warn) report(where, warn)
          else {
            if (lines > 2) console.warn(`${where}: headline runs to ${lines} lines at ${px}px`)
            const covered = await page.evaluate(covers)
            if (covered.length) console.warn(`${where}: the hand or a prop covers "${covered.join('", "')}" (move it with handY or phoneShift)`)
          }
          await page.locator('.canvas').screenshot({ path: `${dir}${ad.id}.png` })
        }
        console.log(`${ad.id} ✓`)
      } catch (e) {
        failed++
        console.error(`${ad.id} ✗ ${e.message.split('\n')[0]}`)
      }
    }
  } finally {
    await browser.close()
  }
  return failed
}

// A picture's address for a page: a file in the project, or a link (a reference AppKittie hosts).
const address = src => (/^(https?|file|data):/.test(src) ? src : fileUrl(src))

// A page of pictures, screenshotted to a PNG next to its HTML.
const snap = async (file, width, html) => {
  writeFileSync(file.replace(/\.png$/, '.html'), html)
  const browser = await launch()
  try {
    const page = await browser.newPage({ viewport: { width, height: 600 } })
    await page.goto(fileUrl(file.replace(/\.png$/, '.html')))
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 60000 })
    await page.screenshot({ path: file, fullPage: true })
  } finally {
    await browser.close()
  }
  return file
}

// A grid of images with captions. fit: 'contain' shows each picture whole, whatever its shape.
const grid = (file, items, W, H, cols = 6, fit = 'cover') =>
  snap(
    file,
    cols * W + (cols - 1) * 18 + 40,
    `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#f2f4f8;font:600 14px -apple-system,system-ui;display:grid;grid-template-columns:repeat(${cols},${W}px);gap:18px}
    figure{margin:0}img{width:${W}px;height:${H}px;object-fit:${fit};background:#fff;display:block;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.15)}figcaption{margin-top:6px;overflow-wrap:anywhere}</style>
    ${items.map(([src, cap]) => `<figure><img src="${address(src)}"><figcaption>${cap}</figcaption></figure>`).join('')}`,
  )

// A reference's picture: the copy saved in the project (a video as a sheet of its frames), else where AppKittie hosts it.
export const refPicture = r => refStill(r) ?? r.media

// The long-running ads this set follows, each with its id, to choose from and to look back at.
export const refs = async () => {
  const list = references()
  if (!list.length) throw new Error('no research/references.json yet (references/research.md says what goes in it)')
  ensure(out)
  return grid(`${out}references.png`, list.map(r => [refPicture(r), `${r.id} · ${r.app} · ${r.running_days} days`]), 270, 338, 5, 'contain')
}

// Each ad beside the ad it follows. They should read as the same kind of ad and never as the same ad.
export const compare = async ids => {
  const byId = Object.fromEntries(references().map(r => [r.id, r]))
  const pairs = loadSpecs(ids).filter(a => byId[a.reference] && existsSync(`${kit}feed/${a.id}.png`))
  if (!pairs.length) throw new Error('nothing to compare: render the ads first, and name a "reference" in each spec')
  ensure(out)
  // named after the ads asked for, so two people comparing different ads don't overwrite each other's sheet
  return snap(
    `${out}compare${ids.length ? `-${ids.join('-')}` : ''}.png`,
    3 * 580 + 2 * 24 + 40,
    `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#f2f4f8;font:600 14px -apple-system,system-ui;display:grid;grid-template-columns:repeat(3,580px);gap:24px}
    figure{margin:0}.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}img{width:286px;height:358px;object-fit:contain;background:#fff;display:block;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.15)}figcaption{margin-top:6px}</style>
    ${pairs.map(a => `<figure><div class="two"><img src="${address(refPicture(byId[a.reference]))}"><img src="${fileUrl(`${kit}feed/${a.id}.png`)}"></div><figcaption>${a.reference} ${byId[a.reference].app}, ${byId[a.reference].running_days} days → ${a.id}</figcaption></figure>`).join('')}`,
  )
}

// A screenshot of a web page as a phone shows it (393x852 pt) or a desktop browser (1280x800, or `width` wide), for
// the ads of a product that lives on the web. scroll: the points scrolled down first; hide: a CSS selector for what
// stays out of the picture (a cookie banner, a sidebar).
export const webPage = async (browser, { desk = false, scale, width = 1280 } = {}) => {
  const context = await browser.newContext(
    desk
      ? { viewport: { width, height: Math.round(width * 0.625) }, deviceScaleFactor: scale ?? 2 }
      : { viewport: { width: 393, height: 852 }, deviceScaleFactor: scale ?? 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  )
  return context.newPage()
}
export const shot = async (url, file, { desk = false, scroll = 0, width, hide } = {}) => {
  const browser = await launch()
  try {
    const page = await webPage(browser, { desk, width })
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
    if (hide) await page.addStyleTag({ content: `${hide} { display: none !important }` })
    // left at 0, a link's #anchor decides where the page sits
    if (scroll) await page.evaluate(y => window.scrollTo(0, y), scroll)
    await page.waitForTimeout(800)
    ensure(dirname(file))
    await page.screenshot({ path: file })
  } finally {
    await browser.close()
  }
  return file
}

export const sheet = async (sizeName = 'feed', { lang } = {}) => {
  const dir = lang ? `${kit}lang/${lang}/${sizeName}/` : `${kit}${sizeName}/`
  if (!existsSync(dir)) throw new Error(`nothing rendered in ${dir} yet`)
  const files = readdirSync(dir).filter(f => f.endsWith('.png')).sort()
  ensure(out)
  return grid(`${out}sheet-${lang ?? 'en'}-${sizeName}.png`, files.map(f => [dir + f, f.replace('.png', '')]), 270, (SIZES[sizeName].H / 1080) * 270)
}

// Every scene you can use: the project's own scenes/ first, then the library. Wallpapers are for lock and widgets.
export const scenes = async () => {
  const dirs = [[project + 'scenes/', 'yours'], [skill + 'assets/scenes/', 'library'], [skill + 'assets/scenes/wallpapers/', 'wallpaper']]
  const items = dirs.flatMap(([d, kind]) =>
    existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.svg')).sort().map(f => [d + f, `${f.replace('.svg', '')}${kind === 'library' ? '' : ` (${kind})`}${existsSync(d + f.replace('.svg', '.css')) ? ' · moves' : ''}`]) : [],
  )
  ensure(out)
  return grid(`${out}scenes.png`, items, 150, 267, 10)
}
