// Still images (4:5 feed, 9:16 story), contact sheets of them, and a sheet of the scene library.
import { readdirSync, writeFileSync, existsSync } from 'node:fs'
import { SIZES, kit, out, project, skill, fileUrl, launch, openAd, loadSpecs, headlineFor, ensure } from './page.mjs'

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

export const stills = async (ids, { size, lang } = {}) => {
  const specs = loadSpecs(ids)
  const sizes = size ? [size] : Object.keys(SIZES)
  const browser = await launch()
  let failed = 0
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
    for (const ad of specs) {
      const headline = headlineFor(ad, lang)
      if (lang && !headline) { console.warn(`${ad.id}: no ${lang} headline in translations`); continue }
      try {
        for (const sizeName of sizes) {
          const dir = ensure(lang ? `${kit}lang/${lang}/${sizeName}/` : `${kit}${sizeName}/`)
          const { lines, size: px } = await openAd(page, ad, sizeName, headline)
          if (lines > 2) console.warn(`${ad.id} ${sizeName}${lang ? ' ' + lang : ''}: headline runs to ${lines} lines at ${px}px`)
          const covered = await page.evaluate(covers)
          if (covered.length) console.warn(`${ad.id} ${sizeName}: the hand or a prop covers "${covered.join('", "')}" (move it with handY or phoneShift)`)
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

// A grid of images with captions, screenshotted to a PNG.
const grid = async (file, items, W, H, cols = 6) => {
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#f2f4f8;font:600 14px -apple-system,system-ui;display:grid;grid-template-columns:repeat(${cols},${W}px);gap:18px}
    figure{margin:0}img{width:${W}px;height:${H}px;object-fit:cover;display:block;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.15)}figcaption{margin-top:6px;overflow-wrap:anywhere}</style>
    ${items.map(([src, cap]) => `<figure><img src="${fileUrl(src)}"><figcaption>${cap}</figcaption></figure>`).join('')}`
  writeFileSync(file.replace(/\.png$/, '.html'), html)
  const browser = await launch()
  try {
    const page = await browser.newPage({ viewport: { width: cols * W + (cols - 1) * 18 + 40, height: 600 } })
    await page.goto(fileUrl(file.replace(/\.png$/, '.html')))
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0))
    await page.screenshot({ path: file, fullPage: true })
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
