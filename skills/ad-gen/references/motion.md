# Motion: videos

`ad-gen video <id>` turns an ad into `kit/video/feed/<id>.mp4` and `kit/video/story/<id>.mp4` (30 fps, H.264,
AAC, UI sounds). Two kinds:

- **An image ad in motion** (most ads): the ad builds up and **the last frame is the still**. Every beat starts
  from the finished ad and works out what was not there yet, so the video can only reveal what the still shows.
- **A video ad** (Video ads, below): several scenes cut one after another, real screen recordings of the product,
  the user's own clip with its sound. The still is one of its scenes.

Neither replaces a person talking to the camera. When that is what lasts in the market, the user films it and the
ad puts the clip in (`<ad-clip>`), or research.md's shooting script goes in the handover.

Look before calling it done: `ad-gen strip <id>` writes `out/strip-<id>-<size>.png`, a sheet of frames every
0.5 s (`--every 0.25` for detail), and `ad-gen still <id> 2.4` writes one full-size frame at 2.4 s. You cannot
watch a video, so judge motion from strips. Timing claims (when the number lands) are checked on frames, not guessed.

## Timing that long-running video ads use

From 48 long-running video ads studied frame by frame (SaaS, apps and phone-native formats on Meta and TikTok,
Dec 2026). Running long means the advertiser kept paying for it; it is not proof of profit.

| Rule | Value | Evidence |
| --- | --- | --- |
| Total length | **7–15 s**, aim 8–12 s, including the hold | No long runner under 7.3 s; designed animations ran 8–20 s (median 12.3 s) |
| Frame 0 | a lit phone with its chrome; the first item already there or landing by 0.2 s. **Never black** | 39 of 48 had readable words at frame 0 |
| First change on the phone | **by 0.3 s** | 7 of 9 designed screen ads change within 0.5 s |
| The claim lands | settled **by 3.0 s**; **by 4.5 s** when a question or search is typed first. Then ~1 s with nothing else moving near it | Smartlead's "$50,000" at 3.0 s (428 days); Gemini's first answer at 4.5 s (168 days) |
| Typing | **15 characters a second**, strings of 40 characters or less | Gemini's prompts: 13–14 cps, 26–40 characters (158–168 days) |
| Chat bubbles | **1 s apart**; the first stays alone 1.5 s; **0.3 s** of typing dots before incoming ones, none before the first | BrightHR 0.8–1.0 s (232 days) |
| Notifications | the first lands at 0.2 s and stays alone until ~2 s, then **0.7 s apart**, one ping each | CompanyCam (84 days) |
| List items | **≥ 0.5 s apart**, the hero first | BrightHR, Gemini rounds |
| Count-up | **1.0 s** ease-out for the hero number, ~0.8 s for others | Luxury Presence ~1 s (148 days) |
| Final hold | **3 s** on the still, silent | screen-led end cards median 2.55 s |
| End card | **none**: the still is the end card. No logo card, no fade to black, loops straight back | the longest runners (580, 346, 314 days) had none |
| Sound | **UI sounds only**: one per arrival, quiet between, nothing in the hold | CompanyCam pings with no music (84 days); BrightHR silent under its card |

Every ad written as HTML is held until it is 7 s long, with or without beats of its own. Reach 7 s with read time
and with beats the still already shows (rows arriving one by one, a count, a tick, a second
notification), never with dead air.

## With no extra work

An ad written as HTML moves by itself from three marks in its markup:

- `data-in` on a block: the blocks arrive one after another, 0.45 s apart, in page order. The first is on screen
  from the first frame, and so is everything unmarked, so frame 0 is never empty: leave the brand unmarked and
  make the headline the first block.
- `data-count` on a number: it counts up as the block it sits in arrives, so it is never readable at 0. (A number
  in the first block is there from the first frame and does not count.)
- A native screen in `<ad-phone screen="…">` then plays its own default motion (notifications land, a message
  thread fills, a search is typed).

The video is held until it is 7 s long. Keep `data-in` off anything with a CSS `transform` of its own (a rotated
badge): put it on a plain wrapper, because motion drives the element's transform while it arrives.

## Video ads

Not every video ad that lasts is filmed. In SaaS video ads still running after 90+ days on Meta (20 Dec 2026):
Semrush (123 days) cuts through familiar screens a second each (a search, a DM, an AI chat answering, the product,
an end card); ClickUp (94 days) builds a crossed-out list, then cuts to the product; monday.com (221 days) runs
screen recordings of the product under subtitles; Ramp (302 days) is an image ad in motion. Each of those
structures can be made without a camera.

**Scenes.** Children of the ad marked `data-scene` fill the canvas one at a time, in order, with a hard cut:

