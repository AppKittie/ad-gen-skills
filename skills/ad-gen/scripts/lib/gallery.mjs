// kit/index.html, the page the user opens at the end: every ad with its video playing (an Apple set with its
// screens), the ad it follows, its copy and files, what the research found, a launch plan and a results sheet. Built
// from the specs, the references and handover.json, along with kit/copy.csv.
import { writeFileSync, readFileSync, existsSync, copyFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { extname } from 'node:path'
import { kit, project, brand, fileUrl, loadSpecs, headlineFor, references, refStill, isVideo, ensure, isApple, shotFiles } from './page.mjs'
import { mark } from './parts.mjs'

const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// a line broken after a hyphen stays one word: "Wahnsinns-<br>Datenbank"
const plain = s => String(s ?? '').replace(/-<br\s*\/?>/g, '-').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const csvCell = v => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
const seconds = file => {
  if (!file) return null
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', kit + file], { encoding: 'utf8' })
  return r.status === 0 ? +r.stdout.trim() : null
}
const clock = s => `0:${String(Math.round(s)).padStart(2, '0')}`
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const LAYOUT_NAMES = { lock: 'Lock screen', notes: 'Notes', reminders: 'Reminders', chat: 'AI chat', search: 'Search', messages: 'iMessage', mail: 'Mail', stocks: 'Watchlist', calculator: 'Calculator', widgets: 'Widget', settings: 'Settings', app: 'App screen', recording: 'Screen recording' }
const CTA = { LEARN_MORE: 'Learn more', GET_STARTED: 'Get started', SUBSCRIBE: 'Subscribe', SIGN_UP: 'Sign up', DOWNLOAD: 'Download', INSTALL_MOBILE_APP: 'Install now', SHOP_NOW: 'Shop now', TRY_IT: 'Try it' }

// An ad's files in one language (a translated headline's renders live in lang/<xx>/), keeping the ones that exist.
// shots: an Apple set's screens, in order.
const filesOf = (id, lang) => {
  const dir = lang === 'en' ? '' : `lang/${lang}/`
  const files = { feed: `${dir}feed/${id}.png`, story: `${dir}story/${id}.png`, feedVideo: `${dir}video/feed/${id}.mp4`, storyVideo: `${dir}video/story/${id}.mp4` }
  const shots = shotFiles(`${kit}${dir}appstore/`, id).map(f => `${dir}appstore/${f}`)
  return { ...Object.fromEntries(Object.entries(files).map(([k, f]) => [k, existsSync(kit + f) ? f : ''])), shots }
}

// Opens the page in the default browser. Where there is none (CI, a remote shell) the printed path is all there is.
const show = file => {
  const [cmd, args] = { darwin: ['open', [file]], win32: ['cmd', ['/c', 'start', '', file]] }[process.platform] ?? ['xdg-open', [file]]
  return spawnSync(cmd, args, { stdio: 'ignore' }).status === 0
}

export const gallery = ({ open = false } = {}) => {
  const ads = loadSpecs()
  ensure(kit)
  // handover.json: what the page tells the user besides the ads. { "found": ["…"], "todo": ["…"] }
  const handover = existsSync(project + 'handover.json') ? JSON.parse(readFileSync(project + 'handover.json', 'utf8')) : {}
  const found = handover.found ?? []
  const todo = handover.todo ?? []
  // Their text takes **bold**, `code` and [a link](https://…); an ad's id links to its card.
  const ids = ads.map(a => a.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const marks = new RegExp(`\\*\\*(.+?)\\*\\*|\`(.+?)\`|\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s)]+)\\)${ids.length ? `|\\b(${ids.join('|')})\\b` : ''}`, 'g')
  const rich = s => e(s).replace(marks, (_, bold, code, text, url, id) => (bold ? `<b>${bold}</b>` : code ? `<code>${code}</code>` : url ? `<a href="${url}">${text}</a>` : `<a href="#${id}">${id}</a>`))

  // every language each ad was rendered in, English first: its files and its headline
  const inLang = (a, l) => ({ ...filesOf(a.id, l), headline: plain(headlineFor(a, l === 'en' ? '' : l)) })
  const media = Object.fromEntries(ads.map(a => [a.id, Object.fromEntries(['en', ...Object.keys(a.translations ?? {})].map(l => [l, inLang(a, l)]).filter(([l, f]) => l === 'en' || f.feed || f.shots.length))]))
  const apple = ads.filter(isApple)
  const meta = ads.filter(a => !isApple(a))
  const secs = Object.fromEntries(ads.map(a => [a.id, seconds(media[a.id].en.storyVideo || media[a.id].en.feedVideo)]))
  const langs = [...new Set(ads.flatMap(a => Object.keys(a.translations ?? {})))]
  // what kind of ad each one is: the format its spec names, or its phone screen
  const kind = a => a.format ?? LAYOUT_NAMES[a.layout] ?? a.layout ?? ''
  // the ad each one follows. Its picture is copied next to the page, so the kit folder can be sent whole.
  const refs = Object.fromEntries(references().map(r => [r.id, r]))
  const follows = a => {
    const r = refs[a.reference]
    if (!r) return null
    // a video reference shows as a sheet of its frames
    const still = refStill(r)
    const local = still ? `refs/${r.id}${extname(still)}` : ''
    if (local) copyFileSync(still, ensure(kit + 'refs/') + `${r.id}${extname(still)}`)
    const media = isVideo(r.media) ? '' : r.media
    return { ...r, media, picture: local || media || '' }
  }
  const rows = ads.map(a => ({
    id: a.id, channel: isApple(a) ? 'apple' : 'meta', search: a.search ?? '', wave: a.wave ?? '', idea: a.idea ?? '', format: kind(a), follows: refs[a.reference] ? refs[a.reference].app + (refs[a.reference].running_days ? `, ${refs[a.reference].running_days} days` : '') : '', image_headline: plain(a.headline),
    primary_text: a.copy?.primary_text ?? '', headline: a.copy?.headline ?? '', description: a.copy?.description ?? '', cta: a.copy?.cta ?? '', url: a.copy?.url ?? '',
    feed_png: media[a.id].en.feed, story_png: media[a.id].en.story, feed_mp4: media[a.id].en.feedVideo, story_mp4: media[a.id].en.storyVideo, appstore_png: media[a.id].en.shots.join(' '),
    video_seconds: secs[a.id]?.toFixed(1) ?? '',
    ...Object.fromEntries(langs.map(l => [`headline_${l}`, plain(headlineFor(a, l))])),
  }))
  if (rows.length) writeFileSync(kit + 'copy.csv', [Object.keys(rows[0]).join(','), ...rows.map(r => Object.values(r).map(csvCell).join(','))].join('\n') + '\n')

  const made = Object.values(media).flatMap(m => Object.values(m))
  const rendered = [...new Set(Object.values(media).flatMap(m => Object.keys(m)))]
  const images = made.reduce((n, f) => n + !!f.feed + !!f.story + f.shots.length, 0)
  const videos = made.reduce((n, f) => n + !!f.feedVideo + !!f.storyVideo, 0)
  const folders = [...(meta.length ? ['feed/', 'story/'] : []), ...(apple.length ? ['appstore/'] : []), ...(videos ? ['video/'] : []), ...(rendered.length > 1 ? ['lang/'] : [])].map(f => `<b>${f}</b>`)
  const waves = [...new Set(ads.map(a => a.wave).filter(Boolean))].sort()
  // a kind is worth a filter only when several ads share it
  const kinds = [...new Set(ads.map(kind).filter(Boolean))].filter(k => ads.filter(a => kind(a) === k).length > 1)
  const card = a => {
    const c = a.copy ?? {}
    const m = media[a.id]
    const f = follows(a)
    const file = (kind, label) => `<a class="btn" download target="_blank" data-file="${kind}" href="${m.en[kind]}"${m.en[kind] ? '' : ' hidden'}>${label} ↓</a>`
    const set = isApple(a)
    const picture = set
      ? m.en.shots.slice(0, 3).map((s, i) => `<img loading="lazy" src="${s}" alt="${i ? '' : e(plain(a.headline))}">`).join('')
      : `<img loading="lazy" src="${m.en.feed}" alt="${e(plain(a.headline))}">`
    const files = set ? m.en.shots.map((s, i) => `<a class="btn" download target="_blank" data-file="shot${i}" href="${s}">Screen ${i + 1} ↓</a>`).join('') : `${file('feed', '4:5')}${file('story', '9:16')}${file('feedVideo', '4:5 video')}${file('storyVideo', '9:16 video')}`
    return `<article${set ? ' class="apple"' : ''} data-wave="${e(a.wave ?? '')}" data-format="${e(kind(a))}" id="${a.id}" data-lang="en" data-media="${e(JSON.stringify(m))}">
  <div class="mediawrap"><button class="media${set ? ' set' : ''}" aria-label="Open ${a.id} full size">${picture}<video muted playsinline preload="none" tabindex="-1"></video></button><button class="play"${
    secs[a.id] ? '' : ' hidden'
  } aria-label="Play ${a.id} with sound">▶ ${secs[a.id] ? clock(secs[a.id]) : ''}</button></div>
  <div class="meta">
    ${Object.keys(m).length > 1 ? `<div class="langs" role="group" aria-label="Headline language">${Object.keys(m).map(l => `<button data-l="${l}" aria-pressed="${l === 'en'}">${l.toUpperCase()}</button>`).join('')}</div>` : ''}
    <div class="tags"><span class="tag strong">${a.id}</span>${set ? '<span class="tag">Apple Search Ads</span>' : ''}${a.search ? `<span class="tag">Search “${e(a.search)}”</span>` : ''}${a.wave ? `<span class="tag">Wave ${e(a.wave)}</span>` : ''}${kind(a) ? `<span class="tag">${e(kind(a))}</span>` : ''}${a.audience ? `<span class="tag">${e(a.audience)}</span>` : ''}</div>
    <h3>${e(plain(a.headline))}</h3>
    ${a.idea ? `<p class="idea">${e(a.idea)}</p>` : ''}
    ${
      f
        ? `<div class="follows">${f.picture ? `<img loading="lazy" src="${e(f.picture)}" data-else="${e(f.media ?? '')}" alt="">` : ''}<p><b>Follows ${/^[aeiou]/i.test(f.app) ? 'an' : 'a'} ${e(f.app)} ${isApple(a) ? 'set' : 'ad'}${f.running_days ? ` that ${isApple(a) ? 'ran' : 'has run'} ${e(f.running_days)} days` : ''}</b>${f.structure ? `<span>${e(f.structure)}</span>` : ''}${f.teaches ? `<span><b>What it taught:</b> ${e(f.teaches)}</span>` : ''}${f.link ? `<a href="${e(f.link)}" target="_blank" rel="noopener">${isApple(a) ? 'See that app on AppKittie' : 'See that ad'} ↗</a>` : ''}</p></div>`
        : ''
    }
    ${c.primary_text ? `<div class="post"><p>${e(c.primary_text)}</p><div class="foot"><div><b>${e(c.headline)}</b><span>${e(c.description)}</span></div><span class="cta">${CTA[c.cta] ?? e(c.cta)}</span></div></div>` : ''}
    <div class="actions">${c.primary_text ? `<button data-copy="${e(c.primary_text)}">Copy text</button>` : ''}${c.url ? `<button data-copy="${e(c.url)}">Copy URL</button>` : ''}${files}</div>
    ${a.facts?.length || a.translations || c.url ? `<details><summary>Data, translations, link</summary>
      ${a.facts?.length ? `<ul class="facts">${a.facts.map(f => `<li>${e(f)}</li>`).join('')}</ul>` : ''}
      ${a.translations ? `<p class="muted">${Object.keys(a.translations).map(l => `<b>${l}</b> ${e(plain(headlineFor(a, l)))}`).join(' · ')}</p>` : ''}
      ${c.url ? `<code>${e(c.url)}</code>` : ''}</details>` : ''}
  </div>
</article>`
  }

  const breakEven = brand.breakEven ?? ''
  const sources = ['BRIEF.md', 'facts.csv'].filter(f => existsSync(`${project}research/${f}`)).map(f => `<code>research/${f}</code>`)
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(brand.name)} ads</title>${brand.iconUri ? `<link rel="icon" href="${brand.iconUri}">` : ''}
<style>
:root{--ink:#0b1220;--ink2:#4a5468;--brand:${brand.color};--wash:color-mix(in srgb,var(--brand) 9%,#fff);--line:#e3e7ef;--tint:#f4f6fa;--shadow:0 1px 2px rgba(11,18,32,.05),0 10px 26px -14px rgba(11,18,32,.25);--red:#d92d4a;--green:#1a7f4b}
*{box-sizing:border-box}[hidden]{display:none!important}html,body{background:#fff}body{margin:0;color:var(--ink);font:16px/1.5 -apple-system,system-ui,sans-serif;letter-spacing:-.011em}
html:has(dialog[open]){overflow:hidden}
main,nav{width:min(1240px,100% - 32px);margin:auto}
nav{display:flex;align-items:center;gap:18px;padding:20px 0;flex-wrap:wrap}nav strong{display:flex;align-items:center;gap:10px;font-size:20px;letter-spacing:-.03em;margin-right:auto}
nav .mark{display:inline-grid;place-items:center;overflow:hidden;color:#fff;background:var(--brand);font-weight:700}nav .mark img{width:100%;height:100%;object-fit:cover}
a{color:var(--brand);text-decoration:none}a:hover{text-decoration:underline}nav a{font-weight:560;font-size:15px}
header{padding:12px 0 0}h1{font-size:clamp(32px,4vw,50px);line-height:1.05;letter-spacing:-.04em;margin:0;font-weight:800}h1 em{font-style:normal;color:var(--brand)}
header p{font-size:18px;color:var(--ink2);max-width:860px;margin:12px 0 0}header .made{font-size:15px;margin-top:8px;max-width:none}.made b{color:var(--ink);font-weight:600}
h2{font-size:34px;letter-spacing:-.035em;margin:0 0 6px;font-weight:700}h3{font-size:20px;letter-spacing:-.025em;margin:10px 0 4px;line-height:1.2}
section{padding:36px 0;border-top:1px solid var(--line);scroll-margin-top:8px}#ads{border:0;padding-top:0}
.panel{background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);padding:22px;scroll-margin-top:16px}
.plan{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:18px}.plan .panel h3,.panel>h3{margin-top:0}.plan p{margin:6px 0;color:var(--ink2)}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:20px 0 18px}.filters{display:flex;flex-wrap:wrap;gap:8px}
.go{margin-left:auto;font-size:14px;font-weight:600;padding:9px 14px;border-radius:999px;background:var(--wash)}
button,.btn{font:560 14px/1 -apple-system,system-ui;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:9px 14px;cursor:pointer;display:inline-block}
button:hover,.btn:hover{border-color:var(--brand);text-decoration:none}button[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}
article{background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow);overflow:hidden;display:flex;flex-direction:column;scroll-margin-top:12px}
.mediawrap{position:relative}.media{all:unset;cursor:zoom-in;display:block;position:relative;width:100%;aspect-ratio:4/5;background:var(--tint)}.media:focus-visible{outline:3px solid var(--brand);outline-offset:-3px}
.media img,.media video{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}.media video{opacity:0;transition:opacity .18s}.playing .media video{opacity:1}
.media.set{box-sizing:border-box;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;aspect-ratio:auto;padding:14px}.media.set img{position:static;width:100%;height:auto;aspect-ratio:1290/2796;border-radius:10px;box-shadow:0 0 0 1px rgba(11,18,32,.08)}
.play{position:absolute;right:12px;bottom:12px;background:rgba(11,18,32,.78);border-color:transparent;color:#fff;backdrop-filter:blur(6px)}.play:hover{background:var(--brand);border-color:var(--brand)}
.meta{padding:16px 18px 18px;display:flex;flex-direction:column;gap:8px;flex:1}
.langs{display:flex;gap:4px}.langs button{padding:5px 9px;font-size:12px}
.tags{display:flex;gap:6px;flex-wrap:wrap}.tag{font-size:13px;padding:3px 9px;border-radius:999px;background:var(--tint);color:var(--ink2)}.tag.strong{background:var(--brand);color:#fff;font-weight:600}
.idea{margin:0;color:var(--ink2);font-size:15px}
.follows{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:start;padding:10px;border-radius:12px;background:var(--wash);font-size:14px}
.follows img{width:64px;height:80px;object-fit:cover;border-radius:7px;background:#fff;display:block}.follows p{margin:0}.follows b,.follows span,.follows a{display:block}.follows span{color:var(--ink2);margin:2px 0}.follows span b{display:inline;font-weight:600}.follows a{font-weight:560}
.post{border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:14px}.post p{margin:0;padding:10px 12px}
.foot{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--tint);padding:9px 12px}.foot b,.foot span{display:block}.foot span{color:var(--ink2);font-size:13px}
.cta{background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-weight:600;font-size:13px;white-space:nowrap;color:var(--ink)!important}
.actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
details{font-size:14px}summary{cursor:pointer;color:var(--brand);font-weight:560}.facts{padding-left:18px;margin:8px 0}.facts li{margin:4px 0}.muted{color:var(--ink2)}
code{font-size:.86em;background:var(--tint);padding:1px 4px;border-radius:5px;overflow-wrap:anywhere}details>code{display:block;font-size:12px;padding:8px 10px;border-radius:8px;margin-top:6px}
.found{list-style:none;counter-reset:n;padding:0;margin:18px 0 14px;display:grid;gap:10px;max-width:900px}
.found li{counter-increment:n;display:grid;grid-template-columns:30px 1fr;gap:14px;align-items:start;padding:15px 18px;border:1px solid var(--line);border-radius:14px}
.found li::before{content:counter(n);width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--wash);color:var(--brand);font-weight:700;font-size:14px}.found span{padding-top:3px}
.todo{list-style:none;padding:0;margin:10px 0 0;max-width:900px}.todo li+li{border-top:1px solid var(--line)}
.todo label{display:grid;grid-template-columns:22px 1fr;gap:12px;align-items:start;padding:11px 0;cursor:pointer}.todo input{width:18px;height:18px;margin:3px 0 0;accent-color:var(--brand)}
.todo input:checked+span{color:var(--ink2);text-decoration:line-through}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--ink2);font-weight:560}
.scroll{overflow-x:auto}.scroll table{min-width:880px}
input[type=number]{width:88px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit}
.v-scale{color:var(--green);font-weight:650}.v-kill{color:var(--red);font-weight:650}.v-leave{color:var(--brand);font-weight:650}.v-wait{color:var(--ink2)}
.viewer{--side:64px;--room:132px;--r:1.7778;border:0;padding:0;margin:0;background:none;color:#fff;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;overflow:hidden}
.viewer[open]{display:grid;grid-template:"prev stage next" auto "cap cap cap" auto/var(--side) minmax(0,1fr) var(--side);place-content:center stretch;place-items:center;row-gap:14px}.viewer::backdrop{background:rgba(11,18,32,.95)}
.viewer .stage{grid-area:stage}.viewer .cap{grid-area:cap}.viewer .prev{grid-area:prev}.viewer .next{grid-area:next}.viewer .x{position:absolute;top:14px;right:14px}
.viewer .stage img,.viewer .stage video{display:block;height:min(100vh - var(--room),(100vw - 2*var(--side))*var(--r));height:min(100dvh - var(--room),(100vw - 2*var(--side))*var(--r));aspect-ratio:1/var(--r);border-radius:14px;background:#000}
.viewer .cap{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;font-size:14px;padding:0 8px;text-align:center}.viewer .kinds{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
.viewer button,.viewer .btn{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.24);color:#fff}.viewer button:hover,.viewer .btn:hover{border-color:#fff}
.viewer button[aria-pressed=true]{background:#fff;border-color:#fff;color:var(--ink)}
.viewer .step,.viewer .x{width:44px;height:44px;padding:0;font-size:24px;line-height:1;display:grid;place-items:center}
@media (max-width:640px){.grid{grid-template-columns:1fr}h2{font-size:28px}nav strong{width:100%}.go{margin-left:0}.where{display:none}.viewer{--side:10px;--room:206px;padding:0 10px}.viewer[open]{grid-template:"prev next . x" 44px "stage stage stage stage" auto "cap cap cap cap" auto/44px 52px minmax(0,1fr) 44px;row-gap:10px}.viewer .x{position:static;grid-area:x}.viewer .kinds button{padding:8px 9px;font-size:13px}}
</style></head><body>
<nav><strong>${mark(32)}${e(brand.name)} ads</strong><a href="#ads">Ads</a>${found.length ? '<a href="#research">Research</a>' : ''}<a href="#plan">Launch plan</a><a href="#results">Results</a>${rows.length ? '<a href="copy.csv" download target="_blank">copy.csv ↓</a>' : ''}</nav>
<main>
<header><h1>${
    !meta.length ? (apple.length === 1 ? '1 Apple Search Ads set' : `${apple.length} Apple Search Ads sets, <em>one for each search</em>`) : ads.length === 1 ? '1 ad' : `${ads.length} ads, <em>each a different idea</em>`
  }</h1>
<p>${Object.keys(refs).length ? `${ads.length === 1 ? 'It follows' : 'Each one follows'} ${meta.length ? 'an ad' : 'a set'} that has kept running in this market, rebuilt with your own product, words and numbers. ` : ''}${
    meta.length ? `${meta.length === 1 ? 'The ad' : 'Each ad'} comes as ${videos ? 'a 4:5 image, a 9:16 image and a video. A video plays once when you reach it. Click an ad to watch it full size with sound.' : 'a 4:5 image for Feeds and a 9:16 image for Stories and Reels. Click an ad to see it full size.'}` : ''
  }${apple.length ? `${meta.length ? ' ' : ''}An Apple set is the App Store screenshots a search shows under your app (the first three), 1290x2796, for one custom product page. Click a set to see each screen full size.` : ''}</p>
<p class="made">${[count(images, 'image'), ...(videos ? [count(videos, 'video')] : []), ...(rendered.length > 1 ? [`${rendered.length} languages (${rendered.map(l => l.toUpperCase()).join(', ')})`] : [])].map(t => `<b>${t}</b>`).join(' · ')}. The files are next to this page, in ${folders.join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
</header>

<section id="ads">
<div class="bar">${
    ads.length > 1
      ? `<div class="filters" role="group" aria-label="Filter ads"><button aria-pressed="true" data-f="all">All ${ads.length}</button>${waves.map(w => `<button aria-pressed="false" data-f="wave:${e(w)}">Wave ${e(w)}</button>`).join('')}${kinds.map(k => `<button aria-pressed="false" data-f="format:${e(k)}">${e(k)}</button>`).join('')}</div>`
      : ''
  }${
    todo.length ? `<a class="go" href="#todo">${todo.length} ${todo.length === 1 ? 'thing' : 'things'} to check before you launch ↓</a>` : ''
  }</div>
<div class="grid">${ads.map(card).join('')}</div></section>
${
  found.length
    ? `
<section id="research"><h2>What the research found</h2><p class="muted">What already works in this market, and why these ads look the way they do.</p>
<ol class="found">${found.map(f => `<li><span>${rich(f)}</span></li>`).join('')}</ol>
${sources.length ? `<p class="muted">The detail is in the ads folder: ${sources.join(' and ')}</p>` : ''}</section>`
    : ''
}
<section id="plan"><h2>Launch plan</h2><p class="muted">${meta.length ? 'Ten rules from an operator who ran 589 Meta ads in 4 weeks, turned into steps.' : 'How the sets go live in App Store Connect and Apple Ads.'}</p>
${todo.length ? `<div class="panel" id="todo" style="margin-top:18px"><h3>Before you launch</h3><ul class="todo">${todo.map(t => `<li><label><input type="checkbox" data-todo="${e(t)}"><span>${rich(t)}</span></label></li>`).join('')}</ul></div>` : ''}
${
  apple.length
    ? `${meta.length ? '<h3 style="margin:26px 0 0">Apple Search Ads</h3>' : ''}<div class="plan">
<div class="panel"><h3>1 · A custom product page per set</h3><p>In App Store Connect, add a custom product page for each set, with its screens in this order. Apple reviews it like your main page, so every screen shows the real app.</p></div>
<div class="panel"><h3>2 · An ad group per search</h3><p>In Apple Ads, a Search Results campaign per country, with one ad group per set and that set's search terms as exact-match keywords.</p></div>
<div class="panel"><h3>3 · The ad</h3><p>In each ad group, add an ad that uses the set's custom product page. Searches outside these ad groups keep showing your default page.</p></div>
<div class="panel"><h3>4 · Seven days, then read it</h3><p>Give each ad group 7 days. Tap-through rate shows whether the screens get the tap; installs per tap and purchases in your own data decide what stays.</p></div>
</div>${meta.length ? '<h3 style="margin:26px 0 0">Meta</h3>' : ''}`
    : ''
}
${meta.length ? `<div class="plan">
<div class="panel"><h3>1 · Campaigns and ad sets</h3><p>One campaign per country. One ad set per ad: each ad is its own idea, not a variation. Never add a new ad to a running winner.</p></div>
<div class="panel"><h3>2 · Seven days</h3><p>Give each ad set 7 days at €50–100 a day. No verdict before day 7 and no budget change more often than every 12 hours.</p></div>
<div class="panel"><h3>3 · Count your own sales</h3><p>Meta missed 35% of purchases in the original test. Tag every ad's link with its id (utm_content) and count purchases in your own data.</p></div>
<div class="panel"><h3>4 · Scale or kill</h3><p>Ran out of budget yesterday and profitable: +40%. Profitable with budget left: leave it. Below break-even on day 7 and still below 3 days later: kill.</p></div>
<div class="panel"><h3>5 · Video</h3><p>A video is the same idea as its image, so it goes in the same ad: the 4:5 image in Feeds, the 9:16 video in Stories and Reels (placement asset customization), with the 9:16 image as the video's thumbnail.</p></div>
<div class="panel"><h3>6 · Winners</h3><p>A tired winner gets a new look for the same idea. A winner in one country goes to the next with only its words translated${langs.length ? ` (${langs.join(', ')} are ready)` : ''}.</p></div>
</div>` : ''}</section>

<section id="results"><h2>Results sheet</h2>
<p class="muted">Enter each ad set's numbers from Ads Manager and purchases from your own data. The verdict follows the scale-or-kill rule. Entries stay in this browser only; export to keep a copy.</p>
<div class="panel" style="margin-top:14px">
<p>Break-even cost per purchase <input type="number" id="be" min="0" step="1" value="${e(breakEven)}"> <span class="muted">What a customer is worth to you in the first month or two.</span></p>
<div class="scroll"><table><thead><tr><th>Ad</th><th>Days live</th><th>Daily budget</th><th>Spend</th><th>Purchases (yours)</th><th>Budget ran out yesterday</th><th>Cost per purchase</th><th>Verdict</th></tr></thead><tbody>
${ads.map(a => `<tr data-id="${a.id}"><td><b>${a.id}</b><br><span class="muted">${e(plain(a.headline))}</span></td><td><input type="number" min="0" data-k="days"></td><td><input type="number" min="0" data-k="budget"></td><td><input type="number" min="0" data-k="spend"></td><td><input type="number" min="0" data-k="buys"></td><td><input type="checkbox" data-k="out"></td><td class="cpa">—</td><td class="verdict v-wait">—</td></tr>`).join('')}
</tbody></table></div>
<p style="margin-top:14px"><button id="export">Export CSV ↓</button></p></div></section>
<p class="muted" style="padding:20px 0 40px">Made with <a href="https://github.com/AppKittie/ad-gen-skills">ad-gen</a>.</p>
</main>
<dialog class="viewer" id="viewer" aria-label="Ad viewer">
<button class="step prev" aria-label="Previous ad">‹</button><button class="step next" aria-label="Next ad">›</button><button class="x" aria-label="Close">×</button>
<div class="stage"><img alt=""><video controls playsinline></video></div>
<div class="cap"><b></b><span class="title"></span><span class="kinds" role="group" aria-label="Version"></span><a class="btn file" download target="_blank">Download ↓</a></div>
</dialog>
<script>
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const store = { get(k){ try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
// Opened from disk, a browser shows a file where it would save one, and the files are already here: say where.
if (location.protocol === 'file:') {
  $$('a[download]').forEach(a => { a.removeAttribute('download'); a.textContent = a.textContent.replace('Download ↓', 'Open the file ↗').replace('↓', '↗') })
  $('.made').insertAdjacentHTML('beforeend', ' <span class="where">Folder: <code></code></span>')
  $('.where code').textContent = decodeURIComponent(location.pathname).replace(/[/][^/]*$/, '').replace(/^[/]([A-Za-z]:)/, '$1')
}
// an Apple set's screens become versions shot0, shot1, … beside the images and videos
const files = card => { const f = JSON.parse(card.dataset.media)[card.dataset.lang]; (f.shots ?? []).forEach((s, i) => (f['shot' + i] = s)); return f }
// The picture of the ad a card follows sits next to the page; where it is missing, AppKittie's copy is shown.
$$('img[data-else]').forEach(i => {
  const other = () => { if (i.dataset.else && i.getAttribute('src') !== i.dataset.else) i.src = i.dataset.else }
  if (i.complete && !i.naturalWidth) other(); else i.addEventListener('error', other, { once: true })
})

// A card plays its 4:5 video, muted, once when it scrolls into view and again on hover. The video ends on the image.
const play = card => {
  const f = files(card), v = $('video', card)
  if (calm || !f.feedVideo) return
  if (v.getAttribute('src') !== f.feedVideo) v.src = f.feedVideo
  v.currentTime = 0
  v.play().then(() => card.classList.add('playing')).catch(() => {})
}
// At rest a card lets go of its video, so a page of a hundred ads never holds a hundred players.
const rest = card => { const v = $('video', card); card.classList.remove('playing'); v.pause(); v.removeAttribute('src'); v.load() }
const reached = new IntersectionObserver(seen => {
  let n = 0
  seen.forEach(s => { if (s.isIntersecting) { reached.unobserve(s.target); setTimeout(play, n++ * 250, s.target.closest('article')) } })
}, { threshold: 0.5 })
$$('article').forEach(card => {
  const wrap = $('.mediawrap', card)
  reached.observe(wrap)
  wrap.addEventListener('mouseenter', () => play(card))
  wrap.addEventListener('mouseleave', () => rest(card))
  $('video', card).addEventListener('ended', () => rest(card))
  $('.media', card).addEventListener('click', () => view(card))
  $('.play', card).addEventListener('click', () => view(card, 'storyVideo'))
})

// The viewer shows one ad full size, in every version that was rendered, and steps through the ads on screen.
const viewer = $('#viewer'), big = $('img', viewer), film = $('video', viewer)
const KINDS = [['storyVideo', '9:16 video'], ['feedVideo', '4:5 video'], ['story', '9:16 image'], ['feed', '4:5 image'], ...Array.from({ length: 10 }, (_, i) => ['shot' + i, 'Screen ' + (i + 1)])]
let shown = null, kind = 'storyVideo'
const view = (card, want = kind) => {
  const f = files(card), have = KINDS.filter(([k]) => f[k])
  if (!have.length) return
  if (shown) rest(shown)
  rest(card)
  shown = card
  kind = (have.find(([k]) => k === want) ?? have[0])[0]
  const video = kind.endsWith('Video'), tall = kind.startsWith('story')
  viewer.style.setProperty('--r', kind.startsWith('shot') ? 2796 / 1290 : tall ? 16 / 9 : 1.25)
  film.pause()
  big.hidden = video
  film.hidden = !video
  if (video) { film.poster = tall ? f.story : f.feed; film.src = f[kind] } else { film.removeAttribute('src'); big.src = f[kind]; big.alt = $('h3', card).textContent }
  $('.cap b', viewer).textContent = card.id
  $('.title', viewer).textContent = $('h3', card).textContent
  const kinds = $('.kinds', viewer), focused = kinds.contains(document.activeElement)
  kinds.innerHTML = have.map(([k, label]) => '<button data-kind="' + k + '" aria-pressed="' + (k === kind) + '">' + label + '</button>').join('')
  if (focused) $('[aria-pressed=true]', kinds).focus()
  $('.file', viewer).href = f[kind]
  if (!viewer.open) viewer.showModal()
  if (video) film.play().catch(() => {})
}
const step = by => { const cards = $$('article:not([hidden])'); view(cards[(cards.indexOf(shown) + by + cards.length) % cards.length]) }
$('.x', viewer).addEventListener('click', () => viewer.close())
$('.prev', viewer).addEventListener('click', () => step(-1))
$('.next', viewer).addEventListener('click', () => step(1))
$('.kinds', viewer).addEventListener('click', ev => { const b = ev.target.closest('[data-kind]'); if (b) view(shown, b.dataset.kind) })
viewer.addEventListener('click', ev => { if (ev.target === viewer) viewer.close() })
document.addEventListener('keydown', ev => { const by = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (by && viewer.open) { ev.preventDefault(); step(by) } })
viewer.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load() })

$$('[data-f]').forEach(b => b.addEventListener('click', () => {
  $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b))
  const at = b.dataset.f.indexOf(':'), k = b.dataset.f.slice(0, at), v = b.dataset.f.slice(at + 1)
  $$('article').forEach(a => { a.hidden = at > 0 && a.dataset[k] !== v })
}))
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => b.textContent = t, 1200) } catch {}
}))
// A language chip swaps the card's image, headline, video and files for that language's renders.
$$('.langs [data-l]').forEach(b => b.addEventListener('click', () => {
  const card = b.closest('article')
  rest(card)
  card.dataset.lang = b.dataset.l
  const f = files(card)
  $$('.langs [data-l]', card).forEach(x => x.setAttribute('aria-pressed', x === b))
  if (f.shots.length) $$('.media img', card).forEach((img, i) => (img.src = f.shots[i] ?? '')); else $('.media img', card).src = f.feed
  $('h3', card).textContent = f.headline
  $('.play', card).hidden = !(f.storyVideo || f.feedVideo)
  $$('[data-file]', card).forEach(a => { a.hidden = !f[a.dataset.file]; a.href = f[a.dataset.file] })
  play(card)
}))

