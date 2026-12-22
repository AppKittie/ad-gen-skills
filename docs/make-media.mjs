// Rebuilds the README's media. From examples/appkittie/kit: the hero (the ads playing in a wall, each place showing two
// of them in turn), the wall (every 4:5 still, in a grid and in a wide band, on a clear background), one ad in three
// languages, two pictures as the study step sees them, a screenshot of the page the skill opens at the end
// (kit/index.html) and the social preview.
// From examples/cutai-apple-ads: apple.webp and apple-sets.png.
//   node docs/make-media.mjs [hero wall languages study gallery social apple]     (no names: all of them)
// Render first: `ad-gen render`, `ad-gen render --lang de`, `--lang es`, `ad-gen video` and `ad-gen gallery` in
// examples/appkittie, `ad-gen render && ad-gen serp` in examples/cutai-apple-ads.
import { readdirSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const kit = root + 'examples/appkittie/kit/'
const media = root + 'docs/media/'
mkdirSync(media, { recursive: true })
const wanted = process.argv.slice(2)
const make = name => !wanted.length || wanted.includes(name)
const ids = readdirSync(kit + 'video/feed').filter(f => f.endsWith('.mp4')).map(f => f.replace('.mp4', '')).sort()
if (!ids.length) throw new Error('render the example first: cd examples/appkittie && ad-gen render && ad-gen video')

const { launch, fileUrl, dataUri } = await import(new URL('../skills/ad-gen/scripts/lib/page.mjs', import.meta.url))
const { colours } = await import(new URL('../skills/ad-gen/scripts/lib/stills.mjs', import.meta.url))
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
const loaded = () => page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth))
// a page on a file is what lets the pictures below load from disk
const blank = async (width, height, html) => {
  await page.setViewportSize({ width, height })
  await page.goto(fileUrl(kit + 'index.html'))
  await page.setContent(html)
  await loaded()
}
const FONT = `@font-face{font-family:Archivo;src:url(${fileUrl(root + 'examples/appkittie/assets/fonts/Archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}
  @font-face{font-family:Caprasimo;src:url(${fileUrl(root + 'examples/appkittie/assets/fonts/Caprasimo.woff2')})}`