```html
<section data-scene="2.6"> … a phone typing a search … </section>
<section data-scene="4.2" data-still> … the answer … </section>
<section data-scene> … the end card … </section>
```

`data-scene="2.6"` is the scene's length in seconds; left empty, it lasts until its motion ends plus 1.2 s. The last
scene runs until its motion ends, then the hold. Each scene moves by itself (its `data-in` blocks arrive from its
cut, its native screens play, its videos play from the cut, `start="0.5"` later). The still (the PNGs, and the
image ad) is the scene marked `data-still`, else the last; `render` checks every scene. Keep a scene to one thing
and 1–5 s; reach the product by about 7 s; 10–15 s in all.

**Real screen recordings.** `ad-gen record <url> assets/demo.mp4 --steps "wait 1; scroll 600 2.4; wait 1.5"`
records the live site frame by frame, so it is smooth: as a phone shows it, or `--desk` as a laptop browser does.
Steps, separated by `;`: `wait 1.5`, `scroll 900 2` (points over seconds), `type "#search" "tally"`,
`press Enter`, `click "text=Pricing"`, `goto <url>`. Then use the file as any picture: `<ad-phone
src="assets/demo.mp4" bar="dark" bg="#fff">`, `<ad-browser src="assets/demo-desk.mp4">`, or full-bleed
`<ad-clip src="assets/demo.mp4" w="1080" h="1350" h-story="1920">`. `from="2" to="6"` trims it; the still shows
its last frame, so end the recording on the proof. Record only the user's own product, and open a frame sheet of
it (`ffmpeg -i assets/demo.mp4 -vf "fps=2,scale=160:-2,tile=12x1" sheet.png`) before using it.

**The user's own clip.** `<ad-clip src="assets/me.mp4" w="380" h="380" sound class="face">` crops a clip the
user filmed (themselves talking, their team, their footage) into its box; style the box (`.face { border-radius:
50% }`) and place it over the product, as the screen demos with a face in the corner do. `sound` mixes its audio
into the video where it plays. Never a person the user did not film.

**Subtitles.** One element whose text changes: write the last line in the HTML (the still shows it) and the
earlier ones as `swap` beats, which show their text until their time:

```json
"video": { "beats": [
  { "do": "play", "scope": "page", "sel": "[data-clip=\"0\"]", "at": 0 },
  { "do": "swap", "scope": "page", "sel": ".sub p", "html": "Open any product's page", "at": 1.6 },
  { "do": "swap", "scope": "page", "sel": ".sub p", "html": "Its visits, last month", "at": 3.6 }
], "hold": 2.5 }
```

**Writing the beats of a scene ad yourself.** `{"do": "scenes", "at": 0, "list": [[…], […]]}` holds one list of
beats per scene, each timed from its cut. A beat inside a native screen names it: `"screen": "ask"` for
`<ad-phone screen="ask">`. A video plays with `{"do": "play", "scope": "page", "sel": "[data-clip=\"0\"]"}`
(videos are numbered from 0 in page order). A scene's own blocks are `[data-sn="1"] [data-in]` (scenes from 0).

## Beats (`"video": {"beats": [...], "hold": 3}` in the spec)

Write beats when an ad deserves more than that. Your list replaces the default entirely. `hold` is how long the
finished still stays on screen at the end (default 3 s). The renderer warns outside 7–15 s.

Timing, on every beat: `at` (seconds from the start), or `gap` (seconds after the previous beat ends; default 0.2;
negative overlaps), or `with: true` (starts with the previous beat). `stagger` spaces several matched elements.
`sel` is a CSS selector inside the phone screen; add `"scope": "page"` to reach the ad's own blocks (`.go`, `h1`,
`[data-in]`). `nth` picks one match (negative counts from the end), `skip: 1` leaves the first match out, and
`order: "reverse"` runs the matches last to first. `screen: "ask"` works inside `<ad-phone screen="ask">` when the ad
has more than one phone. A selector that matches nothing
stops the render with an error naming it. An `at` below 0 means the element is already there at frame 0.

