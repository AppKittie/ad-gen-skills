// Default motion for each phone layout, used when a spec has no `video.beats`.
// Each returns the beats for motion-runtime.js; the selectors are the layout's own classes (layouts.mjs).
import { isVideo } from './page.mjs'

const nth = i => `:nth-child(${i + 1})`

// Default motion for an ad written as HTML: the first block is there from the first frame, the others arrive one
// after another (those marked data-in, else the canvas's own children), a number marked data-count counts up as
// its block lands, then each phone showing a native screen plays its own motion and each video plays.
// An ad in scenes (sections marked data-scene) does this scene by scene, each from its cut.
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}=(["'])(.*?)\\1`))?.[2]
export const freeBeats = (ad, html) => {
  // in page order, as the page numbers its videos (data-clip) and scenes (data-sn)
  let n = 0
  const tags = [...html.matchAll(/<ad-(?:phone|browser|clip)\b([^>]*)>/g)].map(m => ({
    at: m.index,
    screen: attr(m[1], 'screen'),
    clip: isVideo(attr(m[1], 'src')) ? n++ : null,
    start: +(attr(m[1], 'start') ?? 0),
  }))
  const scenes = [...html.matchAll(/<[a-z][\w-]*\s[^>]*?\bdata-scene(?=[\s=>])/gi)].map(m => m.index)
  const part = (from, to, within) => {
    const blocks = (html.slice(from, to).match(/\bdata-in\b/g) ?? []).length
    const moves = blocks || !within
    const arrived = moves ? 0.3 + Math.max(blocks - 1, 2) * 0.45 : 0.3
    return [
      ...(moves ? [{ do: 'arrive', scope: 'page', sel: blocks ? `${within}[data-in]` : '.ad > *', fx: 'rise', at: 0.3, stagger: 0.45, dur: 0.45 }] : []),
      ...tags
        .filter(t => t.at >= from && t.at < to)
        .flatMap(t => {
          const native = t.screen ? ad.screens?.[t.screen] : null
          return [
            // its first beat starts once the blocks have arrived, whatever came before it
            ...(native ? DEFAULT_BEATS[native.layout](native).map((b, i) => ({ ...b, screen: t.screen, ...(b.at !== undefined ? { at: b.at + arrived } : i ? {} : { at: arrived }) })) : []),
            ...(t.clip === null ? [] : [{ do: 'play', scope: 'page', sel: `[data-clip="${t.clip}"]`, at: t.start }]),
          ]
        }),
    ]
  }
  if (!scenes.length) return part(0, html.length, '')
  return [{ do: 'scenes', at: 0, list: scenes.map((at, i) => part(at, scenes[i + 1] ?? html.length, `[data-sn="${i}"] `)) }]
}

export const DEFAULT_BEATS = {
  // Notifications land newest on top, pushing the older ones down: the first alone until ~2 s, then 0.7 s apart.
  lock: s => [
    { do: 'show', sel: '.stack .note', nth: -1, fx: 'drop', push: true, at: 0.2 },
    ...(s.notifications.length > 1
      ? [{ do: 'show', sel: `.stack .note:nth-child(-n+${s.notifications.length - 1})`, fx: 'drop', order: 'reverse', push: true, at: 2, stagger: 0.7 }]
      : []),
    { do: 'pulse', sel: '.stack .note', nth: 0, gap: 0.3, amp: 0.04 },
  ],

  // Lines appear as if written, then the done items get ticked.
  notes: s => {
    const checks = s.blocks.some(b => b.kind === 'check' && b.items.some(i => i.done))
    return [
      { do: 'show', sel: '.doc > h2, .doc > p, .doc > .row, .doc > .rule', fx: 'rise', at: 0.3, stagger: 0.6, dur: 0.3, sound: 'tick' },
      ...(checks ? [{ do: 'check', sel: '.doc .ck.on', gap: 0.4, stagger: 0.6 }] : []),
    ]
  },

  // The list is there; the done ones get ticked and the open count drops.
  reminders: s =>
    s.items.some(i => i.on)
      ? [{ do: 'check', sel: '.list .circ.on', at: 0.6, stagger: 0.9, counter: '.head .count' }]
      : [{ do: 'show', sel: '.list .item', fx: 'rise', at: 0.3, stagger: 0.6 }],

  // The question is typed and sent, the tool runs, the answer streams in, then the next question is typed.
  chat: s => {
    const beats = []
    s.messages.forEach((m, i) => {
      const sel = `.thread > ${nth(i)}`
      if (m.role === 'user') beats.push({ do: 'compose', sel, cps: 15, pause: 0.5, ...(i ? { gap: 0.5 } : { at: 0.2 }) })
      else {
        if (m.tool) beats.push({ do: 'show', sel: `${sel} .tool`, fx: 'fade', gap: 0.35, dur: 0.25 }, { do: 'wait', dur: 0.45 })
        if (m.text) beats.push({ do: 'type', sel: `${sel} > p:first-of-type`, unit: 'word', wps: 14, gap: 0.05 })
        if (m.rows) beats.push({ do: 'show', sel: `${sel} tr`, fx: 'rise', gap: 0.1, stagger: 0.16, dur: 0.3, sound: false })
        if (m.after) beats.push({ do: 'type', sel: `${sel} > p:last-of-type`, unit: 'word', wps: 14, gap: 0.1 })
      }
    })
    if (s.input) beats.push({ do: 'type', sel: '.inputbar .field', cps: 15, keys: '.kb .k', gap: 0.6 })
    return beats
  },

  // The query is typed, suggestions fill in, the top one is tapped and the result card rises.
  search: s => [
    { do: 'type', sel: '.bar .box > span', at: 0.2, cps: 15, keys: '.kb .k' },
    ...(s.suggestions?.length ? [{ do: 'show', sel: '.sugs .sg', fx: 'fade', gap: -0.35, stagger: 0.1, dur: 0.2 }] : []),
    ...(s.card
      ? [
          ...(s.suggestions?.length ? [{ do: 'tap', sel: '.sugs .sg', nth: 0, gap: 0.45 }] : []),
          { do: 'show', sel: '.card', fx: 'rise', gap: 0.1 },
          // count the big figures (K, M, or 3+ digits), not prices or zeros
          ...(s.card.figs ?? [])
            .map((f, i) => (/\d(\.\d+)?[KMB]|\d{3,}/.test(f[1]) && !/\/mo/.test(f[1]) ? i : -1))
            .filter(i => i >= 0)
            .map((i, k) => ({ do: 'count', sel: '.card .fig .n', nth: i, ...(k ? { with: true } : { gap: -0.15 }), dur: 0.8 })),
        ]
      : []),
  ],

  // Bubbles one at a time: incoming after typing dots, outgoing with the send sound; cards count their number.
  messages: s => {
    const beats = []
    s.messages.forEach((m, i) => {
      const sel = '.thread > .bub'
      // first bubble at 0.1 s with no dots and alone for 1.5 s; then 1 s apart, 0.3 s of dots before incoming ones
      const when = i === 0 ? { at: 0.1 } : { gap: i === 1 ? 1.1 : m.from === 'in' ? 0.3 : 0.6 }
      if (m.from === 'in') beats.push({ do: 'show', sel, nth: i, fx: 'pop', origin: 'left bottom', typing: i === 0 ? 0 : 0.3, sound: 'receive', ...when })
      else beats.push({ do: 'show', sel, nth: i, fx: 'pop', origin: 'right bottom', sound: 'send', ...when })
      if (m.card) beats.push({ do: 'count', sel: '.thread > .bub .cn', nth: s.messages.slice(0, i).filter(x => x.card).length, gap: -0.2, dur: 1 })
    })
    if (s.delivered) beats.push({ do: 'show', sel: '.deliv', fx: 'fade', gap: 0.15, sound: false })
    return beats
  },

  // The unread mail arrives at the top of the inbox.
  mail: s => {
    const unread = s.mails.filter(m => !m.read).length
    return unread
      ? [{ do: 'show', sel: `.list .m:nth-child(-n+${unread})`, fx: 'drop', order: 'reverse', push: true, at: 0.2, stagger: 1.5, sound: 'mail' }]
      : [{ do: 'show', sel: '.list .m', fx: 'rise', at: 0.3, stagger: 0.2 }]
  },

  // Rows load, charts draw, prices count, the change pills pop.
  stocks: s => [
    { do: 'show', sel: '.list .r', fx: 'fade', at: 0.2, stagger: 0.5, dur: 0.25, sound: 'tick' },
    ...(s.rows.some(r => r.spark) ? [{ do: 'draw', sel: '.list .r svg', with: true, stagger: 0.5, dur: 0.8 }] : []),
    // only prices with digits count (a country code or a word does not)
    ...s.rows.flatMap((r, i) => (/\d/.test(r.p) ? [{ do: 'count', sel: '.list .r .p', nth: i, at: 0.2 + i * 0.5, dur: i ? 0.8 : 1 }] : [])),
    { do: 'show', sel: '.list .r .chg', fx: 'pop', at: 1.1, stagger: 0.5, dur: 0.3, sound: false },
  ],

  // The sum is keyed in, the answer appears at once (as a calculator does) and swells.
  calculator: s => [
    { do: 'type', sel: '.disp .expr', at: 0.3, cps: 7, keys: '.pad .b', caret: false },
    { do: 'show', sel: '.disp .res', fx: 'fade', gap: 0.45, dur: 0.12, sound: 'tick' },
    { do: 'pulse', sel: '.disp .res', gap: 0.1, origin: 'right center', amp: 0.07 },
  ],

  // Widgets settle on the home screen, their numbers count up and the charts draw.
  widgets: s => [
    { do: 'show', sel: '.wgt', fx: 'pop', at: 0.2, stagger: 0.8, dur: 0.45 },
    { do: 'count', sel: '.wgt .wn', gap: -0.95, stagger: 0.8, dur: 1.2 },
    ...(s.widgets.some(w => w.spark) ? [{ do: 'draw', sel: '.wgt svg.spark', with: true, stagger: 0.8, dur: 1.2 }] : []),
    ...(s.widgets.some(w => w.delta) ? [{ do: 'show', sel: '.wgt .wd', fx: 'rise', gap: -0.2, stagger: 0.8, sound: false }] : []),
    ...(s.widgets.some(w => w.rows) ? [{ do: 'show', sel: '.wgt .wr', fx: 'rise', with: true, stagger: 0.5, sound: 'tick' }] : []),
  ],

  // Values load one row at a time, then the switches flip on.
  settings: s => {
    const rows = s.groups.flatMap(g => g.rows)
    return [
      ...(rows.some(r => r.on === undefined && r.value) ? [{ do: 'show', sel: '.groups .sv', fx: 'fade', at: 0.3, stagger: 0.5, sound: 'tick' }] : []),
      ...(rows.some(r => r.on) ? [{ do: 'toggle', sel: '.tg.on', gap: 0.3, stagger: 0.8, ...(rows.some(r => r.on === undefined && r.value) ? {} : { at: 0.5 }) }] : []),
    ]
  },

  // Your app's screenshot scrolls back up into place; hotspots get tapped one by one.
  app: s => [
    { do: 'move', sel: '.shot-img', y: -160, at: 0.2, dur: 1.6, ease: 'inOut' },
    ...(s.hotspots?.length ? [{ do: 'tap', sel: '.hot', gap: 0.4, stagger: 1 }] : []),
  ],

  // The recording plays, then rests on its last frame (the still).
  recording: s => [{ do: 'play', at: 0 }, ...(s.hotspots?.length ? [{ do: 'tap', sel: '.hot', at: 0.5, stagger: 1 }] : [])],
}