// Draws window.frame(t) of the page `frames` times and writes them as one looping WebP: every colour, clear corners.
const animate = async (file, frames, fps, quality) => {
  const dir = mkdtempSync(tmpdir() + '/ad-gen-media-')
  for (let f = 0; f < frames; f++) {
    await page.evaluate(t => window.frame(t), f / fps)
    await page.screenshot({ path: `${dir}/${String(f).padStart(4, '0')}.png`, omitBackground: true })
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', `${dir}/%04d.png`, '-c:v', 'libwebp_anim', '-pix_fmt', 'yuva420p', '-quality', String(quality), '-compression_level', '5', '-loop', '0', media + file])
  rmSync(dir, { recursive: true, force: true })
}

// Hero: seven places, one 9:16 and six 4:5. Five show an ad play and finish, then the next one pushes it up; two keep
// their ad (skip: where its video is joined). The places change one after another, and every ad is finished at the
// moment the loop starts, so the first frame is a good still: it shows the last ad of each place.
if (make('hero')) {
  const FPS = 12, TURN = 7, F = [350, 437], S = [501, 890], GAP = 16
  const x = [0, F[0] + GAP, F[0] + S[0] + 2 * GAP, 2 * F[0] + S[0] + 3 * GAP], low = F[1] + GAP
  const places = [
    { at: [x[0], 0], size: 'feed', ads: ['A11', 'A05'], from: 0 },
    { at: [x[2], low], size: 'feed', ads: ['A08', 'A03'], from: 0.7 },
    { at: [x[3], 0], size: 'feed', ads: ['A09'], from: 0, skip: 6 },
    { at: [x[1], 0], size: 'story', ads: ['A02', 'A01'], from: 1.4 },
    { at: [x[3], low], size: 'feed', ads: ['A04', 'A07'], from: 2.1 },
    { at: [x[0], low], size: 'feed', ads: ['A06'], from: 0, skip: 1.5 },
    { at: [x[2], 0], size: 'feed', ads: ['A10', 'A12'], from: 2.8 },
  ]
  const clips = mkdtempSync(tmpdir() + '/ad-gen-hero-')
  for (const p of places) {
    const [w, h] = p.size === 'feed' ? F : S
    for (const id of p.ads) {
      mkdirSync(`${clips}/${p.size}-${id}`)
      execFileSync('ffmpeg', ['-v', 'error', '-ss', String(p.skip ?? 0), '-i', `${kit}video/${p.size}/${id}.mp4`, '-t', String(TURN), '-vf', `fps=${FPS}:round=down,scale=${w}:${h}:flags=lanczos`, '-start_number', '0', `${clips}/${p.size}-${id}/%03d.png`])
    }
  }
  const count = (p, id) => readdirSync(`${clips}/${p.size}-${id}`).length
  const [W, H] = [x[3] + F[0], S[1]]
  await blank(W, H, `<!doctype html><style>html,body{margin:0;background:transparent}
    .p{position:absolute;overflow:hidden;border-radius:26px}.p div{position:absolute;inset:0}.p img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}.p img.on{visibility:visible}</style>
    ${places.map(p => { const [w, h] = p.size === 'feed' ? F : S; return `<div class="p" style="left:${p.at[0]}px;top:${p.at[1]}px;width:${w}px;height:${h}px">${p.ads.map(id => `<div>${Array.from({ length: count(p, id) }, (_, i) => `<img src="${fileUrl(`${clips}/${p.size}-${id}/${String(i).padStart(3, '0')}.png`)}">`).join('')}</div>`).join('')}</div>` }).join('')}
    <script>
      const FROM = ${JSON.stringify(places.map(p => p.from))}, TURN = ${TURN}, FPS = ${FPS}, PUSH = 0.5
      const places = [...document.querySelectorAll('.p')].map(p => [...p.children].map(d => ({ d, imgs: [...d.children] })))
      const ease = x => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 4)
      window.frame = t => places.forEach((ads, n) => {
        // time in this place's own two turns
        const own = (t - 0.2 - FROM[n] + TURN * 4) % (TURN * 2), keeps = ads.length === 1
        const now = keeps ? 0 : Math.floor(own / TURN), into = own - now * TURN, p = keeps ? 1 : ease(into / PUSH)
        ads.forEach(({ d, imgs }, k) => {
          const frame = k === now ? Math.min(imgs.length - 1, Math.floor(Math.max(0, into - 0.15) * FPS)) : imgs.length - 1
          d.style.transform = 'translateY(' + (k === now ? (1 - p) * 100 : -p * 100) + '%)'
          imgs.forEach((img, i) => img.classList.toggle('on', i === frame))
        })
      })
    </script>`)
  await animate('hero.webp', TURN * 2 * FPS, FPS, 66)
  rmSync(clips, { recursive: true, force: true })
}

// The page: the top of kit/index.html at desktop width, with motion off so every card shows its finished image.
if (make('gallery')) {
  await page.setViewportSize({ width: 1440, height: 1360 })
  await page.goto(fileUrl(kit + 'index.html'))
  await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => (i.loading = 'eager')))
  await page.evaluate(() => document.querySelector('.where')?.remove()) // this machine's folder path stays out of the picture
  // the other advertisers' ads the cards name are shown to the user, never published with the repo
  await page.evaluate(() => document.querySelectorAll('.follows img').forEach(i => i.remove()))
  await page.waitForFunction(() => [...document.querySelectorAll('.media img')].every(i => i.complete))
  await page.screenshot({ path: media + 'gallery.png' })
}

// Stills with rounded corners on a clear background, to drop into a post, a slide or a banner.
const stills = ids.filter(id => existsSync(`${kit}feed/${id}.png`))
const board = async (file, cols, w, gap, files) => {
  await blank(cols * w + (cols - 1) * gap, 600, `<!doctype html><style>html,body{margin:0;background:transparent}body{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px}
    img{width:${w}px;display:block;border-radius:${Math.round(w * 0.05)}px}</style>${files.map(f => `<img src="${fileUrl(kit + f)}">`).join('')}`)
  await page.screenshot({ path: media + file, fullPage: true, omitBackground: true })
}
if (make('wall')) {
  await board('wall.png', 4, 400, 20, stills.map(id => `feed/${id}.png`))
  await board('wall-wide.png', 6, 360, 20, stills.map(id => `feed/${id}.png`))
  await board('wall-story.png', 6, 300, 20, stills.map(id => `story/${id}.png`))
}
if (make('languages')) await board('languages.png', 3, 520, 24, ['feed/A08.png', 'lang/de/feed/A08.png', 'lang/es/feed/A08.png'])

