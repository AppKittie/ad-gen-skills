// Runs inside the ad page. video.mjs calls Motion.prepare(beats) once, then Motion.seek(t) for every frame.
// Every beat starts from the finished static ad and works out the "before" state, so the last frame is the still.
// Beat fields: do, sel, nth, skip (leave the first n out), order ('reverse'), at (absolute s) | gap (s after the previous beat ends) | with (true:
// start with the previous beat), stagger, dur, fx, origin, sound, screen (the native screen it works in, by name),
// plus the per-kind options documented in motion.md.
window.Motion = (() => {
  const canvas = document.querySelector('.canvas')
  // the phone's screen; an ad with no phone is its own stage. A beat with `screen` works in that phone instead.
  const first = document.querySelector('.screen') ?? canvas
  let root = first
  const S = scr => scr.getBoundingClientRect().width / 393
  const clamp = p => (p < 0 ? 0 : p > 1 ? 1 : p)
  const ease = {
    linear: p => p,
    out: p => 1 - (1 - p) ** 3,
    inOut: p => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
    back: p => (p >= 1 ? 1 : 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2),
  }
  const hash = i => {
    let x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
    return x - Math.floor(x)
  }

  const effects = [] // (t) => void, run in order every frame
  const states = new Map() // element -> transform/opacity accumulator
  const events = [] // sounds: {t, kind}
  const taps = [] // thumb presses (s)
  const carets = [] // {el, busy: [[a, b]]}
  const typed = new Set() // text nodes a type beat rewrites every frame (count reads them as they stand)
  const swaps = new Map() // element -> [{start, html}] from swap beats, earliest first
  const counters = new Map() // counter element -> {final, times} shared by every check beat that names it
  const pending = [] // images still decoding in this frame (a recording's frames)
  let duration = 0

  const st = el => {
    // base: a transform the element has of its own (a screenshot's offset), which motion adds to
    if (!states.has(el)) states.set(el, { o: 1, tx: 0, ty: 0, sc: 1, base: el.style.transform })
    return states.get(el)
  }
  const pick = (beat, scope = root) => {
    if (beat.els) return beat.els
    let els = [...(beat.scope === 'page' ? canvas : scope).querySelectorAll(beat.sel)].filter(el => !el.closest('.m-compose, .m-before, .m-typing, .m-pop, .m-wake'))
    if (beat.nth !== undefined) els = [els.at(beat.nth)].filter(Boolean)
    if (beat.skip) els = els.slice(beat.skip)
    if (beat.order === 'reverse') els.reverse()
    if (!els.length) throw new Error(`beat "${beat.do}": nothing matches ${beat.sel}${beat.nth !== undefined ? ` (nth ${beat.nth})` : ''}`)
    return els
  }
  // an element's box in the points of the phone screen it is on
  const rectIn = el => {
    const scr = el.closest('.screen') ?? root
    const r = el.getBoundingClientRect()
    const s = scr.getBoundingClientRect()
    const k = S(scr)
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }
  }
  const textNodes = el => {
    const out = []
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.parentElement.closest('.caret, .send, .m-caret') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    })
    while (w.nextNode()) out.push(w.currentNode)
    return out
  }
  const layer = (cls, css) => {
    const d = document.createElement('div')
    d.className = cls
    d.style.cssText = css
    root.appendChild(d)
    return d
  }

  // A copy of the element's box showing other content, laid over it (show's `before`).
  const stand = (el, html) => {
    const o = el.cloneNode(false)
    o.removeAttribute('id')
    o.classList.add('m-before')
    o.innerHTML = html
    const box = el.offsetParent ?? root
    Object.assign(o.style, { position: 'absolute', left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', margin: '0', opacity: '', transform: '', visibility: '' })
    box.appendChild(o)
    return o
  }
  const inline = el => getComputedStyle(el).display === 'inline'

  // ---- text shown up to a number of characters, across several text nodes ----
  const prefixWriter = el => {
    const nodes = textNodes(el)
    const full = nodes.map(n => n.data)
    const text = full.join('')
    return {
      text,
      nodes,
      write(n) {
        let left = n
        nodes.forEach((node, i) => {
          const take = Math.max(0, Math.min(full[i].length, left))
          const v = full[i].slice(0, take)
          if (node.data !== v) node.data = v
          left -= full[i].length
        })
      },
      // the text node holding the last shown character, for a moving caret
      end(n) {
        let left = n
        for (let i = 0; i < nodes.length; i++) {
          if (left <= full[i].length) return nodes[i]
          left -= full[i].length
        }
        return nodes.at(-1)
      },
    }
  }

  // Digits grouped the way a calculator shows them while they are keyed in: 1, 16, 166, 1,665.
  const regroup = s =>
    s.replace(/[\d,]+(\.\d*)?/g, tok => {
      const [int, frac] = tok.split('.')
      const g = int.replace(/,/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      return frac !== undefined ? `${g}.${frac}` : g
    })

  // ---- key presses on the iOS keyboard or the calculator pad ----
  const keyFor = (keys, ch) => {
    const want = ch === ' ' ? 'space' : ch.toLowerCase()
    return keys.find(k => k.textContent.trim().toLowerCase() === want)
  }
  const pressed = [] // {el, t, pop}
  const keyPop = layer('m-pop', 'position:absolute;display:none;z-index:30;background:#fff;border-radius:9px;box-shadow:0 2px 4px rgba(0,0,0,.35);font-size:36px;text-align:center;line-height:60px')

  // ---- the kinds of beat ----
  const kinds = {
    // Appear: fade | rise | drop | pop | slide. push: following siblings slide down to make room.
    show(beat, start) {
      const els = pick(beat)
      const fx = beat.fx ?? 'fade'
      const dur = beat.dur ?? { fade: 0.3, rise: 0.4, drop: 0.55, pop: 0.4, slide: 0.4 }[fx]
      const stagger = beat.stagger ?? 0.15
      const pre = beat.typing ?? 0
      let end = start
      els.forEach((el, i) => {
        const t0 = start + i * stagger + pre
        end = Math.max(end, t0 + dur)
        el.style.transformOrigin = beat.origin ?? (fx === 'drop' ? 'center top' : 'center')
        if (beat.sound !== false) events.push({ t: t0, kind: beat.sound ?? { drop: 'notify', pop: 'pop', rise: 'pop' }[fx] ?? null })
        if (pre) {
          // iMessage typing dots where the bubble will land
          const r = rectIn(el)
          const dots = layer('m-typing', `position:absolute;left:${r.x}px;top:${r.y}px;width:64px;height:38px;border-radius:19px;background:#e9e9eb;display:none;align-items:center;justify-content:center;gap:5px;transform-origin:left bottom`)
          dots.innerHTML = '<i></i><i></i><i></i>'
          const dd = [...dots.children]
          dd.forEach(d => (d.style.cssText = 'width:9px;height:9px;border-radius:5px;background:#8e8e93'))
          effects.push(t => {
            const on = t >= t0 - pre && t < t0
            dots.style.display = on ? 'flex' : 'none'
            if (!on) return
            const p = clamp((t - (t0 - pre)) / 0.2)
            dots.style.transform = `scale(${0.6 + 0.4 * ease.back(p)})`
            dd.forEach((d, k) => (d.style.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(Math.PI * 2 * (t * 1.7 - k * 0.2)))))
          })
        }
        let shift = 0
        if (beat.push) {
          const next = el.nextElementSibling
          shift = next ? next.offsetTop - el.offsetTop : el.offsetHeight
        }
        const followers = beat.push ? [] : null
        if (beat.push) for (let n = el.nextElementSibling; n; n = n.nextElementSibling) followers.push(n)
        const lift = beat.push && getComputedStyle(el).position === 'static'
        const before = beat.before !== undefined ? stand(el, beat.before) : null
        if (before) effects.push(t => (before.style.display = t < t0 ? '' : 'none'))
        effects.push(t => {
          const raw = clamp((t - t0) / dur)
          // with push the others make room first, then the new item lands on top of them
          const p = followers ? clamp((raw - 0.3) / 0.7) : raw
          if (followers) {
            const mid = raw > 0 && raw < 1
            el.style.zIndex = mid ? '4' : ''
            if (lift) el.style.position = mid ? 'relative' : ''
            followers.forEach(f => (st(f).ty -= shift * (1 - ease.out(clamp(raw / 0.55)))))
          }
          const s = st(el)
          if (fx === 'fade') s.o *= ease.out(p)
          if (fx === 'rise') { s.o *= ease.out(clamp(p * 1.6)); s.ty += 18 * (1 - ease.out(p)) }
          if (fx === 'drop') { s.o *= clamp(p * 2.5); s.ty -= 40 * (1 - ease.back(p)); s.sc *= 0.92 + 0.08 * ease.back(p) }
          if (fx === 'pop') { s.o *= clamp(p * 4); s.sc *= 0.55 + 0.45 * ease.back(p) }
          if (fx === 'slide') { s.o *= ease.out(clamp(p * 1.5)); s.tx += 40 * (1 - ease.out(p)) }
        })
      })
      return end
    },

    // Type the element's own text. keys: '.kb .k' or '.pad .b' presses the matching keys. unit: 'word' streams words.
    type(beat, start) {
      let end = start
      pick(beat).forEach((el, n) => {
        const w = prefixWriter(el)
        const word = beat.unit === 'word'
        const keys = beat.keys ? [...root.querySelectorAll(beat.keys)] : []
        const calc = beat.calc ?? !!(keys.length && keys[0].closest('.pad'))
        w.nodes.forEach(node => typed.add(node))
        const times = []
        let t = start + n * (beat.stagger ?? 0)
        if (word) {
          const re = /\S+\s*/g
          let m
          while ((m = re.exec(w.text))) { t += 1 / (beat.wps ?? 12); times.push([t, m.index + m[0].length]) }
        } else {
          const cps = beat.cps ?? 13
          ;[...w.text].forEach((ch, i) => {
            // a calculator groups digits by itself, so the thousands comma costs no keystroke
            if (!(calc && ch === ',')) t += (1 / cps) * (0.65 + 0.7 * hash(i + n * 31)) * (ch === ' ' ? 1.25 : 1)
            times.push([t, i + 1])
            const k = keys.length && keyFor(keys, ch)
            // on a calculator every digit and operator is a key press, drawn or not (the pad shows no 0 row)
            const keyed = k || (calc && /[\d.%=+\-−×÷]/.test(ch))
            if (k) pressed.push({ el: k, t, pop: !calc && k.textContent.trim().length === 1 ? k.textContent.trim() : null })
            if (keyed) taps.push(t)
            // a click for every key pressed; typing with no keyboard clicks only when given a sound
            if (beat.sound !== false && (keyed || (!keys.length && typeof beat.sound === 'string' && ch.trim())))
              events.push({ t, kind: keyed ? (calc ? 'calc' : 'key') : beat.sound })
          })
        }
        const last = times.length ? times.at(-1)[0] : start
        end = Math.max(end, last)
        const own = el.querySelector('.caret')
        let caret = null
        if (own) carets.push({ el: own, busy: [[start, last + 0.5]] })
        else if (!word && beat.caret !== false) {
          caret = document.createElement('span')
          caret.className = 'caret m-caret'
          carets.push({ el: caret, busy: [[start, last + 0.5]], only: [start, last + 0.6] })
        }
        // keep the element's finished height while it is empty, so what is below it does not jump
        const hold = !inline(el) ? el.offsetHeight : 0
        // grey placeholder until the first character lands (added after measuring, so it never adds a line)
        let ph = null
        if (beat.placeholder) {
          ph = document.createElement('span')
          ph.className = 'placeholder m-placeholder'
          ph.textContent = beat.placeholder
          el.appendChild(ph)
        }
        const single = calc && w.nodes.length === 1
        effects.push(t => {
          let shown = 0
          for (const [at, upto] of times) if (t >= at) shown = upto
          if (t < start) shown = 0
          if (single) {
            const v = regroup(w.text.slice(0, shown))
            if (w.nodes[0].data !== v) w.nodes[0].data = v
          } else w.write(shown)
          if (ph) ph.style.display = shown ? 'none' : ''
          if (hold) el.style.minHeight = t < last ? hold + 'px' : ''
          if (caret) {
            const node = w.end(shown)
            if (node && caret.previousSibling !== node) node.after(caret)
          }
        })
      })
      return end
    },

    // Type a message into a composer field, then send it: the field empties and the message bubble appears.
    compose(beat, start) {
      const [el] = pick(beat)
      const field = root.querySelector(beat.field ?? '.inputbar .field')
      const text = el.textContent.trim()
      const overlay = field.cloneNode(false)
      overlay.classList.add('m-compose')
      const send = field.querySelector('.send')
      overlay.innerHTML = `<span class="m-ctext"></span><span class="caret"></span>${send ? send.outerHTML : ''}`
      const parent = field.parentElement
      overlay.style.position = 'absolute'
      overlay.style.left = field.offsetLeft + 'px'
      overlay.style.width = field.offsetWidth + 'px'
      overlay.style.bottom = parent.offsetHeight - (field.offsetTop + field.offsetHeight) + 'px'
      overlay.style.zIndex = 3
      parent.appendChild(overlay)
      const span = overlay.querySelector('.m-ctext')
      const keys = [...root.querySelectorAll(beat.keys ?? '.kb .k')]
      const cps = beat.cps ?? 15
      const times = []
      let t = start
      ;[...text].forEach((ch, i) => {
        t += (1 / cps) * (0.65 + 0.7 * hash(i + 7)) * (ch === ' ' ? 1.25 : 1)
        times.push(t)
        const k = keyFor(keys, ch)
        if (k) pressed.push({ el: k, t, pop: k.textContent.trim().length === 1 ? k.textContent.trim() : null })
        taps.push(t)
        if (beat.sound !== false) events.push({ t, kind: 'key' })
      })
      const sendAt = t + (beat.pause ?? 0.3)
      taps.push(sendAt)
      events.push({ t: sendAt, kind: 'send' })
      carets.push({ el: overlay.querySelector('.caret'), busy: [[start, sendAt]] })
      effects.push(t => {
        const on = t >= start - 0.25 && t < sendAt
        overlay.style.display = on ? '' : 'none'
        if (!on) return
        let n = 0
        for (const at of times) if (t >= at) n++
        const v = text.slice(0, n)
        if (span.textContent !== v) span.textContent = v
      })
      const dur = 0.35
      if (!el.style.transformOrigin) el.style.transformOrigin = 'right bottom'
      effects.push(t => {
        const p = clamp((t - sendAt) / dur)
        const s = st(el)
        s.o *= clamp(p * 4)
        s.ty += 26 * (1 - ease.out(p))
        s.sc *= 0.8 + 0.2 * ease.back(p)
      })
      return sendAt + dur
    },

    // Count a number in each element up to its value, keeping its format ($, K, M, commas, decimals).
    // which: the number's index in the element (0 first, -1 last). from: a number in the target's unit, or a
    // string like "1.37M" in its own unit. ease: out (default), inOut, linear. tabular: steady digit widths.
    count(beat, start) {
      const dur = beat.dur ?? 0.9
      const stagger = beat.stagger ?? 0.12
      const shape = ease[beat.ease ?? 'out']
      const SCALE = { K: 1e3, M: 1e6, B: 1e9 }
      let end = start
      pick(beat).forEach((el, i) => {
        const re = /(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/g
        const found = textNodes(el).flatMap(node => [...node.data.matchAll(re)].map(m => ({ node, m })))
        const hit = found.at(beat.which ?? 0)
        if (!hit) throw new Error(`count: no number${beat.which ? ` #${beat.which}` : ''} in ${beat.sel ?? 'an element marked data-count'}`)
        const { node, m } = hit
        const orig = node.data
        const commas = m[1].includes(',')
        const dec = m[2] ? m[2].length - 1 : 0
        const to = parseFloat(m[1].replace(/,/g, '') + (m[2] ?? ''))
        const unit = orig[m.index + m[0].length]
        const mult = SCALE[unit] ?? 1
        // a from like "1.37M" counts in real amounts and is shown in whichever unit fits
        let from = beat.from ?? 0
        let units = false
        if (typeof from === 'string') {
          const fm = from.replace(/[$,€£\s]/g, '').match(/^(-?[\d.]+)([KMB])?$/)
          if (!fm) throw new Error(`count: cannot read from "${beat.from}"`)
          from = (parseFloat(fm[1]) * (SCALE[fm[2]] ?? 1)) / mult
          units = !!SCALE[unit] || !!fm[2]
        }
        // "$2M" would count 0M, 1M, 2M: millions and billions show a decimal on the way
        const midDec = dec || (mult >= 1e6 ? 1 : 0)
        const fmt = (v, base) => {
          let s
          if (units && SCALE[unit]) {
            const abs = v * mult
            const [u, k] = abs >= 1e9 ? ['B', 1e9] : abs >= 1e6 ? ['M', 1e6] : abs >= 1e3 ? ['K', 1e3] : ['', 1]
            s = (abs / k).toFixed(u === unit ? midDec : u === 'M' || u === 'B' ? 2 : 0)
            if (u !== unit && s.includes('.')) s = s.replace(/\.?0+$/, '') // 1.30M reads 1.3M
            return base.slice(0, m.index) + s + u + base.slice(m.index + m[0].length + 1)
          }
          s = v.toFixed(midDec)
          if (commas || (to >= 10000 && beat.commas)) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
          return base.slice(0, m.index) + s + base.slice(m.index + m[0].length)
        }
        const t0 = start + i * stagger
        end = Math.max(end, t0 + dur)
        if (beat.sound) events.push({ t: t0 + dur, kind: beat.sound })
        effects.push(t => {
          const p = clamp((t - t0) / dur)
          // inside text that a type beat is revealing, count only once the number is on screen
          const base = typed.has(node) ? node.data : orig
          if (base.length < m.index + m[0].length) return
          const v = p >= 1 ? base : fmt(from + (to - from) * shape(p), base)
          if (node.data !== v) node.data = v
          if (beat.tabular) {
            // both forms, so a font-feature-settings set further up can't switch it off
            const on = p > 0 && p < 1
            el.style.fontVariantNumeric = on ? 'tabular-nums' : ''
            el.style.fontFeatureSettings = on ? '"tnum" 1' : ''
          }
        })
      })
      return end
    },

    // An ad's own blocks arrive in page order, the first one already there. A number marked data-count in a
    // block that arrives counts up as the block lands, so it is never readable at 0.
    arrive(beat, start) {
      const stagger = beat.stagger ?? 0.45
      // the first block is already there, so one block alone has nothing to arrive
      const els = pick({ scope: 'page', sel: '[data-in]', ...beat }).slice(1)
      if (!els.length) return start
      let end = kinds.show({ ...beat, els, stagger }, start)
      els.forEach((el, i) => {
        const numbers = el.matches('[data-count]') ? [el] : [...el.querySelectorAll('[data-count]')]
        if (numbers.length) end = Math.max(end, kinds.count({ els: numbers, dur: 1 }, start + i * stagger))
      })
      return end
    },

    // Tap: the element darkens for a moment, the thumb presses. Without sel only the thumb presses.
    tap(beat, start) {
      const stagger = beat.stagger ?? 0.4
      let end = start
      if (!beat.sel) {
        taps.push(start)
        events.push({ t: start, kind: beat.sound ?? 'tick' })
        return start + 0.2
      }
      pick(beat).forEach((el, i) => {
        const t0 = start + i * stagger
        taps.push(t0)
        events.push({ t: t0, kind: beat.sound ?? 'tick' })
        end = Math.max(end, t0 + 0.25)
        effects.push(t => el.classList.toggle('m-tapped', t >= t0 && t < t0 + 0.22))
      })
      return end
    },

    // Tick a checkbox or reminder that is done in the still. counter: an element whose number counts the open ones.
    check(beat, start) {
      const els = pick(beat)
      const stagger = beat.stagger ?? 0.5
      const counter = beat.counter ? root.querySelector(beat.counter) : null
      const times = els.map((_, i) => start + i * stagger)
      els.forEach((el, i) => {
        const t0 = times[i]
        const row = el.closest('.item, .row')
        const rowCls = row && (row.classList.contains('done') ? 'done' : row.classList.contains('on') ? 'on' : null)
        taps.push(t0)
        events.push({ t: t0, kind: beat.sound ?? 'tick' })
        effects.push(t => {
          const on = t >= t0
          el.classList.toggle('on', on)
          if (row && rowCls) row.classList.toggle(rowCls, on)
          const svg = el.querySelector('svg')
          if (svg) svg.style.opacity = on ? '' : '0'
          if (on && t < t0 + 0.3) st(el).sc *= 1 + 0.25 * Math.sin(Math.PI * clamp((t - t0) / 0.3))
        })
      })
      if (counter) {
        // several check beats can tick down the same counter
        if (!counters.has(counter)) {
          const c = { final: parseInt(counter.textContent, 10), times: [] }
          counters.set(counter, c)
          effects.push(t => {
            const v = String(c.final + c.times.filter(x => t < x).length)
            if (counter.textContent !== v) counter.textContent = v
          })
        }
        counters.get(counter).times.push(...times)
      }
      return times.at(-1) + 0.3
    },

    // Flip an iOS switch that is on in the still.
    toggle(beat, start) {
      const els = pick(beat)
      const stagger = beat.stagger ?? 0.5
      els.forEach((el, i) => {
        const t0 = start + i * stagger
        const knob = el.querySelector('i')
        taps.push(t0)
        events.push({ t: t0, kind: beat.sound ?? 'tick' })
        effects.push(t => {
          const p = ease.out(clamp((t - t0) / 0.25))
          if (p >= 1) { el.classList.add('on'); el.style.background = ''; knob.style.left = ''; return }
          el.classList.remove('on')
          const mix = (a, b) => Math.round(a + (b - a) * p)
          el.style.background = `rgb(${mix(233, 52)},${mix(233, 199)},${mix(234, 89)})`
          knob.style.left = `${2 + 20 * p}px`
        })
      })
      return start + (els.length - 1) * stagger + 0.3
    },

    // Draw a chart left to right.
    draw(beat, start) {
      const dur = beat.dur ?? 0.9
      const stagger = beat.stagger ?? 0.12
      let end = start
      pick(beat).forEach((el, i) => {
        const t0 = start + i * stagger
        end = Math.max(end, t0 + dur)
        effects.push(t => {
          const p = ease[beat.ease ?? 'inOut'](clamp((t - t0) / dur))
          el.style.clipPath = p >= 1 ? '' : `inset(-10% ${(1 - p) * 100}% -10% -2%)`
        })
      })
      return end
    },

    // A short swell to draw the eye to the number that matters. Works on inline text too (a <b> or <mark>).
    pulse(beat, start) {
      const dur = beat.dur ?? 0.5
      const stagger = beat.stagger ?? 0
      let end = start
      pick(beat).forEach((el, i) => {
        const t0 = start + i * stagger
        end = Math.max(end, t0 + dur)
        const flow = inline(el)
        // inline text swells into the spaces beside it, so it swells less
        const amp = beat.amp ?? (flow ? 0.04 : 0.08)
        if (beat.sound) events.push({ t: t0, kind: beat.sound })
        effects.push(t => {
          const p = clamp((t - t0) / dur)
          const on = p > 0 && p < 1
          // an inline box can't scale; inline-block can, and line-height normal keeps a highlight's height
          if (flow) { el.style.display = on ? 'inline-block' : ''; el.style.lineHeight = on ? 'normal' : '' }
          if (on) {
            el.style.transformOrigin = beat.origin ?? (el.style.transformOrigin || 'center')
            st(el).sc *= 1 + amp * Math.sin(Math.PI * p)
          }
        })
      })
      return end
    },

    // The screen lights up from black, as a phone does when a notification arrives.
    wake(beat, start) {
      const dur = beat.dur ?? 0.35
      const cover = layer('m-wake', 'position:absolute;inset:0;background:#000;z-index:40')
      effects.push(t => {
        const p = clamp((t - start) / dur)
        cover.style.opacity = String(1 - ease.out(p))
        cover.style.display = p >= 1 ? 'none' : ''
      })
      return start + dur
    },

    // Show other content until the beat starts: html (the clock at 7:11 before 7:12, a count of 2 before 3).
    // Several swaps on one element stack: each shows its html until its own start. fx 'fade' crossfades.
    // It rewrites the element's HTML, so don't type or count inside the same element.
    swap(beat, start) {
      const dur = beat.fx === 'fade' ? beat.dur ?? 0.25 : 0
      pick(beat).forEach(el => {
        if (beat.sound) events.push({ t: start, kind: beat.sound })
        if (!swaps.has(el)) {
          swaps.set(el, [])
          const html = el.innerHTML
          effects.push(t => {
            const next = swaps.get(el).find(x => t < x.start)
            const v = next ? next.html : html
            if (el.innerHTML !== v) el.innerHTML = v
            for (const x of swaps.get(el)) {
              const d = Math.abs(t - x.start) / (x.dur / 2)
              if (x.dur && d < 1) st(el).o *= d
            }
          })
        }
        swaps.get(el).push({ start, html: beat.html, dur })
        swaps.get(el).sort((a, b) => a.start - b.start)
      })
      return start + dur / 2
    },

    // A class the still has (or lacks) is the other way round until the beat starts: before: false removes it,
    // before: true adds it. E.g. a mail that arrives unread: {"do": "class", "sel": ".m .ud", "name": "read", "before": false}.
    class(beat, start) {
      pick(beat).forEach(el => {
        const final = el.classList.contains(beat.name)
        effects.push(t => el.classList.toggle(beat.name, t < start ? !!beat.before : final))
      })
      return start
    },

    // The element starts x/y points away and glides to its place in the still: a list scrolling up, a card
    // sliding in, an app screenshot panning. ease: out (default), inOut, linear.
    move(beat, start) {
      const dur = beat.dur ?? 0.8
      const shape = ease[beat.ease ?? 'out']
      pick(beat).forEach((el, i) => {
        const t0 = start + i * (beat.stagger ?? 0)
        effects.push(t => {
          const k = 1 - shape(clamp((t - t0) / dur))
          if (k) { const s = st(el); s.tx += (beat.x ?? 0) * k; s.ty += (beat.y ?? 0) * k }
        })
      })
      return start + dur
    },

    // A video (the recording layout, or a video in <ad-phone>, <ad-browser> or <ad-clip>) plays frame by frame, then
    // rests on its last frame, which is the still. speed: 2 plays it twice as fast. A video marked sound brings its
    // audio, at its own speed.
    play(beat, start) {
      const [img] = pick({ sel: '.rec .frames', ...beat })
      const dir = img.dataset.dir
      const count = +img.dataset.count
      const fps = +img.dataset.fps * (beat.speed ?? 1)
      if ('sound' in img.dataset) events.push({ t: start, kind: 'clip', src: img.dataset.src, from: +img.dataset.from, seconds: count / +img.dataset.fps })
      effects.push(t => {
        const i = Math.min(count, Math.max(1, Math.floor((t - start) * fps) + 1))
        const src = `${dir}${String(i).padStart(5, '0')}.jpg`
        if (img.getAttribute('src') !== src) {
          img.setAttribute('src', src)
          pending.push(img.decode().catch(() => {}))
        }
      })
      return start + count / fps
    },

    // An ad in scenes (its sections marked data-scene) shows them one after another, with a cut. list[i] holds the
    // beats of scene i, timed from its cut. A scene lasts its data-scene seconds, else until its beats end plus
    // `read` seconds (at least `min`). The last one lasts until its beats end; the hold follows.
    scenes(beat, start) {
      const els = [...canvas.querySelectorAll(':scope > [data-scene]')]
      if (!els.length) throw new Error('beat "scenes": the ad has no sections marked data-scene')
      let t = start
      let end = start
      const spans = els.map((el, i) => {
        const done = run(beat.list?.[i] ?? [], t)
        const last = i === els.length - 1
        const len = parseFloat(el.dataset.scene) > 0 && !last ? parseFloat(el.dataset.scene) : Math.max(done - t + (beat.read ?? 1.2), beat.min ?? 2)
        // the first scene is also what shows before the run starts, so no frame is ever empty
        const span = [i ? t : -Infinity, last ? Infinity : t + len]
        end = last ? done : t + len
        t += len
        return span
      })
      effects.push(now => els.forEach((el, i) => (el.style.display = now >= spans[i][0] && now < spans[i][1] ? '' : 'none')))
      return end
    },

    // Nothing happens: a pause that later beats can follow with `gap`.
    wait(beat, start) {
      return start + (beat.dur ?? 0.5)
    },
  }

  const screenOf = name => {
    const scr = canvas.querySelector(`[data-screen="${name}"] .screen`)
    if (!scr) throw new Error(`no <ad-phone screen="${name}"> in the ad`)
    return scr
  }
  // Works out a list of beats in order, `at` counted from `offset`; returns when the last one ends.
  const run = (beats, offset = 0) => {
    let prevStart = offset
    let prevEnd = offset
    let last = offset
    for (const beat of beats) {
      const fn = kinds[beat.do]
      if (!fn) throw new Error(`unknown beat "${beat.do}"`)
      root = beat.screen ? screenOf(beat.screen) : first
      const start = beat.at !== undefined ? offset + beat.at : beat.with ? prevStart : prevEnd + (beat.gap ?? 0.2)
      const end = fn(beat, start)
      prevStart = start
      prevEnd = end
      last = Math.max(last, end)
    }
    root = first
    return last
  }

  const prepare = (beats, { hold = 3, min = 0 } = {}) => {
    const last = run(beats)
    // Pressed keys: one shared pop-up balloon, keys tint while held.
    effects.push(t => {
      let pop = null
      for (const k of pressed) {
        const on = t >= k.t && t < k.t + 0.11
        k.el.classList.toggle('m-pressed', on)
        if (on && k.pop) pop = k
      }
      // only when the key itself is in the picture, clear of the hand
      if (pop && pop.el.getBoundingClientRect().top > canvas.getBoundingClientRect().height - 170) pop = null
      keyPop.style.display = pop ? 'block' : 'none'
      if (pop) {
        const scr = pop.el.closest('.screen')
        if (scr && keyPop.parentElement !== scr) scr.appendChild(keyPop)
        const r = rectIn(pop.el)
        keyPop.style.left = `${r.x - 7}px`
        keyPop.style.top = `${r.y - 58}px`
        keyPop.style.width = `${r.w + 14}px`
        keyPop.style.height = `${r.h + 58}px`
        keyPop.textContent = pop.pop
      }
    })
    // Every caret: solid while its text is being typed, blinking otherwise.
    canvas.querySelectorAll('.caret').forEach(el => carets.some(c => c.el === el) || carets.push({ el, busy: [] }))
    effects.push(t => {
      for (const c of carets) {
        if (c.only && !(t >= c.only[0] && t < c.only[1])) { c.el.style.display = 'none'; continue }
        c.el.style.display = ''
        const busy = c.busy.some(([a, b]) => t >= a && t < b)
        // the blink is timed back from the end, so the last frame shows the caret like the still
        c.el.style.opacity = busy || Math.floor((duration - t) / 0.53) % 2 === 0 ? '' : '0'
      }
    })
    duration = Math.max(last + hold, min)
    // Scene and wallpaper motion from motion/<id>.css: paused here, moved by seek().
    const ambient = document.getAnimations()
    ambient.forEach(a => a.pause())
    return { duration, events: events.filter(e => e.kind && e.t >= 0), ambient: ambient.length, taps: taps.length }
  }

  let lastSig = ''
  const thumb = document.querySelector('.hand .thumb')
  const seek = async t => {
    for (const s of states.values()) Object.assign(s, { o: 1, tx: 0, ty: 0, sc: 1 })
    pending.length = 0
    for (const fx of effects) fx(t)
    await Promise.all(pending)
    for (const [el, s] of states) {
      el.style.opacity = s.o >= 1 ? '' : String(s.o)
      el.style.visibility = s.o <= 0.001 ? 'hidden' : ''
      const moved = s.tx || s.ty || s.sc !== 1 ? `translate(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px) scale(${s.sc.toFixed(4)})` : ''
      el.style.transform = s.base && moved ? `${s.base} ${moved}` : moved || s.base
    }
    // thumb: a quick press and release for every tap
    let press = 0
    for (const at of taps) {
      const d = t - at
      if (d >= -0.06 && d < 0) press = Math.max(press, 1 + d / 0.06)
      else if (d >= 0 && d < 0.14) press = Math.max(press, 1 - d / 0.14)
    }
    if (thumb) thumb.setAttribute('transform', press ? `translate(${(-4 * press).toFixed(2)} ${(10 * press).toFixed(2)})` : '')
    const anims = document.getAnimations()
    for (const a of anims) a.currentTime = t * 1000
    // A frame that looks like the last one can reuse its picture.
    const sig = anims.length ? String(t) : canvas.innerHTML + '|' + [...states.values()].map(s => `${s.o},${s.tx},${s.ty},${s.sc}`).join(';') + '|' + press
    const same = sig === lastSig
    lastSig = sig
    return same
  }

  return { prepare, seek }
})()
