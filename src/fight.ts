import { span, streets, supplies, type Prop } from './streets.ts'
import {
  coreCount,
  forks,
  firstWin,
  missions,
  tier,
  type Ally,
  type Campaign,
  type Rival,
} from './campaign.ts'

export interface Controls {
  x: number
  y: number
  light: boolean
  heavy: boolean
  guard: boolean
  dodge: boolean
  spin: boolean
  rally: boolean
}
export const neutral = (): Controls => ({
  x: 0,
  y: 0,
  light: false,
  heavy: false,
  guard: false,
  dodge: false,
  spin: false,
  rally: false,
})

type Point = { x: number; y: number }
type Pose =
  | 'idle'
  | 'walk'
  | 'light'
  | 'heavy'
  | 'wind'
  | 'stun'
  | 'block'
  | 'spin'
  | 'roll'
  | 'down'
  | 'rush'
  | 'slam'
  | 'leap'
  | 'thrown'
type Actor = Point & {
  face: number
  pose: Pose
  timer: number
  stride: number
  flash: number
  hp: number
  max: number
}
export type Enemy = Actor & {
  kind: Rival
  cd: number
  count: number
  aim: Point
  broken: number
  wave: number
  wind: number
}
interface Shot extends Point {
  origin: Enemy
  vx: number
  vy: number
  age: number
  reflected: boolean
  back: boolean
  hit: boolean
}
interface Cloud extends Point {
  origin: Enemy
  age: number
  hit: boolean
}
interface Effect extends Point {
  kind:
    | 'dust'
    | 'hit'
    | 'rage'
    | 'parry'
    | 'slam'
    | 'block'
    | 'heart'
    | 'break'
    | 'finish'
    | 'counter'
    | 'evade'
    | 'scrap'
    | 'debris'
    | 'boost'
    | 'snack'
    | 'silence'
  age: number
  duration: number
}

export const stats = {
  rat: { hp: 11, speed: 166, range: 160, wind: 0.54 },
  guard: { hp: 19, speed: 122, range: 175, wind: 0.8 },
  crow: { hp: 10, speed: 151, range: 600, wind: 0.74 },
  rabbit: { hp: 13, speed: 228, range: 187, wind: 0.46 },
  pigeon: { hp: 11, speed: 176, range: 178, wind: 0.55 },
  fox: { hp: 42, speed: 265, range: 198, wind: 0.5 },
  king: { hp: 62, speed: 112, range: 203, wind: 0.64 },
}
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.8)
function actor(x: number, y: number, hp: number): Actor {
  return { x, y, hp, max: hp, face: 1, pose: 'idle', timer: 0, stride: 0, flash: 0 }
}
function pose(a: Actor, state: Pose, duration: number) {
  a.pose = state
  a.timer = duration
}
function tick(a: Actor, dt: number) {
  a.flash = Math.max(0, a.flash - dt)
  a.timer = Math.max(0, a.timer - dt)
}
const living = (a: Actor) => a.hp > 0
const winding = (e: Enemy) => e.pose === 'wind' || e.pose === 'slam'
const attacking = (e: Enemy) =>
  winding(e) || e.pose === 'rush' || e.pose === 'heavy' || e.pose === 'leap' || e.pose === 'thrown'
export const shieldDuration = 2.8
export const leapDuration = 0.46
export const cloudDuration = 2.4
export const cloudRadius = 167
export const landingRadius = 157
export const parryWindow = 0.2
export const rollDuration = 0.225
export const jabDuration = 0.275
export const foxThrowSpeed = 710
export const foxTurnTime = 0.94
export const chargeTime = 0.53
export const comboWindow = 0.98
export const counterWindow = 1.2
const heavyReach = 219
const chargedStep = 32
const actions = ['dodge', 'rally', 'spin', 'guard', 'heavy', 'light'] as const
type Action = (typeof actions)[number]

export class Fight {
  id: number
  stopIndex = 0
  wave = 0
  phase: 'fight' | 'incoming' | 'walk' = 'fight'
  transition = 0
  props: Prop[] = []
  found = false
  silenced = false
  lower = false
  get fork() {
    return this.phase === 'walk' && !!this.street[this.stopIndex + 1]?.lower
  }
  get waves() {
    return this.lower && this.stop.lower ? this.stop.lower : this.stop.waves
  }
  get street() {
    return streets[this.id]
  }
  get stop() {
    return this.street[this.stopIndex]
  }
  get final() {
    return this.stopIndex === this.street.length - 1
  }
  get origin() {
    return this.stopIndex * span
  }
  camera = 0
  get barrier() {
    return this.props.find((prop) => prop.loot === null)
  }
  get captain() {
    return this.stop.captain ? this.foes[0] : undefined
  }
  private move(a: Actor, dx: number, dy: number) {
    const x = a.x,
      y = a.y
    const right =
      this.phase === 'walk'
        ? this.barrier
          ? this.barrier.x - 90
          : this.origin + span + 420
        : this.origin + 1328
    a.x = clamp(x + dx, this.origin + 112, right)
    a.y = clamp(y + dy, 430, 700)
    a.stride += Math.hypot(a.x - x, (a.y - y) * 1.8) / 18
  }
  private walk(a: Actor, target: Point, speed: number, dt: number) {
    const d = Math.max(1, distance(a, target))
    if (Math.abs(target.x - a.x) > 6) a.face = Math.sign(target.x - a.x)
    a.pose = d > 8 ? 'walk' : 'idle'
    const f = Math.min(1, (speed * dt) / d)
    this.move(a, (target.x - a.x) * f, (target.y - a.y) * f)
  }

