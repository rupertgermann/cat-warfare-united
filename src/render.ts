import { img } from './media.ts'
import { padLabel } from './input.ts'
import { missions, type Ally, type Rival } from './campaign.ts'
import {
  cloudRadius,
  cloudDuration,
  landingRadius,
  comboWindow,
  counterWindow,
  distance,
  foxThrowSpeed,
  foxTurnTime,
  jabDuration,
  leapDuration,
  parryWindow,
  rollDuration,
  type Enemy,
  type Fight,
} from './fight.ts'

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
  rabbit: 'hase',
  pigeon: 'taube',
  hound: 'hund',
  hedgehog: 'igel',
}
const scale = {
  rat: 0.92,
  guard: 1.16,
  fox: 1.07,
  king: 1.42,
  crow: 0.92,
  hound: 1.08,
  hedgehog: 0.84,
  rabbit: 1.04,
  pigeon: 0.94,
}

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
layer.width = 5040
layer.height = 850
const tiles = document.createElement('canvas')
const paving = document.createElement('canvas')
tiles.width = 6 * 630
tiles.height = 690
paving.width = 1480
paving.height = 470
let lastCamera = -1

// Keep the vanishing point centred as the street scrolls. A fixed camera reuses the same floor.
function floorAt(camera: number) {
  if (camera === lastCamera) return paving
  const ctx = paving.getContext('2d')!
  const centre = 1260 + ((camera + 315) % 1260)
  for (let y = 0; y < paving.height; y += 2) {
    const t = y / paving.height
    const width = (paving.width * 630) / (455 + 370 * t)
    const sy = (1.53 * t - 0.53 * t * t) * (tiles.height - 3)
    ctx.drawImage(tiles, centre - width / 2, sy, width, 3, 0, y, paving.width, 2)
  }
  lastCamera = camera
  return paving
}
let scene = -1
function river() {
  for (let x = 0; x < layer.width; x += 1680) {
    pic('backdrop', x, -42, 1680, 331)
    glow(x + 786, 105, 530, '#ffde9a90', '#f6912c00')
  }
  // Reflect the opposite bank in short, broken strokes. This is cached with the street.
  for (let y = 0; y < 150; y += 2) {
    const dx = Math.round(Math.sin(y * 4) * y * 0.13)
    c.drawImage(layer, 0, 241 - y, layer.width, 3, dx - 22, 222 + y, layer.width + 44, 2)
  }
  c.fillStyle = '#13445591'
  c.fillRect(0, 222, layer.width, 148)
  for (let i = 0; i < 1450; i++) {
    c.fillStyle = i % 3 ? '#ffe4a073' : '#1a1b1a9c'
    c.fillRect((i * 197) % layer.width, 222 + ((i * 397) % 139), 5 + (i % 26), 1.4)
  }
  for (let x = 0; x < layer.width; x += 360) {
    for (const y of [258, 304]) {
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 164, y + 65, x + 360, y)
      c.strokeStyle = ink
      c.lineWidth = 9
      c.stroke()
      c.strokeStyle = '#c89155'
      c.lineWidth = 3
      c.setLineDash([6, 3])
      c.stroke()
      c.setLineDash([])
    }
  }
  for (let x = 0; x <= layer.width; x += 360) {
    c.fillStyle = ink
    c.fillRect(x - 18, 244, 36, 125)
    c.drawImage(img('hafen-pflaster'), 16, 0, 85, 330, x - 15, 244, 30, 122)
    oval(x, 244, 18, 6, '#ab794d')
    oval(x, 244, 18, 6, ink, 3)
    for (const y of [258, 304]) oval(x, y, 5, 5, ink)
  }
}

function lanterns() {
  c.fillStyle = '#07193677'
  c.fillRect(0, -20, layer.width, 850)
  for (let x = 0; x < layer.width; x += 840) {
    c.beginPath()
    c.moveTo(x, -12)
    c.quadraticCurveTo(x + 420, 224, x + 840, -12)
    c.strokeStyle = '#130f13'
    c.lineWidth = 5
    c.stroke()
    for (const t of [0.18, 0.5, 0.82]) {
      const xx = x + 840 * t,
        y = -12 + 472 * t * (1 - t)
      stamp('lampion', xx, y + 88, 94)
      glow(xx, y + 48, 145, '#ffc252b8', '#ff690000')
      glow(xx, 409, 222, '#ffb3495e', '#f7780000', 0.47)
    }
  }
}

