#!/usr/bin/env node
// ad-gen: ads built like the ones that keep running in a market, as images and videos. Run it from your ads folder.
const HELP = `ad-gen: ads built like the ones that keep running in your market, as images and videos.
Run from your ads folder:  node <skill>/scripts/ad-gen.mjs <command>

  doctor [--install]                 check Node, Playwright, a browser and ffmpeg; installs what it safely can
  new [dir] [--example]              start an ads folder (default ./ads); --example copies a finished example
  shot <url> <file> [--desk] [--scroll 300] [--width 1440] [--hide ".cookie-banner"]
                                     a screenshot of a web page as a phone (or a desktop) shows it
  record <url> <file.mp4> [--desk] [--steps "scroll 900 2; click \"text=Pricing\"; wait 1"] [--width] [--hide]
                                     a smooth screen recording of a live web page, to play in a video ad
  refs                               out/refs-1.png, …: every ad saved in research/ads/, large, at a glance and with its
                                     colours, to study; out/own-1.png, …: your own pictures in assets/, the same way
  render [ids] [--size feed|story] [--lang xx]       stills: kit/feed/<id>.png (1080x1350), kit/story/<id>.png (1080x1920);
                                     an Apple set: kit/appstore/<id>-1.png, -2.png, … (1290x2796, one per screen)
  compare [ids]                      out/compare.png (compare-<ids>.png for some): each ad beside the ad it follows,
                                     and both at a glance
  serp [ids] [--lang xx]             out/serp-<id>.png: each Apple set as an App Store search shows it, at phone size
  video [ids] [--size s] [--lang xx] [--jobs 4] [--mute]   MP4s: kit/video/<size>/<id>.mp4 (30 fps, H.264, AAC)
  strip <ids> [--size s] [--every 0.5]            frame sheets in out/strip-<id>-<size>.png, to review motion
  still <id> <seconds> [--size feed]              one full-size frame in out/ (9:16 unless --size feed)
  sheet [feed|story] [--lang xx]                  a contact sheet of the stills in out/
  scenes                             out/scenes.png: the scenes and wallpapers of the cartoon phone style
  gallery [--open]                   kit/index.html, the page to look at: every ad playing its video beside the ad it
                                     follows, copy, files, findings, launch plan, results sheet (+ kit/copy.csv)
  all [--jobs 4] [--open]            render + video + every language in the specs' translations, then the gallery
`
const [cmd, ...rest] = process.argv.slice(2)
if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
  console.log(HELP)
  process.exit(0)
}

const { parseArgs } = await import('./lib/page.mjs')
const { args, flag } = parseArgs(rest)
const size = flag('--size')
const lang = flag('--lang')
const jobs = +(flag('--jobs') ?? 1)
const open = !!flag('--open', false)
const ids = () => args.filter(a => !a.startsWith('--'))
if (size && !['feed', 'story', 'appstore'].includes(size)) throw new Error('--size is feed, story or appstore')

let code = 0
switch (cmd) {
  case 'doctor': {
    const { doctor } = await import('./lib/setup.mjs')
    code = await doctor({ install: !!flag('--install', false) })
    break
  }
  case 'new': {
    const { scaffold } = await import('./lib/setup.mjs')
    const example = !!flag('--example', false)
    code = scaffold(ids()[0] ?? 'ads', { example })
    break
  }
  case 'scenes': {
    const { scenes } = await import('./lib/stills.mjs')
    console.log(await scenes())
    break
  }
  case 'shot': {
    const { shot } = await import('./lib/stills.mjs')
    const scroll = +(flag('--scroll') ?? 0)
    const desk = !!flag('--desk', false)
    const width = flag('--width')
    const hide = flag('--hide')
    const [url, file] = ids()
    if (!url || !file) throw new Error('shot needs a link and a file, e.g. ad-gen shot https://yoursite.com assets/home.png')
    console.log(await shot(url, file, { desk, scroll, width: width && +width, hide }))
    break
  }
  case 'record': {
    const { record } = await import('./lib/video.mjs')
    const desk = !!flag('--desk', false)
    const steps = flag('--steps') ?? 'wait 1; scroll 900 2.5; wait 1'
    const width = flag('--width')
    const hide = flag('--hide')
    const [url, file] = ids()
    if (!url || !file?.endsWith('.mp4')) throw new Error('record needs a link and an .mp4 file, e.g. ad-gen record https://yoursite.com assets/demo.mp4')
    console.log(await record(url, file, { desk, steps, width: width && +width, hide }))
    break
  }
  case 'refs': {
    const { refs } = await import('./lib/stills.mjs')
    console.log(await refs())
    break
  }
  case 'serp': {
    const { serp } = await import('./lib/stills.mjs')
    console.log(await serp(ids(), { lang }))
    break
  }
  case 'compare': {
    const { compare } = await import('./lib/stills.mjs')
    console.log(await compare(ids()))
    break
  }
  case 'render': {
    const { stills } = await import('./lib/stills.mjs')
    code = await stills(ids(), { size, lang })
    break
  }
  case 'video': {
    const { videos } = await import('./lib/video.mjs')
    code = await videos(ids(), { size, lang, jobs, mute: !!flag('--mute', false) })
    break
  }
  case 'strip': {
    const { videos } = await import('./lib/video.mjs')
    const every = +(flag('--every') ?? 0.5)
    if (!ids().length) throw new Error('strip needs ad ids, e.g. ad-gen strip A01')
    code = await videos(ids(), { size, lang, jobs: Math.max(jobs, 2), mode: { strip: every } })
    break
  }
  case 'still': {
    const { videos } = await import('./lib/video.mjs')
    const [id, t] = ids()
    if (!id || t === undefined) throw new Error('still needs an id and a time, e.g. ad-gen still A01 2.4')
    code = await videos([id], { size: size ?? 'story', lang, mode: { still: t } })
    break
  }
  case 'sheet': {
    const { sheet } = await import('./lib/stills.mjs')
    console.log(await sheet(ids()[0] ?? 'feed', { lang }))
    break
  }
  case 'gallery': {
    const { gallery } = await import('./lib/gallery.mjs')
    code = gallery({ open })
    break
  }
  case 'all': {
    const { stills } = await import('./lib/stills.mjs')
    const { videos } = await import('./lib/video.mjs')
    const { gallery } = await import('./lib/gallery.mjs')
    const { loadSpecs } = await import('./lib/page.mjs')
    code += await stills([])
    code += await videos([], { jobs })
    for (const l of [...new Set(loadSpecs().flatMap(a => Object.keys(a.translations ?? {})))]) {
      code += await stills([], { lang: l })
      code += await videos([], { lang: l, jobs })
    }
    code += gallery({ open })
    break
  }
  default:
    console.error(`unknown command "${cmd}"\n\n${HELP}`)
    code = 1
}
process.exitCode = code ? 1 : 0