  player: Actor
  ally: Actor & { kind: Ally }
  foes: Enemy[] = []
  shots: Shot[] = []
  clouds: Cloud[] = []
  fx: Effect[] = []
  sounds: string[] = []
  elapsed = 0
  rage = 0
  combo = 0
  chainTime = 0
  charge = 0
  cooldown = 0
  shieldTime = 0
  allyTime = 0
  immune = 0
  shake = 0
  freeze = 0
  rallyTime = 0
  guardTime = 0
  counterTime = 0
  outcome: 'won' | 'lost' | null = null
  roll = { x: 0, y: 0 }
  power: number
  rageGain: number
  trained: boolean
  difficulty: Campaign['difficulty']
  replay: boolean
  bonuses: Set<number>
  snack = false
  get remaining() {
    return Math.max(0, (missions[this.id].limit ?? Infinity) - this.elapsed)
  }
  get breakTime() {
    return shieldDuration + (this.bonuses.has(2) ? 1 : 0)
  }
  get requiredCharge() {
    return chargeTime * (this.bonuses.has(11) ? 0.75 : 1)
  }
  previous = neutral()
  private buffered: { action: Action; time: number; x: number; y: number } | null = null
  pickup: Point | null = null
  constructor(id: number, run: Campaign) {
    this.id = id
    this.difficulty = run.difficulty
    this.replay = run.wins.includes(id)
    this.trained = run.trained.includes(run.crew)
    this.bonuses = new Set(run.wins.filter((id) => id >= coreCount))
    for (const district of forks.keys()) {
      const first = firstWin(run, district)
      if (first !== undefined) this.bonuses.add(first)
    }
    this.snack = this.bonuses.has(10)
    this.player = actor(384, 572, (this.difficulty === 'easy' ? 14 : 10) + 2 * tier(run, 'heart'))
    this.power = tier(run, 'power')
    this.rageGain = 1 + 0.4 * tier(run, 'rage')
    this.ally = { ...actor(199, 507, 6), kind: run.crew }
    this.allyTime = 1
    this.beginWave()
  }
  private beginWave() {
    this.phase = 'fight'
    this.foes = []
    this.shots = []
    this.transition = 1.6
    this.silenced = false
    if (this.wave === 0 && this.stop.task === 'bread') {
      this.props = [
        [206, 465],
        [706, 672],
        [1234, 473],
      ].map(([x, y]) => ({ x: this.origin + x, y, kind: 'kiste', loot: 'bread', hp: 2 }))
    }
    if (this.wave === 0 && this.bonuses.has(7)) this.rage = Math.min(3, this.rage + 1)
    // Keep the first strike and the first shield charge clear of flankers.
    const opening = this.stopIndex === 0 && this.wave === 0
    const formation =
      opening && this.id === 0
        ? [
            [795, 572, 0.6],
            [1170, 450, 3.7],
            [1250, 680, 5.1],
          ]
        : opening && this.id === 2
          ? [
              [1080, 450, 3.4],
              [1140, 676, 4.6],
              [1290, 560, 5.6],
              [810, 572, 0.5],
            ]
          : [
              [885, 563],
              [1095, 456],
              [1187, 652],
              [889, 692],
            ]
    this.waves[this.wave].forEach((kind, i) => {
      let [x, y, delay = 0.7 + i * 0.49] = formation[i]
      if (this.wave > 0) {
        const far = this.player.x - this.origin < 720 ? 1 : -1
        const flank = i === 1 && Math.abs(this.player.x - this.origin - 720) < 300
        x = 720 + (flank ? -far : far) * (595 - 105 * i)
      }
      this.spawn(kind, this.origin + x, y, delay)
    })
    const lead = this.foes[0]
    if (this.captain) lead.hp = lead.max = lead.max + 14 + 3 * missions[this.id].district
    if (this.duel && !this.final) lead.hp = lead.max = this.stopIndex === 0 ? 18 : 28
  }
  get duel() {
    return this.id === 6
  }
  get boss() {
    return this.captain ?? this.foes.find((e) => e.kind === 'king' || e.kind === 'fox')
  }
  get charged() {
    return this.charge >= this.requiredCharge
  }
  get chargeTarget() {
    // Keep an incoming shield charge in focus even if a rat steps in front of it.
    const guard = this.foes.find((e) => e.kind === 'guard' && e.pose === 'slam')
    const target = guard ?? this.closest(this.player)
    if (target && target.pose !== 'leap' && distance(this.player, target) < heavyReach + chargedStep)
      return target
  }

