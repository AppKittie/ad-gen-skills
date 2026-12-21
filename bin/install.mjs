#!/usr/bin/env node
// npx appkittie-ad-gen: puts the ad-gen skill where coding agents read skills, gets its engine ready and connects the
// AppKittie MCP to Claude Code.
//
// The skill is copied to ~/.agents/skills/ad-gen, which Codex, Cursor, Gemini CLI, GitHub Copilot, OpenCode and
// Windsurf read, and linked from ~/.claude/skills/ad-gen, which Claude Code reads (the layout `npx skills` uses too).
// Running it again updates the skill and keeps the engine's installed packages.
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HELP = `npx appkittie-ad-gen [--project] [--no-mcp]

  Installs the ad-gen skill: ads built like the ones that keep running in your market (Meta, TikTok, Apple Search
  Ads), from AppKittie data.

  (no flags)   for you: ~/.agents/skills/ad-gen, linked from ~/.claude/skills/ad-gen
  --project    for this folder only: ./.agents/skills/ad-gen and ./.claude/skills/ad-gen
  --no-mcp     don't add the AppKittie MCP to Claude Code
`
const MCP = 'https://mcp.appkittie.com/mcp'
const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP)
  process.exit(0)
}
const unknown = args.filter(a => !['--project', '--no-mcp'].includes(a))
if (unknown.length) {
  console.error(`unknown option ${unknown.join(', ')}\n\n${HELP}`)
  process.exit(1)
}
const project = args.includes('--project')
const base = project ? process.cwd() : homedir()
const source = fileURLToPath(new URL('../skills/ad-gen/', import.meta.url))
const skill = join(base, '.agents/skills/ad-gen')
const claudeSkill = join(base, '.claude/skills/ad-gen')
const say = s => console.log(s.replace(homedir(), '~'))

// 1. The skill. An update replaces every file but keeps scripts/node_modules, so the engine isn't installed twice.
if (existsSync(skill)) {
  for (const entry of readdirSync(skill)) {
    if (entry !== 'scripts') rmSync(join(skill, entry), { recursive: true, force: true })
  }
  if (existsSync(join(skill, 'scripts'))) {
    for (const entry of readdirSync(join(skill, 'scripts'))) {
      if (entry !== 'node_modules') rmSync(join(skill, 'scripts', entry), { recursive: true, force: true })
    }
  }
}
mkdirSync(skill, { recursive: true })
// (only inside the skill: npx itself runs this from a node_modules folder)
cpSync(source, skill, { recursive: true, filter: p => !p.slice(source.length).includes('node_modules') })
say(`✓ ad-gen skill in ${skill}`)

// 2. Claude Code reads only .claude/skills: a link to the same folder (relative, so a project can commit it), or a
// copy where links aren't allowed.
const linked = () => {
  try {
    return resolve(dirname(claudeSkill), readlinkSync(claudeSkill)) === skill
  } catch {
    return false
  }
}
if (!linked()) {
  if (existsSync(claudeSkill) || isLink(claudeSkill)) rmSync(claudeSkill, { recursive: true, force: true })
  mkdirSync(dirname(claudeSkill), { recursive: true })
  try {
    if (process.platform === 'win32') symlinkSync(skill, claudeSkill, 'junction')
    else symlinkSync(relative(dirname(claudeSkill), skill), claudeSkill)
  } catch {
    cpSync(skill, claudeSkill, { recursive: true })
  }
}
say(`✓ Claude Code: ${claudeSkill}`)
function isLink(p) {
  try {
    return lstatSync(p).isSymbolicLink()
  } catch {
    return false
  }
}

// The plugin and a copied skill would both show up in Claude Code: one of them is enough.
const plugins = join(homedir(), '.claude/plugins/installed_plugins.json')
if (existsSync(plugins) && readFileSync(plugins, 'utf8').includes('ad-gen@ad-gen-skills')) {
  console.log('! The ad-gen plugin is installed too. Keep one: /plugin uninstall ad-gen@ad-gen-skills in Claude Code')
}

// 3. The engine: playwright-core into the skill, and a check for a browser and ffmpeg.
console.log('\nChecking the engine (Node, Playwright, a browser, ffmpeg)…')
spawnSync(process.execPath, [join(skill, 'scripts/ad-gen.mjs'), 'doctor'], { stdio: 'inherit' })

// 4. The AppKittie MCP, where the market data comes from.
console.log('')
const claude = spawnSync('claude', ['--version'], { encoding: 'utf8' }).status === 0
if (args.includes('--no-mcp')) {
  console.log(`MCP left alone. AppKittie's is ${MCP}`)
} else if (!claude) {
  console.log(`Add the AppKittie MCP to your agent: ${MCP} (HTTP). Sign in when it asks, or send the header
  "Authorization: Bearer <key>" with a key from https://www.appkittie.com/settings/api-keys`)
} else if (spawnSync('claude', ['mcp', 'get', 'appkittie'], { encoding: 'utf8' }).status === 0) {
  console.log('✓ The AppKittie MCP is already in Claude Code')
} else {
  const scope = project ? 'project' : 'user'
  const added = spawnSync('claude', ['mcp', 'add', '--transport', 'http', '--scope', scope, 'appkittie', MCP], { encoding: 'utf8' })
  console.log(added.status === 0 ? `✓ Added the AppKittie MCP to Claude Code (${scope})` : `Could not add the MCP: claude mcp add --transport http --scope ${scope} appkittie ${MCP}`)
  if (added.status === 0) console.log('  Sign in once: open Claude Code, run /mcp, pick appkittie.')
}

console.log(`
Ready. Ask your agent:
  Make ads for https://apps.apple.com/app/id<your app>
  Make Apple Search Ads for <your app>`)
