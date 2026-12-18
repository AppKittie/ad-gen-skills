// One function per phone screen. Each takes the spec's `screen` object (and the page's context: svg() for
// wallpapers, asset() for project images, brand, frames for a recording) and returns the 393x852pt screen HTML.
// Text fields accept inline <b>, <em> and <mark>; everything else is escaped by the spec author's restraint.
import { mark, appIcon, statusBar } from './parts.mjs'

const chevron = color => `<svg viewBox="0 0 12 21"><path d="M10.5 1.5 2 10.5l8.5 9" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const glass = color => `<svg viewBox="0 0 17 17"><circle cx="7" cy="7" r="5.6" stroke="${color}" stroke-width="2" fill="none"/><path d="m11.2 11.2 4.4 4.4" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/></svg>`
const check = `<svg viewBox="0 0 12 12"><path d="M2 6.4 4.8 9 10 3" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const share = c => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 11v8.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V11"/></svg>`
const dots = c => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="7.5" cy="12" r=".6" fill="${c}"/><circle cx="12" cy="12" r=".6" fill="${c}"/><circle cx="16.5" cy="12" r=".6" fill="${c}"/></svg>`

export const keyboard = ({ suggestions = ['"the"', 'I', 'The'], dark = false } = {}) => `
<div class="kb">
  <div class="sug">${suggestions.map(s => `<span>${s}</span>`).join('')}</div>
  <div class="krow">${'qwertyuiop'.split('').map(k => `<div class="k">${k}</div>`).join('')}</div>
  <div class="krow">${'asdfghjkl'.split('').map(k => `<div class="k">${k}</div>`).join('')}</div>
  <div class="krow"><div class="k wide">⇧</div>${'zxcvbnm'.split('').map(k => `<div class="k">${k}</div>`).join('')}<div class="k wide">⌫</div></div>
  <div class="krow"><div class="k num">123</div><div class="k space">space</div><div class="k ret">return</div></div>
</div>`

// ---------- lock screen ----------
// screen: { wallpaper, date, time, top (pt where the stack starts), dark (glass style),
//   notifications: [{title, text, when, icon}] } (icon: HTML in place of the brand's mark, e.g. <img src="assets/mail.png">)
export const lock = (s, ctx) => `
<div class="lock ${s.dark ? 'dark-glass' : ''}">
  <div class="wall">${ctx.svg(s.wallpaper)}</div>
  ${statusBar({ color: '#fff', hideTime: true })}
  <div class="date">${s.date ?? 'Wednesday 16 December'}</div>
  <div class="clock">${s.time ?? '21:47'}</div>
  <div class="stack" style="top:${s.top ?? 250}px">
    ${s.notifications
      .map(
        n => `<div class="note">${n.icon ?? appIcon(38)}<div class="body"><div class="top"><span class="title">${n.title}</span><span class="when">${n.when ?? 'now'}</span></div><div class="text">${n.text}</div></div></div>`,
      )
      .join('')}
  </div>
</div>`

// ---------- notes ----------
// screen: { stamp, title, blocks: [{h2}|{p}|{rule:true}|{items:[{t, v, done, check}] , kind:'check'|'bullet'}] }
export const notes = s => `
<div class="app notes" style="--accent:${s.accent ?? '#e0a100'}">
  ${statusBar({ time: s.clock ?? '21:47' })}
  <div class="nav"><span class="back">${chevron(s.accent ?? '#e0a100')} Notes</span><span class="acts">${share(s.accent ?? '#e0a100')}${dots(s.accent ?? '#e0a100')}</span></div>
  <div class="stamp">${s.stamp ?? '16 December 2026 at 21:47'}</div>
  <div class="doc">
    <h1>${s.title}</h1>
    ${s.blocks
      .map(b => {
        if (b.h2) return `<h2>${b.h2}</h2>`
        if (b.p) return `<p>${b.p}</p>`
        if (b.rule) return `<div class="rule"></div>`
        return b.items
          .map(it => {
            const lead = b.kind === 'check' ? `<span class="ck ${it.done ? 'on' : ''}">${it.done ? check : ''}</span>` : `<span class="dot"></span>`
            return `<div class="row ${it.done ? 'done' : ''}">${lead}<span class="t">${it.t}</span>${it.v ? `<span class="v">${it.v}</span>` : ''}</div>`
          })
          .join('')
      })
      .join('')}
  </div>
