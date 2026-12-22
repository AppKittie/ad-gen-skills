# Launch: from kit/ to a running test

## What you hand over

```
kit/index.html             the page to open first: all of the below, plus the launch plan and a results sheet
kit/feed/<id>.png          1080×1350 (4:5) for Feeds
kit/story/<id>.png         1080×1920 (9:16) for Stories and Reels, and the video's thumbnail
kit/video/story/<id>.mp4   9:16 video for Stories, Reels and TikTok
kit/video/feed/<id>.mp4    4:5 video, for a later video test in Feeds
kit/lang/<xx>/…            the same, with its words translated
kit/refs/                  the pictures of the ads yours follow, for the page
kit/copy.csv               primary text, headline, description, CTA, URL per ad
```

`ad-gen gallery --open` builds the page and opens it in the user's browser. On it, each ad plays its 4:5 video
once as it scrolls into view and names the long-running ad it follows, with that ad's picture and a link to it; a
click opens a viewer with sound that steps through the ads and switches between the 9:16 and 4:5 video and image;
the language chips swap in a translation's renders. Under the ads it shows
`handover.json`'s research findings and its to-do list as a checklist, then the plan below and the results sheet.
It reads its media from the folders beside it, so send or zip the whole `kit/` folder, not the page alone.

## Meta Ads Manager

1. **One campaign per country** (rule 1), Sales objective (or App promotion for an app), Advantage+ placements on.
2. **One ad set per ad** at €50–100 a day. Never add a new ad to a running ad set.
3. **One ad per ad set**, with placement asset customization: the 4:5 image for Feeds, the 9:16 **video** for
   Stories and Reels, with the 9:16 image as the video's thumbnail (the video is the same idea, so it shares the ad).
4. Primary text, headline, description and CTA from `copy.csv`; the URL with its `utm_content=<id>`.
5. Turn off Advantage+ creative enhancements that change the picture (they relabel and recrop it).
6. Check the preview in Reels: the caption and button cover the bottom ~400 px of the 9:16 frame.

For a still that is already running, don't swap in the video (rule 1); once it wins, test its video as a duplicate
ad set with the video in every placement, same budget, 7 days.

## Counting and deciding

- Count purchases in your own data (rule 4): your database, Stripe, RevenueCat or your MMP, grouped by the
  `utm_content` the visitor arrived with. For iOS app installs, Meta's own numbers are modelled (SKAdNetwork/AEM);
  treat them as a hint and lean on your revenue data.
- Day 7: profitable and out of budget yesterday → +40%. Profitable with budget left → leave it. Below break-even →
  give it 3 more days, then kill (rule 5). The page's results sheet does this arithmetic.
- No budget change more often than every 12 hours (rule 3).
- Each kill frees a slot for the next idea in the queue.
- When the results are in, write them under the lessons they tested in `research/lessons.md` (study.md, section 7). The
  next job starts from that file.

## Winners

- Tired (cost per purchase creeping up on the same audience): the same idea in a new look (rule 9). Follow
  another reference with it, and launch it as a new ad set.
- Next country: same ad, words translated (rule 10). Add `translations` to the spec and run
  `ad-gen render --lang de` and `ad-gen video --lang de`. A product picture keeps its own language unless the
  user has one in the market's language.

## TikTok

The 9:16 videos run as TikTok ads as they are. TikTok's caption and buttons cover the bottom ~20% and a strip on the
right edge, so keep the key number above y 1500 and clear of x > 950. Upload the 9:16 still as the cover image.
