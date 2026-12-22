# Contributing

Tags, phone screens, motion beats and fixes are all welcome. Open an issue first for anything big.

## Layout of the repo

```
skills/ad-gen/SKILL.md              the skill: what Claude reads first
skills/ad-gen/references/           loaded on demand: playbook, research, study, remakes, specs, scenes, motion, launch,
                                    apple-ads (Apple Search Ads sets)
skills/ad-gen/scripts/ad-gen.mjs    the CLI
skills/ad-gen/scripts/lib/          page.mjs (the ad page and its tags), layouts.mjs (phone screens), parts.mjs (phone, hand),
                                    kit.css, motion-runtime.js (beats, in the page), choreo.mjs (default motion),
                                    sound.mjs (synthesised UI sounds), video.mjs, stills.mjs, setup.mjs,
                                    gallery.mjs (kit/index.html, the page the user opens at the end)
skills/ad-gen/assets/scenes/        the cartoon phone style's scenes (SVG + optional motion CSS), wallpapers/
skills/ad-gen/assets/example/       what `ad-gen new --example` copies
examples/appkittie/                 the example project behind the README
examples/cutai-apple-ads/           the Apple Search Ads example (ad-gen render there makes its kit/)
bin/install.mjs                     npx appkittie-ad-gen: copies the skill where agents read skills, runs doctor,
                                    adds the MCP to Claude Code (package.json publishes bin/ and skills/ad-gen/)
.claude-plugin/, .mcp.json          the Claude Code plugin and its MCP server
```

## Try your change

```bash
node skills/ad-gen/scripts/ad-gen.mjs doctor
node skills/ad-gen/scripts/ad-gen.mjs new /tmp/ads --example
cd /tmp/ads && node ~/path/to/ad-gen-skills/skills/ad-gen/scripts/ad-gen.mjs all --jobs 4 --open
```

Look at the page it opens, the PNGs and the strips (`ad-gen strip <id>`), not just the exit code.

## Add a tag

A tag (`<ad-phone>`, `<ad-browser>`, `<ad-mark>`) stands for something that is hard to draw by hand in an ad's HTML.
Add its markup in `page.mjs` (`freeHtml` swaps tags for markup), its styles in the shared part of `kit.css`, and a
row in the tags table of [specs.md](skills/ad-gen/references/specs.md). Keep the list short: an ad's layout is its
author's, and a tag that lays things out becomes a template.

## Add a scene

A flat cartoon SVG for the cartoon phone style, `viewBox="0 0 1080 1920"`, following the bands in
[scenes.md](skills/ad-gen/references/scenes.md): calm behind the headline (y 330–580), details at the phone's
corners, no text, logos or arrows, under ~15 KB. Name it after what it shows. Motion goes in a `.css` file with the
same name, on classes you add in the SVG (`m-steam`). Check it with `ad-gen scenes` and in an ad.

## Add a phone screen

1. A function in `layouts.mjs` that takes the screen's fields and returns 393×852 pt HTML, plus its styles in the
   last part of `kit.css` (inside the phone screen). Copy the real iOS screen: spacing, type sizes, colours.
2. A default motion in `choreo.mjs`.
3. Its fields in the layouts table of `specs.md` and its selectors in `motion.md`.

## Add a beat

A function in the `kinds` of `motion-runtime.js`. It gets the beat and its start time, pushes effects (functions of
time) and returns when it ends. It must leave the element exactly as the still has it once it ends, so the last frame
is always the still. Document it in the beats table in `motion.md`.

## Release a new version

Raise `version` in `package.json` in your pull request. When it is merged and CI passes on `main`, the publish job
puts that version on npm, so `npx appkittie-ad-gen@latest` installs it. The plugin has no version of its own:
Claude Code takes each commit on `main` as a new one, so plugin users get every merge, and `npx skills update` reads
the repo too. A merge that leaves the version alone publishes nothing to npm.

## Before a pull request

- CI renders the example on a clean Ubuntu runner (stills, videos, gallery).
- `claude plugin validate .` passes.
- No invented numbers in examples: every figure on an ad has a source and date.
- Nothing of another advertiser's in the repo: reference pictures stay in `research/ads/`, which git ignores.
