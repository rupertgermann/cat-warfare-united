import { img } from './media.ts'
import { missions, type Ally, type Rival } from './campaign.ts'
import { type Enemy, type Fight } from './fight.ts'

const canvas = document.querySelector('canvas')!
const main = canvas.getContext('2d', { alpha: false })!
let c = main
const ink = '#201610',
  cream = '#fff1ce',
  gold = '#ffc466'
const artName = {
  rat: 'schlaeger',
  guard: 'brecher',
  fox: 'fuchs',
  king: 'koenig',
  crow: 'kraehe',
  hound: 'hund',
  hedgehog: 'igel',
}
const scale = { rat: 0.92, guard: 1.16, fox: 1.07, king: 1.42, crow: 0.92, hound: 1.08, hedgehog: 0.84 }

function pic(id: string, x: number, y: number, w: number, h: number) {
  c.drawImage(img(id), x, y, w, h)
}
function stamp(id: string, x: number, y: number, h: number) {
  const a = img(id),
    w = (h * a.width) / a.height
  c.drawImage(a, x - w / 2, y - h, w, h)
}
function oval(x: number, y: number, w: number, h: number, color: string, stroke = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  if (stroke) {
    c.strokeStyle = color
    c.lineWidth = stroke
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
function glow(x: number, y: number, r: number, from: string, to: string, ratio = 1) {
  c.save()
  c.translate(x, y)
  c.scale(1, ratio)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, from)
  g.addColorStop(1, to)
  c.fillStyle = g
  c.fillRect(-r, -r, r * 2, r * 2)
  c.restore()
}
function text(
  s: string,
  x: number,
  y: number,
  size: number,
  color = cream,
  align: CanvasTextAlign = 'center',
  outline = 5
) {
  c.font = '700 ' + size + 'px Ink'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (outline) {
    c.lineWidth = outline
    c.strokeStyle = '#1f110b'
    c.strokeText(s, x, y)
  }
  c.fillStyle = color
  c.fillText(s, x, y)
}

const layer = document.createElement('canvas')
layer.width = 1540
layer.height = 850
let scene = -1
function scenery(id: number) {
  c = layer.getContext('2d')!
  const district = missions[id].district
  const prefix = ['', 'hafen-', 'hof-'][district]
  const ground = img(prefix + 'pflaster')
  // Render the static street once. Mirrored tiles grow toward the camera.
  c.save()
  c.translate(50, 20)
  c.fillStyle = '#594032'
  c.fillRect(-60, -30, 1560, 880)
  pic(district === 2 ? 'backdrop-courtyard' : 'backdrop', -50, -12, 1540, 489)
  let x = -137 - ((id * 101) % 260)
  for (let i = 0; x < 1510; i++) {
    const building = prefix + 'haus' + ((i * 5 + id) % 6)
    const a = img(building)
    const w = 335 + (i % 3) * 21
    const h = (w * a.height) / a.width
    if (i !== 3 || district === 1) pic(building, x, 368 - h, w, h)
    x += w - 26
  }
  const shade = c.createLinearGradient(0, 0, 0, 390)
  shade.addColorStop(0, '#1c110b48')
  shade.addColorStop(0.7, '#250d0428')
  shade.addColorStop(1, '#130904b0')
  c.fillStyle = shade
  c.fillRect(-50, -20, 1540, 390)
  for (let y = 362; y < 835; y += 2) {
    const t = (y - 362) / 473
    const w = 455 + 370 * t
    const sy = Math.min(ground.height - 3, Math.floor((1.53 * t - 0.53 * t * t) * ground.height))
    for (let i = -2; i <= 2; i++) {
      c.save()
      c.translate(720 + (i - 0.5) * w, y)
      if (i % 2 !== 0) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      c.drawImage(ground, 0, sy, ground.width, 3, 0, 0, w + 1, 2.1)
      c.restore()
    }
  }
  const floor = c.createLinearGradient(0, 360, 0, 810)
  floor.addColorStop(0, '#1d0d06d0')
  floor.addColorStop(0.26, '#2c130725')
  floor.addColorStop(0.7, '#53220012')
  floor.addColorStop(1, '#180b04be')
  c.fillStyle = floor
  c.fillRect(-50, 361, 1540, 483)
  for (const x of [147, 1280]) {
    stamp('laterne', x, 393, 343)
    glow(x, 109, 117, '#ffb34190', '#ff902100')
    glow(x, 407, 195, '#ffbc5f79', '#ed7b0000', 0.35)
  }
  const props = [
    ['kiste', 190, 386, 94],
    ['sperre-a', 424, 380, 114],
    ['fass', 516, 387, 104],
    ['saecke', 1005, 392, 78],
    ['sperre-b', 1198, 386, 151],
    ['tonne', 1338, 403, 147],
    ['sperre-b', -25, 598, 240],
    ['sperre-a', 1462, 582, 230],
    ['tonne', 2, 800, 193],
    ['kiste', 1427, 818, 174],
  ] as const
  for (const [k, px, py, h] of props) {
    glow(px, py, 110, '#190a06e0', '#1b0b0300', 0.22)
    stamp(k, px, py, h)
  }
  c.restore()
  c = main
  scene = id
}

type Unit = Fight['player']
function shadow(u: Unit, w: number) {
  glow(u.x, u.y + 2, w, '#180d08e8', '#21120900', 0.21)
  oval(u.x, u.y + 1, w * 0.49, w * 0.075, '#14080170')
}
function coat(u: Unit, sprite: string, w: number, angle = 0, lift = 0, highlight = false) {
  c.save()
  c.translate(u.x, u.y - lift)
  c.scale(u.face, 1)
  c.rotate(angle)
  if (highlight || u.flash > 0) {
    c.shadowColor = highlight ? '#ffbf35' : '#ff2812'
    c.shadowBlur = highlight ? 28 : 12
  }
  pic(sprite, -w / 2, -w * 0.803, w, w)
  if (u.flash > 0) {
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 0.56
    pic(sprite, -w / 2, -w * 0.803, w, w)
  }
  c.restore()
}
function rival(u: Unit, kind: Rival | Ally) {
  const frame =
    u.pose === 'walk'
      ? Math.floor(u.stride) % 8
      : u.pose === 'wind'
        ? 9
        : u.pose === 'slam' || u.pose === 'rush'
          ? 11
          : u.pose === 'heavy'
            ? 10
            : u.pose === 'stun'
              ? 12
              : u.pose === 'down'
                ? 13
                : kind === 'rat' || kind === 'crow' || kind === 'hedgehog'
                  ? 8
                  : 15
  const w = (263 + (u.y - 430) * 0.19) * scale[kind]
  coat(u, artName[kind] + '-' + String(frame).padStart(2, '0'), w, u.pose === 'stun' ? 0.08 : 0)
}

function hero(f: Fight) {
  const u = f.player,
    t = u.pose
  const state =
    t === 'walk'
      ? 'walk' + (Math.floor(u.stride) % 8)
      : t === 'block'
        ? 'block'
        : t === 'wind'
          ? 'windup'
          : t === 'heavy' || t === 'spin'
            ? 'strike'
            : t === 'roll'
              ? 'dodge'
              : t === 'light'
                ? f.combo % 2
                  ? 'lightA'
                  : 'lightB'
                : t === 'down'
                  ? 'down'
                  : t === 'stun'
                    ? 'flinch'
                    : 'ready'
  const w = 290 + (u.y - 430) * 0.19
  const angle = t === 'roll' ? -0.14 : t === 'spin' ? -0.28 : 0
  c.save()
  if (f.immune > 0 && t === 'stun') c.globalAlpha = 0.72
  coat(u, 'cat-' + state, w, angle, t === 'roll' ? 15 : 0, f.charged)
  c.restore()
  if (t === 'light' || t === 'heavy' || t === 'spin') {
    const q = u.timer / (t === 'light' ? 0.245 : t === 'spin' ? 0.36 : 0.46)
    if (q > 0.3) {
      c.save()
      c.translate(u.x, u.y - 81)
      c.scale(u.face, 1)
      c.strokeStyle = '#fff4cdb0'
      c.lineWidth = t === 'light' ? 4 : 9
      c.beginPath()
      c.ellipse(
        0,
        0,
        t === 'spin' ? 252 : 166,
        66,
        -0.1,
        -q * 1.6,
        t === 'spin' ? Math.PI * 1.4 : (1 - q) * 3
      )
      c.stroke()
      c.restore()
    }
  }
}
function telegraph(e: Enemy) {
  if (e.pose !== 'slam' && e.pose !== 'wind') return
  const q = 1 - e.timer / e.wind
  const red = e.pose === 'slam'
  const col = red ? '#f33119' : '#f1ab46'
  if (red && e.kind === 'king') {
    oval(e.x, e.y, 315, 175, '#dc210e3a')
    oval(e.x, e.y, 315, 175, col, 4)
    oval(e.x, e.y, 315 * q, 175 * q, col, 4)
  } else if (red && e.kind === 'guard') {
    c.fillStyle = '#ed271933'
    c.fillRect(e.x, e.y - 50, e.face * 345, 100)
    c.fillStyle = col
    c.fillRect(e.x, e.y - 1, e.face * 345 * q, 3)
  } else {
    oval(e.x, e.y, 94, 27, col, 4)
    oval(e.x, e.y, 94 * q, 27 * q, col, 2)
  }
}
function meter(x: number, y: number, w: number, h: number, ratio: number, color: string) {
  pic('strich', x - 11, y - 8, w + 22, h + 16)
  c.fillStyle = '#38251b'
  c.fillRect(x, y, w, h)
  c.fillStyle = color
  c.fillRect(x, y, w * ratio, h)
}
function hud(f: Fight, de: boolean) {
  const p = f.player
  pic('katze', 6, 0, 153, 161)
  pic('strich', 116, 12, 340, 104)
  for (let i = 0; i < p.max / 2; i++) {
    const x = 150 + i * 38
    pic('herz-leer', x, 28, 40, 40)
    c.save()
    c.beginPath()
    c.rect(x, 28, 40 * Math.max(0, Math.min(1, (p.hp - 2 * i) / 2)), 40)
    c.clip()
    pic('herz', x, 28, 40, 40)
    c.restore()
  }
  meter(156, 81, 253, 14, f.rage / 3, gold)
  for (let i = 1; i <= 2; i++) {
    c.fillStyle = ink
    c.fillRect(155 + i * 84, 80, 4, 16)
  }
  text(
    f.rage >= 3 && !f.duel
      ? 'U   RALLY!'
      : f.rage >= 1
        ? de
          ? 'I   Rundumschlag'
          : 'I   Spin attack'
        : de
          ? 'WUT'
          : 'RAGE',
    155,
    123,
    18,
    gold,
    'left',
    5
  )
  if (!f.duel) {
    pic('strich', 16, 154, 187, 45)
    text(
      { hedgehog: de ? 'Igel' : 'Hedgehog', hound: de ? 'Hund' : 'Hound', fox: de ? 'Fuchs' : 'Fox' }[
        f.ally.kind
      ] + (f.ally.kind === 'hound' && f.shieldTime > 0 ? '  ' + Math.ceil(f.shieldTime) + 's' : ''),
      105,
      176,
      20
    )
  }
  const boss = f.boss
  if (boss) {
    pic('strich', 483, 22, 478, 85)
    text(
      boss.kind === 'fox' ? (de ? 'DER FUCHS' : 'THE FOX') : de ? 'DER RATTENKÖNIG' : 'THE RAT KING',
      720,
      49,
      26
    )
    meter(528, 75, 385, 13, boss.hp / boss.max, '#d72c19')
  }
  pic('zettel', 1095, 8, 328, 135)
  text(missions[f.id].title[de ? 0 : 1], 1257, 54, 23, ink, 'center', 0)
  text(
    (de ? 'Gegner übrig   ' : 'Rivals left   ') + f.foes.filter((e) => e.hp > 0).length,
    1257,
    92,
    19,
    '#8f2117',
    'center',
    0
  )
  if (f.rallyTime > 0) text('RALLY!', 720, 191, 65, gold, 'center', 9)
  if (f.charged) text(de ? 'LOS!' : 'NOW!', p.x, p.y - 228, 26, gold)
}
export function paint(f: Fight, de: boolean) {
  if (scene !== f.id) scenery(f.id)
  c.save()
  const pan = (f.player.x - 720) * 0.035
  const dx = Math.cos(f.elapsed * 138) * f.shake
  const dy = Math.sin(f.elapsed * 171) * f.shake * 0.65
  c.drawImage(layer, -50 - pan + dx, -20 + dy)
  c.translate(dx, dy)
  if (f.pickup) {
    glow(f.pickup.x, f.pickup.y - 28, 65, '#ffe690de', '#ffe89000')
    stamp('fisch', f.pickup.x, f.pickup.y - 6 + Math.sin(f.elapsed * 4) * 6, 48)
  }
  for (const e of f.foes) if (e.hp > 0) telegraph(e)
  const people: Array<{ u: Unit; draw: () => void }> = [{ u: f.player, draw: () => hero(f) }]
  if (!f.duel) people.push({ u: f.ally, draw: () => rival(f.ally, f.ally.kind) })
  for (const e of f.foes) if (e.hp > 0 || f.outcome) people.push({ u: e, draw: () => rival(e, e.kind) })
  for (const { u } of people) {
    shadow(u, 123)
    if (u === f.player) oval(u.x, u.y, 75, 19, '#ffe6a5bf', 3)
  }
  people.sort((a, b) => a.u.y - b.u.y).forEach(({ draw }) => draw())
  for (const e of f.foes) {
    if (e.hp <= 0) continue
    const y = e.y - (188 + (e.y - 430) * 0.14) * scale[e.kind]
    if (e.hp < e.max && e !== f.boss) meter(e.x - 45, y - 12, 90, 7, e.hp / e.max, '#ef4628')
    if (e.pose === 'wind' || e.pose === 'slam')
      text(e.pose === 'slam' ? '!!' : '!', e.x, y - 38, 42, e.pose === 'slam' ? '#ff3724' : gold)
  }
  for (const s of f.shots) {
    c.save()
    c.translate(s.x, s.y - 85)
    c.rotate(s.age * 12)
    if (s.origin.kind === 'fox') pic('baguette', -64, -19, 128, 38)
    else pic('tonne', -17, -21, 34, 42)
    c.restore()
  }
  for (const fx of f.fx) {
    const t = fx.age / fx.duration
    c.save()
    c.globalAlpha = 1 - t
    if (fx.kind === 'slam' || fx.kind === 'rage') {
      oval(fx.x, fx.y, 350 * t, 188 * t, fx.kind === 'rage' ? gold : '#e83719', 11)
      oval(fx.x, fx.y, 290 * t, 153 * t, cream, 6)
    } else if (fx.kind === 'parry' || fx.kind === 'block' || fx.kind === 'heart') {
      text(
        fx.kind === 'block' ? 'BLOCK' : fx.kind === 'heart' ? '+ HP' : de ? 'PARADE!' : 'PARRY!',
        fx.x,
        fx.y - 215 - t * 62,
        29,
        gold
      )
    } else {
      c.translate(fx.x, fx.y - (fx.kind === 'hit' ? 99 : 12))
      for (let i = 0; i < 13; i++) {
        c.rotate(2.4)
        c.fillStyle = i % 2 ? '#ffdf89' : fx.kind === 'hit' ? '#24150e' : '#f7e5cd'
        c.beginPath()
        c.moveTo(20 * t, 1)
        c.lineTo((56 + (i % 4) * 29) * t, 0)
        c.lineTo(24 * t, 9)
        c.fill()
      }
    }
    c.restore()
  }
  c.restore()
  const vignette = c.createRadialGradient(720, 394, 307, 720, 394, 834)
  vignette.addColorStop(0, '#0c050000')
  vignette.addColorStop(1, '#1b0d06ac')
  c.fillStyle = vignette
  c.fillRect(0, 0, 1440, 810)
  hud(f, de)
}
