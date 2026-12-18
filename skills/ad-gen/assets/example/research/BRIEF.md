# AppKittie: brief (17 Dec 2026)

## 1. Product, offer, audience

- **AppKittie** (appkittie.com): mobile app intelligence. Estimated downloads and revenue for 2M+ App Store and
  Google Play apps; the Meta, TikTok and Google ads apps run, with how long each has run; organic creator videos;
  reviews; keyword (ASO) popularity and difficulty; onboarding screens; competitor tracking with email and Slack
  alerts; an MCP server so Claude, ChatGPT and Cursor can query it.
- **Offer**: no price in the ads (not verified on the public pricing page). CTA Learn more.
- **Audience**: app founders, indie developers, growth marketers. English first; German and Spanish headlines.
- **URL**: `https://www.appkittie.com/?utm_source=meta&utm_medium=paid_social&utm_campaign=ad_gen_example&utm_content=<id>`
- **Brand**: AppKittie, `#069461`, the cat-face app icon. AppKittie has no iPhone app, so its alerts appear as
  emails, and no screen shows an AppKittie widget or push notification.

## 2. What lasts in paid social, and the open space

AppKittie is a web product, so its own competitors (Sensor Tower, Appfigures...) are not in the app-ad index. I
studied long-running app ads instead:

- `meta_ad_1117176943488119`, PictureThis (est. $5.0M/mo): a 43.5 s 16:9 video, **691 days** running (since
  25 Jan 2025, last seen 15 Dec 2026). Frame 0 is a split-screen plant experiment with one-word labels; from ~4 s a
  hand holds a phone and the app names the plant and gives care tips. Phone-in-hand demo, real product screen.
- Gossip Harbor: several Meta videos running since 2 Sep 2024 (834+ days). CollX: an image ad, 673 days.
- New ads this week are dominated by big launches: Muse from Meta and Microsoft Copilot fill every top slot by spend.
  Among subscription apps, Imprint started 65 Meta ads in 7 days and Deepstash 11.
- **Open space**: the long runners show the real product on a phone in a hand. The ads below do the same with app
  data, one everyday screen each. Sensor Tower's and Appfigures' own ads are not in the index, so nothing here says
  what they run.

## 3. Hooks worth testing

- "How much does <app> make?" is a real query; appkittie.com has a page titled exactly that for Cal AI.
- Rivals' new ads this week (a count), ads kept running for months (a day count), new apps already making money,
  breakout download growth, keyword difficulty before launch, and asking Claude instead of searching.
- Top organic creator videos of the last 30 days (EN, non-games) were brand and partner posts: Public Mobile
  (15.4M views, "Don't be the guy with the tent"), Quinn (9.1M). No AppKittie reviews exist to quote (web product).

## 4. Facts

Every figure on a screen is in `research/facts.csv` (F01-F24), with source and date. Estimates say "est.".
Sparklines are real 90-day series from `get_app_historicals`, resampled every 3 days (the values are in the A05 spec).

Caution found while researching: AppKittie's 30-day download and revenue growth figures jump when the vendor
estimate is re-based (BePresent 310K to 160K in one day on 16 Dec), so growth is only shown where the ratings count
grew too.

## 5. Credits used

132 AppKittie credits in 29 calls: 1 app detail (1), 9 ad searches (60 rows), 2 ad details (2), 7 app searches
(29 rows), 7 historicals (7), 1 keyword batch (3 keywords, 30), 1 organic search (3 rows), 1 favorites list (free).
About 44 went on rows I could not use: `minDaysRunning` was ignored once, two "new this week" searches returned
only Muse from Meta and Microsoft Copilot, a text search ignored `sortBy: revenue`, and the screen-time growth
figures turned out to be estimate re-basing.
