# How an ad is written

An ad is two files in your ads folder: `ads/<id>.html`, the picture, written by you as HTML and CSS, and
`specs/<id>.json`, what the picture is for (the ad it follows, its copy, its translations). `ad-gen render <id>`
writes `kit/feed/<id>.png` (1080×1350, 4:5) and `kit/story/<id>.png` (1080×1920, 9:16). Open both PNGs and look at
them before calling an ad done. An Apple Search Ads set is written the same way, as screens of 1290×2796: see
apple-ads.md.

There are no templates. Each ad's layout comes from the long-running ad it follows (remakes.md), and the set's look and
ideas from what you learned (study.md), so two sets made with this skill never look alike.

## The ads folder

```
ads/
  brand.json                name, domain, colour, icon
  look.css                  the set's fonts and colours, linked by every ad (study.md)
  ads/A01.html              the picture: one file per ad
  specs/A01.json            the ad it follows, its idea, copy, translations, motion
  motion/A01.css            optional: how things in this ad move in its video (motion.md)
  assets/                   icon or logo, screenshots, screen recordings, the user's own photos and fonts
  research/                 BRIEF.md, facts.csv, references.json, lessons.md, ads/<id>/ (the ads you looked at)
  handover.json             what the page says besides the ads: research findings, what the user must check
  kit/                      what you hand over: index.html (the page the user opens), feed/, story/, video/, lang/, copy.csv
  out/                      review sheets and scratch
```

## brand.json

```json
{
  "name": "Habitly",
  "domain": "habitly.app",
  "color": "#0a84ff",
  "icon": "assets/icon.png",
  "iconShape": "app",
  "breakEven": 30
}
```

`icon` is the app icon or the site's logo mark (a square PNG: `get_app_detail` returns an app's icon URL; for a site,
its `icon-512.png` or `apple-touch-icon.png`). `iconShape: "round"` for a round logo. `color` reaches every ad as `var(--brand)`. `breakEven` (what a customer is
worth to you) pre-fills the page's results sheet. Take the look from the product itself: its icon, its store
screenshots, its site. An ad should look like it came from that company.

## The picture: `ads/<id>.html`

The file is a link to the set's look, a `<style>` and some markup. The engine puts it inside `<div class="ad"
data-size="feed">` (or `story`). This one shows how the parts are written. It is not a layout to start from: what goes
where comes from the reference, and what there is to look at from `research/lessons.md`.

```html
<link rel="stylesheet" href="look.css">
<style>
  .ad { background: var(--sun) }
  .page { height: 100%; display: flex; flex-direction: column; gap: 40px; padding: calc(64px + var(--safe-top)) 64px calc(64px + var(--safe-bottom)) }
  h1 { font-size: 132px; line-height: .94; letter-spacing: -.045em; font-weight: 800; text-wrap: balance }
  .month { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; padding: 34px; background: var(--paper); transform: rotate(-2deg) }
  .month i { background: var(--brand-dark) }
  .month i.missed { background: none; box-shadow: inset 0 0 0 5px var(--brand-dark) }
  .foot { display: flex; align-items: center; gap: 16px; font-size: 40px; font-weight: 650 }
  .foot b { margin-left: auto }
  [data-size=story] h1 { font-size: 140px }
</style>
<div class="page">
  <h1 data-in data-t="headline" data-fit="2">You missed one Tuesday.</h1>
  <div data-in style="flex: 1; display: flex"><div class="month"><i></i><i></i><i class="missed"></i><!-- … 28 days --></div></div>
  <div class="foot"><ad-mark w="60"> habitly <b data-t="count">27 of 28 days</b></div>
