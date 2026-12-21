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
  // ads/A01.html: the smallest ad that shows how one is written (references/specs.md has the rest)
  ad: `<style>
  .ad { background: var(--brand); color: #fff }
  .col { height: 100%; display: flex; flex-direction: column; justify-content: center; gap: 36px; padding: calc(80px + var(--safe-top)) 80px calc(80px + var(--safe-bottom)) }
  h1 { font-size: 112px; line-height: 1; letter-spacing: -0.045em; font-weight: 800; text-wrap: balance }
  .sub { font-size: 44px; line-height: 1.25; opacity: .86; max-width: 800px }
  .go { align-self: flex-start; padding: 24px 48px; border-radius: 999px; background: #fff; color: var(--brand); font-size: 38px; font-weight: 700 }
</style>
<div class="col">
  <ad-mark w="96">
  <h1 data-in data-t="headline" data-fit="3">Replace this with one idea</h1>
  <p class="sub" data-in data-t="sub">One line of proof, with a real number.</p>
  <div class="go" data-in data-t="cta">See how it works</div>
</div>
`,
  spec: {
    id: 'A01',
    format: 'Statement on the brand colour',
    reference: '',
    headline: 'Replace this with one idea',
    idea: '',
    copy: { primary_text: '', headline: '', description: '', cta: 'LEARN_MORE', url: '' },
  },
  // what the gallery page tells the user besides the ads
  handover: { found: [], todo: [] },
}

export const scaffold = (dir = 'ads', { example = false } = {}) => {
  const root = dir.endsWith('/') ? dir : dir + '/'
  if (existsSync(root) && readdirSync(root).length) throw new Error(`${root} already exists and is not empty`)
  for (const d of ['specs', 'ads', 'assets', 'research']) mkdirSync(root + d, { recursive: true })
  if (example) cpSync(skill + 'assets/example/', root, { recursive: true })
  else {
    writeFileSync(root + 'brand.json', JSON.stringify(STARTER.brand, null, 2) + '\n')
    writeFileSync(root + 'ads/A01.html', STARTER.ad)
    writeFileSync(root + 'specs/A01.json', JSON.stringify(STARTER.spec, null, 2) + '\n')
    writeFileSync(root + 'research/references.json', '[]\n')
    writeFileSync(root + 'handover.json', JSON.stringify(STARTER.handover, null, 2) + '\n')
  }
  // other advertisers' ads a run downloads are for looking at, never for committing
  writeFileSync(root + '.gitignore', 'research/ads/\nkit/refs/\nout/\n')
  console.log(`Made ${root}. Next: cd "${root}" && node "${scripts}ad-gen.mjs" render`)
  return 0
}

