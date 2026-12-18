# Specs, scenes and layouts

An ad is one JSON file, `specs/<id>.json`, in your ads folder, plus the scene it names. `ad-gen render <id>`
writes `kit/feed/<id>.png` (1080×1350, 4:5) and `kit/story/<id>.png` (1080×1920, 9:16). Open both PNGs and look at
them before calling an ad done.

## The ads folder

```
ads/
  brand.json        name, domain, colour, icon
  specs/A01.json    one file per ad: picture, phone screen, motion, copy, translations
  scenes/           your own scene SVGs (the library's 52 are used when a name is not here)
  motion/A01.css    extra motion for one ad (optional)
  assets/           app icon, screenshots, screen recordings
  research/         BRIEF.md, facts.csv, the ads you studied
  handover.json     what the page says besides the ads: research findings, what the user must check
  kit/              what you hand over: index.html (the page the user opens), feed/, story/, video/, lang/, copy.csv
  out/              review sheets and scratch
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

`icon` is the app icon (a square PNG; AppKittie's `get_app_detail` returns its URL, download it into `assets/`). It
shows wherever the product appears on the phone: notifications, the AI chat's tool chip, the search result, mail,
widgets. `iconShape: "round"` for a round logo. Without an icon the mark is the name's first letter on `color`.
`color` also colours the headline's `<em>` on light scenes, charts and widget deltas. `breakEven` (what a customer is
worth to you) pre-fills the page's results sheet.

## The picture, top to bottom

1. **Headline**: one or two lines, centred, SF Pro 800. It is the only text that changes when an ad is translated,
   so it carries the message alone. `<em>` colours a phrase (brand colour on light scenes, yellow on dark). About 8
   words. Longer headlines shrink until they fit two lines; the renderer warns at three.
2. **Phone**: an iPhone at 2× iOS points (2.25× in 9:16), centred, its top at y 318 (feed) / 590 (story), running
   off the bottom. Only the top ~490 pt of the screen shows in the feed, so everything that matters on screen sits
   in the first 490 pt, status bar included.
3. **Hand**: a cartoon right hand; the thumb over the right edge, fingertips behind the left.
4. **Scene**: the cartoon room around it all.

## Spec fields

```json
{
  "id": "A01",
  "layout": "lock",
  "scene": "night-desk",
  "theme": "dark",
  "headline": "Your rival just started <em>Meta ads</em>",
  "hand": { "skin": "#8d5a3b", "shade": "#6e4129", "sleeve": "#2f9e6e" },
  "screen": { "...": "the layout's fields, below" },
  "video": { "beats": [], "hold": 3 },
  "idea": "One sentence: the idea, so a reviewer can tell it from the others.",
  "wave": 1,
  "audience": "founders",
  "facts": ["Rival app: 14 new Meta ads in 7 days (AppKittie, 16 Dec 2026)"],
  "copy": {
    "primary_text": "…",
    "headline": "…",
    "description": "…",
    "cta": "LEARN_MORE",
    "url": "https://yourapp.com/?utm_source=meta&utm_medium=paid_social&utm_campaign=wave1&utm_content=a01"
  },
  "translations": { "de": "Dein Konkurrent schaltet jetzt <em>Meta-Ads</em>" }
}
```

- `theme`: `"light"` (morning, office, kitchen, outdoors: navy headline) or `"dark"` (night, evening: white).
- `hand`: vary skin tones across ads. `"hand": false` hides it. The default puts the thumb at the bottom edge of
  what each size shows; `render` warns when the hand or a front prop covers text on the screen.
- Optional placement: `"phoneTop": {"feed": 330, "story": 600}`, `"phoneShift": {"feed": 70}` (sideways, under
  ~110), `"headTop"`/`"headBottom"` (the headline band), `"headlineSize": {"all": 64}`, `"handY": {"feed": 1200}`
  (the hand's reference line, default 80 px above the bottom; the thumb tip lands ~150 px above it and 65 px inside
  the screen's right edge, so move it to keep it off text), `"front": "<scene>"` (a prop layer over the phone).
- `video`: the motion (see motion.md). Without it the layout's default motion plays.
- `idea`, `wave`, `audience`, `facts`, `copy`, `translations` feed the page (`kit/index.html`) and copy.csv.
  `--lang de` renders with `translations.de` in place of the headline.

## Layouts and their `screen` fields

Text fields take inline `<b>`, `<em>` and `<mark>` (Notes highlighter). An image inside them is a path in the
project: `<img src="assets/mail.png">`.

Match the market on the phone: US ads read "Thursday, December 17" and a 12-hour clock (7:42, 3:12 PM); UK and most
of Europe read "Thursday 17 December" and 24-hour time (19:42). Names, currencies and apps should be local too.

| Layout | Use it for | Fields |
| --- | --- | --- |
| `lock` | news arriving: a sale, a rival's move, a result | `wallpaper` (a 393×852 scene), `date`, `time`, `top` (pt where the stack starts, default 250), `dark` (dark glass), `notifications: [{title, text, when, icon}]` (title is usually the brand name; text up to 3 lines; `icon` is HTML in place of the brand mark). A notification "from" the brand implies an iPhone app: for a web product show it the way it really arrives, as an email (Mail) or a Slack message |
| `messages` | a social moment: someone asks, the phone answers | `contact`, `initials`, `avColor`, `day`, `stamp`, `clock`, `messages: [{from: "in"\|"out", text, gap} \| {from, card: {source, value, label, foot}}]`, `delivered` |
| `notes` | a plan, a list, a shortlist with numbers | `title`, `stamp`, `clock`, `accent`, `blocks: [{h2} \| {p} \| {rule: true} \| {kind: "check"\|"bullet", items: [{t, v, done}]}]` (`v` is a right-aligned figure; `done` items turn grey, so use bullets when every line matters) |
| `chat` | ask an AI, get the answer (great for MCP/AI products) | `title`, `messages: [{role: "user", text} \| {role: "ai", tool, text, rows: [[label, value]], after}]`, `input` (typed text with caret), `inputTop` (default 452), `suggestions`. A user bubble wraps at ~33 characters |
| `search` | the question people type | `query`, `suggestions: ["how much does x <b>make</b>"]`, `card: {source, path: [], title, text, figs: [[label, value]]}` (source defaults to the brand's domain; a title fits ~30 characters on a line), `cardTop`, `keyboard: false`, `kbSuggestions`. Three suggestions plus the default `cardTop` push the card's figures to y ≈ 1600 in 9:16, under Reels' caption: use one or two suggestions or a smaller `cardTop` |
| `mail` | inbox proof | `box`, `clock`, `mails: [{from, time, sub, pre, read, mark: false}]` |
| `reminders` | habits, to-dos, things not to forget | `list`, `accent`, `clock`, `items: [{t, s, on}]` |
| `calculator` | math that persuades | `expr`, `res`, `active` ("×" lights the key), `dispTop`, `padTop` |
| `stocks` | a ranking or comparison (a dark watchlist) | `title`, `date`, `list`, `rows: [{sym, co, spark: [numbers], p, chg, down}]` |
| `widgets` | a number someone checks every day | `wallpaper`, `widgets: [{top, title, value, label, delta, spark: [numbers], rows: [[a, b]]}]`, `icons: [{bg, label, glyph}]`, `iconsTop` |
| `settings` | choices and features as switches | `title`, `back`, `clock`, `groups: [{header, footer, rows: [{label, value, on, icon: {bg, glyph}}]}]` (`on` true/false draws a switch, else `value` with a chevron) |
| `app` | your app's real screen | `image` (a screenshot in `assets/`, shown 393 pt wide), `offset` (pt scrolled down), `statusBar` (`"dark"`, `"light"` or `false` when the screenshot has its own), `bg`, `hotspots: [{x, y, w, h, r}]` (spots the thumb taps in the video) |
| `recording` | your app in motion | `src` (an .mp4/.mov in `assets/`, ideally an iPhone recording, 393×852 pt), `from`, `to` (the seconds to use), `statusBar`, `hotspots`. The still is its last frame; the video plays it (frames via ffmpeg) |

For `app` and `recording`, crop out anything that is not the app (Control Center bars, a recording dot) and keep
the moment that proves the claim in the top 490 pt.

## Scenes

`ad-gen scenes` writes `out/scenes.png`: the 52 library scenes (cosy desks at night, kitchens in the morning,
offices, a train, a garden at dawn, a Christmas dinner…) and wallpapers, by name. "· moves" means the scene has its
own motion (a cat's tail, steam, a lamp's glow) that plays in videos. Use a name in `scene` (or a wallpaper in
`screen.wallpaper`). Rule 2 says each ad gets its own picture, so give every ad its own scene; draw new ones when you
run out.

### Drawing a scene (`scenes/<name>.svg`)

Flat cartoon, hand-written SVG, `viewBox="0 0 1080 1920"`. The feed centre-crops it (scene y 285–1635 becomes canvas
y 0–1350).

| Band (scene coordinates) | Feed | Story | Use it for |
| --- | --- | --- | --- |
| y 0–285 | hidden | above the headline | ceiling, sky, hanging lamps, bunting |
| y 330–580 | under the headline | under the headline | **calm**: plain wall, sky, gradient. Nothing crossing x 140–940 |
| y 560–640, x < 200 or > 880 | peeks round the phone's top corners | same | the best spot for a detail: cat ears, plant tips, steam, a moon, a rocket |
| x < 125 or > 955, y 600–1640 | beside the phone | x < 73 or > 1007 | props: window edge, plant, lamp, mug, shelf |
| x 125–955, y > 600 | behind the phone | behind the phone | nothing worth drawing |

- Flat shapes, no outlines, no gradients except a soft sky. One light source at most (a couple of translucent
  circles). 6–9 colours.
- Palette: navy `#0b1220 #16223e #1c2b4d #2a3f78`, blue `#2554e8 #4d7dff #7aa2ff #dbe6ff #eef3ff`, warm
  `#ffd66b #ffb84d #f59323 #e07a5f #e85d75`, green `#2f9e6e #3fb57f #a8e6c1`, paper `#fff #f4f1ea #fbf6ec`, wood
  `#a26b47 #b97d55`.
- People stay simple: round heads, no detailed faces, from behind or in profile, at the sides.
- **No text, logos or numbers in scenes. No arrows, circles or labels pointing at anything.**
- Under ~15 KB. Name it after what it shows: `train-window.svg`.
- Wallpapers (lock, widgets) are scenes at `viewBox="0 0 393 852"`: subject in y 0–250 (the clock covers 70–200),
  y 240–500 quiet and darkish so notifications read.
- Scene motion: give an element a class (`class="m-steam"`) and put CSS keyframes in `scenes/<name>.css` (travels
  with the scene) or `motion/<id>.css` (one ad). See motion.md.

## Rules every ad keeps

- Every figure on the phone comes from `research/facts.csv` with its date and source. Estimates say "est." on the
  screen or in the primary text. No invented customers, quotes, results or testimonials; a chat partner or a note
  is the viewer's own world, never a named real person.
- Prices and offers exactly as the store or checkout charges them.
- Plain words. No puns, no "not X but Y", no "unlock", "supercharge", "game-changer", no emoji in the picture.
- One idea per ad. Two ads that share a picture and differ only in text are one idea.