// What a study sheet shows, on two pictures of our own: AppKittie's page, and the ad drawn after looking at it.
if (make('study')) {
  const two = [
    [root + 'examples/appkittie/assets/cal-ai-revenue.png', 'AppKittie’s own page', 'Almost all of it is black. At a glance nothing is left, and the same goes for any ad it is dropped into.'],
    [kit + 'feed/A01.png', 'The ad drawn from that', 'Cronometer’s ad lifts one card of numbers off the phone. Here the cat pulls out the one figure people come for. It is still there at a glance.'],
  ]
  await blank(1440, 400, `<!doctype html><style>${FONT}
    html,body{margin:0;background:transparent}body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;font-family:Archivo,sans-serif;color:#07130e}
    figure{margin:0;padding:32px;border-radius:28px;background:#fff1d6;display:grid;grid-template-columns:320px minmax(0,1fr);gap:26px}
    .whole,.glance{overflow:hidden;border-radius:14px}.whole{height:400px}img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
    .glance{width:136px;height:170px;border-radius:8px}.glance img{filter:blur(4px)}small{display:block;margin:0 0 8px;font-size:17px;font-weight:600;color:#5d6b62}
    .side{display:flex;gap:16px}.colours div{display:flex;align-items:center;gap:8px;height:27px;font:500 14px Menlo,monospace;white-space:nowrap}.colours i{height:20px;max-width:34px;border-radius:4px;box-shadow:inset 0 0 0 1px #0002}
    h2{margin:22px 0 0;font:400 25px/1.1 Caprasimo;letter-spacing:-.02em}p{margin:10px 0 0;font-size:20px;line-height:1.32;font-weight:450}</style>
    ${two.map(([file, title, text]) => `<figure><div class="whole"><img src="${dataUri(file)}"></div><div><div class="side"><div><small>At a glance</small><div class="glance"><img src="${dataUri(file)}"></div></div><div><small>Colours</small><div class="colours"></div></div></div><h2>${title}</h2><p>${text}</p></div></figure>`).join('')}`)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(colours)
  await page.screenshot({ path: media + 'study.png', fullPage: true, omitBackground: true })
}

// Social preview (GitHub → Settings → Social preview): the name, the promise, and two columns of ads running off the edge.
if (make('social')) {
  const cols = [['A05', 'A12', 'A09'], ['A03', 'A01', 'A10']]
  await blank(1280, 640, `<!doctype html><style>${FONT}
    body{margin:0;width:1280px;height:640px;overflow:hidden;background:#0b2e24;font-family:Archivo,sans-serif;color:#fffdf6}
    .t{position:absolute;left:72px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center}
    h1{font:400 140px/.92 Caprasimo;letter-spacing:-.03em;margin:0}h1 em{font-style:normal;color:#ffc93c}
    p{font-size:33px;line-height:1.22;letter-spacing:-.015em;margin:34px 0 0;color:#cfe0d5;font-weight:500}
    .c{position:absolute;width:272px;display:grid;gap:18px}.c img{width:272px;border-radius:18px;display:block}
  </style><div class="t"><h1>Ad Gen<br><em>Skills</em></h1><p>Claude Code finds the ads that keep running in your market, and remakes them for your app.</p></div>
  ${cols.map((c, i) => `<div class="c" style="left:${676 + i * 290}px;top:${[-190, -76][i]}px">${c.map(id => `<img src="${fileUrl(`${kit}feed/${id}.png`)}">`).join('')}</div>`).join('')}`)
  await page.screenshot({ path: media + 'social-preview.png' })
}

