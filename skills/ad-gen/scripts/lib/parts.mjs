// Shared drawing pieces: the brand mark, the phone, the hand that holds it, status bar and icons.

// The brand comes from brand.json (page.mjs sets it before anything is drawn).
let brand = { name: 'Your app', color: '#2554e8', iconShape: 'app' }
export const setBrand = b => (brand = b)

// The brand's mark: its icon (an app icon is a rounded square, a logo can be round), or its initial on its colour.
export const mark = (size, radius) => {
  const r = radius ?? (brand.iconShape === 'round' ? '50%' : `${Math.round(size * 0.225)}px`)
  if (brand.iconUri) return `<span class="mark img" style="width:${size}px;height:${size}px;border-radius:${r}"><img src="${brand.iconUri}" alt=""></span>`
  return `<span class="mark" style="width:${size}px;height:${size}px;border-radius:${r};font-size:${Math.round(size * 0.56)}px">${String(brand.name).trim()[0] ?? ''}</span>`
}

// App icon form of the mark (iOS rounded square).
export const appIcon = size => mark(size, `${Math.round(size * 0.225)}px`)

export const statusIcons = (color = '#000') => `
<svg class="sb-icons" viewBox="0 0 78 14" fill="${color}">
  <rect x="0" y="9" width="3.2" height="4.5" rx="1"/><rect x="5" y="6.5" width="3.2" height="7" rx="1"/>
  <rect x="10" y="4" width="3.2" height="9.5" rx="1"/><rect x="15" y="1.5" width="3.2" height="12" rx="1"/>
  <path d="M33 3.2c2.7 0 5.2 1 7.1 2.8l1.2-1.3A11.9 11.9 0 0 0 33 1.4c-3.2 0-6.1 1.2-8.3 3.3l1.2 1.3A10.2 10.2 0 0 1 33 3.2Zm0 3.7c1.7 0 3.3.7 4.5 1.8l1.2-1.3A8.4 8.4 0 0 0 33 5.1c-2.2 0-4.2.8-5.7 2.3l1.2 1.3A6.6 6.6 0 0 1 33 6.9Zm0 3.6c.8 0 1.5.3 2 .8L33 13.5l-2-2.2c.5-.5 1.2-.8 2-.8Z"/>
  <rect x="49.5" y="1" width="24" height="12.5" rx="3.6" fill="none" stroke="${color}" stroke-opacity=".4" stroke-width="1.1"/>
  <rect x="51.5" y="3" width="20" height="8.5" rx="2"/><path d="M75 5v4.5c.9-.3 1.5-1.2 1.5-2.25S75.9 5.3 75 5Z" fill-opacity=".45"/>
</svg>`

export const statusBar = ({ time = '9:41', color = '#000', hideTime = false } = {}) => `
<div class="statusbar" style="color:${color}">
  <span class="sb-time">${hideTime ? '' : time}</span>
  ${statusIcons(color)}
</div>`

// Phone body. `screen` is the 393x852pt screen HTML; S scales points to canvas pixels.
export const phone = ({ screen, S, x, y, frame = '#1d1f24' }) => {
  const bezel = 11
  const w = (393 + bezel * 2) * S
  const h = (852 + bezel * 2) * S
  return `
<div class="phone" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${67 * S}px;background:${frame}">
  <div class="phone-edge" style="border-radius:${67 * S}px"></div>
  <div class="screen-clip" style="left:${bezel * S}px;top:${bezel * S}px;width:${393 * S}px;height:${852 * S}px;border-radius:${56 * S}px">
    <div class="screen" style="transform:scale(${S})">${screen}</div>
  </div>
  <div class="island" style="left:${(bezel + 133.5) * S}px;top:${(bezel + 11) * S}px;width:${126 * S}px;height:${37 * S}px;border-radius:${19 * S}px"></div>
</div>`
}

// A cartoon right hand holding the phone from below, in canvas pixels.
// Returns [behind, front]: palm, sleeve and fingertips go under the phone, the thumb over its right edge.
export const hand = ({ L, R, y, skin = '#f1b38b', shade = '#d68e66', sleeve = '#2554e8', H }) => {
  // Fingertips curl round the left edge from behind, each a little lower and shorter.
  const fingers = [0, 1, 2]
    .map(i => {
      const fy = y - 250 + i * 88
      const out = 46 - i * 7
      return `<g transform="rotate(${-6 + i * 4} ${L} ${fy + 38})">
        <rect x="${L - out}" y="${fy}" width="${out + 70}" height="76" rx="38" fill="${skin}"/>
        <path d="M${L - out + 6} ${fy + 52} q ${out / 2} 22 ${out + 40} 18" stroke="${shade}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".5"/>
      </g>`
    })
    .join('')
  const palm = `<path d="M${L - 64} ${y + 8} C ${L - 40} ${y - 30}, ${L + 10} ${y - 40}, ${L + 40} ${y - 20} L ${L + 60} ${H + 40} L ${L - 120} ${H + 40} Z" fill="${skin}"/>
    <path d="M${R - 40} ${y - 30} C ${R + 60} ${y - 40}, ${R + 130} ${y + 40}, ${R + 140} ${H + 40} L ${R - 40} ${H + 40} Z" fill="${shade}"/>`
  const cuffY = y + 210
  const cuff = `<path d="M${L - 200} ${cuffY + 30} C ${L + 120} ${cuffY - 40}, ${R - 120} ${cuffY - 40}, ${R + 200} ${cuffY + 30} L ${R + 220} ${H + 80} L ${L - 220} ${H + 80} Z" fill="${sleeve}"/>
    <path d="M${L - 200} ${cuffY + 30} C ${L + 120} ${cuffY - 40}, ${R - 120} ${cuffY - 40}, ${R + 200} ${cuffY + 30}" stroke="#000" stroke-opacity=".16" stroke-width="18" fill="none"/>`
  // Thumb: tapered, rising from the ball of the thumb over the right edge and pointing up and in; nail near the tip.
  const ball = `<ellipse cx="${R + 56}" cy="${y + 110}" rx="104" ry="150" fill="${skin}"/>`
  // The outer group is what video.mjs moves when the thumb taps.
  const thumb = `<g class="thumb"><g transform="translate(${R + 14} ${y + 46}) rotate(-24)">
      <path d="M-56 60 L-46 -168 A46 46 0 0 1 46 -168 L56 60 Z" fill="${skin}"/>
      <path d="M-46 -168 A46 46 0 0 1 46 -168 L48 -120 C 20 -108, -20 -108, -48 -120 Z" fill="#000" opacity=".04"/>
      <rect x="-27" y="-206" width="54" height="66" rx="24" fill="#fff" opacity=".42"/>
      <path d="M-30 -76 q 30 12 60 0" stroke="${shade}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>
    </g></g>`
  const wrap = s => `<svg class="hand" width="1080" height="${H}" viewBox="0 0 1080 ${H}">${s}</svg>`
  return [wrap(palm + fingers), wrap(ball + cuff + thumb)]
}