</div>`

// ---------- reminders ----------
// screen: { list, accent, items: [{t, s, on}] }
export const reminders = s => `
<div class="app reminders" style="--accent:${s.accent ?? '#0a84ff'}">
  ${statusBar({ time: s.clock ?? '8:12' })}
  <div class="nav"><span class="back">${chevron(s.accent ?? '#0a84ff')} Lists</span><span class="acts">${share(s.accent ?? '#0a84ff')}${dots(s.accent ?? '#0a84ff')}</span></div>
  <div class="head"><span class="large-title">${s.list}</span><span class="count">${s.items.filter(i => !i.on).length}</span></div>
  <div class="list">
    ${s.items
      .map(i => `<div class="item ${i.on ? 'on' : ''}"><span class="circ ${i.on ? 'on' : ''}"></span><div class="it"><div class="t">${i.t}</div>${i.s ? `<div class="s">${i.s}</div>` : ''}</div></div>`)
      .join('')}
  </div>
</div>`

// ---------- AI chat with the keyboard up ----------
// screen: { title, messages: [{role:'user'|'ai', text, tool, rows:[[a,b]]}], input, inputTop }
export const chat = s => `
<div class="app chat">
  ${statusBar({ time: s.clock ?? '23:08' })}
  <svg class="menu" viewBox="0 0 24 24" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M4 8h16M4 16h10"/></svg>
  <div class="title">${s.title ?? 'New chat'}</div>
  <svg class="newc" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
  <div class="thread">
    ${s.messages
      .map(m => {
        if (m.role === 'user') return `<div class="u">${m.text}</div>`
        const tool = m.tool ? `<div class="tool">${mark(20, '5px')}${m.tool}</div>` : ''
        const rows = m.rows ? `<table>${m.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>` : ''
        const after = m.after ? `<p>${m.after}</p>` : ''
        return `<div class="a">${tool}${m.text ? `<p>${m.text}</p>` : ''}${rows}${after}</div>`
      })
      .join('')}
  </div>
  <div class="inputbar" style="top:${s.inputTop ?? 452}px">
    <div class="field">${s.input ? `${s.input}<span class="caret"></span>` : `<span class="placeholder">Ask anything</span>`}<span class="send"><svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg></span></div>
  </div>
  ${keyboard({ suggestions: s.suggestions })}
</div>`

// ---------- search field with suggestions ----------
// screen: { query, typed (bold completion style: suggestions are {pre, bold}), suggestions: [..], card: {title, text, figs:[[label, value]]}, cardTop }
export const search = (s, ctx) => `
<div class="app search">
  ${statusBar({ time: s.clock ?? '7:58' })}
  <div class="bar"><div class="box">${glass('#8e8e93')}<span>${s.query}<span class="caret"></span></span></div><span class="cancel">Cancel</span></div>
  <div class="sugs">
    ${(s.suggestions ?? []).map(g => `<div class="sg">${glass('#8e8e93')}<span>${g}</span></div>`).join('')}
  </div>
  ${
    s.card
      ? `<div class="card" style="top:${s.cardTop ?? 300}px"><div class="src">${mark(22)}${[s.card.source ?? ctx.brand.domain, ...(s.card.path ?? [])].join(' › ')}</div><div class="ct">${s.card.title}</div><div class="cd">${s.card.text}</div>${
          s.card.figs ? `<div class="figs">${s.card.figs.map(f => `<div class="fig"><div class="l">${f[0]}</div><div class="n">${f[1]}</div></div>`).join('')}</div>` : ''
        }</div>`
      : ''
  }
  ${s.keyboard === false ? '' : keyboard({ suggestions: s.kbSuggestions })}
</div>`

// ---------- iMessage ----------
// screen: { contact, initials, avColor, stamp, messages: [{from:'in'|'out', text, gap, card:{source, value, label, foot}}], delivered }
export const messages = s => `
<div class="app msgs">
  ${statusBar({ time: s.clock ?? '22:31' })}
  <div class="hdr"><div class="av" style="${s.avColor ? `background:${s.avColor}` : ''}">${s.initials ?? 'S'}</div><div class="who">${s.contact} ›</div></div>
  <span class="back">${chevron('#0a84ff')}</span>
  <div class="thread">
    <div class="stamp"><b>${s.day ?? 'Today'}</b> ${s.stamp ?? '22:29'}</div>
    ${s.messages
      .map(m => {
        if (m.card)
          return `<div class="bub ${m.from} card ${m.gap ? 'gap' : ''}"><div class="ci"><div class="cs">${mark(16)} ${m.card.source}</div><div class="cn">${m.card.value}</div><div class="cl">${m.card.label}</div></div>${m.card.foot ? `<div class="cf">${m.card.foot}</div>` : ''}</div>`
        return `<div class="bub ${m.from} ${m.gap ? 'gap' : ''}">${m.text}</div>`
      })
      .join('')}
    ${s.delivered ? `<div class="deliv">${s.delivered}</div>` : ''}
  </div>