  private spawn(kind: Rival, x: number, y: number, cd: number) {
    const extra = kind === 'king' || kind === 'fox' ? 0 : 2 * missions[this.id].district
    this.foes.push({
      ...actor(x, y, stats[kind].hp + extra),
      kind,
      face: -1,
      cd,
      aim: { x: 0, y: 0 },
      count: 0,
      broken: 0,
      wave: 0,
      wind: 0,
    })
  }
  private effect(kind: Effect['kind'], at: Point, duration = 0.28) {
    this.fx.push({ x: at.x, y: at.y, kind, age: 0, duration })
  }
  private gain(amount: number) {
    this.rage = Math.min(3, this.rage + amount * this.rageGain)
  }

  step(dt: number, keys: Controls) {
    this.shake = Math.max(0, this.shake - dt * 42)
    this.fx = this.fx.filter((f) => (f.age += dt) < f.duration)
    this.rallyTime = Math.max(0, this.rallyTime - dt)
    for (const e of this.foes) if (!living(e)) tick(e, dt)
    if (this.outcome) return
    this.elapsed += dt
    if (!this.remaining) {
      this.outcome = 'lost'
      return
    }
    // Keep a short tap through hit stop or the end of the previous animation.
    const action = actions.find((key) => keys[key] && !this.previous[key])
    if (action) this.buffered = { action, time: action === 'heavy' ? 0.36 : 0.25, x: keys.x, y: keys.y }
    else if (this.freeze <= 0 && this.buffered && (this.buffered.time -= dt) <= 0) this.buffered = null
    this.previous = { ...keys }
    if (this.freeze > 0) {
      this.freeze -= dt
      return
    }
    const p = this.player
    tick(p, dt)
    this.immune -= dt
    this.cooldown -= dt
    this.allyTime -= dt
    this.shieldTime -= dt
    this.chainTime -= dt
    this.counterTime -= dt
    if (this.chainTime <= 0) this.combo = 0
    this.transition = Math.max(0, this.transition - dt)
    this.control(keys, dt)
    if (!this.duel) this.partner(dt)
    for (const e of this.foes) if (living(e)) this.rival(e, dt)
    this.projectiles(dt)
    if (this.clouds.length)
      this.clouds = this.clouds.filter((cloud) => {
        cloud.age += dt
        if (!cloud.hit && distance(p, cloud) < cloudRadius) {
          this.hurt(cloud.origin, 2, true)
          cloud.hit = true
        }
        return cloud.age < cloudDuration
      })
    this.spread()
    if (this.pickup && living(p) && p.hp < p.max && distance(p, this.pickup) < 88) {
      this.effect('heart', p, 0.65)
      p.hp = Math.min(p.max, p.hp + (this.bonuses.has(3) ? 5 : 3))
      this.sounds.push('select')
      this.pickup = null
    }
    if (!living(p)) this.outcome = 'lost'
    else if (this.phase === 'walk') {
      const desired = clamp(p.x - 384, this.origin, this.origin + span)
      this.camera += clamp(desired - this.camera, -840 * dt, 840 * dt)
      if (p.x >= this.origin + span + 384) {
        this.stopIndex++
        this.camera = this.origin
        this.wave = 0
        this.props = []
        this.pickup = null
        this.ally.x = Math.max(this.ally.x, this.origin + 138)
        this.beginWave()
      }
    } else if (this.phase === 'incoming') {
      if (this.transition <= 0) {
        this.wave++
        this.beginWave()
      }
    } else if (!this.foes.some(living) || (this.boss?.kind === 'king' && !living(this.boss))) {
      this.shots = []
      this.clouds = []
      if (this.props.length) return
      if (!this.silenced && this.wave + 1 < this.waves.length) {
        this.phase = 'incoming'
        this.transition = 1.85
        this.sounds.push('callSwarm')
      } else if (!this.final) {
        this.phase = 'walk'
        this.transition = 1.65
        this.props = supplies(this.id, this.stopIndex)
        if (this.replay) for (const prop of this.props) if (prop.loot === 'scrap') prop.loot = 'rage'
        this.sounds.push('select')
      } else this.outcome = 'won'
    }
  }

