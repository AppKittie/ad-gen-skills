# From a long-running ad to yours

An ad that an advertiser has kept paying for over months has already been tested with real money. A remake keeps what
that test found, how the ad is built and what makes people look at it, and replaces everything else with the user's own
product, words, numbers and look. Study the ads first (study.md): this page starts where `research/lessons.md` ends.

## What you take, and what you never take

| Take | Never take |
| --- | --- |
| The skeleton: what sits where, and how much room each part gets | Their picture, screenshot, photo or illustration |
| What the headline does: asks, counts, offers, claims, lists | Their words, even reworded line by line |
| What carries the proof: a screen, a number, a quote, a list | Their logo, mascot, colours or signature style |
| What makes you look: a thing you know with something odd on it, a number too exact to be a slogan | The very thing they drew, when it is what people know them by |
| How many words there are, and which thing is biggest | A claim that is true for them and not for the user |

The test: put the two side by side (`ad-gen compare`). A stranger should say "the same kind of ad", never "the same
ad" and never "the same company". If the look still reads as theirs, change the palette, the type and the picture
until it reads as the user's product.

## 1. Write down how each reference is built

Its `teaches` says why it gets looked at (study.md). Its `structure` says how it is built. Open the picture and write
what you see, top to bottom, into `research/references.json`, in one or two sentences of your own:

- **The canvas**: dark or light, flat colour, photo or illustration.
- **The blocks** in order, and roughly how much height each takes.
- **The headline's job**: a question, a number, an offer, a claim, a list, a story in the first person.
- **The proof**: a product screen, a number, a review, a list, a before and after, a photo of a person.
- **The ask**: a button, a line of text, nothing.
- **How much is said**: count the words. Yours says no more than it does, and never more than the limit in specs.md.
- **Its shape does not matter.** A reference may be square or 9:16: take the order and the share of each part,
  then lay yours out for 4:5 and 9:16.

> "Dark flat background. Logo at the top, a two-line headline, one line under it and a pill button, then a phone
> rising from the bottom edge with one card of numbers on it. 13 words."

## 2. Choose which to follow

Follow 6 to 10 references for a first wave (for a smaller job, one per ad). Prefer ads from the user's direct competitors, then the category, then
neighbouring categories. Take structures that differ from each other, from several advertisers, and only ones you
can rebuild honestly:

| The reference is built on | Rebuild it with |
| --- | --- |
| A product screen in a phone, a browser or a laptop | The user's own screen (store screenshots, `ad-gen shot`) in `<ad-phone>` or `<ad-browser>` |
| A video: screens cut together, a screen demo, subtitles over the product | Scenes and the user's own recordings (`ad-gen record`); motion.md, Video ads |
| A number | A real number from `facts.csv`, with its date |
| An offer (60% off, last chance) | The user's real offer, and a deadline only if there is one. No offer: skip it |
| A review or testimonial | A real review the user is allowed to quote. Ask first. None: skip it |
| A list, a grid, an infographic | The user's own content and data |
| Something people already read: a receipt, a spreadsheet, a note, a map | The paper, table or map of the user's own field, with real lines on it. Not a forum post, a news story or a message nobody wrote |
| A question or a typed prompt | The question the user's audience asks, answered by the product |
| Product photography | The user's own product picture or screenshot |
| A photo of a person, a selfie, a creator | The user's own photo if they give you one. Else move the structure onto type and a product picture and say so in `handover.json`. Else skip it |
| Cover art, a celebrity, a licensed character | Skip it |

Say in the handover which references you skipped and why. A filmed format the user could shoot themselves is
worth a line there too.

## 3. One idea per ad

A structure is not an idea. Each ad also needs its own reason to care:

| Angle | The viewer thinks |
| --- | --- |
| The product doing its job | "that's what it does" |
| A thing they know, with one line that should not be there | "hang on, what does that say?" |
| A number that surprises | "wait, really?" |
| The question people already ask | "I wondered that" |
| A moment in their life | "that's me" |
| The cost of not having it | "I should stop doing that" |
| A rival's move | "I'm falling behind" |
| The offer | "that's cheaper than I thought" |

Write each ad down before building it, in its spec:

```json
{
  "id": "A04",
  "reference": "R06",
  "format": "Big number beside the product",
  "idea": "One rival runs hundreds of ads; you can see every one before you spend.",
  "headline": "974 Meta ads. One app.",
  "facts": ["F07 Cal AI: 974 Meta ads tracked (appkittie.com/apps/cal-ai, 18 Dec 2026)"],
  "audience": "founders about to start paid ads"
}
```

Two ads that follow different references but say the same thing are one idea. Two ads that follow the same
reference with different ideas are fine, but spread a first wave across structures: that is what the test compares.

## 4. Build, look, compare

1. Say in one sentence what someone sees of this ad at a glance, and which lesson that comes from. Then write
   `ads/<id>.html` (specs.md) from the reference's skeleton, not from the last ad you wrote or the example in specs.md.
2. `ad-gen render <id>`, fix what it warns about, then open both PNGs. For an ad that will be translated, also
   `ad-gen render <id> --lang de` and open one: a longer language must not break the layout.
3. `ad-gen compare` and open `out/compare.png` (`ad-gen compare A04 A05` writes `out/compare-A04-A05.png`): same
   kind of ad, never the same ad. Their words include their button: write your own. Under each pair are the two ads at a
   glance: yours should hold as much of the eye.
4. `ad-gen sheet feed`: the set side by side. If two ads look alike, one of them changes. If one looks like another
   company's, it goes back to `look.css`.

## 5. Critique

Score every ad 1–5 on each line; rework or cut anything with a 1 or 2:

1. **Read in one second**: is the idea clear from the biggest words and the picture alone, at phone size?
2. **Worth looking at**: take the headline away. Is there still something to look at, drawn well enough to look at twice?
   (In an ad that is only type, the type is the picture.)
3. **The lesson at work**: does what made its reference worth a look work here too, with this product's own thing? In
   `compare`, does it hold as much of the eye at a glance?
4. **True**: is every number in `facts.csv` with its date, and every offer exactly as charged?
5. **Proof on show**: can the viewer see the product or the number that backs the claim? (An ad that is only a
   question or a statement shows none: then it must claim nothing that needs proving.)
6. **Its own look**: beside its reference, is it plainly another company's ad? Beside the rest of the set, is it plainly
   the same company's?
7. **Distinct**: is it a different idea and a different structure from the rest of the set?
8. **Plain**: no puns, no hype words; would it survive translation?
9. **Both sizes**: does 9:16 keep its words and proof between the two bands?
10. **Worth paying for**: would the person in `audience` stop, and does the landing page deliver the promise?

## 6. Waves

- Wave 1: the strongest 6–10, at €50–100 a day each for 7 days.
- Keep the rest for later waves: each ad that is killed frees a slot.
- A winner earns variations (the same structure, a new idea) and translations (`translations` in its spec).
- Offer-led ads suit retargeting. Seasonal ads run only in their window; say so in the spec's `idea`.