</div>`

// ---------- Mail inbox ----------
// screen: { box, mails: [{from, time, sub, pre, read, mark}] }
export const mail = s => `
<div class="app mail">
  ${statusBar({ time: s.clock ?? '7:02' })}
  <div class="nav"><span class="back">${chevron('#0a84ff')} Mailboxes</span><span class="acts">Edit</span></div>
  <div class="head large-title">${s.box ?? 'Inbox'}</div>
  <div class="list">
    ${s.mails
      .map(
        m => `<div class="m"><span class="ud ${m.read ? 'read' : ''}"></span><div class="mb"><div class="mt"><span class="from">${m.mark === false ? '' : mark(20)}${m.from}</span><span class="tm">${m.time}</span></div><div class="sub">${m.sub}</div><div class="pre">${m.pre}</div></div></div>`,
      )
      .join('')}
  </div>
</div>`

// ---------- Stocks-style watchlist ----------
// screen: { title, date, list, rows: [{sym, co, spark:[numbers], p, chg, down}] }
const spark = (vals, color) => {
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * 70 + 1).toFixed(1)},${(30 - ((v - min) / (max - min || 1)) * 28 + 1).toFixed(1)}`).join(' ')
  return `<svg viewBox="0 0 72 32"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}
export const stocks = s => `
<div class="app stocks">
  ${statusBar({ time: s.clock ?? '9:41', color: '#fff' })}
  <div class="head"><div class="brand">${s.title ?? 'SaaS'}</div><div class="date">${s.date ?? '16 December'}</div>
    <div class="sbox">${glass('#8e8e93')}Search</div><div class="wl"><span>${s.list ?? 'Watchlist'}</span></div></div>
  <div class="list">
    ${s.rows
      .map(
        r => `<div class="r"><div class="nm"><div class="sym">${r.sym}</div><div class="co">${r.co}</div></div>${r.spark ? spark(r.spark, r.down ? '#ff453a' : '#30d158') : ''}<div class="px"><div class="p">${r.p}</div><span class="chg ${r.down ? 'down' : ''}">${r.chg}</span></div></div>`,
      )
      .join('')}
  </div>
</div>`

// ---------- Calculator ----------
// screen: { expr, res, dispBottom }
export const calculator = s => {
  const keys = [
    ['⌫', 'fn'], ['AC', 'fn'], ['%', 'fn'], ['÷', 'op'],
    ['7', ''], ['8', ''], ['9', ''], ['×', `op ${s.active === '×' ? 'on' : ''}`],
    ['4', ''], ['5', ''], ['6', ''], ['−', 'op'],
    ['1', ''], ['2', ''], ['3', ''], ['+', 'op'],
  ]
  return `
<div class="app calc">
  ${statusBar({ time: s.clock ?? '10:14', color: '#fff' })}
  <div class="disp" style="top:${s.dispTop ?? 190}px"><div class="expr">${s.expr}</div><div class="res">${s.res}</div></div>
  <div class="pad" style="top:${s.padTop ?? 360}px">${keys.map(k => `<div class="b ${k[1]}">${k[0]}</div>`).join('')}</div>
