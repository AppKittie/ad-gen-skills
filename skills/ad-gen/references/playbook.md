# The playbook

ad-gen is built around ten rules from joshiii999's post "How I run Meta ads: 589 ads in 4 weeks. The rules that
survived", and around research on what long-running ads do (Dec 2026). The numbers in quotes are the
post author's own results.

## The ten rules, and what ad-gen does with each

| # | Rule | In ad-gen |
| --- | --- | --- |
| 1 | **One campaign per country, one ad set per concept.** Never drop a new ad into a running winner. | The launch plan and the page's results sheet assume one ad set per ad. |
| 2 | **Test ideas, not variations.** The same picture with new text is the same ad to Meta. | Every ad is its own idea with its own scene. Concepts are critiqued for duplicates before anything is built. |
| 3 | **Give it 7 days at €50–100 a day.** No budget touches more often than every 12 hours. | The results sheet won't give a verdict before day 7. |
| 4 | **Count your own purchases.** "Meta missed 35%." | Every ad's URL carries `utm_content=<id>`; count purchases in your own data. |
| 5 | **Scale +40% only what ran out of budget profitably.** Leave profitable ones with budget left; kill below break-even after 3 + 7 days. | The results sheet applies this rule. |
| 6 | **Show it, don't label it.** Arrows explaining the product took ROAS "from 4.53 to 0.96". | No arrows, circles or callouts. The phone shows the product doing its job; motion only reveals and pulses what is on the screen. |
| 7 | **Cartoon beats photoreal.** Illustrated ads "4.62 vs 1.23" for photoreal AI people. | Flat cartoon scenes and a cartoon hand; 52 scenes in the library. |
| 8 | **Wrap it in a phone screen**: a lock screen, a note, an input field. Things people already read every day. | 13 native iOS screens, including your own app screen and screen recordings. |
| 9 | **Tired winner? New scene, same layout.** | Swap `scene` in the spec and re-render. |
| 10 | **Translate, don't redesign.** Winners ran in 16 languages; only the headline changed. | `translations` in the spec; `--lang de` renders the same ad with the German headline. |

## What the research added

From ad-library research on SaaS and app advertisers on Meta and TikTok (Dec 2026):

- **Real data as the picture lasts.** Long-running ads show the product's real numbers or screens: marketplace
  listing cards with asking price and revenue (177 days at impression rank 1), a product's real revenue and ROAS,
  ad-library cards with running-day badges. Data on screen beats claims in copy.
- **Phone-native screens are open space.** In 47 SaaS image ads, none used iMessage, Apple Notes, a calculator,
  reminders, a search bar or an inbox. Where advertisers did use a native screen, it ran long: Remitly's "Transfer
  complete" phone screen ran 621 days in 6 languages with only the text changed; Datadog's cheat-sheet doc 925
  days; a Google-Doc prompt list 424 days at rank 1.
- **No arrows on long runners.** Arrows that survive show a change (82 → 68), not a feature.
- **No photoreal people** on the 15 longest SaaS-tool image ads.
- **The AI input box sells AI.** The top spender in one app sample put a typed prompt on 4 of 5 long-running ads.
- **Video:** of 48 long-running video ads studied frame by frame, none ran under 7 seconds; the good ones change
  something on screen by half a second and land the key number by 3 seconds; the longest runners had no end card.
  Most lasting video in SaaS shows a person talking, so a cartoon phone video stands out there. See motion.md.

Running long shows an ad was kept, not that it was profitable. Only your own test says which ads sell.

## Copy that fits

- Headline on the picture: about 8 words, plain, the idea in one line. It must work alone, translated.
- Primary text: 2–4 short sentences that say what the picture shows, with the source and date of any number, and the
  offer exactly as charged ("$9.99 a month, cancel anytime").
- No puns, no "not X but Y", no "unlock", "supercharge", "game-changer", no emoji walls, no invented reviews.
- Estimates say "est." Dates are specific ("13 Dec 2026", not "recently").
