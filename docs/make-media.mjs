// Rebuilds the README's media from examples/appkittie/kit: the hero GIF (the 9:16 videos playing side by side),
// a strip of the 4:5 stills, and a screenshot of the page the skill opens at the end (kit/index.html).
//   node docs/make-media.mjs            (after `ad-gen all` in examples/appkittie)
import { readdirSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const kit = root + 'examples/appkittie/kit/'
const media = root + 'docs/media/'
mkdirSync(media, { recursive: true })
const ids = readdirSync(kit + 'video/story').filter(f => f.endsWith('.mp4')).map(f => f.replace('.mp4', '')).sort()
if (!ids.length) throw new Error('render the example first: cd examples/appkittie && ad-gen all')

// Hero: every story video, 200 px wide, side by side, 9 s, 12 fps, held on its last frame if shorter.
const W = 200
const SECONDS = 9
const inputs = ids.flatMap(id => ['-i', `${kit}video/story/${id}.mp4`])
const tiles = ids.map((_, i) => `[${i}:v]fps=12,scale=${W}:-2:flags=lanczos,tpad=stop_mode=clone:stop_duration=${SECONDS},trim=duration=${SECONDS},setpts=PTS-STARTPTS[v${i}]`)
const graph = `${tiles.join(';')};${ids.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${ids.length},split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-loop', '0', media + 'hero.gif'])

// Stills: the 4:5 images in a row.
const stills = ids.filter(id => existsSync(`${kit}feed/${id}.png`))
execFileSync('ffmpeg', ['-v', 'error', '-y', ...stills.flatMap(id => ['-i', `${kit}feed/${id}.png`]), '-filter_complex', `${stills.map((_, i) => `[${i}:v]scale=360:-2:flags=lanczos,pad=iw+12:ih:0:0:white[s${i}]`).join(';')};${stills.map((_, i) => `[s${i}]`).join('')}hstack=inputs=${stills.length}`, media + 'stills.png'])

// The page: the top of kit/index.html at desktop width, with motion off so every card shows its finished image.
const { launch, fileUrl } = await import(new URL('../skills/ad-gen/scripts/lib/page.mjs', import.meta.url))
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
await page.goto(fileUrl(kit + 'index.html'))
await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => (i.loading = 'eager')))
await page.evaluate(() => document.querySelector('.where')?.remove()) // this machine's folder path stays out of the picture
await page.waitForFunction(() => [...document.images].every(i => i.complete))
await page.screenshot({ path: media + 'gallery.png' })

// Social preview (GitHub → Settings → Social preview): the name, the promise, three 9:16 stills.
const picks = ids.filter(id => existsSync(`${kit}story/${id}.png`)).slice(0, 3)
await page.setViewportSize({ width: 1280, height: 640 })
await page.setContent(`<!doctype html><style>
  body{margin:0;width:1280px;height:640px;overflow:hidden;background:#f6faf8;font-family:-apple-system,system-ui,sans-serif;color:#0b1220}
  .t{position:absolute;left:72px;top:150px;width:560px}
  h1{font-size:84px;line-height:.98;letter-spacing:-.045em;margin:0;font-weight:800}h1 em{font-style:normal;color:#069461}
  p{font-size:30px;line-height:1.25;letter-spacing:-.02em;margin:26px 0 0;color:#3c4659}
  small{display:block;margin-top:34px;font-size:22px;color:#069461;font-weight:600}
  img{position:absolute;width:236px;border-radius:22px;box-shadow:0 24px 50px -18px rgba(11,18,32,.45)}
</style><div class="t"><h1>Ad Gen<br><em>Skills</em></h1><p>Claude Code makes your next 50 ads: images and videos from real market data.</p><small>github.com/AppKittie/ad-gen-skills</small></div>
${picks.map((id, i) => `<img src="${fileUrl(`${kit}story/${id}.png`)}" style="left:${660 + i * 196}px;top:${[96, 46, 126][i]}px;transform:rotate(${[-5, 2, 6][i]}deg);z-index:${[1, 3, 2][i]}">`).join('')}`)
await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth))
await page.screenshot({ path: media + 'social-preview.png' })
await browser.close()
for (const f of readdirSync(media)) console.log(media + f, (execFileSync('du', ['-h', media + f]).toString().split('\t')[0]))
