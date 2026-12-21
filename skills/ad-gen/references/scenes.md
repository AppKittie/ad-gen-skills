# The cartoon phone style

One fixed look the engine can draw from a spec alone, with no `ads/<id>.html`: a flat cartoon room, a hand holding
an iPhone, and a native screen on it. Use it when the ad you follow is a phone-in-hand demo, or when the user has
no screenshots, photos or site to show. It is one style among many: never make a whole set in it.

## Spec

```json
{
  "id": "A07",
  "layout": "lock",
  "scene": "night-desk",
  "theme": "dark",
  "headline": "Your rival just started <em>Meta ads</em>",
  "hand": { "skin": "#8d5a3b", "shade": "#6e4129", "sleeve": "#2f9e6e" },
  "screen": { "…": "the layout's fields (specs.md, Native screens)" },
  "translations": { "de": "Dein Konkurrent schaltet jetzt <em>Meta-Ads</em>" }
}
```

- `layout` and `screen`: one of the thirteen native screens.
- `headline`: one or two lines, centred, about 8 words. It is the only text that changes in a translation, so
  `translations.de` is a string. `<em>` colours a phrase. Longer headlines shrink to fit two lines.
- `theme`: `"light"` (morning, office, outdoors: navy headline) or `"dark"` (night: white).
- `hand`: vary skin tones across ads. `"hand": false` hides it. `render` warns when the hand or a front prop covers
  text on the screen.
- Placement: `"phoneTop": {"feed": 330, "story": 600}`, `"phoneShift": {"feed": 70}`, `"headTop"`/`"headBottom"`,
  `"headlineSize": {"all": 64}`, `"handY": {"feed": 1200}`, `"front": "<scene>"` (a prop layer over the phone).
- The phone runs off the bottom: in 4:5 only the top ~490 pt of the screen shows, so what matters sits there.
- `idea`, `reference`, `wave`, `facts`, `copy` and `video` work as in specs.md.

## Scenes

`ad-gen scenes` writes `out/scenes.png`: the 52 library scenes (desks at night, kitchens in the morning, offices, a
train, a garden at dawn…) and 9 wallpapers, by name. "· moves" means the scene has its own motion in videos. Use a
name in `scene`, or a wallpaper in a lock or widgets screen. Each ad gets its own scene.

### Drawing a scene (`scenes/<name>.svg` in the ads folder)

Flat cartoon, hand-written SVG, `viewBox="0 0 1080 1920"`. The feed centre-crops it (scene y 285–1635 becomes canvas
y 0–1350).

| Band (scene coordinates) | Feed | Story | Use it for |
| --- | --- | --- | --- |
| y 0–285 | hidden | above the headline | ceiling, sky, hanging lamps, bunting |
| y 330–580 | under the headline | under the headline | **calm**: plain wall, sky, gradient. Nothing crossing x 140–940 |
| y 560–640, x < 200 or > 880 | peeks round the phone's top corners | same | the best spot for a detail: cat ears, plant tips, steam, a moon |
| x < 125 or > 955, y 600–1640 | beside the phone | x < 73 or > 1007 | props: window edge, plant, lamp, mug, shelf |
| x 125–955, y > 600 | behind the phone | behind the phone | nothing worth drawing |

- Flat shapes, no outlines, no gradients except a soft sky. One light source at most. 6–9 colours.
- People stay simple: round heads, no detailed faces, from behind or in profile, at the sides.
- **No text, logos or numbers in scenes. No arrows, circles or labels pointing at anything.**
- Under ~15 KB. Name it after what it shows: `train-window.svg`.
- Wallpapers (lock, widgets) are scenes at `viewBox="0 0 393 852"`: subject in y 0–250 (the clock covers 70–200),
  y 240–500 quiet and darkish so notifications read.
- Scene motion: give an element a class (`class="m-steam"`) and put CSS keyframes in `scenes/<name>.css` or
  `motion/<id>.css` (motion.md).