</div>
```

### The canvas

- 1080 px wide; `var(--h)` tall: 1350 in 4:5, 1920 in 9:16. Anything past the edge is cut.
- CSS starts from nothing: every margin and padding is 0 and `box-sizing` is `border-box`. `.ad` sets the system
  font (SF Pro on a Mac) at 36 px; set your own background and colour on `.ad`. `<b>`, `<em>` and headings keep
  the browser's own weight, slant and size: set the ones you use.
- **Write one layout that stretches.** A column of `height: 100%` with one part that takes the slack (`flex: 1`
  or `margin-top: auto`, usually the product picture) fits both sizes. Tune 9:16 with `[data-size=story] …` rules.
- **9:16 has two bands the apps cover**: `var(--safe-top)` (270 px: the profile row) and `var(--safe-bottom)`
  (380 px: the reply box, Reels' caption and button). Both are 0 in 4:5. Pad the layout with them, as in the
  example, and keep words, logos and the proof between them. A background or the lower part of a phone may run
  into them.
- **9:16 is taller but has no more room for words**: 1,270 px between the bands against 4:5's 1,350. The extra
  height is for the background and for a picture without words, which may run on into the bands. A picture that
  carries words keeps them between the bands, so it stays the size it has in 4:5 or goes a little smaller.
- Class names are yours, except the ones the engine styles: `ad`, `canvas`, `phone`, `phone-box`, `phone-edge`,
  `screen`, `screen-clip`, `island`, `statusbar`, `mark`, `browser` and `clip`. In your CSS you may still address
  what a tag becomes (`.phone-box`, `.browser`, `.clip`), to place it.
- A path is a path in the ads folder: `<img src="assets/team.jpg">`, `url(assets/paper.png)`.
- Draw with inline SVG and CSS. A `<script>` may draw what is too long to write out (thousands of squares, a halftone).
  If it measures anything on the page, let it wait for the headline's font first, or its size depends on luck:
  `document.fonts.load('800 132px Bricolage').then(() => { … })`.

### Tags for what is hard to draw

| Tag | Draws |
| --- | --- |
| `<ad-phone src="assets/home.png" w="560">` | An iPhone showing a picture. `w` is its width in px; it is 2.1 times as tall. `show=".6"` cuts it off below 60% of its height, as when it rises from the bottom edge. The screen is 393×852 pt and the picture is shown 393 pt wide from its top; `offset="120"` scrolls it 120 pt. `bar="light"` (white icons) or `"dark"` with `bg="#000"` draws a status bar, filled with `bg`, above a picture that has none, such as a web page. `frame="#d9d9de"` changes the colour of the phone's thin inner rim. |
| `<ad-phone screen="alert" w="560">` | An iPhone showing a native iOS screen drawn from data: `screens.alert` in the spec (see Native screens). |
| `<ad-phone src="assets/demo.mp4" bar="dark" bg="#fff">` | A video plays in the phone (in the browser too: `<ad-browser src="….mp4">`). `from="2" to="6"` trims it, `start="1"` starts it a second after its scene does; the still shows its last frame. `ad-gen record` makes one from a live site (motion.md, Video ads). `clock="9:41"` sets a drawn status bar's time. |
| `<ad-clip src="assets/me.mp4" w="380" h="380" sound>` | A video of the user's own (them talking, their footage), cropped to fill the box; style and place it with a class (`.face { border-radius: 50% }`). `sound` mixes its audio into the video. |
| `<ad-browser src="assets/site.png" w="920" url="habitly.app/pricing" h="520">` | A browser window around a screenshot of a site, `w` px wide. The page is shown from its top; `h` cuts it at 520 px of canvas (the 56 px bar comes on top). `offset="300"` scrolls the picture up 300 px; `zoom="1.4" left="260"` shows it 1.4 times bigger from 260 px in (to leave a sidebar out). Its colours are CSS variables on its class: `--bar`, `--dots`, `--url`, `--url-ink`, `--shadow` (`.shop { --bar: #eff4ff; --dots: #bfd1ff }`). |
| `<ad-mark w="96">` | The brand's icon. On a background of the brand's own colour it disappears: give it a ring or a white tile in your CSS (`.name .mark { box-shadow: 0 0 0 6px #fff; border-radius: 50% }`). |

An attribute ending in `-story` replaces its namesake in 9:16: `w="600" w-story="720"`. `class`, `id` and `data-*`
on a tag carry over to what it becomes.

### Attributes the engine reads

| Attribute | What it does |
| --- | --- |
| `data-t="headline"` | This text changes with the language. The spec's `translations.de.headline` replaces it in `--lang de`. Name the main words `headline`: the page and copy.csv show each language's `headline`. Give a name to every other piece of text a translator would change; names and figures that stay the same need none. A translation replaces everything inside the element, so repeat its `<b>`, `<em>` and `<br>` in each language and keep tags like `<ad-mark>` outside it. `render --lang` warns when a name has no translation. |
| `data-fit="2"` | At most two lines. If the text runs longer (a translation usually does), the type steps down, 2 px at a time and to 60% at most, until it fits. It never goes under 24 px. It counts lines, so the element needs a width that makes it wrap (a `max-width`, or a column; `white-space: nowrap` never shrinks), one type size throughout, no padding of its own, and no rotation on it or around it (a turned box measures taller). `render` says when the text still does not fit. |
| `data-in` | In the video this block arrives, in the order of the HTML (not of the layout). The first one is on screen from the first frame, and so is everything without the mark: leave the brand unmarked and make the headline the first. Put it on the card, not on the card's rows: an unmarked card stays on screen, empty, while its rows arrive. Keep it off an element with a CSS `transform` of its own (put it on a plain wrapper). |
| `data-count` | In the video this number counts up to its value as the block it sits in arrives. |
| `data-fine` | Small print: allowed under 24 px (a source line, a legal line). |
| `data-bleed` | Text that runs off the canvas on purpose (a giant cropped numeral). |
| `data-over` | Text that meets something else on purpose: a badge on a phone or a browser, a word half behind a drawing. |
| `data-scene="3"` | On a child of the ad: a scene of a video ad. Scenes fill the canvas one at a time and cut after their seconds (motion.md, Video ads). |
| `data-still` | On a scene: the one the still shows (else the last). |

### What `render` tells you

It warns when words run off the canvas or are cut off, come closer than 48 px to its sides or run into a phone or
a browser, when something you drew covers their letters or two texts run into each other, when text is under 24 px,
when words sit in a 9:16 band the apps cover, when an image did not load, and when a translation is missing or names
nothing; in a video ad it checks every scene. Fix every warning, or mark the text `data-fine`, `data-bleed` or
`data-over` on purpose. It cannot see ugliness, text that overflows its own card, the lines of one headline touching,
or a label lying on a line you drew: open the PNGs.

## Type and layout that survive a phone

The ad is seen about 390 pt wide, so 1080 px shrinks by 2.8: 28 px on the canvas is 10 pt in the feed.

- **Headline** 84–140 px, weight 700–900, letter-spacing −0.03 to −0.05em, line-height 0.95–1.05, about 8 words.
  A single figure that is the whole point (a price, a count) goes far bigger: 250–450 px.
- **Supporting line** 38–48 px. **Button or label** 32–40 px. Nothing the reader needs under 28 px.
- **About 20 words on the picture**, 30 at most, not counting what a product picture shows or the cells of a
  grid, a list or a route, which are data. When the reference is itself a piece of writing (a letter, a column),
  its own length is the limit. One thing is biggest.
- **Margins** of 64 px or more. Two or three colours and neutrals: the brand's, one accent at most.
- **The picture**, the one thing they look at, takes 35–60% of the canvas (an ad that is only type has none). It need
  not be a phone: only 4 of 30 long runners looked at in December 2026 showed the app's own screen (playbook.md). When it
  is a screen of the product, it shows the proof. If the number that proves the claim is small
  in the screenshot, crop the screenshot to it, show the phone wider, or say the number in type as well.
- **Where a phone is cut off** (`show`, or the canvas edge) should fall in a gap between rows of the screenshot,
  never through a line of text: nudge `show`, `offset` or the phone's width and look at the PNG.
- **Words on a photo** need a solid or a gradient behind them.
- **Fonts**: `.ad` starts in the system's own face (`system-ui`: SF Pro on a Mac). For a serif or a typewriter
  face name real fonts with fallbacks, `Georgia, 'Times New Roman', serif` or `Menlo, Consolas, monospace`: the
  `ui-serif`, `ui-monospace` and `ui-rounded` families do not render in Chrome. For any other face put its file in
  `assets/fonts/` and declare `@font-face` in `look.css` (study.md has where to get one); never count on a font that
  happens to be installed.
- Leave out what says nothing: glows, glass blur, dot grids, sparkles, a gradient that is only decoration, arrows and
  circles pointing at things. A reference may have them; take what it teaches and leave those. No emoji unless the ads
  you follow use them.

## `specs/<id>.json`

```json
{
  "id": "A01",
  "format": "Headline over a phone",
  "reference": "R03",
  "headline": "How much does that app make?",
  "idea": "The question every founder asks about a hit app, answered on the real page.",
  "wave": 1,
  "audience": "indie founders",
  "facts": ["F01 Cal AI: est. $2.0M a month on the App Store (appkittie.com/apps/cal-ai, 18 Dec 2026)"],
  "copy": {
    "primary_text": "…",
    "headline": "…",
    "description": "…",
    "cta": "LEARN_MORE",
    "url": "https://habitly.app/?utm_source=meta&utm_medium=paid_social&utm_campaign=wave1&utm_content=a01"
  },
  "translations": { "de": { "headline": "Wie viel verdient <em>diese App</em>?", "sub": "…", "cta": "…" } },
  "screens": { "alert": { "layout": "lock", "…": "the screen's fields" } },
  "video": { "beats": [], "hold": 3 }
}
```

- `format`: what kind of ad it is, in a few words of your own ("Offer poster", "Question on a photo").
- `reference`: the id in `research/references.json` of the ad it follows. The page shows the two together.
- `headline`: the main words on the picture, for the page and copy.csv.
- `translations`: per language, a text for each `data-t` name. Only words change; never redesign for a language.
- `screens`: native screens for `<ad-phone screen="…">`.
- `video`: the motion (motion.md). Without it the blocks marked `data-in` arrive in order.
- `idea`, `wave`, `audience`, `facts`, `copy` feed the page (`kit/index.html`) and copy.csv.

## Pictures of the product

- **Part of a picture.** To show one chart or one card out of a screenshot, put an `<img>` in a box with
  `overflow: hidden` and place it with `object-fit: none` and `object-position`.
- **An app's screens.** `get_app_detail` returns the store screenshots' URLs: download them into `assets/` and
  open each. Many are marketing panels (a caption above a drawn phone), not screens. Use a panel whole as an
  `<img>`, or cut the screen out of it (`ffmpeg -i panel.png -vf crop=w:h:x:y screen.png`) for `<ad-phone>`.
  A panel often shows a screen only in part: crop to what is there, or draw that one card yourself with exactly what it
  says. Never fill in the rest. AppKittie's `search_onboarding_screens` holds real screens of many apps. Best of all,
  ask the user for raw screenshots or a screen recording.
- **A product on the web.** `ad-gen shot https://habitly.app/pricing assets/pricing.png --scroll 300` takes the
  page as a phone shows it (add `--desk` for a browser-size picture, `--width 1440` for a wider one); `--scroll` is
  how far down, `--hide ".cookie-banner"` keeps something out. Show it in `<ad-phone bar="dark" bg="#fff">` or
  `<ad-browser>`. A `#section` in the link is where the picture starts. Read every picture before using it: a
  page can say what the ad must not (a word the offer rules out, a blurred figure). `shot` and `record` see the
  site logged out; for the product behind a login, ask the user for screenshots or a screen recording (an iPhone
  or QuickTime recording plays in `<ad-phone>` and `<ad-browser>` like any other).
- **The product in motion.** A screen recording plays in `<ad-phone src="assets/demo.mov" from="2" to="9">` or
  `<ad-browser src="…">`; the image shows its last frame and the video plays it. For a product on the web,
  `ad-gen record <url> assets/demo.mp4 --steps "wait 1; scroll 600 2.4; wait 1.5"` records the live site
  smoothly (`--desk` for a browser).
- **Photos.** Only the user's own, from `assets/`. No stock people, no AI people.
- **Never a competitor's picture**, logo, screenshot or character. A reference gives you a structure, nothing else.

## Native screens

Thirteen iOS screens the engine draws exactly from data. Use one when the ad you follow shows a notification, a
message thread, a note or a search, or when no screenshot shows the proof. Put it in the spec's `screens` with its
`layout`, and show it with `<ad-phone screen="name">`. Text fields take inline `<b>`, `<em>` and `<mark>`.

Match the market on the phone: US ads read "Thursday, December 17" and a 12-hour clock (7:42, 3:12 PM); UK and most
of Europe read "Thursday 17 December" and 24-hour time (19:42). Names, currencies and apps should be local too.

| Layout | Use it for | Fields |
| --- | --- | --- |
| `lock` | news arriving: a sale, a rival's move, a result | `wallpaper` (a name from `ad-gen scenes`), `date`, `time`, `top` (pt where the stack starts, default 250), `dark` (dark glass), `notifications: [{title, text, when, icon}]` (title is usually the brand name; text up to 3 lines; `icon` is HTML in place of the brand mark). A notification "from" the brand implies an iPhone app: for a web product show it the way it really arrives, as an email (Mail) or a Slack message |
| `messages` | a social moment: someone asks, the phone answers | `contact`, `initials`, `avColor`, `day`, `stamp`, `clock`, `messages: [{from: "in"\|"out", text, gap} \| {from, card: {source, value, label, foot}}]`, `delivered` |
| `notes` | a plan, a list, a shortlist with numbers | `title`, `stamp`, `clock`, `accent`, `blocks: [{h2} \| {p} \| {rule: true} \| {kind: "check"\|"bullet", items: [{t, v, done}]}]` (`v` is a right-aligned figure; `done` items turn grey, so use bullets when every line matters) |
| `chat` | ask an AI, get the answer (for MCP and AI products) | `title`, `messages: [{role: "user", text} \| {role: "ai", tool, text, rows: [[label, value]], after}]`, `input` (typed text with caret), `inputTop` (default 452), `suggestions`. A user bubble wraps at ~33 characters |
| `search` | the question people type | `query`, `suggestions: ["how much does x <b>make</b>"]`, `card: {source, path: [], title, text, figs: [[label, value]]}` (source defaults to the brand's domain; a title fits ~30 characters on a line), `cardTop`, `keyboard: false`, `kbSuggestions` |
| `mail` | inbox proof | `box`, `clock`, `mails: [{from, time, sub, pre, read, mark: false}]` |
| `reminders` | habits, to-dos, things not to forget | `list`, `accent`, `clock`, `items: [{t, s, on}]` |
| `calculator` | math that persuades | `expr`, `res`, `active` ("×" lights the key), `dispTop`, `padTop` |
| `stocks` | a ranking or comparison (a dark watchlist) | `title`, `date`, `list`, `rows: [{sym, co, spark: [numbers], p, chg, down}]` |
| `widgets` | a number someone checks every day | `wallpaper`, `widgets: [{top, title, value, label, delta, spark: [numbers], rows: [[a, b]]}]`, `icons: [{bg, label, glyph}]`, `iconsTop` |
| `settings` | choices and features as switches | `title`, `back`, `clock`, `groups: [{header, footer, rows: [{label, value, on, icon: {bg, glyph}}]}]` (`on` true/false draws a switch, else `value` with a chevron) |
| `app` | a screenshot with taps in the video | `image` (a screenshot in `assets/`, shown 393 pt wide), `offset` (pt scrolled down), `statusBar` (`"dark"`, `"light"` or `false` when the screenshot has its own), `bg`, `hotspots: [{x, y, w, h, r}]` (spots that are tapped in the video) |
| `recording` | the app in motion | `src` (an .mp4/.mov in `assets/`, ideally an iPhone recording, 393×852 pt), `from`, `to` (the seconds to use), `statusBar`, `hotspots`. The still is its last frame; the video plays it (frames via ffmpeg) |

For `app` and `recording`, crop out anything that is not the app (Control Center bars, a recording dot).

## Rules every ad keeps

- Every figure comes from `research/facts.csv`, which holds its date and source. A figure that changes (an estimate,
  a rank, a count) carries its date in the primary text; on the picture only when there is room. Estimates say
  "est." on the picture or in the primary text. No invented customers, quotes, results or testimonials; a chat
  partner or a note is the viewer's own world, never a named real person.
- Prices and offers exactly as the store or checkout charges them. A deadline only when there is one.
- Plain words. No puns, no "not X but Y", no "unlock", "supercharge", "game-changer".
- One idea per ad. Two ads that share a picture and differ only in text are one idea.
- Nothing of a competitor's: not their picture, their words, their logo or their look.

The older cartoon style, a hand holding a phone in a drawn room, still renders from a spec alone: scenes.md.