  private smash(reach: number, damage: number) {
    const p = this.player
    for (const prop of this.props) {
      // The barricade spans the whole street. Supplies only occupy one lane.
      const d = prop.loot === null ? Math.abs(prop.x - p.x) : distance(prop, p)
      if (d > reach) continue
      if (prop.loot !== 'bread' || !this.foes.some(living)) p.face = Math.sign(prop.x - p.x) || p.face
      prop.hp -= damage
      this.effect('debris', prop, 0.45)
      this.shake = prop.hp > 0 ? 3 : 7
      this.sounds.push(prop.hp > 0 ? 'padded_hit_01' : 'treffer-abflug')
      if (prop.hp > 0) continue
      if (prop.loot === null && this.fork) this.lower = p.y >= 565
      if (prop.loot === 'bread') {
        this.gain(0.5)
        this.effect('boost', prop, 0.8)
      }
      if (prop.loot === 'scrap') {
        this.found = true
        this.effect('scrap', prop, 1.3)
      }
      if (prop.loot === 'heart') this.pickup = { x: prop.x, y: prop.y }
      if (prop.loot === 'rage') {
        this.gain(1)
        this.effect('boost', prop, 0.8)
      }
    }
    this.props = this.props.filter((prop) => prop.hp > 0)
  }

  private closest(from: Point) {
    return this.foes.filter(living).sort((a, b) => distance(a, from) - distance(b, from))[0]
  }
  private control(k: Controls, dt: number) {
    const p = this.player
    if (p.pose === 'roll' && p.timer > 0) {
      this.move(p, this.roll.x * dt * 1000, this.roll.y * dt * 580)
      return
    }
    const input = this.buffered
    const locked = p.timer > 0 && (p.pose === 'heavy' || p.pose === 'spin' || p.pose === 'stun')
    if (
      input?.action === 'dodge' &&
      this.cooldown <= 0 &&
      (!locked || (p.pose === 'heavy' && p.timer < 0.24))
    ) {
      this.buffered = null
      const len = Math.max(1, Math.hypot(input.x, input.y))
      this.roll = input.x || input.y ? { x: input.x / len, y: input.y / len } : { x: -p.face, y: 0 }
      pose(p, 'roll', rollDuration)
      this.cooldown = this.bonuses.has(4) ? 0.39 : 0.54
      this.immune = 0.29
      this.charge = 0
      this.effect('dust', p)
      this.sounds.push('umbrella_sweep')
      return
    }
    if (locked) return
    const guard = k.guard || input?.action === 'guard'
    const len = Math.max(1, Math.hypot(k.x, k.y))
    const dx = k.x / len,
      dy = k.y / len
    if (!guard) this.guardTime = 0
    // A block cancels the jab animation. Releasing it restores movement
    // immediately, but the next strike still waits for the jab to finish.
    if (p.timer > 0 && !guard) {
      if (p.pose === 'light') this.move(p, dx * 206 * dt, dy * 120 * dt)
      else this.walkPlayer(dx, dy, dt)
      return
    }
    const target = (this.charged && this.chargeTarget) || this.closest(p)
    if (input?.action !== 'dodge') this.buffered = null
    if ((k.rally || input?.action === 'rally') && this.rage >= 3 && !this.duel && target) {
      this.rage = 0
      this.charge = 0
      this.rallyTime = 0.8
      this.immune = 0.64
      this.sounds.push('rally')
      pose(p, 'spin', 0.42)
      pose(this.ally, 'rush', 0.42)
      this.effect('rage', p, 0.56)
      for (const e of this.foes.filter(living)) this.hit(e, this.bonuses.has(12) ? 9 : 6, 123, true, false)
      return
    }
    if (input?.action === 'spin' && this.rage >= 1) {
      this.rage -= 1
      this.charge = 0
      this.immune = 0.35
      pose(p, 'spin', 0.36)
      this.sounds.push('umbrella_sweep')
      this.effect('rage', p, 0.36)
      if (this.props.length) this.smash(264, 3)
      for (const e of this.foes) if (living(e) && distance(e, p) < 264) this.hit(e, 3, 118, true, false)
      return
    }
    if (guard) {
      this.guardTime = p.pose === 'block' ? this.guardTime + dt : dt
      this.charge = 0
      p.pose = 'block'
      if (target) p.face = Math.sign(target.x - p.x) || p.face
      this.move(p, dx * 135 * dt, dy * 81 * dt)
      return
    }
    if (k.heavy || input?.action === 'heavy') {
      p.pose = 'wind'
      this.charge += dt
      if (target) p.face = Math.sign(target.x - p.x) || p.face
      this.move(p, dx * 145 * dt, dy * 84 * dt)
      return
    }
    if (this.charge > 0 || k.light || input?.action === 'light') {
      const heavy = this.charge > 0
      const finish = heavy && this.combo === 3
      const counter = this.counterTime > 0
      const powered = this.charged || finish || counter
      const reach = heavy ? heavyReach : 170
      if (target) {
        const d = distance(p, target)
        p.face = Math.sign(target.x - p.x) || p.face
        // Aiming is automatic. Closing distance requires a direction or an earned opening.
        const toward = (target.x - p.x) * dx + (target.y - p.y) * dy > 0
        const step = counter ? 68 : finish ? 48 : this.charged ? chargedStep : toward ? 14 : 0
        if (d > 108 && d < reach + step) this.walk(p, target, 1, Math.min(d - 98, step))
      }
      const damage = (heavy ? (finish || this.charged ? 5 : 2) + this.power : 1) + (counter ? 2 : 0)
      pose(p, heavy ? 'heavy' : 'light', heavy ? 0.46 : jabDuration)
      this.sounds.push(heavy ? 'umbrella_sweep' : 'umbrella_jab')
      if (this.props.length) this.smash(reach + 18, heavy ? 3 : 1)
      const landed =
        target &&
        distance(target, p) < reach &&
        this.hit(target, damage, finish ? 155 : heavy ? (powered ? 123 : 75) : 10, powered, true)
      if (landed && (finish || counter)) {
        if (finish) this.gain(0.35)
        this.effect(finish ? 'finish' : 'counter', target, 0.5)
        this.counterTime = 0
      }
      this.combo = !heavy && landed ? (this.combo % 3) + 1 : 0
      if (this.combo === 3) p.timer = 0.36
      for (const shot of this.shots) {
        if (shot.origin.kind === 'crow' && !shot.reflected && distance(shot, p) < reach) this.reflect(shot)
      }
      this.charge = 0
      this.chainTime = comboWindow
      return
    }
    this.walkPlayer(dx, dy, dt)
  }
  private walkPlayer(dx: number, dy: number, dt: number) {
    const p = this.player
    p.pose = dx || dy ? 'walk' : 'idle'
    if (dx) p.face = Math.sign(dx)
    this.move(p, dx * 396 * dt, dy * 231 * dt)
  }
  private hit(e: Enemy, dmg: number, push: number, pierce: boolean, earn: boolean, partner = false) {
    if (e.pose === 'leap') return false
    const boss = e.kind === 'king' || e.kind === 'fox'
    const shield = e.kind === 'guard' && e.broken <= 0
    if (shield && !pierce) {
      this.sounds.push('parade')
      this.effect('block', e)
      return false
    }
    if (shield) {
      e.broken = this.breakTime
      this.effect('break', e, 0.62)
      this.sounds.push('parade')
    }
    if (earn) this.gain(dmg > 1 ? 0.32 : 0.16)
    e.hp = Math.max(partner ? 1 : 0, e.hp - dmg)
    e.flash = 0.105
    const strong = push > 70 || shield
    if (!living(e)) {
      pose(e, 'down', 0.55)
      this.sounds.push('rival_hurt')
      if (this.foes.filter(living).length === 1 && this.foes.length >= 3) this.pickup = { x: e.x, y: e.y }
    } else if (pierce && (shield || !attacking(e) || (e.pose === 'wind' && !boss && e.kind !== 'guard'))) {
      pose(e, 'stun', Math.max(e.pose === 'stun' ? e.timer : 0, shield ? 0.8 : 0.45))
    } else if (!boss && e.pose !== 'stun' && (!attacking(e) || (partner && e.pose === 'wind'))) {
      pose(e, 'stun', 0.1)
    }
    // Jabs cannot reset an attack or slide a warning across the ground.
    if (!attacking(e)) {
      const dir = Math.sign(e.x - (partner ? this.ally.x : this.player.x)) || 1
      this.move(e, dir * push * (boss ? 0.36 : 1), 0)
    }
    this.shake = Math.max(this.shake, strong ? 9 : 3)
    this.freeze = Math.max(this.freeze, strong ? 0.075 : 0.032)
    this.sounds.push(strong ? 'treffer-abflug' : this.combo % 2 ? 'padded_hit_01' : 'padded_hit_02')
    this.effect('hit', e)
    return true
  }

