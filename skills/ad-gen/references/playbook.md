# The playbook

Two things stand behind ad-gen: what ads that have run for months look like, and ten testing rules from
joshiii999's post "How I run Meta ads: 589 ads in 4 weeks. The rules that survived". The numbers in quotes are the
post author's own results.

## What ads that lasted look like

An advertiser who keeps paying for an ad for months has tested it with their own money. Running long shows an ad
was kept, not that it was profitable; only your own test says which ads sell.

A look through AppKittie on 18 Dec 2026, at Meta ads from non-game apps that had started 90 or more days earlier
and were still being delivered:

- **About as many images as videos**: 60,970 image ads and 63,437 video ads.
- **Images come in many shapes.** In 54 image ads from 26 apps: sale and price posters, a headline with a button
  over a phone, a big number beside the product, a letter from the team, a newspaper column, an infographic route,
  a grid of what is on offer, question cards, a question over a photo, a customer's quote in type, an editorial
  badge on a photo. The mix differs from one advertiser to the next, which is why this skill looks at the market
  each time instead of drawing one format.
- **Most are type, graphics and a picture of the product**: 36 of the 54. The other 18 are built on a photograph
  of people or places, or a catalogue shot, which only the advertiser can supply.
- **Video is mostly filmed.** Of 20 video ads from 10 apps, 19 showed a person on camera or filmed footage; 8 of
  those were a screen demo with a face in part of the frame, and 1 was only a screen. A render cannot replace a
  person talking: say so, and give the user a script instead.

Earlier research on SaaS and app advertisers (Dec 2026) adds:

- **Real data as the picture lasts.** Long-running ads show the product's real numbers or screens. Data on the
  picture beats claims in copy.
- **No arrows on long runners.** Arrows that survive show a change (82 → 68), not a feature.
- **Offers are everywhere, and so are their deadlines.** Copy the structure of an offer ad only with a real offer.
- **Video timing**: of 48 long-running video ads studied frame by frame, none ran under 7 seconds; the good ones
  change something on screen by half a second and land the key number by 3 seconds; the longest runners had no end
  card. See motion.md.

## The ten rules, and what ad-gen does with each

| # | Rule | In ad-gen |
| --- | --- | --- |
| 1 | **One campaign per country, one ad set per concept.** Never drop a new ad into a running winner. | The launch plan and the page's results sheet assume one ad set per ad. |
| 2 | **Test ideas, not variations.** The same picture with new text is the same ad to Meta. | Every ad is its own idea and follows its own reference, so a set spans several structures. |
| 3 | **Give it 7 days at €50–100 a day.** No budget touches more often than every 12 hours. | The results sheet won't give a verdict before day 7. |
| 4 | **Count your own purchases.** "Meta missed 35%." | Every ad's URL carries `utm_content=<id>`; count purchases in your own data. |
| 5 | **Scale +40% only what ran out of budget profitably.** Leave profitable ones with budget left; kill below break-even after 3 + 7 days. | The results sheet applies this rule. |
| 6 | **Show it, don't label it.** Arrows explaining the product took ROAS "from 4.53 to 0.96". | No arrows, circles or callouts. The product's own screen or number is the proof. |
| 7 | **No photoreal AI people.** Illustrated ads "4.62 vs 1.23" for photoreal AI people. | Real product pictures, type and flat graphics; the user's own photos only. |
| 8 | **Things people already read every day**: a lock screen, a note, an input field. | Thirteen native iOS screens are there to place in an ad when a reference calls for one. |
| 9 | **Tired winner? New look, same idea.** | Follow another reference with the same idea, and re-render. |
| 10 | **Translate, don't redesign.** Winners ran in 16 languages; only the words changed. | `translations` in the spec; `--lang de` renders the same ad in German and refits the type. |

## Copy that fits

- Headline on the picture: about 8 words, plain, the idea in one line. It must work alone, translated.
- Primary text: 2–4 short sentences that say what the picture shows, with the source and date of any number, and the
  offer exactly as charged ("$9.99 a month, cancel anytime").
- No puns, no "not X but Y", no "unlock", "supercharge", "game-changer", no emoji walls, no invented reviews.
- Estimates say "est." Dates are specific ("13 Dec 2026", not "recently").
