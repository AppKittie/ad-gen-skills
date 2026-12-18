#!/usr/bin/env node
// ad-gen: scroll-stopping phone-screen ads, as images and videos. Run it from your ads folder.
const HELP = `ad-gen: scroll-stopping phone-screen ads, as images and videos.
Run from your ads folder:  node <skill>/scripts/ad-gen.mjs <command>

  doctor [--install]                 check Node, Playwright, a browser and ffmpeg; installs what it safely can
  new [dir] [--example]              start an ads folder (default ./ads); --example copies a finished example
  scenes                             out/scenes.png: every scene and wallpaper you can use, by name
  render [ids] [--size feed|story] [--lang xx]       stills: kit/feed/<id>.png (1080x1350), kit/story/<id>.png (1080x1920)
  video [ids] [--size s] [--lang xx] [--jobs 4] [--mute]   MP4s: kit/video/<size>/<id>.mp4 (30 fps, H.264, AAC)
  strip <ids> [--size s] [--every 0.5]            frame sheets in out/strip-<id>-<size>.png, to review motion
  still <id> <seconds> [--size story]             one full-size frame in out/
  sheet [feed|story] [--lang xx]                  a contact sheet of the stills in out/
  gallery [--open]                   kit/index.html, the page to look at: every ad playing its video, copy, files,
                                     research findings, launch plan, results sheet (+ kit/copy.csv); --open shows it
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
if (size && !['feed', 'story'].includes(size)) throw new Error('--size is feed or story')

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
