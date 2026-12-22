<p align="center">
  <img src="docs/media/hero.webp" alt="A wall of generated ads playing, one tall and six smaller: a cat holding up a letter that says Our bad, a headline over a phone with a revenue chart, a route drawn as a long cat with seven stops, a newspaper front page, a question over two green eyes, a $49 price poster with its bill, and a typed question answered by three circles. Each gives way to another ad" width="100%">
</p>

<h1 align="center">Ad Gen Skills</h1>

<p align="center">
  <b>Claude Code finds the ads that keep running in your market, and remakes them for your app.</b><br>
  Real ads in, your own ads out: images <i>and</i> videos for Meta, Instagram and TikTok, App Store screenshot sets
  for <a href="#apple-search-ads">Apple Search Ads</a>, in the languages you sell in.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/appkittie-ad-gen"><img src="https://img.shields.io/npm/v/appkittie-ad-gen?color=069461&label=npx%20appkittie-ad-gen" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-069461" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-d97757" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/Agent%20Skills-Codex%20%C2%B7%20Cursor%20%C2%B7%20Gemini%20%C2%B7%20Copilot-0b1220" alt="Works with Agent Skills agents">
  <a href="https://www.appkittie.com"><img src="https://img.shields.io/badge/data-AppKittie%20MCP-069461" alt="AppKittie MCP"></a>
</p>

<p align="center">
  <a href="#meta-instagram-and-tiktok-ads">Meta ads</a> ·
  <a href="#apple-search-ads">Apple Search Ads</a> ·
  <a href="#your-ads-in-other-languages">Languages</a> ·
  <a href="#install">Install</a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#the-engine">Engine</a> ·
  <a href="#faq">FAQ</a>
</p>

---

```bash
npx appkittie-ad-gen
```