  private hurt(e: Enemy, damage: number, red = false, shot?: Shot) {
    const p = this.player
    if (!living(p)) return
    if (this.immune > 0) {
      if (p.pose === 'roll' && this.counterTime <= 0) {
        this.counterTime = counterWindow
        this.gain(0.5)
        this.effect('evade', p, 0.5)
        this.sounds.push('select')
      }
      return
    }
    if (!red && p.pose === 'block' && (this.guardTime <= parryWindow || (e.x - p.x) * p.face >= -20)) {
      this.sounds.push('parade')
      if (this.guardTime <= parryWindow) {
        if (shot) this.reflect(shot)
        else {
          pose(e, 'stun', 1.25)
          if (e.kind === 'guard') e.broken = this.breakTime
        }
        this.counterTime = counterWindow
        this.freeze = 0.095
        this.effect('parry', p, 0.55)
        this.gain(0.75)
      } else this.effect('block', p)
      return
    }
    if (!red && !this.duel && this.ally.kind === 'hound' && this.shieldTime <= 0) {
      this.shieldTime = this.trained ? 2.5 : 4
      this.ally.x = clamp(p.x + Math.sign(e.x - p.x) * 86, this.origin + 112, this.origin + 1328)
      this.ally.y = p.y + 13
      this.effect('block', this.ally)
      pose(this.ally, 'block', 0.42)
      this.sounds.push('parade')
      return
    }
    p.hp = Math.max(0, p.hp - damage - (this.difficulty === 'hard' ? 1 : 0))
    if (!p.hp && this.snack) {
      this.snack = false
      p.hp = 4
      this.effect('snack', p, 1.3)
      this.sounds.push('select')
    }
    this.charge = 0
    this.combo = 0
    this.counterTime = 0
    this.immune = 0.65
    this.shake = 9
    this.freeze = 0.065
    p.flash = 0.19
    this.sounds.push('tatters_hurt')
    this.effect('hit', p)
    pose(p, p.hp ? 'stun' : 'down', 0.25)
    this.move(p, Math.sign(p.x - e.x) * 58, 0)
  }