const key = 'ad-gen-' + location.pathname
const be = $('#be'), saved = store.get(key) ?? {}
if (saved.be) be.value = saved.be
const rows = $$('tr[data-id]'), ticks = $$('[data-todo]')
const verdict = r => {
  const v = k => { const i = r.querySelector('[data-k=' + k + ']'); return i.type === 'checkbox' ? i.checked : (i.value === '' ? null : Number(i.value)) }
  const days = v('days'), spend = v('spend'), buys = v('buys'), budget = v('budget'), out = v('out'), max = Number(be.value) || 0
  const cpa = spend != null && buys ? spend / buys : null
  r.querySelector('.cpa').textContent = cpa != null ? cpa.toFixed(2) : (spend ? 'no purchase' : '—')
  const cell = r.querySelector('.verdict')
  let text = '—', cls = 'v-wait'
  if (days != null && spend != null) {
    const profitable = cpa != null && max > 0 && cpa <= max
    if (!max) text = 'Set break-even first'
    else if (days < 7) text = 'Wait, day ' + days + ' of 7'
    else if (profitable && out) { text = 'Scale +40%' + (budget ? ' → ' + Math.round(budget * 1.4) + ' a day' : ''); cls = 'v-scale' }
    else if (profitable) { text = 'Leave it'; cls = 'v-leave' }
    else if (days >= 10) { text = 'Kill'; cls = 'v-kill' }
    else text = 'Below break-even, decide on day 10'
  }
  cell.textContent = text; cell.className = 'verdict ' + cls
}
rows.forEach(r => { const s = saved[r.dataset.id] ?? {}; r.querySelectorAll('[data-k]').forEach(i => { const k = i.dataset.k; if (s[k] != null) { if (i.type === 'checkbox') i.checked = s[k]; else i.value = s[k] } }); verdict(r) })
ticks.forEach(t => { t.checked = (saved.done ?? []).includes(t.dataset.todo) })
const save = () => { const o = { be: be.value, done: ticks.filter(t => t.checked).map(t => t.dataset.todo) }; rows.forEach(r => { o[r.dataset.id] = Object.fromEntries([...r.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.type === 'checkbox' ? i.checked : i.value])) }); store.set(key, o) }
document.addEventListener('input', ev => { if (ev.target.closest('#results')) rows.forEach(verdict); if (ev.target.closest('#results, #todo')) save() })
$('#export').addEventListener('click', () => {
  const lines = [['ad','days','daily_budget','spend','purchases','budget_ran_out','cost_per_purchase','verdict'].join(',')]
  rows.forEach(r => { const g = k => { const i = r.querySelector('[data-k=' + k + ']'); return i.type === 'checkbox' ? i.checked : i.value }
    lines.push([r.dataset.id, g('days'), g('budget'), g('spend'), g('buys'), g('out'), r.querySelector('.cpa').textContent, '"' + r.querySelector('.verdict').textContent + '"'].join(',')) })
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\\n')], { type: 'text/csv' })); a.download = 'ad-results.csv'; a.click()
})
</script></body></html>`
  writeFileSync(kit + 'index.html', html)
  console.log(`${kit}index.html${rows.length ? ' and copy.csv' : ''} for ${ads.length} ad${ads.length === 1 ? '' : 's'}`)
  if (open) console.log(show(kit + 'index.html') ? 'Opened it in your browser.' : `No browser to open here: open ${fileUrl(kit + 'index.html')} yourself.`)
  return 0
}