One line installs the skill for Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode and Windsurf, gets its
engine ready and connects the [AppKittie MCP](https://www.appkittie.com) to Claude Code. In Claude Code you can add it
as a plugin instead:

```
/plugin marketplace add AppKittie/ad-gen-skills
/plugin install ad-gen@ad-gen-skills
```

Then ask:

> Make 8 Meta ads for https://apps.apple.com/app/id1234567890

> Make Apple Search Ads for https://apps.apple.com/app/id1234567890

## Meta, Instagram and TikTok ads

Tell Claude **"make me ads for &lt;your App Store link&gt;"**. The ad-gen skill looks up your rivals with the
[AppKittie MCP](https://www.appkittie.com), finds the image ads they have kept paying for over months, studies what
makes people look at each one and how it is built, and makes your ads from those lessons, with your own product, words,
numbers and look. Every ad comes as a
**4:5 image**, a **9:16 image** and a **7–15 second video** that builds up to it, with copy,
[translations](#your-ads-in-other-languages) and a launch plan. Where the long-running videos in your market aren't
filmed, it also makes **video ads**: familiar screens cut together, a recording of your live product under
subtitles, a clip you filmed yourself with its sound.
When it's done, Claude opens one page in your browser with all of it, each ad beside the ad it follows.

There are no templates. Every run starts from the ads that are running in your market that week, so two people
using this skill don't end up with the same ad. You can hand it ads and pictures of your own too: ads you like, ads that
worked for you, your screenshots. It studies those first.

<p align="center">
  <img src="docs/media/wall.png" alt="The twelve example ads as 4:5 stills, in three rows of four" width="100%">
</p>

<p align="center"><sub>Twelve ads Claude made with this skill for AppKittie itself (research from 18 Dec 2026, 76
credits). Each follows an image ad another app has kept running for three to five months: Cronometer's, Pocket's, Sewpal's, Google
Gemini's, EWA's, Natural Cycles', Deepstash's, Manychat's, Spark's, Paired's and Land id's. Specs, research and
every output are in <a href="examples/appkittie">examples/appkittie</a>.</sub></p>

## Apple Search Ads

<p align="center">
  <img src="docs/media/apple.webp" alt="An App Store search typed five times: video editor, jump cut, ai video editor, talking head video, ugc video editor. Each time the ad under it shows a different set of three screenshots, and a line names the set it is built like and how long that set ran" width="720">
</p>

On the App Store, an Apple ad is your app's row in the search results with the first three screenshots of a product
page under it. So the ad *is* the screenshots, and with custom product pages each search can get its own. Ask:

> Make Apple Search Ads for https://apps.apple.com/app/id6775648274

- **Real sets in.** AppKittie records the screenshot sets apps run as Apple ads, with the days each one ran. Claude
  keeps the long runners whose structures differ, and rebuilds each with your screens, words and numbers.
- **One set per search.** Each set's first screen answers its search in the searcher's words, so "jump cut" and "ugc
  video editor" get different screenshots.
- **App Store size.** Every screen is 1290×2796, ready to upload. A search result shows a screenshot at a quarter of
  that, so `ad-gen render` warns when the words get too small, and `ad-gen serp` draws each set inside a search
  result at phone size.
- **Ready to launch.** The page lists the steps: a custom product page per set in App Store Connect, an ad group per
  search in Apple Ads, and the ad that shows the page.

<p align="center">
  <img src="docs/media/apple-sets.png" alt="Five App Store search results for CutAI side by side, one per search, each with a different set of three screenshots" width="100%">
</p>

<p align="center"><sub>Five sets Claude made for CutAI, an AI video editor that isn't ours (21 Dec 2026, 66 credits).
Each follows a set another app ran: Splice's (382 days), TV Remote's (377), Captions' (352), Facetune's (254) and AI
Cleaner's (124). Specs and research are in <a href="examples/cutai-apple-ads">examples/cutai-apple-ads</a>.</sub></p>

## Your ads in other languages

Ask for the languages you sell in, while the ads are being made or any time after:

> Make these in French and Portuguese too.

<p align="center">
  <img src="docs/media/languages.png" alt="One ad in English, German and Spanish side by side: a cat holding up a letter headed Our bad, Unser Fehler and Culpa nuestra" width="100%">
</p>

<p align="center"><sub>A08 from the example, in English, German and Spanish.</sub></p>

- **Every word in the ad is translated**, and each language gets its own 4:5 image, 9:16 image and video in
  `kit/lang/<language>/` (an Apple set: its screens, for that localization of the product page).
- **The design stays the same.** Only the words change. A highlight moves to the translated word, and a line that
  runs longer shrinks until it fits. `ad-gen render` warns when a translation is missing or still doesn't fit.
- **On the page**, each ad gets a button per language, and `copy.csv` gets a headline column per language.
- Pictures of your product stay as they are.

## Why it works

An advertiser who keeps an ad running for months has tested it with their own money. Those ads are the best
brief you can get, and they look different in every market. On 18 Dec 2026, AppKittie's index held Meta ads from
non-game apps that had started 90 or more days earlier and were still being delivered:

| What we saw | What ad-gen does with it |
| --- | --- |
| **60,970 image ads and 63,437 video ads** had lasted that long | It makes image ads first, and each one also plays as a video |
| In **54 image ads from 26 apps**: price posters, a headline over a phone, a big number, a grid, a route, a letter, a newspaper column, question cards, a customer's quote | It reads how each one is built and follows that, instead of drawing one format for everyone |
| **36 of the 54** were type, graphics and a picture of the product | Those it can rebuild exactly, with your screenshots and your numbers |
| In a closer look at **30 more from 16 apps** (22 Dec 2026), only **4** showed the app's own screen, and **7** looked like something else first: a receipt, a spreadsheet, a handwritten note, a phone notification | It asks what makes each ad worth a look, and what does the same job for your product, before it draws anything |
| The other 18 of the 54 were built on a photo of people or places | It uses your own photo if you have one, moves the structure onto type, or leaves it out and says so |
| **19 of 20 video ads** showed a person on camera or filmed footage | It doesn't pretend to film: you get the image ads in motion, video ads made of your real screens and recordings, a slot for a clip you film, and a script for what is worth shooting |
| On 21 Dec 2026, **45,813** live non-game iOS apps had Apple ads, and the screenshot sets we looked at ran for up to **382 days** | It follows those sets for your App Store searches, one set per search |

Running long shows an ad was kept, not that it made a profit. So the skill ends with a test plan, built on ten
rules from an operator who ran **589 Meta ads in 4 weeks**: one ad set per idea, seven days each, count your own sales.

## Install

Pick one way per machine. Claude Code shows a plugin and a copied skill side by side.

| | Install | Update |
| --- | --- | --- |
| **npx** (Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode, Windsurf) | `npx appkittie-ad-gen` | `npx appkittie-ad-gen@latest` |
| **Claude Code plugin** (brings the MCP with it) | `/plugin marketplace add AppKittie/ad-gen-skills`, then `/plugin install ad-gen@ad-gen-skills` | `/plugin marketplace update ad-gen-skills`, then `/plugin` → Installed → Update now (or turn on auto-update under Marketplaces) |
| **skills CLI** | `npx skills add AppKittie/ad-gen-skills -g` | `npx skills update` |
| **By hand** | `git clone https://github.com/AppKittie/ad-gen-skills.git` and copy `skills/ad-gen` into `~/.claude/skills/` | `git pull`, copy again |

`npx appkittie-ad-gen`:

1. copies the skill to `~/.agents/skills/ad-gen`, where Codex, Cursor, Gemini CLI, Copilot, OpenCode and Windsurf
   read skills, and links `~/.claude/skills/ad-gen` to it for Claude Code. `--project` puts both in the current
   folder instead, for a team to commit;
2. runs `ad-gen doctor`, which installs playwright-core into the skill and checks for a browser and ffmpeg;
3. adds the AppKittie MCP to Claude Code (`--no-mcp` leaves it alone). Open `/mcp`, pick **appkittie** and sign in
   once.

For any other agent, or to use an API key from
[Settings → API Keys](https://www.appkittie.com/settings/api-keys) instead of signing in, add the MCP yourself:
`https://mcp.appkittie.com/mcp`, HTTP, header `Authorization: Bearer YOUR_API_KEY`. In Claude Code:

```bash
claude mcp add --transport http appkittie https://mcp.appkittie.com/mcp \
  --header "Authorization: Bearer YOUR_API_KEY"
```

You need **Node 18+** and **Google Chrome** (or let `ad-gen doctor --install` download Chromium). Videos need
**ffmpeg** (`brew install ffmpeg`); Apple sets and stills don't.

## Use it

Type `/ad-gen` (`/ad-gen:ad-gen` when installed as a plugin) or just ask:

> Make 8 Meta ads for https://apps.apple.com/app/id1234567890

> Make ads like the ones my competitors keep running. My app is habitly.app, theirs are Streaks and Productive.

> Make Apple Search Ads for my app, one set each for "habit tracker" and "daily planner".

> Remake this ad for my product: https://appkittie.com/dashboard/ads/meta_ad_1702584877552021

> Translate wave 1 into German and Spanish.

Claude works through six steps and shows you its work as it goes:

```
1 Brief        your product, offer, audience, brand, and pictures of the product
2 References   your rivals' ads (or App Store sets) that have run for months, collected
3 Study        every ad and every picture of yours: what holds the eye, what several ads share,
               what does that job for your product, and the look of your set
4 Ads          one lesson and one idea each, on the structure of the ad it follows, compared with it
5 Videos       each Meta ad in motion, checked frame by frame, rendered with UI sounds
6 Show         one page, opened in your browser, with everything on it
```

### It learns from the ads it collects, and from yours

Claude looks at each ad three ways: at full size, at a glance (small and out of focus, about what you see while
scrolling), and by its measured colours.

<p align="center">
  <img src="docs/media/study.png" alt="Two pictures as Claude studies them, each large, then small and out of focus, with its colours and their shares. AppKittie's own page is 92% near-black and nothing of it is left at a glance. In the ad drawn from it, one white card with $2.0M on it still stands out" width="100%">
</p>

What it finds goes into `research/lessons.md`: what several of these ads do, which ones, and what does the same job for
your product. Every ad then starts from one of those lessons, and the page shows you which
([the example's lessons](examples/appkittie/research/lessons.md)). The file stays in your ads folder. Come back with
results, or just say which ads you liked, and the next set starts from what you both learned.

## The page you get

Every job ends the same way: Claude builds `kit/index.html` and opens it.

<p align="center">
  <img src="docs/media/gallery.png" alt="The page the skill opens at the end: three ad cards, each with the long-running ad it follows named under it, filters above and a link to the pre-launch checklist" width="100%">
</p>

- **Every ad plays.** Its video runs once as you scroll to it. Click for a full-size viewer with sound, in 9:16 or
  4:5, video or image, with arrow keys to step through the set. An Apple set shows its screens in a row, and the
  viewer steps through them.
- **Each ad names the ad it follows**: whose it is, how long it has run, how it is built, what it taught, and a link to
  see it.
- **Everything to launch.** The primary text, headline and URL to copy, every file a click away, and each
  translation behind a language chip.
- **Why these ads.** What the research found, and a checklist of what only you can confirm before spending.
- **What to do next.** A launch plan for Meta, Apple or both, and a results sheet that tells you what to scale and
  what to kill.

It's a plain HTML file next to your images and videos. No server, no account: zip the `kit/` folder and send it.

## What it takes from an ad, and what it never takes

| It takes | It never takes |
| --- | --- |
| The skeleton: what sits where, and what is biggest | The picture, screenshot, photo or illustration |
| What the headline does: asks, counts, offers, lists | The words |
| What carries the proof: a screen, a number, a list | The logo, the colours, the style |
| What makes you look: a thing you know with something odd on it, a number too exact to be a slogan | The very thing people know that brand by |

Side by side, yours reads as the same kind of ad and as another company's. `ad-gen compare` puts them side by
side so Claude checks exactly that.

## The engine

Claude writes each ad as a small HTML file, and a plain CLI renders it. You can run it yourself from your ads folder:

```bash
# point this at wherever your agent installed the skill
alias ad-gen="node ~/.claude/skills/ad-gen/scripts/ad-gen.mjs"
ad-gen doctor               # check Node, Playwright, a browser, ffmpeg
ad-gen new ads --example    # a folder with a finished example to learn from
ad-gen shot <url> <file>    # a picture of a web page as a phone shows it
ad-gen record <url> <f.mp4> # a smooth recording of your live site, for video ads
ad-gen refs                 # every ad you collected, and your own pictures: large, at a glance, with their colours
ad-gen render               # kit/feed/*.png 1080×1350, kit/story/*.png 1080×1920,
                            # kit/appstore/<set>-1.png … 1290×2796 for an Apple set
ad-gen serp                 # each Apple set inside an App Store search result
ad-gen compare              # each ad beside the ad it follows, and both at a glance
ad-gen strip A01            # frames every 0.5 s, to review motion
ad-gen video --jobs 4       # kit/video/{feed,story}/*.mp4, 30 fps H.264 + UI sounds
ad-gen all --jobs 4 --open  # everything, every language, then the page opens in your browser
```

An ad is its own HTML. This is the first example ad, trimmed:

```html
<link rel="stylesheet" href="look.css">  <!-- the set's fonts, shared by every ad -->
<style>
  .ad { background: #04241a; color: #fff }
  .col { height: 100%; display: flex; flex-direction: column; align-items: center;
         text-align: center; padding-top: calc(56px + var(--safe-top)) }
  h1 { margin-top: 36px; font-size: 118px; line-height: .96; font-weight: 800 }
  h1 em { font-style: normal; color: #0dc784 }
  .stage { position: relative; align-self: stretch; height: 716px; margin-top: auto }
  .card { position: absolute; left: 76px; right: 76px; top: 186px; background: #fff }
</style>
<div class="col">
  <div class="name"><img src="assets/cat.svg" alt=""> appkittie</div>
  <h1 data-in data-t="headline" data-fit="2">How much does<br><em>that app</em> make?</h1>
  <p class="sub" data-in data-t="sub">Revenue and download estimates for 4.5M+ apps.</p>
  <div class="go" data-in data-t="cta">Look up any app</div>
  <div class="stage">
    <ad-phone data-in src="assets/cal-ai-revenue.png" bar="light" w="640" show=".42">
    <div class="card" data-in data-over>
      <b data-count>$2.0M</b> <span data-t="unit">a month</span>
      …
    </div>
  </div>
</div>
```

An Apple set is the same kind of file with one `<section data-shot>` per screenshot and `"channel": "apple"` in its
spec ([apple-ads.md](skills/ad-gen/references/apple-ads.md)).

The engine adds what is hard to draw by hand: `<ad-phone>` (an iPhone around your screenshot or recording, or one
of thirteen native iOS screens drawn from data: a lock screen, iMessage, Notes, an AI chat, a search…),
`<ad-browser>`, `<ad-clip>` (a video you filmed, with its sound) and `<ad-mark>`. `data-t` marks the words a
translation replaces, `data-fit` refits a longer translation, `data-in` is the order things arrive in the video, and
`<section data-scene>` turns an ad into a video ad of several scenes. `render` warns when words run off the canvas,
are covered by something, run into other words, are too small to read on a phone, or sit where Stories and Reels put
their buttons. Details in [specs.md](skills/ad-gen/references/specs.md) and
[motion.md](skills/ad-gen/references/motion.md).

## Honest by design

- Every number on an ad comes from a dated, sourced facts file. Estimates say "est."
- No invented users, reviews, quotes, results or testimonials. No stock people, no AI people.
- Prices exactly as the store charges them, and a deadline only when there is one.
- Nothing of another advertiser's: the ads you follow are looked at, never copied, and never shipped with yours.
- Running long shows an ad was kept, not that it was profitable. Count your own purchases; the page's results
  sheet tells you what to scale and what to kill.

## FAQ

**Do I need AppKittie?** Yes: it's where your rivals' long-running ads, the estimates and the hooks come from.

**What does it cost?** The skill is free and MIT licensed. The research step spends AppKittie credits: the Meta
example above used 76, the Apple one 66.

**Isn't this copying?** It copies how an ad is built, the way a marketer studies what works: a headline over a
phone, a big number beside the product. It never copies the ad: your picture, words, numbers and look are your own.

**Which countries does the Apple data cover?** AppKittie sees Apple's ads where Apple publishes them, in the EU. The
sets you make work in every App Store country.

**Does it make video ads with people?** No. Most long-running video ads are filmed, and a render can't replace a
person talking. You get your image ads in motion, and a note on what is worth shooting.

**Does it work outside the App Store?** Yes. For a product on the web, `ad-gen shot` takes its pictures. App makers
get the most out of the AppKittie data.

**Linux or Windows?** Linux works: every push here renders the example ads on Ubuntu and installs the package with
npx. Screens use your system font there (install Inter for the closest look to SF Pro). Windows hasn't been tested
yet.

**Music?** It ships UI sounds only. Add music in Ads Manager if you want it.

## Credits

The testing rules come from joshiii999's post "How I run Meta ads: 589 ads in 4 weeks. The rules that survived".
Built by [AppKittie](https://www.appkittie.com), the app intelligence platform for founders and growth teams.

## License

[MIT](LICENSE). Use it, fork it, ship ads with it.
