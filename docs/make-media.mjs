// Rebuilds the README's media from examples/appkittie/kit: the hero GIF (the 4:5 videos playing in a grid), the wall
// (every 4:5 still, in a grid and in a wide band, on a clear background), a screenshot of the page the skill opens
// at the end (kit/index.html) and the social preview. From examples/cutai-apple-ads: apple.gif and apple-sets.png.
//   node docs/make-media.mjs            (after rendering the stills and videos in examples/appkittie, and
//                                        `ad-gen render && ad-gen serp` in examples/cutai-apple-ads)
import { readdirSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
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

// Apple Search Ads: apple.gif is an App Store search typed five times, each search bringing up the set made for it,
// with the set it follows named under it; apple-sets.png is each set in its search result, side by side.
const apple = root + 'examples/cutai-apple-ads/'
const sets = readdirSync(apple + 'specs').sort().map(f => JSON.parse(readFileSync(apple + 'specs/' + f, 'utf8')))
const refs = Object.fromEntries(JSON.parse(readFileSync(apple + 'research/references.json', 'utf8')).map(r => [r.id, r]))
const brandA = JSON.parse(readFileSync(apple + 'brand.json', 'utf8'))
if (!existsSync(`${apple}kit/appstore/${sets[0].id}-1.png`)) throw new Error('render the Apple example first: cd examples/cutai-apple-ads && ad-gen render && ad-gen serp')
const days = sets.map(a => refs[a.reference].running_days)
const STEP = 2.6
await page.setViewportSize({ width: 1080, height: 1080 })
await page.setContent(`<!doctype html><style>
  body{margin:0;width:1080px;height:1080px;overflow:hidden;background:#fff;font-family:-apple-system,'SF Pro Text',system-ui,sans-serif;color:#0b0b0f}
  .q{position:absolute;left:40px;right:40px;top:30px;height:60px;display:flex;align-items:center;gap:12px;padding:0 20px;border-radius:16px;background:#eeeef0;font-size:26px}
  .q svg{width:26px;height:26px;stroke:#8a8a90;fill:none;stroke-width:2.4;stroke-linecap:round}.caret{width:3px;height:30px;border-radius:2px;background:#0a7cff}
  .ad{position:absolute;left:40px;right:40px;top:108px;padding:22px 24px 24px;border-radius:30px;background:#f1f6ff}
  .row{display:flex;align-items:center;gap:18px;height:84px}.row img{width:84px;height:84px;border-radius:19px;box-shadow:0 0 0 1px rgba(0,0,0,.06)}
  .row div{flex:1}.row b{display:block;font-size:25px;font-weight:600}.row span{display:flex;align-items:center;gap:10px;margin-top:4px;font-size:19px;color:#8a8a90}
  .row i{font-style:normal;padding:2px 9px 3px;border-radius:7px;background:#d9e8ff;color:#0a7cff;font-weight:700;font-size:16px}
  .get{padding:10px 30px;border-radius:999px;background:#e3e6ec;color:#0a7cff;font-size:22px;font-weight:700}
  .shots{display:flex;justify-content:space-between;margin-top:20px}.slot{position:relative;width:300px;height:650px;overflow:hidden;border-radius:20px;background:#dfe6f0;box-shadow:0 0 0 1px rgba(0,0,0,.06)}
  .slot img{position:absolute;inset:0;width:100%;height:100%}
  .follows{position:absolute;left:40px;right:40px;top:938px;height:34px;font:600 23px/34px -apple-system,system-ui,sans-serif;color:#3a3a40}.follows p{position:absolute;inset:0;margin:0;white-space:nowrap}.follows b{color:#0a7cff}
  .credit{position:absolute;left:40px;right:40px;bottom:26px;margin:0;font:500 17px/1.4 -apple-system,system-ui,sans-serif;color:#6b6f78}.credit b{color:#0b0b0f}
</style>
<div class="q"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span id="term"></span><span class="caret" id="caret"></span></div>
<div class="ad"><div class="row"><img src="${fileUrl(apple + brandA.icon)}"><div><b>${brandA.appName ?? brandA.name}</b><span><i>Ad</i>${brandA.subtitle ?? ''}</span></div><span class="get">Get</span></div>
<div class="shots">${[1, 2, 3].map(n => `<div class="slot">${sets.map(a => `<img src="${fileUrl(`${apple}kit/appstore/${a.id}-${n}.png`)}">`).join('')}</div>`).join('')}</div></div>
<div class="follows">${sets.map(a => `<p>Follows ${refs[a.reference].app}'s set: ${a.format.toLowerCase()}. <b>Ran ${refs[a.reference].running_days} days.</b></p>`).join('')}</div>
<p class="credit"><b>${sets.length} Apple Search Ads sets Claude made with ad-gen for ${brandA.name}, an app that isn't ours.</b><br>Each follows a set another app ran ${Math.min(...days)} to ${Math.max(...days)} days. Data: AppKittie, ${new Date(refs[sets[0].reference].as_of).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
<script>
  // a search types in, then the set made for it rises over the last one, screen by screen; the loop starts on the
  // change from the last set to the first, so it repeats without a jump
  const TERMS = ${JSON.stringify(sets.map(a => a.search))}, STEP = ${STEP}
  const slots = [...document.querySelectorAll('.slot')].map(s => [...s.querySelectorAll('img')]), lines = [...document.querySelectorAll('.follows p')]
  const ease = x => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3)
  window.frame = t => {
    const i = Math.floor(t / STEP) % TERMS.length, before = (i + TERMS.length - 1) % TERMS.length, local = t - Math.floor(t / STEP) * STEP
    const typed = Math.min(TERMS[i].length, Math.max(0, Math.floor((local - 0.05) / 0.045)))
    document.getElementById('term').textContent = TERMS[i].slice(0, typed)
    document.getElementById('caret').style.opacity = typed < TERMS[i].length || Math.floor(local * 2) % 2 === 0 ? 1 : 0
    slots.forEach((imgs, n) => {
      const p = ease((local - 0.5 - n * 0.1) / 0.35)
      imgs.forEach((img, k) => { img.style.zIndex = k === i ? 2 : 1; img.style.opacity = k === i ? p : k === before ? 1 : 0; img.style.transform = k === i ? 'translateY(' + (1 - p) * 60 + 'px)' : 'none' })
    })
    const q = ease((local - 0.5) / 0.35)
    lines.forEach((l, k) => (l.style.opacity = k === i ? q : k === before ? 1 - q : 0))
  }
</script>`)
await loaded()
const frames = mkdtempSync(tmpdir() + '/ad-gen-apple-')
const FPS = 12
for (let f = 0; f < STEP * sets.length * FPS; f++) {
  await page.evaluate(t => window.frame(t), f / FPS)
  await page.screenshot({ path: `${frames}/${String(f).padStart(4, '0')}.png` })
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${frames}/%04d.png`, '-vf', 'scale=720:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=192:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle', '-loop', '0', media + 'apple.gif'])
rmSync(frames, { recursive: true, force: true })

const serps = sets.map(a => `${apple}out/serp-${a.id}.png`).filter(existsSync)
await page.setViewportSize({ width: serps.length * 360 + (serps.length - 1) * 24, height: 400 })
await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}body{display:flex;gap:24px}
  img{width:360px;display:block;border-radius:22px;box-shadow:0 0 0 1px rgba(11,18,32,.1)}</style>${serps.map(f => `<img src="${fileUrl(f)}">`).join('')}`)
await loaded()
await page.screenshot({ path: media + 'apple-sets.png', fullPage: true, omitBackground: true })
await browser.close()
for (const f of readdirSync(media)) console.log(media + f, (execFileSync('du', ['-h', media + f]).toString().split('\t')[0]))