| `do` | What it does | Options |
| --- | --- | --- |
| `show` | The element appears. | `fx`: `fade`, `rise`, `drop` (notification), `pop` (bubble), `slide`; `dur`; `origin` (`"right bottom"` for an outgoing bubble); `push: true` makes the following siblings slide down first, then lands the new item on top (new mail or notification); `typing: 0.3` shows iMessage typing dots first; `before: "0"` shows that HTML in the element's place until it appears |
| `type` | Its text is typed in. | `cps` (default 13); `keys: ".kb .k"` presses iOS keyboard keys (with the pop-up letter; a click per key that exists) or `".pad .b"` calculator keys (every digit and operator clicks, even the undrawn 0 row; digits regroup as keyed: 1, 16, 166, 1,665); `placeholder: "Search"` until the first character; `sound: "key"` clicks typing with no keyboard (Notes, Reminders); `unit: "word"` + `wps` streams an AI answer; `caret: false`. An empty block keeps its height while typing |
| `compose` | AI chat: the message is typed into the input field, sent, and appears as the bubble. | `field` (default `.inputbar .field`), `cps`, `pause` before send |
| `count` | A number counts up to its value, keeping its format ($, K, M, commas, decimals; "$2M" shows one decimal on the way). Start it with (or before) the `show` of the element it sits in, so its first readable frame is never a false claim like "started 0 new ads". | `which` (0 first number, -1 last: the 826K in "48K → 826K"); `from` (a number in the target's unit, or `"48K"`/`"1.37M"`: counts real amounts and changes unit on the way, 122K → 587K → 1.32M); `ease` (`out`, `inOut`, `linear`); `tabular: true` steady digit widths; `dur`. After a `type` beat on the same text it waits until the number is on screen |
| `tap` | A press: the element is tinted and the thumb dips. Without `sel`, only the thumb dips. | `stagger`, `sound` |
| `check` | A checkbox or reminder that is ticked in the still gets ticked. | `counter: ".head .count"` counts open reminders down |
| `toggle` | A switch that is on in the still flips on. | `stagger` |
| `draw` | A chart draws left to right. | `dur`, `ease` |
| `pulse` | The element swells once to pull the eye; works on inline text (`<b>`, `<mark>`), which swells into the spaces beside it, so keep it small there. | `amp` (0.08, inline 0.04), `origin`, `stagger` |
| `move` | The element starts `x`/`y` points away and glides into place: a list scrolling, a screenshot panning. | `x`, `y`, `dur`, `ease`, `stagger` |
| `play` | A video plays frame by frame, then rests on its last frame: the `recording` layout's, or one in a tag (`"scope": "page", "sel": "[data-clip=\"0\"]"`). | `at`, `speed` |
| `scenes` | Shows the ad's `data-scene` sections one after another (Video ads). | `list` (beats per scene), `read`, `min` |
| `arrive` | The default motion of an ad written as HTML: the matches (every `[data-in]`, without `sel`) arrive one after another, **the first one is already there**, and each `data-count` inside a block counts as it lands. | `fx`, `stagger`, `dur` |
| `class` | A class the still has is absent until the beat (`before: false`), or one it lacks is present until then (`before: true`). | `name`, `before` (a mail arriving unread: `{"do": "class", "sel": ".m .ud", "nth": 0, "name": "read", "before": false}`) |
| `swap` | Shows `html` until the beat starts, then the still's content. Swaps on one element stack (a counter can step 1, 2, 3). Rewrites the element's HTML, so never type or count inside it. Only for UI that is not data. | `html`, `fx: "fade"` |
| `wake` | The screen lights up from black. Never at frame 0. | `dur` |
| `wait` | A pause. | `dur` |

Selectors per layout: lock `.stack .note`, `.clock`; notes `.doc > h2`, `.doc > p`, `.doc > .row`, `.doc .ck.on`,
`.row .v`; reminders `.list .item`, `.list .circ.on`, `.item .t`, `.head .count`; chat `.thread > :nth-child(n)` (`.u`
user, `.a` answer with `.tool`, `p`, `tr`, `td`), `.inputbar .field`; search `.bar .box > span`, `.sugs .sg`, `.card`,
`.card .ct`, `.card .fig .n`; messages `.thread > .bub` (with `nth`), `.bub .cn`, `.deliv`; mail `.list .m`, `.m .sub`,
`.m .ud`; stocks `.list .r`, `.r svg`, `.r .p`, `.r .chg`; calculator `.disp .expr`, `.disp .res`, `.pad .b`; widgets
`.wgt`, `.wgt .wn`, `.wgt svg.spark`, `.wgt .wd`, `.wgt .wr`; settings `.groups .srow`, `.groups .sv`, `.tg.on`; app
`.shot-img`, `.hot`; recording `.rec .frames`, `.hot`.

Sounds are synthesised from the beats (nothing sampled, nothing to license): key clicks for keys, `send` and
`receive` for bubbles, `notify` for a dropped notification, `mail`, `tick` for taps, checks and switches, `pop` for
rising cards, `calc`, `ding`. Override with `"sound": "<kind>"` or `"sound": false`. The thumb dips by itself on every
key, tap, check and switch.

## Example: a search that lands its number at 2.9 s

```json
"video": {
  "beats": [
    { "do": "type", "sel": ".bar .box > span", "at": 0.2, "cps": 15, "keys": ".kb .k", "placeholder": "Search" },
    { "do": "show", "sel": ".sugs .sg", "fx": "fade", "gap": -0.35, "stagger": 0.1 },
    { "do": "tap", "sel": ".sugs .sg", "nth": 0, "gap": 0.35 },
    { "do": "show", "sel": ".card", "fx": "rise", "gap": 0.1 },
    { "do": "count", "sel": ".card .fig .n", "nth": 0, "gap": -0.15, "dur": 1 },
    { "do": "pulse", "sel": ".card .fig .n", "nth": 0, "gap": 0.6 }
  ],
  "hold": 3
}
```

## Motion of an ad's own (`motion/<id>.css`)

Blocks that arrive are the least a video can do. When an ad is built on one drawn thing, that thing should do what it
does in life: a bill comes up and is ticked off line by line, a route draws itself stop by stop, a pair of eyes reads
the headline and blinks, a stamp comes down. Write it as CSS keyframes on the ad's own classes in `motion/<id>.css`. The
file is used by the video only, on top of the beats, and is moved frame by frame, so it renders exactly.

```css
/* The bill comes up from below and is ticked off line by line. */
.bill { animation: up .8s 1.1s cubic-bezier(.2, .9, .3, 1) both }
@keyframes up { from { transform: translateY(1250px) rotate(10deg) } }
.bill p::after { animation: tick .3s cubic-bezier(.3, 1.8, .5, 1) both }
.bill p:nth-child(2)::after { animation-delay: 1.95s }
.bill p:nth-child(3)::after { animation-delay: 2.15s }
@keyframes tick { from { opacity: 0; transform: rotate(42deg) scale(.2) } }
```

- **Write only `from`** (and steps on the way), with `both`: the animation then ends on the ad as it is drawn, which is
  the still. `video` warns when its last frame is not the still.
- **One that repeats a set number of times** (bulbs, a blink) stops on its first step in the video, so its `0%` and its
  `100%` are both the ad as it is drawn.
- Times count from the start of the video. Everything has landed by about 4 s, and the hold is quiet.
- Leave `data-in` off an element that moves here, or put it on a plain wrapper: both would drive its transform.
- It plays together with the default motion or with your beats: the headline and the other `data-in` blocks still arrive.
  For a sound where something lands, add a short beat there (`{"do": "show", "scope": "page", "sel": ".bill .sum", "dur":
  0.01, "at": 3.4, "sound": "ding"}`).

## Scene motion (the cartoon phone style)

A little life in the room: steam from a mug, a cat's tail, snow, a blinking star, a leaf, a lamp's glow. Give the SVG
element a class in the scene (only add `class="m-steam"`; changing a shape changes the still) and write CSS keyframe
animations for it in `scenes/<name>.css` (travels with the scene) or `motion/<id>.css` (this ad only). For SVG transforms
add `transform-box: fill-box;
transform-origin: center` (or `bottom` for a tail or a leaf). Keep it slow and small: the screen is the show. Loop
lengths that divide the video length loop cleanly on Reels. Never animate anything behind the headline.

```css
.m-steam { transform-box: fill-box; transform-origin: bottom; animation: steam 3s ease-in-out infinite }
@keyframes steam { 0%, 100% { opacity: .35; transform: translateY(0) } 50% { opacity: .7; transform: translateY(-14px) } }
```

## Review checklist (strip both sizes, open them)

1. Frame 0 reads as the ad, with its first block there; something changes by 0.3 s.
2. The headline's claim is settled by 3 s (4.5 s if typed first) and gets ~1 s alone.
3. 7–15 s; reached with read time and real beats, no dead air.
4. Typing ~15 cps, ≤ 40 characters; bubbles ~1 s apart; notifications 0.7 s apart after the first's 2 s.
5. Counts only on figures worth watching rise; never dates, prices or a calculator result; `from` is a real,
   on-screen figure.
6. One sound per arrival, none in the hold.
7. Nothing overlaps or jumps between frames; half-typed text never reads as another word; no key pop-ups at the edge.
8. Story: the key number lands above y 1500 (Reels' caption and button cover the bottom ~400 px; TikTok's also
   cover the right edge).
9. Scene motion is subtle and never behind the headline.
10. The last frame is the still (scene motion aside: a snowflake may be elsewhere), except in a video ad, whose
    still is its `data-still` scene.
11. A video ad: something readable from frame 0, a cut no later than every 5 s, the product on screen by ~7 s, every
    scene's words read before the cut (strip it with `--every 0.25` around the cuts).
