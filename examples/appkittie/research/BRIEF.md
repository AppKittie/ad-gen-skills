# AppKittie: brief (18 Dec 2026)

## 1. Product, offer, audience

- **AppKittie** (appkittie.com): app-market intelligence. Its pricing page lists 4.5M+ iOS and Android apps with
  revenue and download estimates, the Meta and TikTok ads apps run, ad spend estimates, creator videos, onboarding
  flows, paywall screens, keyword and review tracking, and an MCP connection for AI assistants.
- **Offer**: one plan, $79 a month, or $49 a month billed yearly (appkittie.com/pricing, 18 Dec 2026). Only A07
  states a price.
- **Audience**: app founders, indie developers, growth marketers. English first; German and Spanish translations.
- **URL**: `https://www.appkittie.com/?utm_source=meta&utm_medium=paid_social&utm_campaign=ad_gen_example&utm_content=<id>`
- **Brand**: deep green and mint, a lowercase wordmark and the cat, which is drawn as a shape (`assets/cat.svg`) from
  AppKittie's icon so an ad can use it at any size. Sky, pink, yellow and coral give each ad its own ground, so twelve ads
  in one feed don't look like one ad. Type: Caprasimo for headlines, Archivo for labels, Covered By Your Grace for the
  handwriting on the napkin (`assets/fonts/`, all under the SIL Open Font License).
- **Product pictures**: one screenshot of AppKittie's public page for Cal AI, taken with `ad-gen shot` on 18 Dec 2026
  (A01). Everything else on the ads is drawn in their HTML.

## 2. What lasts on Meta, and what these ads follow

AppKittie is a web product, so its own competitors are not in the app-ad index. The references are image ads from
non-game apps earning an estimated $50K a month or more, collected twice:

- **18 Dec 2026**: ads still being delivered after 13 Dec, 30 that had started 90 or more days earlier, then 24 that had
  started 150 or more days earlier. 54 image ads from 26 apps, and 20 video ads from 10 apps.
- **22 Dec 2026**: one search in each of ten categories for ads that had started by 23 Sep and were still being
  delivered after 17 Dec. 30 more image ads from 16 apps, picked for what they look like rather than how they are laid out.

`lessons.md` says what they have in common and which ad uses it.

| Reference | App | Days running | What you look at | Followed by |
| --- | --- | --- | --- | --- |
| R01 | Cronometer | 171 | one card of numbers in front of a phone | A01 |
| R02 | ATC | 140 | a night globe covered in airport codes | A02 |
| R03 | Sewpal | 181 | a grid of small cards under one line that counts them | A03 |
| R04 | Google Gemini | 97 | a typed question over the picture that answers it | A04 |
| R05 | EWA | 90 | a spreadsheet, one line per day | A05 |
| R06 | Cloaked | 102 | one ordinary object under one line | A06 |
| R07 | Deepstash | 113 | an offer stacked in very large type beside the product | A07 |
| R08 | Elevate | 89 | a handwritten sentence with half of it struck out | A08 |
| R09 | Spark | 152 | a "do not" headline over a newspaper column | A09 |
| R10 | Manychat | 152 | a customer's quote in very large type on one colour | A10 |
| R11 | Paired | 154 | a question over three question cards | A11 |
| R12 | Campercontact | 133 | a row of parked campers from above | A12 |

Left out, because they cannot be rebuilt honestly for AppKittie: a customer's quote with their own photos
(PredictWind, 165 days), selfies and portraits (Disney+, 105 days; Luxy, 155; Snoggle, 152), a headline over a
founder's selfie (Scroll The Bible, 155 days), a big number over a photo (Chargemap, 149 days), an editorial badge
on a hotel photo (The Telegraph, 116 days), cover art (Audioteka, 312 days), a catalogue shot (MotoGP, 239 days),
an "App of the Day" badge (Speechify, 153 days: AppKittie has no such award) and last-chance offers (Pocket, up to
143 days: AppKittie has no deadline to announce).

Video: 19 of the 20 showed a person on camera or filmed footage, 8 of them a screen demo with a face in part of the
frame. None is remade here; the kit's videos are the image ads in motion.

## 3. Hooks worth testing

- "How much does <app> make?" is the title of AppKittie's own public pages (appkittie.com/apps).
- What one app's page answers at once: revenue, downloads, rating, chart rank, ads, creator videos, prices.
- A rival's ads, and which of them it keeps running.
- Asking an AI assistant instead of searching.

## 4. Facts

Every figure and quote on an ad is in `research/facts.csv` (F01–F31), with its source and date. Estimates say "est.".
The estimates are live: Cal AI's Meta ad count read 974 and 971 on the same day.

## 5. Credits used

107 AppKittie credits. 18 Dec: 76 in 15 calls, 2 counts (2), 2 searches of 20 full rows each (40), 10 single-row searches
(10) and 1 search of 24 full rows (24). The first 20 rows came from only three apps, because sorting by an app's ad spend
returns one app's ads in a row; stepping through with `cursor` and `limit: 1`, or sorting by `start_date`, gave a new app
nearly every row. 22 Dec: 31, in 10 searches of up to 4 full rows, one per category, sorted by `start_date`.
