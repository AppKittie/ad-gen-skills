# Study the ads before drawing one

The ads you collected are the only evidence you have of what holds attention in this market. A layout is the least of
what they can teach. This step finds out why each one gets looked at, what several of them share, and what that means
for the user's product. It comes after the research and before the first ad, on every job, and it ends in one file,
`research/lessons.md`, which every ad then draws on.

## 1. What you study

- **What the user gave you**: their own ads, ads they like, screenshots, photos, brand files. Look at these first. An
  ad goes in `research/ads/<name>/media.jpg`, and in `references.json` if you follow it (leave `running_days` out when
  nobody knows it). A picture of theirs goes in `assets/`.
- **Every ad you downloaded** in the research, also the ones you will not follow. A selfie or a before and after that
  you cannot rebuild can still show you what stops people here.
- **`research/lessons.md` from the last job**, if there is one, and how those ads did (section 7).

```bash
ad-gen refs      # out/refs-1.png, -2.png, …: every ad in research/ads/, four to a sheet
                 # out/own-1.png, …: the user's pictures in assets/, the same way
```

A sheet shows each picture large; under it the same picture **at a glance**, small and out of focus, which is about
what someone scrolling gets; and its **colours**, measured, with the share of the picture each takes. Open every sheet.
Open the ads that stop you again on their own, at full size.

## 2. Look at each ad

For every ad you keep, write two things into `references.json`: `structure`, how it is built (remakes.md), and
`teaches`, why it gets looked at. To find the second, look in this order, and read the words last:

1. **The glance.** What is left of it: one shape, two blocks, a face, a strip of colour? Where does the eye land?
2. **What it looks like before you know it is an ad.** A receipt, a spreadsheet, a handwritten note, a map, a front
   page, a photo a friend sent. Things people already read get read.
3. **What makes you want the rest.** A price on something that has none, a word struck out, an order not to do
   something, a number that is too exact to be a slogan, half of a comparison.
4. **How it is made.** The ground and its colour; the type, its width, weight and case; how things are drawn (photo,
   paper with a shadow, flat shape, outline); what runs off the edge; how much is left empty.
5. **What it leaves out.** Is there a logo, a button, a screen of the product? Often there is not.

Say what is particular to this ad. If the sentence is true of any ad, it teaches nothing:

| Teaches nothing | Teaches something |
| --- | --- |
| Strong headline, clear hierarchy, good contrast. | A till receipt for a person's identity: name $0.04, home address $0.12. You read it as a receipt before you know it is an ad, and the prices are the shock. The rest is an empty cream ground. (Cloaked, 102 days) |
| Engaging visual with a clear message. | Words written by hand on crumpled paper with three of them struck out in red. The correction shows what the app does; no screen, no logo. (Elevate, 89 days) |
| Shows the product's scale. | A night map with a hundred airports on it. You look for your own. (ATC, 140 days) |

`teaches` is your reading. The days say that an advertiser kept the ad, not why, so trust what several advertisers do
more than what one does.

## 3. Look at the user's own pictures

Open `out/own-*.png` and be as strict:

- **What is left of them at a glance?** A dark dashboard full of small numbers becomes a black slab, on its own and in
  any ad you put it in. Then don't show it whole. Take the one thing in it that matters (a figure, a chart, a card, a
  list) and crop to it, or draw it large in the ad's HTML from the same real data.
- **Which colours are theirs?** Take them from the measured list, not from memory.
- **What does only this product have?** A mascot, a shape in the icon, a way of drawing, the thing the app is about (a
  boarding pass, a recipe card, a plant). Find one that an ad can be built on and that can come back in several.

## 4. Write `research/lessons.md`

One page, four parts:

1. **What I would have made without them.** One honest sentence. It is usually a headline over a phone on a dark ground.
   Then what these ads do instead. This is the check that the study changed something.
2. **The lessons**, four to seven. Each has three parts: what the ads do, which ads do it (their ids, and how many
   advertisers), and **what does the same job for this product**, named as a thing, not as advice. A lesson from one
   advertiser is a hunch: mark it so and still try it.
