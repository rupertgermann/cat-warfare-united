import { art } from './media.ts'
import { available, coreCount, hqLevel, missions, progress, type Campaign } from './campaign.ts'

// Draw the same little street plan each time the player returns to the haven.
function streets() {
  let seed = 247
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const blocks: string[] = []
  for (let y = -120; y < 840; y += 86) {
    for (let x = -100; x < 1020; x += 105) {
      const px = x + random() * 11,
        py = y + random() * 8
      const w = 67 + random() * 20,
        h = 47 + random() * 19
      blocks.push(
        `<path d="M${px} ${py}l${w} 3 -3 ${h} -${w} -4Z m9 10 l${w - 19} 1 -2 ${h - 19} -${w - 19} -2Z"/>`
      )
    }
  }
  return blocks.join('')
}
const blocks = streets()
export function districtMap(run: Campaign, selection: number, de: boolean) {
  const pos = (i: number) => missions[i].at.map((v) => v * 8)
  const paths = missions
    .slice(0, coreCount)
    .map((m, i) =>
      m.requires
        .map((id) => {
          const [x, y] = pos(id),
            [x2, y2] = pos(i)
          return `<path stroke="${run.wins.includes(id) ? '#9e2217' : '#6a523ba0'}" d="M${x} ${y} Q${(x + x2) / 2 + 22} ${(y + y2) / 2 + 19} ${x2} ${y2}"/>`
        })
        .join('')
    )
    .join('')
  const pins = missions
    .map((m, i) => {
      const done = run.wins.includes(i),
        enabled = available(run, i)
      const side = i >= coreCount
      if (side && !done && !enabled) return ''
      return `<button data-action="place-${i}" class="pin ${side ? 'side' : ''} ${done ? 'done' : enabled ? 'open' : 'locked'} ${selection === i ? 'chosen' : ''}"
      style="left:${m.at[0]}%;top:${m.at[1]}%" ${enabled ? '' : 'disabled'}><b>${done ? '✓' : side ? '★' : i + 1}</b><span>${m.title[de ? 0 : 1]}</span></button>`
    })
    .join('')
  return `<div class="city"><svg viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true">
    <g fill="#855f332a" fill-rule="evenodd" stroke="#57381745" stroke-width="1.25" transform="rotate(-13 400 380)">${blocks}</g>
    <g fill="none" stroke="#504231c9" stroke-width="88">
    <path id="river" d="M-30 155 Q222 170 297 315 T570 537 Q684 568 695 825"/>
    <use href="#river" stroke="#81948d" stroke-width="82"/><use href="#river" stroke="#d6dcc2" stroke-width="74" stroke-dasharray="2 12" opacity=".34"/>
    <path stroke-width="47" stroke="#6b4c31" d="M58 226l21 -118 M239 308l105 -73 M435 554l60 -120 M640 694l98 -29"/>
    <path stroke-width="39" stroke="#e4cc9d" d="M58 226l21 -118 M239 308l105 -73 M435 554l60 -120 M640 694l98 -29"/></g>
    <g stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="5 13">${paths}</g>
    <g transform="translate(549 678) rotate(13)" fill="none" stroke="#5d3b20" opacity=".79">
    <circle r="50" stroke-width="2"/><circle r="43" stroke-dasharray="2 5" stroke-width="5"/>
    <path fill="#623f21" d="M0 -71L12 -11L53 0L12 11L0 71L-12 11L-53 0L-12 -11Z"/>
    <path fill="#e7cda2" d="M0 -71V0L12 -11M0 71V0L-12 11M-53 0H0L-12 -11M53 0H0L12 11"/>
    <text fill="#5d3b20" font-size="21" x="-7" y="-75">N</text></g></svg>
    <div class="maphead"><h2>${de ? 'Das Viertel' : 'The District'}</h2><p>${progress(run)} / 10 ${de ? 'Sperren geknackt' : 'barricades cleared'}</p></div>
    ${[
      [12, 52, 'haus1', 'haus4'],
      [21, 72, 'haus2', 'haus0'],
      [50, 91, 'haus5', 'haus4'],
      [7, 64, 'haus3', 'haus5'],
      [42, 12, 'hafen-haus3', 'hafen-haus0'],
      [54, 35, 'hafen-haus2', 'hafen-haus5'],
      [58, 77, 'hafen-haus0', 'hafen-haus4'],
      [67, 9, 'hof-haus2', 'hof-haus4'],
      [82, 54, 'hof-haus0', 'hof-haus1'],
      [90, 28, 'hof-haus4', 'hof-haus3'],
    ]
      .map(
        ([x, y, a, b]) =>
          `<div class="outpost" style="left:${x}%;top:${y}%"><img alt="" src="${art(String(a))}"><img alt="" src="${art(String(b))}"></div>`
      )
      .join('')}
    ${pins}<button class="black hq-link" data-action="hq"><img alt="" src="${art('katzenschild')}">${de ? 'Hauptquartier' : 'Headquarters'} · ${hqLevel(run) + 1}</button></div>`
}
