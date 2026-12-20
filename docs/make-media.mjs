// Rebuilds the README's media from examples/appkittie/kit: the hero GIF (the 4:5 videos playing in a grid), the wall
// (every 4:5 still, in a grid and in a wide band, on a clear background), a screenshot of the page the skill opens
// at the end (kit/index.html) and the social preview.
//   node docs/make-media.mjs            (after rendering the stills and videos in examples/appkittie)
import { readdirSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const kit = root + 'examples/appkittie/kit/'
const media = root + 'docs/media/'
mkdirSync(media, { recursive: true })
const ids = readdirSync(kit + 'video/feed').filter(f => f.endsWith('.mp4')).map(f => f.replace('.mp4', '')).sort()
if (!ids.length) throw new Error('render the example first: cd examples/appkittie && ad-gen render && ad-gen video')

// Hero: every 4:5 video, 200 px wide, in rows of six, 9 s, 12 fps, held on its last frame if shorter.
const W = 200
const SECONDS = 9
const PER_ROW = 6
const inputs = ids.flatMap(id => ['-i', `${kit}video/feed/${id}.mp4`])
const tiles = ids.map((_, i) => `[${i}:v]fps=12,scale=${W}:-2:flags=lanczos,tpad=stop_mode=clone:stop_duration=${SECONDS},trim=duration=${SECONDS},setpts=PTS-STARTPTS[v${i}]`)
const rows = Array.from({ length: Math.ceil(ids.length / PER_ROW) }, (_, r) => ids.slice(r * PER_ROW, (r + 1) * PER_ROW).map((_, i) => r * PER_ROW + i))
// a last row that is short is centred on white
const stack = rows.map((row, r) => `${row.map(i => `[v${i}]`).join('')}${row.length > 1 ? `hstack=inputs=${row.length}` : 'null'},pad=${PER_ROW * W}:ih:(ow-iw)/2:0:white[r${r}]`)
const grid = rows.length > 1 ? `${rows.map((_, r) => `[r${r}]`).join('')}vstack=inputs=${rows.length}` : '[r0]null'
const graph = `${[...tiles, ...stack].join(';')};${grid},split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-loop', '0', media + 'hero.gif'])

const { launch, fileUrl } = await import(new URL('../skills/ad-gen/scripts/lib/page.mjs', import.meta.url))
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
const loaded = () => page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth))

// The page: the top of kit/index.html at desktop width, with motion off so every card shows its finished image.
await page.goto(fileUrl(kit + 'index.html'))
await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => (i.loading = 'eager')))
await page.evaluate(() => document.querySelector('.where')?.remove()) // this machine's folder path stays out of the picture
// the other advertisers' ads the cards name are shown to the user, never published with the repo
await page.evaluate(() => document.querySelectorAll('.follows img').forEach(i => i.remove()))
await page.waitForFunction(() => [...document.querySelectorAll('.media img')].every(i => i.complete))
await page.screenshot({ path: media + 'gallery.png' })

// The wall: every 4:5 still with rounded corners on a clear background, to drop into a post, a slide or a banner.
// (The page is on a file by now, which is what lets these pictures load from disk.)
const stills = ids.filter(id => existsSync(`${kit}feed/${id}.png`))
for (const [file, cols, w, size] of [['wall.png', 4, 400, 'feed'], ['wall-wide.png', 6, 360, 'feed'], ['wall-story.png', 6, 300, 'story']]) {
  await page.setViewportSize({ width: cols * w + (cols - 1) * 24, height: 600 })
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}body{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:24px}
    img{width:${w}px;display:block;border-radius:${Math.round(w * 0.05)}px;box-shadow:0 0 0 1px rgba(11,18,32,.08)}</style>${stills.map(id => `<img src="${fileUrl(`${kit}${size}/${id}.png`)}">`).join('')}`)
  await loaded()
  await page.screenshot({ path: media + file, fullPage: true, omitBackground: true })
}

// Social preview (GitHub → Settings → Social preview): the name, the promise, three stills of different kinds.
const picks = ['A07', 'A04', 'A05'].filter(id => stills.includes(id))
while (picks.length < 3 && picks.length < stills.length) picks.push(stills.find(id => !picks.includes(id)))
await page.setViewportSize({ width: 1280, height: 640 })
await page.setContent(`<!doctype html><style>
  body{margin:0;width:1280px;height:640px;overflow:hidden;background:#f6faf8;font-family:-apple-system,system-ui,sans-serif;color:#0b1220}
  .t{position:absolute;left:72px;top:138px;width:540px}
  h1{font-size:84px;line-height:.98;letter-spacing:-.045em;margin:0;font-weight:800}h1 em{font-style:normal;color:#069461}
  p{font-size:30px;line-height:1.25;letter-spacing:-.02em;margin:26px 0 0;color:#3c4659}
  small{display:block;margin-top:34px;font-size:22px;color:#069461;font-weight:600}
  img{position:absolute;width:250px;border-radius:20px;box-shadow:0 24px 50px -18px rgba(11,18,32,.45)}
</style><div class="t"><h1>Ad Gen<br><em>Skills</em></h1><p>Claude Code remakes the ads that keep running in your market, for your app.</p><small>github.com/AppKittie/ad-gen-skills</small></div>
${picks.map((id, i) => `<img src="${fileUrl(`${kit}feed/${id}.png`)}" style="left:${612 + i * 190}px;top:${[150, 96, 176][i]}px;transform:rotate(${[-5, 2, 6][i]}deg);z-index:${[1, 3, 2][i]}">`).join('')}`)
await loaded()
await page.screenshot({ path: media + 'social-preview.png' })
await browser.close()
for (const f of readdirSync(media)) console.log(media + f, (execFileSync('du', ['-h', media + f]).toString().split('\t')[0]))