  private partner(dt: number) {
    const a = this.ally,
      p = this.player
    tick(a, dt)
    if (a.pose === 'rush' && a.timer > 0) {
      const target = this.closest(a)
      if (target) this.move(a, (target.x - a.x) * dt * 7, (target.y - a.y) * dt * 7)
      return
    }
    if (a.timer > 0) return
    const e = this.closest(a)
    if (!e) {
      this.walk(a, { x: p.x - 144, y: Math.max(430, p.y - 52) }, 460, dt)
      a.face = p.face
      return
    }
    if (a.kind === 'hound' || distance(p, e) > 610) {
      this.walk(
        a,
        { x: p.x + (a.kind === 'hound' && this.shieldTime <= 0 ? 88 : -120) * p.face, y: p.y - 60 },
        310,
        dt
      )
      a.face = p.face
      return
    }
    const slow = a.kind === 'hedgehog'
    a.face = Math.sign(e.x - a.x) || 1
    if (distance(a, e) > 131) this.walk(a, e, slow ? 219 : 345, dt)
    else if (this.allyTime <= 0) {
      pose(a, 'heavy', 0.32)
      this.hit(e, slow ? (this.trained ? 4 : 2) : 1, slow ? 63 : 8, slow, false, true)
      if (!slow && this.trained) {
        for (const other of this.foes)
          if (other !== e && living(other) && distance(a, other) < 255)
            this.hit(other, 1, 8, false, false, true)
      }
      this.allyTime = slow ? 2.45 : 0.95
    } else a.pose = 'idle'
  }
  private warn(e: Enemy, red: boolean, duration: number) {
    duration *= this.difficulty === 'easy' ? 1.3 : this.difficulty === 'hard' ? 0.84 : 1
    e.aim = { x: this.player.x, y: this.player.y }
    e.count++
    e.wind = duration
    pose(e, red ? 'slam' : 'wind', duration)
    if (red) this.sounds.push('warnsignal-rot')
  }
  private rival(e: Enemy, dt: number) {
    tick(e, dt)
    e.cd -= dt
    e.broken -= dt
    const p = this.player,
      d = distance(p, e),
      s = stats[e.kind]
    if (e === this.captain && e.wave === 0 && e.hp <= e.max / 2) {
      e.wave = 1
      this.sounds.push('callSwarm')
      if (e.kind === 'rat') {
        const side = p.x < this.origin + 720 ? 1 : -1
        this.spawn('rat', p.x + side * 474, 446, 0.8)
        this.spawn('rat', p.x + side * 565, 685, 1.45)
      }
    }
    if (e.kind === 'king' && e.wave < 2 && e.hp <= (e.max * (2 - e.wave)) / 3) {
      e.wave++
      // Reinforcements arrive on the player's flank. The last wave opens with a double stomp.
      const flank = p.x < this.origin + 720 ? 1 : -1
      if (!this.bonuses.has(8)) this.spawn(e.wave === 1 ? 'rat' : 'guard', p.x + flank * 408, 456, 0.7)
      this.spawn(e.wave === 1 ? 'crow' : 'rat', p.x + flank * 536, 680, 1.19)
      if (e.wave === 2) {
        // Reset the old swing as well as its count. A committed minion still gets its turn.
        if (attacking(e)) pose(e, 'idle', 0)
        e.count = 0
        e.cd = 0
      }
      this.sounds.push('callSwarm')
    }
    if (e.pose === 'leap') {
      const t = dt / (e.timer + dt)
      this.move(e, (e.aim.x - e.x) * t, (e.aim.y - e.y) * t)
      e.face = Math.sign(p.x - e.x) || e.face
      if (e.timer <= 0) {
        if (e.kind === 'fox') this.warn(e, true, 0.85)
        else {
          this.effect('dust', e)
          this.shake = 6
          if (distance(e, p) < landingRadius) this.hurt(e, 2, true)
          if (e === this.captain && e.wave === 1 && e.count % 3 === 1) this.warn(e, true, 0.55)
          else pose(e, 'stun', 0.72)
        }
      }
      return
    }
    if (e.kind === 'fox') {
      if (e.pose === 'thrown') return
      if (
        this.stopIndex > 0 &&
        e.hp <= e.max / 2 &&
        (e.wave === 0 || (e.count >= 2 && e.timer <= 0 && e.cd <= 0 && !winding(e)))
      ) {
        e.wave = 1
        // Spring away before telegraphing the throw. Both passes follow the same line.
        const side = p.x < this.origin + 652 ? 1 : p.x > this.origin + 788 ? -1 : Math.sign(e.x - p.x) || 1
        e.aim = { x: p.x + side * 540, y: p.y }
        pose(e, 'leap', leapDuration)
        this.effect('dust', e)
        this.sounds.push('umbrella_sweep')
        return
      }
    }
    if (e.pose === 'rush') {
      const ahead = (p.x - e.x) * e.face
      const left = (e.aim.x - e.x) * e.face
      if (ahead >= 0 && ahead <= Math.min(left, 75) && Math.abs(p.y - e.y) <= 50) {
        this.hurt(e, 2, true)
        e.timer = 0
      } else this.move(e, e.face * Math.min(left, dt * 865), 0)
      if (e.timer <= 0) {
        if (e === this.captain && e.wave && e.count % 2 === 1) {
          e.face = Math.sign(p.x - e.x) || -e.face
          this.warn(e, true, 0.84)
          return
        }
        e.broken = Math.max(e.broken, 1.15)
        pose(e, 'stun', 0.82)
      }
      return
    }
    if (e.timer > 0) return
    if (winding(e)) {
      e.cd = e.kind === 'fox' ? (e.count % 2 === 1 ? 0.34 : 1.12) : e.kind === 'crow' ? 2.15 : 1.28
      const red = e.pose === 'slam'
      if (red && e.kind === 'rabbit') {
        pose(e, 'leap', leapDuration)
        this.sounds.push('umbrella_sweep')
        return
      }
      if (red && e.kind === 'guard') {
        e.aim = { x: e.x + 345 * e.face, y: e.y }
        pose(e, 'rush', 0.4)
        return
      }
      pose(e, 'heavy', 0.32)
      if (red) {
        if (e.kind === 'pigeon') {
          this.clouds.push({ ...e.aim, age: 0, hit: false, origin: e })
          this.sounds.push('umbrella_sweep')
          if (e === this.captain && e.wave && e.count % 3 === 1) this.warn(e, true, 0.78)
        } else if (e.kind === 'king') {
          this.effect('slam', e, 0.5)
          this.shake = 12
          this.sounds.push('treffer-abflug')
          if (d <= 315) this.hurt(e, 3, true)
          if (e.wave === 2 && e.count % 3 === 1) this.warn(e, true, 0.78)
        } else {
          pose(e, 'thrown', 0)
          this.throw(e)
        }
      } else if (e.kind === 'crow') {
        this.throw(e)
        if (e === this.captain && e.wave) {
          e.aim = { x: p.x, y: p.y + (p.y < 565 ? 130 : -130) }
          this.throw(e)
        }
      } else if (d < s.range + 36 && (p.x - e.x) * e.face >= -20) this.hurt(e, e.kind === 'rat' ? 1 : 2)
      return
    }
    e.face = Math.sign(p.x - e.x) || e.face
    const special =
      (e.kind === 'guard' && e.count % 2 === 0 && e.broken <= 0) ||
      ((e.kind === 'rabbit' || e.kind === 'pigeon') && e.count % (e.wave ? 3 : 2) === 0) ||
      (e.kind === 'king' && e.count % (e.wave === 2 ? 3 : 2) === 0)
    const range = special ? (e.kind === 'king' ? 290 : e.kind === 'guard' ? 310 : 505) : s.range
    // Rats circle to the unguarded side while a partner commits to a strike.
    const lead = this.foes.find((f) => f !== e && living(f) && attacking(f))
    if (lead && e.kind === 'rat') {
      const lane = e.y < p.y ? -1 : 1
      const side = lead.x >= p.x ? -1 : 1
      this.walk(e, { x: p.x + side * 172, y: p.y + lane * 103 }, s.speed * 1.25, dt)
      e.face = Math.sign(p.x - e.x) || e.face
    } else if (e.cd > 0 && (e.count > 0 || (e.kind === 'rat' && d < 270))) {
      if (e.kind === 'crow') {
        if (d < 360) this.walk(e, { x: p.x - e.face * 445, y: e.y }, s.speed, dt)
        else e.pose = 'idle'
      } else {
        const side = e.y < p.y ? -1 : 1
        const offset = e.count === 0 ? 166 : 205
        this.walk(e, { x: p.x - e.face * offset, y: p.y + side * 105 }, s.speed, dt)
      }
      e.face = Math.sign(p.x - e.x) || e.face
    } else if (d > range || (e.kind === 'guard' && special && Math.abs(e.y - p.y) > 42)) {
      this.walk(e, p, s.speed, dt)
    } else if (!lead && e.cd <= 0) {
      const intro = this.id === 0 && this.stopIndex === 0 && e === this.foes[0] && e.count === 0
      this.warn(e, special, intro ? 0.88 : special ? (this.id === 2 ? 1.12 : 0.94) : s.wind)
    } else e.pose = 'idle'
  }

