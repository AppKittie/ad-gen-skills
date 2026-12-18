# Ideas, not variations

Rule 2: Meta treats the same picture with new text as the same ad. A test only teaches you something when each ad
is a different idea: a different situation, a different screen, a different reason to care. Write more ideas than
you need, cut the weak and the duplicates, then build.

## Where ideas come from

| Angle | The viewer thinks | Screens that carry it |
| --- | --- | --- |
| The product doing its job | "that's what it does" | `app`, `recording`, `lock` (a notification with the result), `widgets` |
| A number that surprises | "wait, really?" | `lock`, `search` card, `calculator`, `widgets`, `stocks` |
| The question people already ask | "I wondered that" | `search` (the query), `chat` (the prompt), `messages` (a friend asks) |
| A moment in their life | "that's me" | `messages` (family, a co-founder), `reminders`, `notes`, `mail` |
| The cost of not having it | "I should stop doing that" | `reminders` (the to-do that never ends), `calculator` (the hours or money lost), `notes` |
| A rival's move | "I'm falling behind" | `lock` ("Your competitor just…"), `mail`, `stocks` |
| Choices and features | "I can turn that on" | `settings` (switches), `notes` (a checklist) |
| Timing | "this is about now" | seasonal scenes (Christmas dinner, a snowy desk), dates on the screen |

Mix audiences as well as angles: who would stop for this, and in what moment of their day? The scene sets the
moment (a kitchen at 7:58, a desk at 23:08, a train), the screen carries the idea, the headline names it.

## A concept card

Write each idea down before building it (a list in `research/concepts.json`, or straight into the specs):

```json
{
  "id": "A04",
  "idea": "A rival's 90-day-old ad is still running, which means it pays; you can see it before you spend.",
  "audience": "app founders running their first Meta tests",
  "layout": "lock",
  "headline": "Your rival's ad has run <em>142 days</em>",
  "screen": "Lock screen, 08:12. Notification from the brand: 'FitPlan's ad still running after 142 days. 3 new ads this week.'",
  "scene": "morning-kitchen: coffee, a plant, early light",
  "facts": ["F02", "F05"],
  "why_it_converts": "Long-running ads are proof that something pays; the founder wants that list.",
  "primary_text": "…",
  "cta": "LEARN_MORE"
}
```

## Critique before you build

Score every card 1–5 on each line; rewrite or cut anything with a 1 or 2:

1. **Distinct**: is it a different idea from every other card, not the same picture with new words?
2. **True**: is every number on the screen in `facts.csv` with its date? Is the offer exactly as charged?
3. **Clear in one second**: would someone get it from the headline and the top of the phone alone?
4. **Shown, not labelled**: does the screen show the product doing its job, without arrows or explanations?
5. **Native**: would this screen look normal on a real iPhone (real app chrome, realistic times and names)?
6. **Feed-safe**: is the key content in the top 490 pt of the screen?
7. **Plain**: no puns, no hype words, no "not X but Y"; it would make sense translated.
8. **Worth paying for**: would the person in the audience column stop, and does the ad promise something the
   landing page delivers?

Then pick a first wave (about 10 ideas, spread across angles, screens and audiences) and keep the rest for later
waves: rule 5 kills losers after 7–10 days, and each kill frees a slot for the next idea.

## Wave plan

- Wave 1: the 10 strongest, at €50–100 a day each (€500–1,000 a day, about €3,500–7,000 for 7 days).
- Ideas that need context (a price-led ad, a "you visited, here's the refund policy" ad) suit retargeting.
- Seasonal ideas run only in their window (say so in the spec's `idea`).
