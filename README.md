<p align="center">
  <img src="docs/media/hero.gif" alt="Six generated video ads playing: a lock screen notification, a search, an AI chat, an iMessage thread, a watchlist and a note, each in a cartoon scene" width="100%">
</p>

<h1 align="center">Ad Gen Skills</h1>

<p align="center">
  <b>Claude Code makes your next 50 ads.</b><br>
  Real market data in. Scroll-stopping phone-screen ads out: images <i>and</i> videos with motion and sound,<br>
  ready for Meta, Instagram and TikTok.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-069461" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-skill-d97757" alt="Claude Code skill">
  <img src="https://img.shields.io/badge/Agent%20Skills-compatible-0b1220" alt="Agent Skills compatible">
  <a href="https://www.appkittie.com"><img src="https://img.shields.io/badge/data-AppKittie%20MCP-069461" alt="AppKittie MCP"></a>
</p>

---

Tell Claude **"make me ads for &lt;your App Store link&gt;"**. The ad-gen skill researches what already wins in your niche
with the [AppKittie MCP](https://www.appkittie.com), writes ten genuinely different ideas, and renders each one as a
cartoon scene around a phone showing a screen people read every day: a notification landing, a friend's iMessage, a
search being typed, an answer from an AI, your own app. Every ad comes as a **4:5 image**, a **9:16 image** and a
**7–15 second video** where the screen plays out and lands on the number that matters, with UI sounds, translations,
copy and a launch plan. When it's done, Claude opens one page in your browser with all of it.

No stock footage, no AI faces, no templates you've seen a thousand times. Every pixel is rendered locally from a
small JSON spec, so it's exact, repeatable and yours.

<p align="center">
  <img src="docs/media/stills.png" alt="The six example ads as 4:5 stills" width="100%">
</p>

<p align="center"><sub>Six ads Claude made with this skill for AppKittie itself, from live AppKittie data (17 Dec 2026, 132
credits). Specs, research and every output are in <a href="examples/appkittie">examples/appkittie</a>.</sub></p>

## Why it works

The format follows ten rules from an operator who ran **589 Meta ads in 4 weeks**, and research on hundreds of
long-running ads:

| Rule | What it means here |
| --- | --- |
| **Test ideas, not variations** | Same picture, new words is the same ad to Meta. Every ad here is its own idea with its own scene. |
| **Show it, don't label it** | Arrows explaining a product took ROAS from 4.53 to 0.96. The phone shows the product doing its job instead. |
| **Cartoon beats photoreal** | Illustrated ads scored 4.62 against 1.23 for photoreal AI people. 52 hand-drawn scenes are included. |
| **Wrap it in a phone screen** | Lock screens, notes and input fields are things people already read. In 47 SaaS image ads studied, nobody used iMessage, Notes, a calculator or a search bar. |
| **Translate, don't redesign** | Winners ran in 16 languages with only the headline changed. `--lang de` does exactly that. |

And for video: of **48 long-running video ads** studied frame by frame, none ran under 7 seconds, the good ones change
something on screen within half a second and land their number by second three, and the longest runners had no end
card. The motion engine bakes those timings in.

## Install

**Claude Code plugin** (brings the AppKittie MCP with it):

```
/plugin marketplace add AppKittie/ad-gen-skills
/plugin install ad-gen@ad-gen-skills
```

Then open `/mcp`, pick **appkittie** and sign in once.

**Agent Skills CLI** (Claude Code, Cursor, Codex and other skills-aware agents):

```bash
npx skills add AppKittie/ad-gen-skills
```

**By hand:**

```bash
git clone https://github.com/AppKittie/ad-gen-skills.git
cp -r ad-gen-skills/skills/ad-gen ~/.claude/skills/
```

With the CLI or by hand, connect the AppKittie MCP yourself, using an API key from
[Settings → API Keys](https://www.appkittie.com/settings/api-keys):

```bash
claude mcp add --transport http appkittie https://mcp.appkittie.com/mcp \
  --header "Authorization: Bearer YOUR_API_KEY"
```

You need **Node 18+**, **ffmpeg** (`brew install ffmpeg`) and **Google Chrome** (or let `ad-gen doctor --install`
download Chromium). macOS gives you SF Pro, the real iPhone font. Claude runs `ad-gen doctor` on first use and fixes
what it can.

## Use it

Type `/ad-gen` (`/ad-gen:ad-gen` when installed as a plugin) or just ask:

> Make 10 Meta ads for https://apps.apple.com/app/id1234567890

> Turn assets/onboarding.mov into a Reels ad that says "Set up in 30 seconds"

> A03 is getting tired. Same idea, new scene.

> Translate wave 1 into German and Spanish.

Claude works through six steps and shows you its work as it goes:

```
1 Brief      your product, offer, audience, brand (from the App Store via AppKittie)
2 Research   competitors' ads that ran 60+ days, their videos frame by frame, hooks, reviews
3 Ideas      15+ drafts, critiqued, the 10 strongest kept: one idea each, real numbers only
4 Stills     a spec per ad, rendered, looked at, fixed
5 Videos     beats per ad, checked frame by frame, rendered with UI sounds
6 Show       one page, opened in your browser, with everything on it
```

## The page you get

Every job ends the same way: Claude builds `kit/index.html` and opens it.

<p align="center">
  <img src="docs/media/gallery.png" alt="The page the skill opens at the end: three ad cards, each a cartoon scene around a phone, with filters above and a link to the pre-launch checklist" width="100%">
</p>

- **Every ad plays.** Its video runs once as you scroll to it. Click for a full-size viewer with sound, in 9:16 or
  4:5, video or image, with arrow keys to step through the set.
- **Everything to launch.** The primary text, headline and URL to copy, every file a click away, and each
  translation behind a language chip.
- **Why these ads.** What the research found, and a checklist of what only you can confirm before spending.
- **What to do next.** A launch plan, and a results sheet that tells you what to scale and what to kill.

It's a plain HTML file next to your images and videos. No server, no account: zip the `kit/` folder and send it.

## 13 phone screens

| | | |
| --- | --- | --- |
| **Lock screen**: news lands (a sale, a rival's move) | **iMessage**: someone asks, the phone answers | **Notes**: a plan, a shortlist with numbers |
| **AI chat**: a prompt typed, an answer streamed | **Search**: the question people type, the answer card | **Mail**: inbox proof |
| **Reminders**: habits, to-dos, things to stop doing | **Calculator**: math that persuades | **Watchlist**: a ranking, a comparison |
| **Widgets**: the number you check every day | **Settings**: features as switches | **Your app**: a real screenshot, scrolling |
| **Screen recording**: your app in motion, inside the cartoon phone | | |

## The engine

Claude drives it, but it's a plain CLI you can run yourself from your ads folder:

```bash
# point this at wherever your agent installed the skill
alias ad-gen="node ~/.claude/skills/ad-gen/scripts/ad-gen.mjs"
ad-gen doctor               # check Node, Playwright, a browser, ffmpeg
ad-gen new ads --example    # a folder with a finished example to learn from
ad-gen scenes               # every scene and wallpaper, by name
ad-gen render               # kit/feed/*.png 1080×1350, kit/story/*.png 1080×1920
ad-gen strip A01            # frames every 0.5 s, to review motion
ad-gen video --jobs 4       # kit/video/{feed,story}/*.mp4, 30 fps H.264 + UI sounds
ad-gen all --jobs 4 --open  # everything, every language, then the page, opened in your browser
```

An ad is one JSON file. This is the first example ad, with its motion:

```json
{
  "id": "A01",
  "layout": "lock",
  "scene": "kitchen-steam",
  "theme": "light",
  "headline": "Your rival just launched <em>65 new ads</em>",
  "screen": {
    "wallpaper": "wall-sunrise-sea",
    "date": "Thursday, December 17",
    "time": "7:42",
    "notifications": [
      {
        "title": "AppKittie",
        "text": "Imprint started <b>65 new Meta ads</b> in the last 7 days.",
        "when": "now"
      },
      {
        "title": "AppKittie",
        "text": "Deepstash started <b>11 new Meta ads</b> in the last 7 days.",
        "when": "2m ago"
      }
    ]
  },
  "video": {
    "beats": [
      { "do": "show", "sel": ".stack .note", "nth": -1, "fx": "drop", "at": 0.2 },
      { "do": "show", "sel": ".stack .note", "nth": 0, "fx": "drop", "push": true, "at": 2.0 },
      { "do": "pulse", "sel": ".stack .note", "nth": 0, "gap": 0.35, "amp": 0.035 }
    ],
    "hold": 3.6
  }
}
```

The video always ends on the still: every beat starts from the finished picture and works out what wasn't there yet,
so motion can only reveal what the still shows. Beats include `type` (with real key presses and pop-up letters),
`compose`, `show` (drop, pop, rise, push), `count` (units and all: 122K → 587K → 1.32M), `tap`, `check`, `toggle`,
`draw`, `pulse`, `move` and `play` (for screen recordings). Sounds are synthesised from the beats, so there's nothing
to license. Details in [motion.md](skills/ad-gen/references/motion.md).

## Honest by design

- Every number on a screen comes from a dated, sourced facts file. Estimates say "est."
- No invented users, reviews, quotes, results or testimonials.
- Prices exactly as the store charges them.
- Running long shows an ad was kept, not that it was profitable. Count your own purchases; the page's results
  sheet tells you what to scale and what to kill.

## FAQ

**Do I need AppKittie?** For the research step, yes: it's where the competitor ads, estimates and hooks come from.
The engine itself runs without it if you bring your own numbers.

**What does it cost?** The skill is free and MIT licensed. The research step spends AppKittie credits: the example
above used 132.

**Does it work outside the App Store?** Yes. SaaS, e-commerce, anything with a phone moment. App makers get the most
out of the AppKittie data.

**Linux or Windows?** Linux works: every push here renders the example ads on Ubuntu. Screens use your system font
there (install Inter for the closest look to SF Pro). Windows hasn't been tested yet.

**Music?** It ships UI sounds only, which is what long-running screen ads use. Add music in Ads Manager if you
want it.

**Can I draw my own scenes?** Yes: flat SVG, one file, rules in [specs.md](skills/ad-gen/references/specs.md).

## Credits

The ten rules come from joshiii999's post "How I run Meta ads: 589 ads in 4 weeks. The rules that survived". Built by
[AppKittie](https://www.appkittie.com), the app intelligence platform for founders and growth teams.

## License

[MIT](LICENSE). Use it, fork it, ship ads with it.
