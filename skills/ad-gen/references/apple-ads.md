# Apple Search Ads

1. What an Apple ad is · 2. The sets rivals kept running · 3. One set per search · 4. A set · 5. Check it ·
6. Package and launch

Everything in SKILL.md still holds: a reference gives a structure and nothing else, real numbers only, no invented
people, look at every output, end on the page. What changes for Apple is where the references come from, the
canvas, the checks and the launch. There is no video.

## 1. What an Apple ad is

In App Store search results, an Apple ad is the app's own row (icon, name, subtitle, rating, Get) with the first
three portrait screenshots of a product page under it. An app preview video, if the page has one, can take the first
place. So the creative is a set of App Store screenshots, and the default set is the app's main product page.

Custom product pages change that: each one is its own set of screenshots, and an Apple Ads ad group can show a
different page. One page per kind of search means the screenshots answer what was typed. Apple reviews a custom
product page like the main page, and its screenshots must show the app in use (App Review Guideline 2.3.3), so every
screen carries a real screen of the user's app.

## 2. The sets rivals kept running

- The rivals that pay for Apple ads: `search_apps` with `hasAppleAds: true`, `source: "apple_mobile"`, the category
  or a `search`, `minRevenue` so tiny apps don't crowd in, `isRemoved: false`.
- Their sets: `list_apple_ad_assets` for one rival at a time (`appSlug`, `mediaType: "image"`, `limit: 6–10`; one
  credit per screenshot). Each row is one screenshot with `src`, `subtitle`, `ad_count`, `countries`, `languages`,
  `placements`, `first_seen_timestamp` and `last_seen_timestamp`. Screenshots with the same subtitle and the same
  dates are one set, in the order of their file names (`…_1`, `…_2`, `…_3`).
- How long a set ran is last seen minus first seen, in days. Prefer sets first seen 90 or more days ago and seen in
  the last month.
- Know the data: the countries are EU ones (Apple publishes its ads there), never the US. Many sets stop on the same
  days in early July 2026, which can be a gap in what was collected rather than the end of the set: say "ran N
  days, last seen <date>", not "still running".
- Download each screenshot into its own folder and look at the sets side by side. An `src` ending in `/2688x1242.jpg`
  serves a light copy at `/645x1398bb.jpg`:

```bash
mkdir -p research/ads/<app_slug> && curl -sL "<src with /645x1398bb.jpg>" -o research/ads/<app_slug>/1.jpg
```

- Keep 4–8 sets whose structures differ: a full-bleed app screen with a headline, a proof poster with laurels, a
  wordmark over a phone with the next screens peeking out, a photo of the result with the tool along the bottom, a
  big headline over a grid, before and after. Write them into `research/references.json`:

```json
{
  "id": "R1",
  "channel": "apple",
  "app": "Splice",
  "app_slug": "app-splice-video-editor-maker-id409838725",
  "subtitle": "Editing movie and music videos",
  "running_days": 382,
  "first_seen": "2025-11-25",
  "last_seen": "2026-12-11",
  "as_of": "2026-12-21",
  "ad_count": 425,
  "countries": ["BE", "CZ", "DK", "FI", "GR", "HU", "IE", "PL", "RO"],
  "media": "<the first screenshot's src>",
  "screens": ["<src 1>", "<src 2>", "<src 3>"],
  "file": "research/ads/app-splice-video-editor-maker-id409838725/1.jpg",
  "files": ["research/ads/…/1.jpg", "research/ads/…/2.jpg", "research/ads/…/3.jpg"],
  "link": "https://appkittie.com/app/app-splice-video-editor-maker-id409838725",
  "structure": "The app's own screens edge to edge, no phone frame. A two-to-four-word white headline over the video; screen 1 adds the proof in laurels."
}
```

Then study them (study.md): `ad-gen refs` shows each set's first three screens large, at a glance and with its colours.
Write each one's `teaches`, and the lessons and the look in `research/lessons.md`, before drawing.

## 3. One set per search

Pick 3–6 searches the user's buyers type, one set each:

- what the app does in the user's own words, the rivals' subtitles, what reviews call the problem (`get_app_reviews`);
- to size them, `batch_keyword_difficulty` (up to 10 keywords a call, 10 credits each) gives popularity and
  difficulty: say the cost and ask before spending it.

The first screen of each set answers its search, in the words of someone who typed it: "jump cut" gets "Cuts what
you don't want to post", "ugc video editor" gets "Edit your UGC videos in seconds".

## 4. A set

A set is `specs/<id>.json` and `ads/<id>.html`, like any ad:

- the spec adds `"channel": "apple"` and `"search"`, and keeps `"reference"`, `"format"`, `"idea"`, `"facts"` and
  `"translations"`. `"headline"` is the first screen's words, which the page and the files are named by.
- the HTML is one `<section data-shot>` per screenshot, in order. The first three are what a search shows; a
  product page takes up to ten. Each section is a 1290x2796 canvas, an App Store 6.9" screenshot.
- `brand.json` can add `appName` (the name on the App Store) and `subtitle`, which the search preview shows.

```html
<style>
  section { background: linear-gradient(#f5f8ff, #e8efff) }
  h2 { position: absolute; top: 150px; left: 80px; right: 80px; text-align: center; font-size: 150px; line-height: 1;
       font-weight: 800; letter-spacing: -.03em; color: #0e1a2b }
  h2 b { color: #1677d2 }
  .stage { position: absolute; left: 195px; top: 560px }
</style>
<section data-shot>
  <h2 data-t="one"><b>10 videos</b><br>at once</h2>
  <div class="stage"><ad-phone src="assets/batch.jpg" w="900"></div>
</section>
<section data-shot>…</section>
<section data-shot>…</section>
```

The tags, `data-t`, `data-fit` and translations work as in specs.md. `examples/cutai-apple-ads` in the repo has five
finished sets, each after a different rival set, with phones drawn by hand where the screen needed more on it.

Rules for this canvas:

- **Read at a quarter of the size.** A search result shows each screenshot about 340 px wide. The biggest words on
  each of the first three screens are 80 px or more (`render` warns), the headline is about six words, and screen 1
  carries the answer to the search.
- **The app on every screen.** A real screen of the user's app in each screenshot: in a phone, edge to edge, or a
  photo of the result with the app's own controls on it.
- **Three as one strip.** Side by side in the result, the first three read as one: the same background family and the
  headlines at the same height.

## 5. Check it

```bash
ad-gen render S1        # kit/appstore/S1-1.png, S1-2.png, … at 1290x2796, with warnings
ad-gen serp             # out/serp-<id>.png: each set in a search result at phone size, with its search typed
ad-gen compare          # out/compare.png: each set beside the set it follows
```

Open the `serp` pictures and read every word there: if it can't be read in the result, it isn't there. `compare`
should show the same kind of set and never the same set. `ad-gen video` and `ad-gen all` skip Apple sets.

## 6. Package and launch

`ad-gen gallery --open` shows each set as its screens in a row, its search, the set it follows, and a launch plan with
the Apple steps. `handover.json` lists what only the user can do:

1. In App Store Connect, a custom product page per set: its screens in this order, promotional text if wanted, then
   App Review. Name each page after its search.
2. In Apple Ads, a Search Results campaign per country, one ad group per set with that set's search terms as
   exact-match keywords, and in each ad group an ad that uses the set's page.
3. Seven days per ad group. Tap-through rate says whether the screens earn the tap; installs per tap and purchases
   counted in the user's own data decide what stays.

Custom product pages are localized like the main page: add `translations` to the spec, render each language with
`ad-gen render --lang de`, and upload each language's screens to that localization.
