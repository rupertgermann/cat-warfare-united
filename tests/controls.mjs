import { distance, neutral } from '../src/fight.ts'

// Pick a new input every tenth of a second, using the same openings as the player.
export function choose(f) {
  const k = neutral()
  const p = f.player
  const foes = f.foes.filter((o) => o.hp > 0)
  const target = foes.sort((a, b) => distance(a, p) - distance(b, p))[0]
  if (!target) {
    if (f.phase !== 'walk' && !f.props.length) return k
    const box = f.props.find((prop) => prop.loot === 'bread' || (prop.loot && prop.x > p.x - 120))
    const point = box || (p.hp < p.max && f.pickup && f.pickup.x >= p.x - 165 ? f.pickup : null)
    if (point) {
      if (Math.abs(point.y - p.y) > 23) k.y = Math.sign(point.y - p.y)
      if (Math.abs(point.x - p.x) > 48) k.x = Math.sign(point.x - p.x)
      if (point === box && distance(point, p) < 147) k.light = true
    } else if (f.barrier && f.barrier.x - p.x < 185) k.heavy = f.charge === 0
    else k.x = 1
    return k
  }
  const hazard = foes.find((o) => o.pose === 'wind' || o.pose === 'slam')
  const d = distance(target, p)
  if (Math.abs(target.x - p.x) > 99) k.x = Math.sign(target.x - p.x)
  if (Math.abs(target.y - p.y) > 23) k.y = Math.sign(target.y - p.y)
  const boomerang = f.shots.find((o) => o.origin.kind === 'fox')
  if (boomerang && distance(p, boomerang) < 180 && f.cooldown <= 0) {
    k.dodge = true
    k.x = Math.sign(target.x - p.x)
    k.y = 0
  } else if (
    hazard?.pose === 'slam' &&
    hazard.kind !== 'fox' &&
    hazard.timer < 0.18 &&
    distance(hazard, p) < 355 &&
    f.cooldown <= 0
  ) {
    k.dodge = true
    k.x = 0
    k.y = p.y < 565 ? 1 : -1
  } else if (
    hazard?.pose === 'wind' &&
    hazard.timer < 0.17 &&
    hazard.kind !== 'crow' &&
    distance(hazard, p) < 235
  ) {
    k.guard = true
  } else if (f.rage >= 3 && !f.duel) {
    k.rally = true
  } else if (d < 260 && target.kind === 'guard' && target.broken <= 0) {
    k.heavy = !f.charged
  } else if (d < 185) {
    if (f.combo === 3 && f.charge === 0) k.heavy = true
    else k.light = true
  }
  return k
}