  private throw(e: Enemy) {
    const speed = (e.kind === 'fox' ? foxThrowSpeed : 498) / Math.max(1, distance(e.aim, e))
    this.shots.push({
      x: e.x,
      y: e.y,
      origin: e,
      vx: (e.aim.x - e.x) * speed,
      vy: (e.aim.y - e.y) * speed,
      age: 0,
      reflected: false,
      back: false,
      hit: false,
    })
    this.sounds.push('umbrella_sweep')
  }
  private reflect(s: Shot) {
    s.reflected = true
    if (this.stop.task === 'alarm' && this.wave === 0 && !this.silenced) {
      this.silenced = true
      this.effect('silence', this.player, 1.3)
      this.sounds.push('select')
    }
    s.hit = false
    this.sounds.push('parade')
  }
  private projectiles(dt: number) {
    this.shots = this.shots.filter((s) => {
      s.age += dt
      const boomerang = s.origin.kind === 'fox'
      if (
        boomerang &&
        !s.back &&
        (s.age > foxTurnTime || s.x < this.origin || s.x > this.origin + 1440 || s.y < 290 || s.y > 840)
      ) {
        s.back = true
        s.hit = false
        this.sounds.push('umbrella_sweep')
      }
      if (s.back || s.reflected) {
        const d = distance(s, s.origin)
        if (d < 34 || !living(s.origin)) {
          if (s.reflected && living(s.origin)) this.hit(s.origin, this.bonuses.has(1) ? 6 : 3, 68, true, true)
          if (boomerang && living(s.origin)) {
            s.origin.count = 0
            pose(s.origin, 'stun', 1.45)
            this.effect('dust', s.origin)
          }
          return false
        }
        s.vx = ((s.origin.x - s.x) * 800) / d
        s.vy = ((s.origin.y - s.y) * 800) / d
      }
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (!s.hit && !s.reflected && distance(s, this.player) < 75) {
        s.hit = true
        this.hurt(s.origin, boomerang ? 2 : 1, boomerang, s)
        if (!boomerang && !s.reflected) return false
      }
      return s.age < 3 && s.x > this.origin - 80 && s.x < this.origin + 1520
    })
  }

  private spread() {
    const actors = this.foes.filter(living)
    for (const [i, a] of actors.entries()) {
      if (this.player.pose !== 'roll' && a.pose !== 'leap' && a.pose !== 'rush') {
        if (attacking(a)) this.separate(this.player, a, 88, 1)
        else this.separate(a, this.player, 112, 1)
      }
      if (!this.duel) this.separate(this.ally, a, 105, 1)
      for (const b of actors.slice(i + 1)) {
        const fixedA = attacking(a),
          fixedB = attacking(b)
        this.separate(a, b, 190, fixedA ? 0 : fixedB ? 1 : 0.5)
      }
    }
  }

  private separate(a: Actor, b: Actor, gap: number, share: number) {
    const d = distance(a, b)
    if (d >= gap) return
    const dx = d ? ((gap - d) * (a.x - b.x)) / d : gap
    const dy = d ? ((gap - d) * (a.y - b.y)) / d : 0
    this.move(a, dx * share, dy * share)
    if (share < 1) this.move(b, -dx * (1 - share), -dy * (1 - share))
  }
}