function scenery(id: number) {
  c = layer.getContext('2d')!
  const district = missions[id].district
  const prefix = ['', 'hafen-', 'hof-'][district]
  const ground = img(prefix + 'pflaster')
  const strip = tiles.getContext('2d')!
  for (let i = 0; i < 6; i++) {
    strip.save()
    strip.translate((i + (i % 2)) * 630, 0)
    if (i % 2) strip.scale(-1, 1)
    strip.drawImage(ground, 0, 0, 630, tiles.height)
    strip.restore()
  }
  lastCamera = -1
  // The lights and shadows extend from the static street onto the moving floor.
  c.save()
  c.translate(0, 20)
  c.fillStyle = '#594032'
  c.fillRect(0, -20, layer.width, 850)
  const waterfront = id === 6 || id === 11
  for (let x = 0; x < layer.width; x += 1680)
    pic(district === 2 ? 'backdrop-courtyard' : 'backdrop', x, -20, 1680, 489)
  if (waterfront) river()
  // Leave the throne gate visible behind the last encounter.
  if (id === 9) pic('backdrop-courtyard', 600, -70, 1680, 476)
  // The facades at either end overlap the same building on the next tile.
  for (let i = -1; i <= 15; i++) {
    const j = (i + 15) % 15
    if (waterfront || (id === 9 && j >= 2 && j <= 5)) continue
    const building = prefix + 'haus' + ((j * 5 + id) % 6)
    const a = img(building)
    const w = 359 + (j % 3) * 16
    const h = (w * a.height) / a.width
    if ((j + id) % 5 !== 2 || district === 1) pic(building, (i * layer.width) / 15 + 53, 368 - h, w, h)
  }
  const shade = c.createLinearGradient(0, 0, 0, 390)
  shade.addColorStop(0, '#1c110b48')
  shade.addColorStop(0.7, '#250d0428')
  shade.addColorStop(1, waterfront ? '#13090463' : '#130904b0')
  c.fillStyle = shade
  c.fillRect(0, -20, layer.width, 390)
  c.clearRect(0, 362, layer.width, 480)
  const floor = c.createLinearGradient(0, 360, 0, 810)
  floor.addColorStop(0, '#1d0d06d0')
  floor.addColorStop(0.26, '#2c130725')
  floor.addColorStop(0.7, '#53220012')
  floor.addColorStop(1, '#180b04be')
  c.fillStyle = floor
  c.fillRect(0, 361, layer.width, 483)
  if (id === 7 || id === 11) lanterns()
  for (const x of [148, 1245, 2074, 2830, 3775, 4631]) {
    stamp('laterne', x, 393, 343)
    glow(x + 39, 170, 114, '#ffb34190', '#ff902100')
    glow(x + 36, 407, 195, '#ffbc5f79', '#ed7b0000', 0.35)
  }
  const props = [
    ['tonne', 209, 396, 126],
    ['saecke', 424, 380, 72],
    ['tonne', 1168, 382, 115],
    ['saecke', 1250, 386, 67],
    ['saecke', 1835, 394, 82],
    ['tonne', 2536, 378, 139],
    ['saecke', 2611, 396, 61],
    ['saecke', 3224, 377, 92],
    ['tonne', 3690, 394, 133],
    ['tonne', 4170, 375, 90],
  ] as const
  for (const [k, px, py, h] of props) {
    if (id === 6 || (id === 9 && px > 600 && px < 2280)) continue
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
  // The pointing pose includes the tip of the baguette. In flight it is a separate sprite.
  if (u.pose === 'thrown') {
    c.beginPath()
    c.rect(-w / 2, -w, w, 0.6 * w)
    c.rect(-w / 2, -0.4 * w, 0.64 * w, w)
    c.clip()
  }
  if (highlight || u.flash > 0) {
    c.shadowColor = highlight ? '#ffbf35' : '#ff2812'
    c.shadowBlur = highlight ? 28 : 12
  }
  pic(sprite, -w / 2, -w * 0.803, w, w)
  if (u.flash > 0) {
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha *= 0.39
    pic(sprite, -w / 2, -w * 0.803, w, w)
  }
  c.restore()
}
function rivalFrame(u: Unit, kind: Rival | Ally) {
  switch (u.pose) {
    case 'walk':
      return Math.floor(u.stride) % 8
    case 'wind':
      return 9
    case 'heavy':
      return 10
    case 'slam':
      return kind === 'fox' ? 9 : 11
    case 'leap':
    case 'rush':
      return 11
    case 'stun':
      return 12
    case 'down':
      return 13
    case 'thrown':
      return 14
    default:
      return kind === 'rat' || kind === 'crow' || kind === 'hedgehog' ? 8 : 15
  }
}
function rival(u: Unit, kind: Rival | Ally, captain = false) {
  const frame = rivalFrame(u, kind)
  const w = (263 + (u.y - 430) * 0.19) * scale[kind] * (captain ? 1.18 : 1)
  const lift = u.pose === 'leap' ? Math.sin((Math.PI * u.timer) / leapDuration) * 95 : 0
  const tilt =
    u.pose === 'stun' ? 0.08 : u.pose === 'heavy' ? (0.16 * u.timer) / 0.32 : u.pose === 'wind' ? -0.07 : 0
  coat(u, artName[kind] + '-' + String(frame).padStart(2, '0'), w, tilt, lift)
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
  const roll = t === 'roll' ? Math.sin((Math.PI * u.timer) / rollDuration) : 0
  const angle = t === 'roll' ? -0.25 * roll : t === 'spin' ? -0.28 : 0
  c.save()
  if (f.immune > 0 && t === 'stun') c.globalAlpha = 0.72
  coat(u, 'cat-' + state, w, angle, 22 * roll, f.charged || f.counterTime > 0)
  c.restore()
  if (t === 'light' || t === 'heavy' || t === 'spin') {
    const q = Math.min(1, u.timer / (t === 'light' ? jabDuration : t === 'spin' ? 0.36 : 0.46))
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
function lane(x: number, y: number, dx: number, dy: number, w: number, progress: number) {
  c.save()
  c.translate(x, y)
  c.scale(1, 1 / 1.8)
  c.rotate(Math.atan2(dy * 1.8, dx))
  const len = Math.hypot(dx, dy * 1.8)
  c.fillStyle = '#bd0d0666'
  c.fillRect(0, -w, len, w * 2)
  c.fillStyle = '#f8482066'
  c.fillRect(0, -w, len * progress, w * 2)
  c.strokeStyle = '#ff6235'
  c.lineWidth = 5
  c.strokeRect(0, -w, len, w * 2)
  c.strokeStyle = '#ffe2a6ca'
  c.lineWidth = 7
  for (let i = 62; i < len - 27; i += 66) {
    c.beginPath()
    c.moveTo(i, -w * 0.49)
    c.lineTo(i + 22, 0)
    c.lineTo(i, w * 0.49)
    c.stroke()
  }
  c.restore()
}
function telegraph(e: Enemy) {
  if ((e.kind === 'pigeon' || e.kind === 'rabbit') && (e.pose === 'slam' || e.pose === 'leap')) {
    const rabbit = e.kind === 'rabbit'
    const r = rabbit ? landingRadius : cloudRadius
    const timeLeft = e.timer + (rabbit && e.pose === 'slam' ? leapDuration : 0)
    const q = 1 - timeLeft / (e.wind + (rabbit ? leapDuration : 0))
    oval(e.aim.x, e.aim.y, r, r / 1.8, '#ac10055e')
    oval(e.aim.x, e.aim.y, r, r / 1.8, '#ff5532', 5)
    oval(e.aim.x, e.aim.y, r * q, (r * q) / 1.8, cream, 3)
    return
  }
  if (e.pose !== 'slam' && e.pose !== 'wind') return
  const q = 1 - e.timer / e.wind
  const red = e.pose === 'slam'
  const col = red ? '#f33119' : '#f1ab46'
  if (red && e.kind === 'king') {
    oval(e.x, e.y, 315, 175, '#dc210e3a')
    oval(e.x, e.y, 315, 175, col, 4)
    oval(e.x, e.y, 315 * q, 175 * q, col, 4)
  } else if (red && e.kind === 'guard') {
    lane(e.x, e.y, e.face * 345, 0, 90, q)
  } else if (red && e.kind === 'fox') {
    const length = (foxThrowSpeed * foxTurnTime) / Math.max(1, distance(e, e.aim))
    lane(e.x, e.y, (e.aim.x - e.x) * length, (e.aim.y - e.y) * length, 75, q)
  } else {
    oval(e.x, e.y, 94, 27, col, 4)
    oval(e.x, e.y, 94 * q, 27 * q, col, 2)
  }
}
function shield(e: Enemy, x: number, y: number, shieldDuration: number) {
  c.save()
  c.translate(x, y)
  c.lineJoin = 'round'
  c.fillStyle = ink
  c.strokeStyle = e.broken > 0 ? '#ff7850' : gold
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(-14, -11)
  c.lineTo(0, -15)
  c.lineTo(14, -11)
  c.quadraticCurveTo(15, 9, 0, 16)
  c.quadraticCurveTo(-15, 9, -14, -11)
  c.fill()
  c.closePath()
  c.stroke()
  if (e.broken > 0) {
    c.beginPath()
    c.moveTo(4, -13)
    c.lineTo(-4, 1)
    c.lineTo(4, 1)
    c.lineTo(-3, 14)
    c.stroke()
    c.strokeStyle = gold
    c.beginPath()
    c.arc(0, 0, 21, -Math.PI / 2, Math.PI * ((2 * e.broken) / shieldDuration - 0.5))
    c.stroke()
  } else {
    c.fillStyle = gold
    c.fillRect(-2, -8, 4, 16)
    c.fillRect(-7, -3, 14, 4)
  }
  c.restore()
}
function meter(x: number, y: number, w: number, h: number, ratio: number, color: string) {
  pic('strich', x - 11, y - 8, w + 22, h + 16)
  c.fillStyle = '#38251b'
  c.fillRect(x, y, w, h)
  c.fillStyle = color
  c.fillRect(x, y, w * ratio, h)
}
function callout(f: Fight, de: boolean, pad: boolean) {
  const boss = f.boss
  const y = boss ? 146 : 68
  function show(label: string, color = gold, progress?: number, parryZone = 0) {
    if (pad) label = padLabel(label)
    c.font = '700 24px Ink'
    const w = Math.max(254, c.measureText(label).width + 86)
    pic('strich', 720 - w / 2, y - 35, w, 70)
    text(label, 720, y - 2, 24, color)
    if (progress !== undefined) {
      c.fillStyle = '#594332'
      c.fillRect(735 - w / 2, y + 15, w - 30, 4)
      if (parryZone) {
        c.fillStyle = gold
        c.fillRect(705 + w / 2 - (w - 30) * parryZone, y + 13, (w - 30) * parryZone, 8)
      }
      c.fillStyle = color
      c.fillRect(735 - w / 2, y + 15, (w - 30) * progress, 4)
    }
  }
  if (f.outcome) return
  if (f.phase === 'incoming')
    return show(de ? 'Verstärkung!' : 'Reinforcements!', '#ff9954', 1 - f.transition / 1.85)
  if (f.phase === 'walk') {
    if (f.fork) {
      if (!f.barrier)
        return show(
          f.lower ? (de ? 'Zum Tor  →' : 'To the gate  →') : de ? 'Über die Dächer  →' : 'Over the roofs  →'
        )
      if (f.barrier.x - f.player.x < 620)
        return show(de ? '↑ ↓   Weg wählen   ·   K' : '↑ ↓   Choose a route   ·   K')
    }
    const close = f.barrier && f.barrier.x - f.player.x <= 230
    if (close) return show(de ? 'K   ·   Sperre knacken' : 'K   ·   Break the gate')
    if (f.props.some((o) => o.loot && o.x > f.player.x - 120 && o.x - f.player.x < 500))
      return show(de ? 'J   ·   Vorräte öffnen' : 'J   ·   Smash supplies')
    return show(de ? 'Weiter nach rechts  →' : 'Move right  →')
  }
  const warning = f.foes.find((e) => e.pose === 'wind' || e.pose === 'slam')
  const bread = f.shots.find((s) => s.origin.kind === 'fox')
  if (bread)
    return show(
      bread.back
        ? de
          ? '↑ ↓   ·   Rückflug!'
          : '↑ ↓   ·   Coming back!'
        : de
          ? 'Leertaste   ·   Durchrollen!'
          : 'Space   ·   Roll through!',
      '#ff835c'
    )
  if (boss?.kind === 'fox' && boss.pose === 'leap') return show(de ? 'Der Bumerang' : 'The boomerang')
  const jumper = f.foes.find((e) => e.kind === 'rabbit' && e.pose === 'leap')
  if (jumper) return show(de ? 'Sprung!' : 'Leap!', '#ff835c', 1 - jumper.timer / leapDuration)
  if (warning) {
    const q = 1 - warning.timer / warning.wind
    if (warning.pose === 'slam') {
      if (warning.kind === 'fox') return show(de ? 'Wurf abwarten …' : 'Wait for the throw …', gold, q)
      if (warning.kind === 'rabbit' || warning.kind === 'pigeon')
        return show(
          warning.kind === 'rabbit'
            ? de
              ? 'Raus aus dem Kreis!'
              : 'Leave the circle!'
            : de
              ? 'Staubwolke!'
              : 'Dust cloud!',
          '#ff835c',
          q
        )
      if (warning.kind === 'guard' && f.charge > 0) {
        if (f.charged && !f.chargeTarget) return show(de ? 'Näher ran!' : 'Move closer!')
        return show(
          f.charged ? (de ? 'K  loslassen!' : 'Release K!') : de ? 'K  halten' : 'Hold K',
          gold,
          Math.min(1, f.charge / f.requiredCharge)
        )
      }
      const twice = warning.kind === 'king' && warning.wave === 2 && warning.count % 3 === 1
      return show(
        twice
          ? de
            ? 'Doppelstampfer!'
            : 'Double stomp!'
          : de
            ? 'Leertaste   ·   Rollen'
            : 'Space   ·   Roll',
        '#ff835c',
        q
      )
    }
    if (warning.kind !== 'crow' && (f.id === 0 || f.duel)) {
      const now = warning.timer <= parryWindow
      return show(
        now ? (de ? 'L   ·   Jetzt!' : 'L   ·   Now!') : de ? 'L   ·   Parieren' : 'L   ·   Parry',
        now ? gold : cream,
        q,
        parryWindow / warning.wind
      )
    }
  }
  if (f.rallyTime > 0) return show('RALLY!')
  if (f.counterTime > 0)
    return show(de ? 'J / K   ·   Konter' : 'J / K   ·   Counter', gold, f.counterTime / counterWindow)
  if (f.combo === 3)
    return show(de ? 'K   ·   Abschluss' : 'K   ·   Finisher', gold, f.chainTime / comboWindow)
  if (f.stop.task === 'bread' && f.props.length)
    return show((de ? 'J / K   ·   Brotkisten ' : 'J / K   ·   Bread crates ') + (3 - f.props.length) + '/3')
  if (f.stop.task === 'alarm' && !f.wave) {
    if (f.silenced) return show(de ? 'Alarm gestoppt!' : 'Alarm silenced!')
    if (f.foes.some((e) => e.hp && e.kind === 'crow') || f.shots.length)
      return show(de ? 'J   ·   Dose zurück, Alarm aus' : 'J   ·   Bat a can to stop the alarm')
  }
  if (boss?.kind === 'fox' && boss.wave === 1 && boss.pose === 'stun' && boss.count === 0)
    return show(de ? 'Jetzt angreifen!' : 'Strike now!')
  if (f.transition > 0 && !f.captain)
    show(f.wave === 0 ? f.stop.name[de ? 0 : 1] : (de ? 'Welle ' : 'Wave ') + (f.wave + 1))
}
function hud(f: Fight, de: boolean, pad: boolean) {
  const p = f.player
  pic('katze', 6, 0, 153, 161)
  pic('strich', 116, 12, 340, 104)
  const size = Math.min(40, 539 / p.max)
  for (let i = 0; i < p.max / 2; i++) {
    const x = 150 + i * (size - 1)
    pic('herz-leer', x, 48 - size / 2, size, size)
    c.save()
    c.beginPath()
    c.rect(x, 48 - size / 2, size * Math.max(0, Math.min(1, (p.hp - 2 * i) / 2)), size)
    c.clip()
    pic('herz', x, 48 - size / 2, size, size)
    c.restore()
  }
  meter(156, 81, 253, 14, f.rage / 3, gold)
  for (let i = 1; i <= 2; i++) {
    c.fillStyle = ink
    c.fillRect(155 + i * 84, 80, 4, 16)
  }
  text(
    f.rage >= 3 && !f.duel && f.foes.some((e) => e.hp)
      ? pad
        ? 'RB   RALLY!'
        : 'U   RALLY!'
      : f.rage >= 1
        ? de
          ? (pad ? 'Y' : 'I') + '   Rundumschlag'
          : (pad ? 'Y' : 'I') + '   Spin attack'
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
  if (boss && boss.hp > 0) {
    pic('strich', 483, 22, 478, 85)
    text(
      f.stop.captain?.[de ? 0 : 1] ??
        (boss.kind === 'fox' ? (de ? 'DER FUCHS' : 'THE FOX') : de ? 'DER RATTENKÖNIG' : 'THE RAT KING'),
      720,
      49,
      26
    )
    meter(528, 75, 385, 13, boss.hp / boss.max, '#d72c19')
    const phases = boss.kind === 'king' ? 3 : f.duel && f.stopIndex === 0 ? 1 : 2
    for (let i = 1; i < phases; i++) {
      c.fillStyle = cream
      c.fillRect(526 + (385 * i) / phases, 73, 4, 17)
    }
    text(['I', 'II', 'III'][boss.wave], 892, 49, 21, gold)
  }
  pic('zettel', 1095, 8, 328, 135)
  text(missions[f.id].title[de ? 0 : 1], 1257, 54, 23, ink, 'center', 0)
  text(
    (de ? 'Abschnitt ' : 'Stop ') +
      (f.stopIndex + 1) +
      '/' +
      f.street.length +
      '   ·   ' +
      (f.phase === 'walk'
        ? de
          ? 'Frei!'
          : 'Clear!'
        : (de ? 'Welle ' : 'Wave ') + (f.wave + 1) + '/' + f.waves.length),
    1257,
    92,
    19,
    '#8f2117',
    'center',
    0
  )
  callout(f, de, pad)
  if (f.snack) {
    stamp('baguette', 385, 131, 22)
  }
  if (Number.isFinite(f.remaining))
    text(
      (de ? 'Flut in ' : 'Tide in ') + Math.ceil(f.remaining) + ' s',
      1257,
      182,
      23,
      f.remaining < 20 ? '#ff7850' : cream
    )
  if (f.found) text(de ? '+1 Schrott' : '+1 scrap', 1257, 151, 20, gold)
  if (f.replay)
    text(
      (de ? 'Revanche  ' : 'Replay  ') +
        Math.floor(f.elapsed / 60) +
        ':' +
        String(Math.floor(f.elapsed % 60)).padStart(2, '0'),
      1257,
      151,
      20,
      gold
    )
  if (f.charged && f.chargeTarget) text(de ? 'LOS!' : 'NOW!', p.x - f.camera, p.y - 228, 26, gold)
}
export function paint(f: Fight, de: boolean, pad = false) {
  if (scene !== f.id) scenery(f.id)
  c.save()
  const pan = f.camera % layer.width
  const dx = Math.cos(f.elapsed * 138) * f.shake
  const dy = Math.sin(f.elapsed * 171) * f.shake * 0.65
  c.drawImage(floorAt(f.camera), -20 + dx, 361 + dy)
  c.drawImage(layer, -pan + dx, -20 + dy)
  if (pan < 14) c.drawImage(layer, -pan - layer.width + dx, -20 + dy)
  if (pan + 1454 > layer.width) c.drawImage(layer, -pan + layer.width + dx, -20 + dy)
  c.translate(dx - f.camera, dy)
  if (f.id === 0 && f.camera < 720) stamp('katzenschild', 516, 252, 159)
  for (const prop of f.props) {
    const { x, y, kind, loot } = prop
    if (x - f.camera > 1590) continue
    if (!loot) {
      for (let i = 0; i < 3; i++) {
        const yy = 455 + 131 * i
        glow(x, yy, 119, '#180d08e8', '#21120900', 0.28)
        stamp(i === 0 ? 'sperre-b' : kind, x, yy, 173 + i * 14)
      }
      meter(x - 58, 235, 116, 9, prop.hp / 3, gold)
      if (f.fork) {
        const routes = de ? ['Dächer · Vögel', 'Tor · Schilde'] : ['Roofs · Birds', 'Gate · Shields']
        routes.forEach((name, index) => {
          const chosen = index === Number(f.player.y >= 565)
          const yy = index ? 644 : 454
          pic('strich', x - 115, yy - 37, 241, 72)
          text((chosen ? '➜  ' : '') + name, x, yy, 23, chosen ? gold : cream)
          if (chosen) oval(x, yy + 58, 111, 25, gold, 4)
        })
      }
    } else {
      glow(x, y, 105, '#180d08e8', '#21120900', 0.25)
      glow(x, y - 48, 99, '#ffb13c7f', '#ffb03500')
      stamp(kind, x, y, 126)
      const bounce = Math.sin(f.elapsed * 5 + x) * 5
      if (loot === 'bread') {
        stamp('baguette', x, y - 144 + bounce, 29)
        meter(x - 40, y - 133, 80, 7, prop.hp / 2, gold)
      } else text('✦', x, y - 144 + bounce, 28, gold)
    }
  }
  if (f.pickup) {
    glow(f.pickup.x, f.pickup.y - 28, 65, '#ffe690de', '#ffe89000')
    stamp('fisch', f.pickup.x, f.pickup.y - 6 + Math.sin(f.elapsed * 4) * 6, 48)
  }
  for (const cloud of f.clouds) {
    const q = cloud.age / cloudDuration
    const r = cloudRadius
    c.save()
    c.globalAlpha = cloud.hit ? 0.35 : Math.min(1, (1 - q) * 4)
    oval(cloud.x, cloud.y, r, r / 1.8, '#731a095a')
    oval(cloud.x, cloud.y, r, r / 1.8, '#ff6035', 4)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + q * 2
      glow(
        cloud.x + (Math.cos(a) * r * (i % 4)) / 4,
        cloud.y - 36 + Math.sin(a) * 58 - q * 45,
        67 + (i % 4) * 8,
        i % 2 ? '#ffde97e0' : '#8c4a21dc',
        '#e8bf7b00',
        0.78
      )
    }
    c.restore()
  }
  for (const e of f.foes) if (e.hp > 0) telegraph(e)
  for (const s of f.shots) {
    if (s.origin.kind === 'fox' && s.back) lane(s.x, s.y, s.origin.x - s.x, s.origin.y - s.y, 75, 0)
  }
  const people: Array<{ u: Unit; draw: () => void }> = [{ u: f.player, draw: () => hero(f) }]
  if (!f.duel) people.push({ u: f.ally, draw: () => rival(f.ally, f.ally.kind) })
  for (const e of f.foes)
    if (e.hp > 0 || e.timer > 0) people.push({ u: e, draw: () => rival(e, e.kind, e === f.captain) })
  for (const { u } of people) {
    if (u.hp > 0) shadow(u, 123)
    if (u === f.player) {
      oval(u.x, u.y, 75, 19, f.cooldown > 0 ? '#eadcc175' : '#ffe6a5bf', 3)
      for (let i = 0; i < f.combo; i++) oval(u.x + (i - 1) * 21, u.y + 20, 7, 5, gold)
    }
  }
  // Give the cat priority in a close exchange, but keep the depth of the street.
  const depth = (u: Unit) => u.y + (u === f.player ? 36 : 0)
  people.sort((a, b) => depth(a.u) - depth(b.u))
  for (const { u, draw } of people) {
    c.save()
    if (u.hp <= 0 && u !== f.player) c.globalAlpha = Math.min(1, u.timer * 3)
    else if (u.y > depth(f.player) && Math.abs(u.x - f.player.x) < 95 && u.y - f.player.y < 145)
      c.globalAlpha = 0.62
    draw()
    c.restore()
  }
  for (const e of f.foes) {
    if (e.hp <= 0) continue
    const y = e.y - (188 + (e.y - 430) * 0.14) * scale[e.kind] * (e === f.captain ? 1.18 : 1)
    if (e === f.captain) text('★', e.x, y - 10, 24, gold)
    if (e.hp < e.max && e !== f.boss) meter(e.x - 45, y - 12, 90, 7, e.hp / e.max, '#ef4628')
    if (e.kind === 'guard') shield(e, e.x - 69, y - 10, f.breakTime)
    if (e.pose === 'wind' || e.pose === 'slam')
      text(e.pose === 'slam' ? '!!' : '!', e.x, y - 38, 42, e.pose === 'slam' ? '#ff3724' : gold)
  }
  for (const s of f.shots) {
    c.save()
    if (s.origin.kind === 'fox') {
      glow(s.x, s.y - 105, 83, '#ff912aab', '#e74e1700')
      oval(s.x, s.y, 47, 10, '#240c04ac')
    }
    c.translate(s.x, s.y - (s.origin.kind === 'fox' ? 105 : 85))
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
    } else if (fx.kind === 'break' || fx.kind === 'finish' || fx.kind === 'counter' || fx.kind === 'evade') {
      const label = {
        break: de ? 'SCHILDBRUCH!' : 'SHIELD BREAK!',
        finish: de ? 'VOLLTREFFER!' : 'SMASH!',
        counter: de ? 'KONTER!' : 'COUNTER!',
        evade: de ? 'KNAPP!' : 'CLOSE!',
      }[fx.kind]
      const x = Math.max(f.camera + 153, Math.min(f.camera + 1287, fx.x))
      if (fx.kind !== 'evade') {
        c.save()
        c.translate(fx.x, fx.y - 91)
        c.fillStyle = fx.kind === 'break' ? '#ff8b38' : gold
        for (let i = 0; i < 9; i++) {
          c.rotate((Math.PI * 2) / 9)
          const r = 38 + 120 * t
          c.beginPath()
          c.moveTo(r, -7)
          c.lineTo(r + (i % 2 === 0 ? 78 : 45) * (1 - t), 0)
          c.lineTo(r - 14, 6)
          c.fill()
        }
        c.restore()
      }
      text(
        label,
        x,
        Math.max(198, fx.y - (fx.kind === 'break' ? 302 : 240) - t * 72),
        fx.kind === 'evade' ? 22 : 32,
        gold,
        'center',
        7
      )
    } else if (fx.kind === 'scrap' || fx.kind === 'boost') {
      text(
        fx.kind === 'scrap' ? (de ? '+1 SCHROTT' : '+1 SCRAP') : de ? '+ WUT' : '+ RAGE',
        fx.x,
        fx.y - 131 - 65 * t,
        28,
        gold
      )
    } else if (fx.kind === 'silence') {
      text(de ? 'KEIN NACHSCHUB!' : 'NO BACKUP!', fx.x, fx.y - 260 - 55 * t, 27, gold)
    } else if (fx.kind === 'snack') {
      text(de ? 'BROTZEIT!' : 'SNACK TIME!', fx.x, fx.y - 260 - 55 * t, 30, gold)
    } else if (fx.kind === 'debris') {
      for (let i = 0; i < 15; i++) {
        c.save()
        c.translate(fx.x + Math.cos(i * 2.7) * 148 * t, fx.y - 65 - ((i % 4) + 1) * 94 * t + 310 * t * t)
        c.rotate(i + t * 7)
        c.fillStyle = i % 2 ? '#f8bc79' : '#723923'
        c.fillRect(-10, -5, 24, 9)
        c.restore()
      }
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
  const foreground = f.camera * 1.14
  for (let i = Math.floor(foreground / 817); i <= Math.floor(foreground / 817) + 2; i++) {
    const x = i * 817 - foreground
    stamp(i % 2 ? 'saecke' : 'tonne', x, 867, i % 2 ? 109 : 149)
  }
  const vignette = c.createRadialGradient(720, 394, 307, 720, 394, 834)
  vignette.addColorStop(0, '#0c050000')
  vignette.addColorStop(1, '#1b0d06ac')
  c.fillStyle = vignette
  c.fillRect(0, 0, 1440, 810)
  hud(f, de, pad)
}
