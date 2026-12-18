---
name: ad-gen
description: Makes scroll-stopping Meta, Instagram and TikTok ads, as images and videos, for an app or online product. It researches what already wins in the niche with the AppKittie MCP, writes distinct ad ideas, and renders cartoon scenes around a phone with a native iOS screen (lock screen, iMessage, Notes, AI chat, search, calculator, widgets, the user's own app screen or screen recording) that plays out with motion and UI sounds, plus copy, translations and a launch plan, all on one page it opens in the browser at the end. Use when the user wants ads, ad creatives, video ads, Reels, Stories or TikTok ads, "make me ads for my app", "turn my screen recording into an ad", or a Meta ad test plan. Not for talking-head/UGC video or photoreal people.
---

# ad-gen

You make paid social ads that stop the thumb: a flat cartoon scene, a hand holding an iPhone, and on the phone a
screen people read every day, showing the product doing its job with real numbers. Each ad comes as a 4:5 and a 9:16
image and as a 7–15 s video in which the screen plays out (typing, a notification landing, a number counting up) and
ends on the image. Everything is rendered locally from small JSON specs, so it is exact, repeatable and translatable.
Every job ends with one page, `kit/index.html`, opened in the user's browser: the ads playing, their copy and files,
what the research found and what to do next.

The method follows ten rules from an operator who ran 589 Meta ads in 4 weeks (references/playbook.md): test ideas,
not variations; show it, don't label it; cartoon beats photoreal; wrap it in a phone screen; translate, don't
redesign. Read that file once before your first ad.

## The engine

A Node CLI in this skill's `scripts/` folder. Run every command from the user's ads folder (default `./ads`) with
the full path, because shell variables don't carry over between commands:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/ad-gen.mjs" doctor
```

(`${CLAUDE_SKILL_DIR}` is this SKILL.md's folder; in agents that don't fill it in, use that folder's absolute path.)
Below, `ad-gen <command>` is short for that.

```bash
ad-gen doctor               # checks Node, Playwright, a browser, ffmpeg; installs playwright-core into the skill once
ad-gen new ads              # starts the folder (add --example for a finished example to learn from)
ad-gen scenes               # out/scenes.png: the 52 library scenes and wallpapers, by name
ad-gen render [ids]         # kit/feed/<id>.png 1080×1350, kit/story/<id>.png 1080×1920
ad-gen strip <ids>          # out/strip-<id>-<size>.png: frames every 0.5 s, to review motion
ad-gen still <id> 2.4       # one full-size frame at 2.4 s
ad-gen video [ids] --jobs 4 # kit/video/{feed,story}/<id>.mp4, 30 fps H.264 with UI sounds
ad-gen sheet feed           # a contact sheet of every still
ad-gen gallery --open       # kit/index.html, the page the user looks at (+ kit/copy.csv); --open shows it in their browser
ad-gen all --jobs 4 --open  # all of it, every language included, then the page
```

Run `doctor` first. If it reports a missing browser, run `doctor --install` (downloads Chromium) or ask the user to
install Google Chrome; if ffmpeg is missing, tell them the command it prints. Stills work without ffmpeg.

## Workflow

### 1. Brief

Get, from the user or the AppKittie MCP (`get_app_detail` takes an App Store/Play URL, id or package name):

- the product, what it does, for whom; the offer and prices **exactly as charged**; the destination URL;
- countries and language; budget if they know it;
- the brand: name, domain, colour, icon (download the app icon into `assets/icon.png`).

Run `ad-gen new ads` (or work in their existing folder) and write `brand.json`. Ask only for what blocks you.

### 2. Research (references/research.md)

With the AppKittie MCP: the closest competitors (`search_apps`), their ads that started 60+ days ago and still ran
this week (`search_ads` with `startedBefore` and `endedAfter`; quote `get_ad_detail`'s `running_days`), what those
creatives look like (download the media, make an ffmpeg frame strip, open it), the hooks in organic creator videos
(`list_organic_content`) and the users' own words (`get_app_reviews`). Collect every number the ads may show in `research/facts.csv` with source and date. Write
`research/BRIEF.md`. Keep credit use small and report it. If the MCP isn't connected, say so and work from what the
user gives you.

### 3. Ideas (references/concepts.md)

Write more ideas than needed (default: 10 for a first wave, from 15+ drafts), one concept card each: idea,
audience, layout, headline (~8 words), what the screen shows (facts only), scene, copy. Critique them against the
rubric, cut duplicates and anything unprovable, and show the user the list before building if they want to steer.

### 4. Stills (references/specs.md)

For each idea write `specs/<id>.json`: layout and screen, a scene (`ad-gen scenes` to choose, or draw a new SVG; every
ad gets its own), theme, hand, headline, copy with `utm_content=<id>` in the URL. `ad-gen render`, then **open both
PNGs of every ad and look**: headline on two lines and clear of the scene, nothing clipped, key data in the top 490 pt
of the screen (the feed crop), the thumb off the text (`render` warns when the hand covers text), the numbers
matching facts.csv. Fix and re-render until it would pass a picky designer. `ad-gen sheet feed` shows the set side by
side.

### 5. Videos (references/motion.md)

The layout's default motion plays without any work, but each ad deserves its own beats: decide what lands at 0.2 s
and what is settled by 3 s, then write `"video": {"beats": [...], "hold": 3}`. Check with `ad-gen strip <id>` (open both
sizes) and `ad-gen still <id> <t>` at the key moments. Keep 7–15 s, the claim settled by 3 s (4.5 s if typed first), one
sound per arrival, the last frame equal to the still. Add scene motion where the scene invites it. Then
`ad-gen video --jobs 4`.

### 6. Package and show (references/launch.md)

Add `translations` for the next markets if wanted and check every language's stills with
`ad-gen sheet feed --lang de`: a longer headline can run into a scene's props.

Then write `handover.json` in the ads folder. It is what the page says besides the ads:

```json
{
  "found": ["Rival app has kept one Meta video running for **142 days** (AppKittie, 16 Dec 2026). A04 shows it."],
  "todo": ["Confirm the yearly price in A07 is still $39.99.", "Record `utm_content` with each purchase before day one."]
}
```

`found` is the three to five research findings that shaped the ads, each with its number and date. `todo` is what
only the user can do or confirm before launch (a fact to check, tracking to set up). Plain sentences; `**bold**`,
`` `code` `` and `[links](https://…)` work, and an ad's id links to its card. Rewrite the file on every job so it
describes what was just made.

Finish with `ad-gen all --jobs 4 --open`, or `ad-gen gallery --open` when only the page needs rebuilding. That
builds `kit/index.html` and opens it in the user's browser: every ad playing its video, a viewer with sound for each
size and language, copy and downloads, the findings, the to-do list, the launch plan and a results sheet. **Every job
ends this way, even a one-ad fix.** The user looks at a page, not at a list of file paths. If no browser opens (a
remote session), give them the full path to `kit/index.html`.

## Rules that never bend

- **Real numbers only.** Every figure on a screen comes from facts.csv with its date and source; estimates say
  "est."; prices match the store or checkout. No invented users, reviews, quotes, results or testimonials. A chat
  partner is "Mom" or "Sam", never a real person or brand that didn't say it.
- **One idea per ad.** Same picture, new words = a variation, not an idea.
- **Show, don't label.** No arrows, circles, stickers or callouts; no text or logos inside scenes.
- **Native screens.** Real iOS chrome, realistic times, names and data, in the market's own date and clock format.
  The product appears as itself (its icon and name), never as a fake system message from Apple; a web product's
  alerts arrive the way they really do (an email, a Slack message), not as a notification from an app it lacks.
- **Plain copy.** No puns, hype words or "not X but Y". It must survive translation.
- **Look at every output** (PNG, strip) before calling it done. You judge pixels, not code.

## Working at scale

For 10+ ads, if you can run subagents, split the work in batches of about 5 ads: one builder per batch (specs,
scenes, stills, then videos), a fresh reviewer per batch who did not build them (scores each ad, lists concrete
fixes), then a fixer. Builders may only touch their own ads' specs, scenes and motion files. Run the final
`ad-gen all --open` once, at the end.

## What to hand back

The page is the handover, so keep the message short:

1. That the page is open, and its path (`kit/index.html`). The files sit next to it in `kit/feed`, `kit/story`,
   `kit/video` and `kit/copy.csv`.
2. The first wave in a line or two (which ads, the budget it needs).
3. The `todo` items, because they need the user.
4. The credits the research used.