// Apple Search Ads: apple.webp is an App Store search typed five times, each search bringing up the set made for it,
// with the set it follows named under it; apple-sets.png is each set in its search result, side by side.
if (make('apple')) {
  const apple = root + 'examples/cutai-apple-ads/'
  const sets = readdirSync(apple + 'specs').sort().map(f => JSON.parse(readFileSync(apple + 'specs/' + f, 'utf8')))
  const refs = Object.fromEntries(JSON.parse(readFileSync(apple + 'research/references.json', 'utf8')).map(r => [r.id, r]))
  const brandA = JSON.parse(readFileSync(apple + 'brand.json', 'utf8'))
  if (!existsSync(`${apple}kit/appstore/${sets[0].id}-1.png`)) throw new Error('render the Apple example first: cd examples/cutai-apple-ads && ad-gen render && ad-gen serp')
  const STEP = 2.8, FPS = 15
  await blank(1200, 1206, `<!doctype html><style>
    html,body{margin:0;background:transparent}
    main{position:relative;box-sizing:border-box;width:1200px;height:1206px;padding:36px 40px;border-radius:48px;background:#fff;overflow:hidden;font-family:-apple-system,'SF Pro Text',system-ui,sans-serif;color:#0b0b0f}
    .q{height:84px;display:flex;align-items:center;gap:16px;padding:0 28px;border-radius:24px;background:#eeeef0;font-size:38px;letter-spacing:-.01em}
    .q svg{width:36px;height:36px;stroke:#77777d;fill:none;stroke-width:2.4;stroke-linecap:round}.caret{width:4px;height:42px;border-radius:2px;background:#0a7cff;margin-left:-10px}
    .row{display:flex;align-items:center;gap:24px;margin-top:30px}.row img{width:116px;height:116px;border-radius:27px}
    .row div{flex:1}.row b{display:block;font-size:36px;font-weight:600;letter-spacing:-.015em}.row span{display:flex;align-items:center;gap:12px;margin-top:6px;font-size:27px;color:#6b6b72}
    .row i{font-style:normal;padding:2px 11px 4px;border-radius:9px;background:#d9e8ff;color:#0a6be0;font-weight:700;font-size:22px}
    .row .get{margin:0;padding:14px 42px;border-radius:999px;background:#eeeef0;color:#0a6be0;font-size:31px;font-weight:700}
    .shots{display:flex;justify-content:space-between;margin-top:30px}.slot{position:relative;width:360px;height:780px;overflow:hidden;border-radius:30px}
    .slot img{position:absolute;left:0;top:0;width:100%}
    .follows{position:relative;height:44px;margin-top:28px;font:500 31px/44px -apple-system,system-ui,sans-serif;letter-spacing:-.01em;color:#3a3a40}.follows p{position:absolute;inset:0;margin:0;white-space:nowrap;text-align:center}.follows b{font-weight:700;color:#0b0b0f}
  </style><main>
  <div class="q"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span id="term"></span><span class="caret" id="caret"></span></div>
  <div class="row"><img src="${fileUrl(apple + brandA.icon)}"><div><b>${brandA.appName ?? brandA.name}</b><span><i>Ad</i>${brandA.subtitle ?? ''}</span></div><span class="get">Get</span></div>
  <div class="shots">${[1, 2, 3].map(n => `<div class="slot">${sets.map(a => `<img src="${fileUrl(`${apple}kit/appstore/${a.id}-${n}.png`)}">`).join('')}</div>`).join('')}</div>
  <div class="follows">${sets.map(a => `<p>Built like ${refs[a.reference].app}’${refs[a.reference].app.endsWith('s') ? '' : 's'} set, which ran <b>${refs[a.reference].running_days} days</b></p>`).join('')}</div>
  </main><script>
    // a search types in, then the set made for it pushes the last one up, screen by screen; the loop starts on the
    // change from the last set to the first, so it repeats without a jump
    const TERMS = ${JSON.stringify(sets.map(a => a.search))}, STEP = ${STEP}
    const slots = [...document.querySelectorAll('.slot')].map(s => [...s.querySelectorAll('img')]), lines = [...document.querySelectorAll('.follows p')]
    const ease = x => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 4)
    window.frame = t => {
      t += STEP - 0.4 // the first frame is a finished result
      const i = Math.floor(t / STEP) % TERMS.length, before = (i + TERMS.length - 1) % TERMS.length, local = t - Math.floor(t / STEP) * STEP
      const typed = Math.min(TERMS[i].length, Math.max(0, Math.floor((local - 0.05) / 0.04)))
      document.getElementById('term').textContent = TERMS[i].slice(0, typed)
      document.getElementById('caret').style.opacity = typed < TERMS[i].length ? 1 : 0
      slots.forEach((imgs, n) => {
        const p = ease((local - 0.45 - n * 0.09) / 0.5)
        imgs.forEach((img, k) => { img.style.visibility = k === i || k === before ? 'visible' : 'hidden'; img.style.transform = 'translateY(' + (k === i ? (1 - p) * 790 : -p * 790) + 'px)' })
      })
      const q = ease((local - 0.5) / 0.35)
      lines.forEach((l, k) => (l.style.opacity = k === i ? q : k === before ? 1 - q : 0))
    }
  </script>`)
  await animate('apple.webp', Math.round(STEP * sets.length * FPS), FPS, 74)

  const serps = sets.map(a => `${apple}out/serp-${a.id}.png`).filter(existsSync)
  await blank(serps.length * 400 + (serps.length - 1) * 24, 400, `<!doctype html><style>html,body{margin:0;background:transparent}body{display:flex;gap:24px}
    img{width:400px;display:block;border-radius:26px}</style>${serps.map(f => `<img src="${fileUrl(f)}">`).join('')}`)
  await page.screenshot({ path: media + 'apple-sets.png', fullPage: true, omitBackground: true })
}
await browser.close()
for (const f of readdirSync(media)) console.log(`${(statSync(media + f).size / 1e6).toFixed(1)} MB  ${media + f}`)
