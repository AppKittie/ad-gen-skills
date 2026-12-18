// doctor: checks (and fixes what it safely can) everything ad-gen needs. new: starts an ads folder.
import { existsSync, mkdirSync, writeFileSync, cpSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { skill, launch } from './page.mjs'

const scripts = skill + 'scripts/'
const has = cmd => spawnSync(cmd, ['-version'], { encoding: 'utf8' }).status === 0
const playwright = () => {
  for (const base of [scripts + 'package.json', process.cwd() + '/package.json']) {
    try {
      return createRequire(base).resolve('playwright-core')
    } catch {}
  }
  return null
}

export const doctor = async ({ install = false } = {}) => {
  const rows = []
  const row = (ok, what, fix = '') => rows.push(`${ok ? '✓' : '✗'} ${what}${fix ? `\n    → ${fix}` : ''}`)

  const major = +process.versions.node.split('.')[0]
  row(major >= 18, `Node ${process.versions.node}`, major >= 18 ? '' : 'install Node 18 or newer (https://nodejs.org)')

  if (!playwright()) {
    console.log('Installing playwright-core into the skill (one time, ~10 MB)…')
    spawnSync('npm', ['install', '--prefix', scripts, '--no-fund', '--no-audit', '--loglevel=error'], { stdio: 'inherit' })
  }
  row(!!playwright(), 'playwright-core', playwright() ? '' : `npm install --prefix "${scripts}"`)

  let browser = false
  if (playwright()) {
    try {
      await (await launch()).close()
      browser = true
    } catch {
      if (install) {
        console.log('Downloading Chromium for Playwright (~150 MB)…')
        spawnSync(process.execPath, [playwright().replace(/index\.js$/, 'cli.js'), 'install', 'chromium'], { stdio: 'inherit' })
        try {
          await (await launch()).close()
          browser = true
        } catch {}
      }
    }
  }
  row(browser, 'a browser to draw with (Playwright Chromium or Google Chrome)', browser ? '' : 'install Google Chrome, or run `ad-gen doctor --install` to download Chromium')

  const ff = has('ffmpeg')
  const how = { darwin: 'brew install ffmpeg', linux: 'sudo apt install ffmpeg', win32: 'winget install ffmpeg' }[process.platform] ?? 'install ffmpeg'
  row(ff, 'ffmpeg (videos and screen recordings)', ff ? '' : how)

  const mac = process.platform === 'darwin'
  row(mac, mac ? 'SF Pro, the iPhone font (macOS)' : 'SF Pro is only on macOS', mac ? '' : 'the screens fall back to Inter or your system font; install Inter for the closest look')

  console.log(rows.join('\n'))
  const ready = major >= 18 && !!playwright() && browser
  console.log(ready ? `\nReady${ff ? '' : ' for stills (videos need ffmpeg)'}.` : '\nNot ready yet: fix the ✗ lines above.')
  return ready ? 0 : 1
}

const STARTER = {
  brand: { name: 'Your app', domain: 'yourapp.com', color: '#2554e8', iconShape: 'app' },
  spec: {
    id: 'A01',
    layout: 'lock',
    scene: 'night-desk',
    theme: 'dark',
    headline: 'Replace this with <em>one idea</em>',
    hand: { skin: '#f1b38b', shade: '#d68e66', sleeve: '#2554e8' },
    screen: {
      wallpaper: 'wall-city-night',
      date: 'Thursday 17 December',
      time: '21:47',
      notifications: [{ title: 'Your app', text: 'A notification that shows the product <b>doing its job</b>, with a real number.', when: 'now' }],
    },
    copy: { primary_text: '', headline: '', description: '', cta: 'LEARN_MORE', url: '' },
  },
  // what the gallery page tells the user besides the ads
  handover: { found: [], todo: [] },
}

export const scaffold = (dir = 'ads', { example = false } = {}) => {
  const root = dir.endsWith('/') ? dir : dir + '/'
  if (existsSync(root) && readdirSync(root).length) throw new Error(`${root} already exists and is not empty`)
  for (const d of ['specs', 'scenes', 'motion', 'assets', 'research']) mkdirSync(root + d, { recursive: true })
  if (example) cpSync(skill + 'assets/example/', root, { recursive: true })
  else {
    writeFileSync(root + 'brand.json', JSON.stringify(STARTER.brand, null, 2) + '\n')
    writeFileSync(root + 'specs/A01.json', JSON.stringify(STARTER.spec, null, 2) + '\n')
    writeFileSync(root + 'handover.json', JSON.stringify(STARTER.handover, null, 2) + '\n')
  }
  console.log(`Made ${root}. Next: cd "${root}" && node "${scripts}ad-gen.mjs" render`)
  return 0
}

