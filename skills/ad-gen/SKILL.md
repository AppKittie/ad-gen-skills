---
name: ad-gen
description: Makes ads for an app or online product by studying the ads already winning in its market. It finds the image ads rivals have kept running for months with the AppKittie MCP, works out what makes each one hold attention and how it is built, and makes new ads from those lessons with the user's own product, words and numbers: 4:5 and 9:16 images and short videos for Meta, Instagram and TikTok, plus copy, translations and a launch plan, on one page it opens in the browser. It also makes Apple Search Ads: App Store screenshot sets for custom product pages, one per search. Use when the user wants ads, ad creatives, static or image ads, Reels, Stories or TikTok ads, Apple Search Ads, "make me ads for my app", "make ads like my competitors run", "learn from these ads", "remake this ad for my product", or a Meta ad test plan. Not for filming people (talking-head or UGC video) or photoreal AI people.
---

# ad-gen

You make paid social ads the way a good performance marketer does: find the ads that the user's rivals have kept
paying for, study what makes people look at each one and how it is built, and make new ads from those lessons with the
user's own product, words, numbers and look. Nothing here is a template, and nothing in these pages says what an ad
should look like: the ads you collect and the user's own pictures do. So no two sets made with this skill look alike.

You write each ad as HTML and CSS; the engine renders it exactly, as a 4:5 image, a 9:16 image and a 7–15 s video
that builds up to the image. For Apple Search Ads it renders App Store screenshots instead: a set of 1290x2796 screens
for one search (references/apple-ads.md). Every job ends with one page, `kit/index.html`, opened in the user's browser: each ad
beside the ad it follows, its copy and files, what the research found and what to do next.

Why follow ads that lasted: an advertiser who keeps an ad running for months has tested it with their own money.
What those ads look like differs from market to market (sale posters, a headline over a phone, a text story, an
infographic, a question on a photo), which is why the skill looks each time instead of assuming. references/playbook.md
has the evidence and the testing rules; read it once before your first ad.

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
ad-gen shot <url> <file>    # a picture of a web page as a phone shows it (--desk, --scroll 300, --hide ".x")
ad-gen record <url> <f.mp4> # a smooth recording of the live site for a video ad (--desk, --steps "scroll 600 2")
ad-gen refs                 # out/refs-1.png, …: every ad saved in research/ads/, large, at a glance, with its colours
                            # out/own-1.png, …: the user's own pictures in assets/, the same way
ad-gen render [ids]         # kit/feed/<id>.png 1080×1350, kit/story/<id>.png 1080×1920, with warnings
                            # (an Apple set: kit/appstore/<id>-1.png, -2.png, … 1290×2796)