3. **The look of this set** (section 5).
4. **Left out**, a line each: what several ads do that this set can't or won't, and why.

```markdown
## Lessons

1. **An everyday paper with one wrong line on it.** R02, R05, R09 (3 advertisers): a receipt, a till slip, a timetable.
   You read it before you know it is an ad. Here: a boarding pass whose gate says "changed 4 times". → A01, A04
2. **One number, and nothing explains it.** R01, R07 (2 advertisers). The line under it only names the unit.
   Here: "47 min", what a user knew before the airport's board did (F03). → A02
3. **No product at all.** R04 (1 advertiser, a hunch): one sentence and a colour. → A06
```

Write in the ads that use each lesson once they exist. A lesson no ad uses, or an ad that uses none, needs a reason.

## 5. The look of the set

The ads of one set run in the same feed for the same company. Decide these before the first ad, from the user's own
pictures (section 3) and from what the lessons say, and write them in `lessons.md`:

- **Grounds**: three to five flat colours with their hex, the brand's own first. Give neighbouring ads different ones,
  so that the set does not read as one ad. Look at the measured colours of the references: if the whole market is dark
  blue, a light or a loud ground is the one that stands out.
- **Ink and one accent**, checked for contrast on every ground.
- **Type**: one family with a character for the headlines, used in all ads, and a second only for things that need it (a
  typewriter face on a receipt). Use the product's own typeface if you can get its file. Otherwise take an open one:
  what do the references use, condensed capitals, a wide grotesque, a serif, handwriting? Choose for this product, and
  not the system font.
- **The product's own thing** from section 3, and one way of drawing: flat shapes, or paper with a shadow, or outlines.

Put it in `look.css` in the ads folder, and start every ad with it:

```bash
mkdir -p assets/fonts    # an open font, by its name on fontsource.org: all weights in one file, or one weight
curl -sfL -o assets/fonts/bricolage.woff2 "https://cdn.jsdelivr.net/fontsource/fonts/bricolage-grotesque:vf@latest/latin-wght-normal.woff2"
curl -sfL -o assets/fonts/courier-prime.woff2 "https://cdn.jsdelivr.net/fontsource/fonts/courier-prime@latest/latin-400-normal.woff2"
```

```css
@font-face { font-family: Bricolage; src: url(assets/fonts/bricolage.woff2) format('woff2'); font-weight: 200 800 }
.ad { --ink: #16130f; --paper: #f6efe2; --sun: #ffd23e; --brand-dark: #0b3b2e; color: var(--ink); font-family: Bricolage, sans-serif }
```

Never the colours, the typeface and the way of drawing of one reference together: that is its look, and it is theirs.

## 6. Use it

- **Start each ad from a lesson and the user's thing**, then take the reference's skeleton for the layout. Before you
  write any HTML, say in one sentence what someone sees at a glance. If that is "a headline and a phone", go back to
  the lessons.
- **Put the effort into the one thing they look at.** A receipt needs paper, a torn edge, a typewriter face and real
  lines on it; a map needs its places. Drawn halfway, it is a grey box.
- **`ad-gen compare` shows both ads at a glance.** Yours should hold as much of the eye as the one it follows. If it goes
  grey where the reference still has a shape, make its main thing bigger, lighter against its ground, or fewer.

Honesty comes first here too. A receipt, a map or a note is a thing anyone can draw. A forum post, a news story, a
message or a review that never existed is an invented person: take what it teaches and draw something else.

## 7. Learn from what happened

The ads folder is kept between jobs, and so is `lessons.md`. When the user comes back with results (the page exports
`ad-results.csv`), or just says which ads did well:

- write under each lesson what its ads did: "A01 sold at €21 a customer, A04 was stopped on day 10";
- a lesson that won twice leads the next wave, with a new idea and a new thing; one that lost twice goes to Left out;
- look for new references again. The market has moved, and `refs` shows the old and the new side by side.

When the user rejects or prefers an ad, that is a result too: write down what they said.
