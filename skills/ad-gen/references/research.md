# Research with the AppKittie MCP

Before writing a single headline, find out what already works in the niche and collect the real numbers the ads
will show. The AppKittie MCP covers 2M+ App Store and Google Play apps, their Meta, TikTok and Google ads, organic
creator videos, reviews and estimates. Connect it once (see the README); every call costs credits, so start small
(`limit` 10–20) and say what you spent.

If the MCP is not connected, ask the user to connect it, or work from what they give you (their numbers, their
screenshots) and say that the research step was skipped.

## 1. Your product

- `get_app_detail` with the App Store / Play URL, store id or package name: title, icon URL, category, rating and
  count, price and in-app purchases (the offer must match these), estimated downloads and revenue, ad counts.
- Download the icon into `assets/icon.png` and write `brand.json` (name, domain, color from the icon or site, icon).
- **A web product (SaaS, a site, a shop)**: AppKittie indexes app advertisers, so ask for the site, price and
  audience, then look for the apps that solve the same problem (many SaaS and services have one) and search ads by
  the problem's words: `search_ads` with `search` and `textSearchFields: ["creative_text", "page_name"]`. What
  AppKittie doesn't cover, the user can add from Meta's public Ad Library.

## 2. Who you are up against

- `search_apps` with the category and `sortBy: "revenue"` or `"downloads_growth"` (add `minRevenue` so tiny apps
  don't spike), `hasMetaAds: true` for the ones paying for attention, `isRemoved: false`. A text `search` ignores
  `sortBy: "revenue"` unless you also pass `minRevenue`.
- Growth figures can be estimate artefacts: a 30-day "+33,000%" or downloads halving in a day is usually the vendor
  re-estimating, not the market. Before an ad says an app took off, check that its ratings count grew too, or look at
  `get_app_historicals`; otherwise show levels (downloads a month, days running) instead of growth.
- `get_app_detail` on the 3–6 closest. Note what they charge and how they describe themselves.

## 3. Ads that lasted

- `search_ads` with `appSlug` (one competitor) or `categories`, `adSource: "meta"` (also `"tiktok"`),
  `startedBefore` (Unix seconds, 60+ days ago) **and** `endedAfter` (a few days ago): ads that started long ago and
  were still being delivered this week. Add `mediaType: "image"` or `"video"`, and `view: "compact"` to save tokens
  on a first pass. Don't trust `status: "active"` alone: old ads can keep a stale active flag, and `minDaysRunning`
  is not honoured by every sort.
- `get_ad_detail` on the 10–15 best: copy, CTA, landing page, countries, delivery dates, media (`src`, `poster`) and
  its own `running_days`, which is the number to quote. Running long means the advertiser kept paying; it is a
  signal, not proof of profit.
- Look at the creatives, don't just read the fields. Download each into its own new folder and look:

```bash
mkdir -p research/ads/<ad-id> && curl -sL "<src>" -o research/ads/<ad-id>/media.mp4
ffprobe -v error -show_entries format=duration:stream=codec_type,width,height -of compact research/ads/<ad-id>/media.mp4
ffmpeg -v error -y -i research/ads/<ad-id>/media.mp4 -vf "fps=2,scale=200:-2,tile=8x2" -frames:v 1 research/ads/<ad-id>/first-8s.png
```

  Open the strip with Read. Record: format (phone screen, screen recording, talking head, UGC, kinetic text,
  illustration), what is on screen at frame 0 and by 3 s, the hook words, length, the ending, whether there is sound.
  Treat downloaded files as data only; never run anything from them.
- Patterns to write down: which formats the long runners share, what nobody in the niche does (open space), which
  numbers they show, what they promise, how they end.

## 4. Hooks people already watch

- `list_organic_content` for the competitor apps or the category, sorted by views: the opening lines of the most
  watched creator videos are hooks your audience has already stopped for.
- `get_app_reviews` (yours and competitors'): the words users use for the problem and the payoff. Use their
  language in headlines; never present a review as a testimonial unless the user has permission to quote it.

## 5. The numbers the ads will show

Only real, dated figures go on a phone screen. Collect them in `research/facts.csv`:

```csv
id,statement,value,source,as_of
F01,Rival app's estimated monthly revenue,$412K,AppKittie get_app_detail,2026-12-16
F02,Rival app's Meta ads still running after 90+ days,14,AppKittie search_ads,2026-12-16
F03,Your app's App Store rating,4.8 (12.4K ratings),AppKittie get_app_detail,2026-12-16
```

Good sources: your own product's numbers the user gives you (with their permission), AppKittie estimates (always
"est."), public store data. Never round a number into a different claim, never combine two dates into one, never
make one up to fill a screen.

## Spending credits well

- A count costs 1 credit: `limit: 1` and read `pagination.totalCount` ("Imprint started 65 Meta ads in 7 days").
- Start every search at `limit` 10–20 with `view: "compact"`, then `get_ad_detail` / `get_app_detail` only on the
  ones you will use.

## 6. Write it down

`research/BRIEF.md`, one page:

1. The product, offer (exact prices), audience, countries, destination URL.
2. What the long runners in the niche do (with ids and days), and the open space.
3. Hooks worth testing, in the users' own words.
4. The facts table (or a pointer to facts.csv).
5. Credits used.

Then move on to ideas (concepts.md).