ad-gen compare [ids]        # out/compare.png: each ad beside the ad it follows, and both at a glance
ad-gen serp [ids]           # out/serp-<id>.png: an Apple set in an App Store search result, at phone size
ad-gen sheet feed           # a contact sheet of every still
ad-gen strip <ids>          # out/strip-<id>-<size>.png: frames every 0.5 s, to review motion
ad-gen still <id> 2.4       # one full-size frame at 2.4 s
ad-gen video [ids] --jobs 4 # kit/video/{feed,story}/<id>.mp4, 30 fps H.264 with UI sounds
ad-gen gallery --open       # kit/index.html, the page the user looks at (+ kit/copy.csv); --open shows it in their browser
ad-gen all --jobs 4 --open  # all of it, every language included, then the page
```

Run `doctor` first. If it reports a missing browser, run `doctor --install` (downloads Chromium) or ask the user to
install Google Chrome; if ffmpeg is missing, tell them the command it prints. Stills work without ffmpeg.

## Workflow

When the user wants Apple Search Ads (App Store search ads, custom product pages, screenshots for Apple ads), read
references/apple-ads.md first: the same six steps, with Apple's own long-running sets as references, one set per
search, a 1290x2796 canvas and no video. Meta and Apple ads can sit in one ads folder; the page shows both.

### 1. Brief (references/research.md)

Get, from the user or the AppKittie MCP (`get_app_detail` takes an App Store/Play URL, id or package name):

- the product, what it does, for whom; the offer and prices **exactly as charged**; the destination URL;
- countries and language; budget if they know it;
- the brand: name, domain, colour, icon;
- ads they already ran or like, if any: they are studied before anything else;
- pictures of the product: the store screenshots, raw screenshots or a screen recording if the user has them, their
  own photos. For a product on the web, `ad-gen shot` takes them and `ad-gen record` records it in use.

Run `ad-gen new ads` (or work in their existing folder), write `brand.json`, fill `assets/`. Ask only for what
blocks you.

### 2. References (references/research.md)

With the AppKittie MCP: the closest competitors (`search_apps`), then their **image ads that started months ago and
were still being delivered this week** (`search_ads` with `startedBefore`, `endedAfter`, `mediaType: "image"`), one
competitor at a time so the set spans several advertisers. Download the picture of each of the 12–20 you look at, and
keep the 6–10 whose structures differ and that you can rebuild honestly in `research/references.json`. Look at their
videos and organic hooks for opening lines (`list_organic_content`) and at reviews for the users' own words
(`get_app_reviews`). Collect every number the ads may show in `research/facts.csv` with source and date. Write
`research/BRIEF.md`. Keep credit use small and report it.

### 3. Study (references/study.md)

This is where the ads come from, so give it time. `ad-gen refs`, then **open every sheet and look**: at each ad you
collected and at each picture the user gave you. For each ad write what makes someone look at it (`teaches`), and say
something particular: "a receipt for a person's identity, with prices" teaches, "strong headline" does not. Then write
`research/lessons.md`: what you would have made without these ads, the four to seven things several of them do, for each
one **the thing in this product's world that does the same job**, and the look of the set (grounds, ink, a typeface with
its file, the one thing only this product has). Put the look in `look.css`.

### 4. Ads (references/remakes.md, references/specs.md)

For each reference: how it is built, then the ad that follows it: one lesson, one idea, a headline of about 8 words, the
thing people look at, the facts behind it. Show the user the lessons and this list before building if they want to
steer. Then write `ads/<id>.html` and `specs/<id>.json`, `ad-gen render`, fix what it warns about, and **open both
PNGs of every ad and look**: readable at phone size, the main thing drawn well enough to look at twice, words clear of
the 9:16 bands, the numbers matching facts.csv. `ad-gen compare` puts each ad beside its reference: the same kind of ad,
never the same ad, and holding as much of the eye at a glance. `ad-gen sheet feed` shows the set: if two ads look alike,
one of them changes. Fix and re-render until it would pass a picky designer.

### 5. Videos (references/motion.md)

Each image also plays as a video: its blocks arrive one after another, numbers count up, a native screen plays out.
That works with no extra code (`data-in` and `data-count` in the HTML). When an ad is built on one drawn thing, let
that thing move as it does in life, in `motion/<id>.css`: the bill is ticked off, the route draws itself.

Add two or three **video ads** when the long-running videos you looked at are not all filmed: a run of familiar
screens cut together, a list that builds and then cuts to the product, the product's screen recording under
subtitles. Write them as scenes (`<section data-scene>`), with recordings of the real product (`ad-gen record`)
and, if the user films themselves, their clip with its sound (`<ad-clip sound>`). motion.md, Video ads, has how.

Check with `ad-gen strip <id>` (open both sizes): something on screen at frame 0, the claim settled by 3 s, 7–15 s
long, every scene read before its cut. Then `ad-gen video --jobs 4`.

### 6. Package and show (references/launch.md)

Add `translations` for the next markets if wanted and check every language's stills with
`ad-gen sheet feed --lang de`.

Then write `handover.json` in the ads folder. It is what the page says besides the ads:

```json
{
  "found": ["**Cronometer** has kept one image ad running for **171 days** (AppKittie, 18 Dec 2026): a headline over a phone. A01 follows it."],
  "todo": ["Confirm the yearly price in A07 is still $39.99.", "Record `utm_content` with each purchase before day one."]
}
```

`found` is the three to five findings that shaped the ads, the lessons first ("Three of the nine look like something
else until you read them: a receipt, a timetable, a note. A01 and A04 are boarding passes"), each with its number and
date, including what lasts in this market that you could not make (a creator talking to the camera) and what the
user could shoot.
`todo` is what only the user can do or confirm before launch (a fact to check, a photo or review to approve,
tracking to set up). Plain sentences; `**bold**`, `` `code` `` and `[links](https://…)` work, and an ad's id links to
its card. Rewrite the file on every job so it describes what was just made.

Finish with `ad-gen all --jobs 4 --open`, or `ad-gen gallery --open` when only the page needs rebuilding. That
builds `kit/index.html` and opens it in the user's browser: every ad playing its video beside the ad it follows, a
viewer with sound for each size and language, copy and downloads, the findings, the to-do list, the launch plan and
a results sheet. **Every job ends this way, even a one-ad fix.** The user looks at a page, not at a list of file
paths. If no browser opens (a remote session), give them the full path to `kit/index.html`.

## Rules that never bend

- **A reference gives a structure and a lesson, nothing else.** Never its picture, its words, its logo, its colours or its
  signature look. Side by side, yours must read as another company's ad.
- **Real numbers only.** Every figure comes from facts.csv with its date and source; estimates say "est.".
- **Real offers only.** Prices match the store or checkout. A deadline or "last chance" only when there is one.
- **No invented people.** No stock or AI people, no made-up reviews, quotes or results. A real review only with
  the user's permission.
- **One idea per ad**, and a set that spans several structures. The same picture with new words is a variation.
- **Plain copy.** No puns, hype words or "not X but Y". It must survive translation.
- **Study before you draw.** Every ad names a lesson from the ads you looked at. An ad you could have made without
  looking at them is not done.
- **Look at every output** (PNG, compare sheet, strip) before calling it done. You judge pixels, not code.

## Working at scale

For 10+ ads, if you can run subagents, do the study yourself first, then split the ads in batches of about 5: one
builder per batch (each with `lessons.md`, `look.css`, its references' pictures, the assets and the facts), a fresh
reviewer per batch who did not build them (scores each ad with the rubric in remakes.md, lists concrete fixes), then a
fixer. Builders may only touch their own ads' files. Run the final `ad-gen all --open` once, at the end.

## What to hand back

The page is the handover, so keep the message short:

1. That the page is open, and its path (`kit/index.html`). The files sit next to it in `kit/feed`, `kit/story`,
   `kit/video` and `kit/copy.csv`.
2. What the ads they collected or gave you taught, in two or three lines, and what you did with it.
3. The first wave in a line or two (which ads, which rivals' ads they follow, the budget it needs).
4. The `todo` items, because they need the user.
5. The credits the research used.