</div>`
}

// ---------- Home screen widgets ----------
// screen: { wallpaper, widgets: [{top, title, value, label, delta, spark:[...], rows:[[a,b]]}], iconsTop, icons:[{bg, label, glyph}] }
const area = vals => {
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * 300, 88 - ((v - min) / (max - min || 1)) * 80])
  const line = pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')
  return `<svg class="spark" viewBox="0 0 300 92" preserveAspectRatio="none"><polygon points="0,92 ${line} 300,92" style="fill:var(--brand)" fill-opacity=".12"/><polyline points="${line}" fill="none" style="stroke:var(--brand)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`
}
export const widgets = (s, ctx) => `
<div class="home">
  <div class="wall">${ctx.svg(s.wallpaper)}</div>
  ${statusBar({ time: s.clock ?? '9:41', color: '#fff' })}
  ${s.widgets
    .map(
      w => `<div class="wgt" style="top:${w.top}px"><div class="wh">${mark(22, '6px')}${w.title}</div><div class="wn">${w.value}</div><div class="wl">${w.label ?? ''} ${w.delta ? `<span class="wd">${w.delta}</span>` : ''}</div>${w.spark ? area(w.spark) : ''}${
        w.rows ? `<div class="rows">${w.rows.map(r => `<div class="wr"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>` : ''
      }</div>`,
    )
    .join('')}
  ${s.icons ? `<div class="icons" style="top:${s.iconsTop ?? 520}px">${s.icons.map(i => `<div class="ic"><i style="background:${i.bg}">${i.glyph ?? ''}</i>${i.label}</div>`).join('')}</div>` : ''}
  <div class="dock"></div>
</div>`

// ---------- Settings with toggles ----------
// screen: { title, back, groups: [{header, footer, rows: [{label, value, on, icon: {bg, glyph}}]}] }
// A row with `on` true/false draws a switch; otherwise `value` sits on the right with a chevron.
const toggle = on => `<span class="tg ${on ? 'on' : ''}"><i></i></span>`
export const settings = s => `
<div class="app settings">
  ${statusBar({ time: s.clock ?? '9:41' })}
  <div class="nav"><span class="back">${chevron('#0a84ff')} ${s.back ?? 'Settings'}</span><span></span></div>
  <div class="large-title stitle">${s.title}</div>
  <div class="groups">
    ${s.groups
      .map(
        g => `${g.header ? `<div class="gh">${g.header}</div>` : ''}<div class="grp">${g.rows
          .map(
            r => `<div class="srow">${r.icon ? `<i class="si" style="background:${r.icon.bg}">${r.icon.glyph ?? ''}</i>` : ''}<span class="sl">${r.label}</span>${
              r.on === undefined ? `<span class="sv">${r.value ?? ''}</span><span class="chev">›</span>` : toggle(r.on)
            }</div>`,
          )
          .join('')}</div>${g.footer ? `<div class="gf">${g.footer}</div>` : ''}`,
      )
      .join('')}
  </div>
</div>`

// ---------- your app's own screen ----------
// screen: { image (a screenshot in the project, shown 393 pt wide), offset (pt scrolled down), statusBar: "dark" |
// "light" | false (false when the screenshot has its own), clock, bg, hotspots: [{x, y, w, h, r}] for taps }
const hotspots = s => (s.hotspots ?? []).map(h => `<div class="hot" style="left:${h.x}px;top:${h.y}px;width:${h.w}px;height:${h.h}px;border-radius:${h.r ?? 12}px"></div>`).join('')
const bar = s => (s.statusBar === false ? '' : statusBar({ time: s.clock ?? '9:41', color: s.statusBar === 'light' ? '#fff' : '#000' }))
export const app = (s, ctx) => `
<div class="app shot" style="background:${s.bg ?? '#fff'}">
  <img class="shot-img" src="${ctx.asset(s.image)}" style="transform:translateY(${-(s.offset ?? 0)}px)" alt="">
  ${bar(s)}${hotspots(s)}
</div>`

// ---------- a screen recording ----------
// screen: { src (an .mp4/.mov in the project), from, to (the seconds of it to use), statusBar, hotspots }
// The still shows its last frame; the video's "play" beat runs it frame by frame.
export const recording = (s, ctx) => {
  const { dir, count, fps } = ctx.frames
  return `
<div class="app rec">
  <img class="frames" src="file://${dir}${String(count).padStart(5, '0')}.jpg" data-dir="file://${dir}" data-count="${count}" data-fps="${fps}" alt="">
  ${s.statusBar ? bar(s) : ''}${hotspots(s)}
</div>`
}

export const LAYOUTS = { lock, notes, reminders, chat, search, messages, mail, stocks, calculator, widgets, settings, app, recording }

export const layout = (ad, ctx) => {
  const fn = LAYOUTS[ad.layout]
  if (!fn) throw new Error(`${ad.id}: unknown layout "${ad.layout}" (one of ${Object.keys(LAYOUTS).join(', ')})`)
  return fn(ad.screen, ctx)
}
