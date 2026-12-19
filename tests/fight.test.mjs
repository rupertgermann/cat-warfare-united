import test from 'node:test'
import assert from 'node:assert/strict'
import { buy, complete, fresh, missions } from '../src/campaign.ts'
import { Fight, distance, neutral } from '../src/fight.ts'
import { choose } from './controls.mjs'

const dt = 1 / 60

function until(fight, done, keys = neutral()) {
  for (let frame = 0; frame < 300 && !done() && !fight.outcome; frame++) fight.step(dt, keys)
  assert.ok(done(), 'Expected combat state within five seconds')
}

function playUntil(fight, done) {
  for (let n = 0; n < 1800 && !fight.outcome && !done(); n++) {
    const keys = choose(fight)
    for (let i = 0; i < 6 && !done(); i++) fight.step(dt, keys)
  }
  assert.ok(done(), 'Failed to reach the next objective')
}

test('A jab singles out the closest rival and a dodge tapped during hit stop keeps its direction', () => {
  const fight = new Fight(0, fresh())
  const {
    player,
    foes: [a, b],
  } = fight
  a.x = b.x = player.x + 125
  a.y = player.y
  b.y = player.y + 45
  fight.step(dt, { ...neutral(), light: true })
  assert.equal(a.hp, a.max - 1)
  assert.equal(b.hp, b.max)
  assert.ok(fight.freeze > 0)

  const start = player.y
  fight.step(dt, { ...neutral(), dodge: true, y: -1 })
  until(fight, () => player.pose === 'roll')
  fight.step(dt, neutral())
  assert.ok(player.y < start)
  assert.ok(distance(a, b) > 160)
})

test('Releasing a quick block after J restores movement without skipping jab recovery', () => {
  const fight = new Fight(0, fresh())
  fight.foes[0].x = fight.player.x + 125
  fight.step(dt, { ...neutral(), light: true })
  until(fight, () => fight.player.pose === 'block', { ...neutral(), guard: true })
  const x = fight.player.x
  fight.step(dt, { ...neutral(), x: 1, light: true })
  assert.equal(fight.player.pose, 'walk')
  assert.ok(fight.player.x > x)
  assert.equal(fight.guardTime, 0)
  assert.equal(fight.combo, 1)
  until(fight, () => fight.combo === 2)
})

test('J cannot move or cancel a warning, but a timed block parries the strike', () => {
  const fight = new Fight(0, { ...fresh(), crew: 'hound' })
  const rat = fight.foes[0]
  until(fight, () => rat.pose === 'wind')
  const { x, y } = rat
  until(fight, () => rat.timer < 0.12, { ...neutral(), light: true })
  assert.equal(rat.pose, 'wind')
  assert.deepEqual([rat.x, rat.y], [x, y])
  assert.ok(rat.hp < rat.max)
  until(fight, () => rat.pose !== 'wind', { ...neutral(), guard: true })
  assert.equal(rat.pose, 'stun')
  assert.ok(rat.timer > 1)
  assert.ok(fight.fx.some((f) => f.kind === 'parry'))
  const hp = rat.hp
  until(fight, () => rat.hp < hp, { ...neutral(), light: true })
  assert.equal(hp - rat.hp, 3)
  assert.equal(fight.counterTime, 0)
})

test('A missed jab cannot set up a finisher or pull the cat forward', () => {
  const fight = new Fight(0, fresh())
  const x = fight.player.x
  fight.foes[0].x = x + 210
  fight.step(dt, { ...neutral(), light: true })
  assert.equal(fight.player.x, x)
  assert.equal(fight.combo, 0)
})

test('The scrapyard opens with a charge. Both crews allow a shield break and it wears off', () => {
  for (const crew of ['hound', 'hedgehog']) {
    const fight = new Fight(2, { ...fresh(), crew })
    const guard = fight.foes.find((e) => e.kind === 'guard')
    until(fight, () => fight.foes.some((e) => e.pose === 'slam' || e.pose === 'wind'))
    assert.equal(guard.pose, 'slam')
    until(fight, () => fight.charged, { ...neutral(), heavy: true, x: 1 })
    fight.step(dt, neutral())
    assert.ok(guard.broken > 2 && guard.pose === 'stun')
    assert.ok(fight.fx.some((e) => e.kind === 'break'))
    assert.equal(fight.player.hp, 10)
    until(fight, () => guard.broken <= 0)
    assert.ok(guard.hp > 0)
  }
})

test('A nearby rat cannot steal a charged shield break or trigger an early release cue', () => {
  const fight = new Fight(2, { ...fresh(), crew: 'hound' })
  const guard = fight.foes.find((e) => e.kind === 'guard')
  const rat = fight.foes[0]
  until(fight, () => guard.pose === 'slam')
  until(fight, () => fight.charged, { ...neutral(), heavy: true })
  rat.x = fight.player.x + 115
  rat.y = fight.player.y
  assert.equal(fight.chargeTarget, undefined)
  guard.x = fight.player.x + 235
  assert.equal(fight.chargeTarget, guard)
  fight.step(dt, neutral())
  assert.ok(guard.broken > 0)
  assert.equal(rat.hp, rat.max)
})

test('Holding J with the original workshop route stalls at the scrapyard and loses the fox duel', () => {
  const run = fresh()
  for (const id of [0, 1, 2, 3, 4, 5, 6]) {
    buy(run, 'heart')
    if (id === 2 || id === 6) {
      const fight = new Fight(id, run)
      const k = { ...neutral(), light: true }
      while (!fight.outcome && fight.elapsed < 45) fight.step(dt, k)
      assert.equal(fight.outcome, 'lost', missions[id].title[1])
    }
    complete(run, id)
  }
})

test('A guard hits inside the red lane, misses beyond its end and can be interrupted with charged K', () => {
  function warning() {
    const fight = new Fight(5, { ...fresh(), crew: 'hound' })
    until(fight, () => fight.foes[0].pose === 'slam')
    return fight
  }

  const stay = warning()
  until(stay, () => stay.foes[0].pose === 'stun')
  assert.ok(stay.player.hp < stay.player.max)

  const retreat = warning()
  const guard = retreat.foes[0]
  const end = guard.x - 345
  until(retreat, () => retreat.player.x < end - 15, { ...neutral(), x: -1 })
  until(retreat, () => guard.pose === 'stun')
  assert.equal(retreat.player.hp, retreat.player.max)

  const charge = warning()
  until(charge, () => charge.charged, { ...neutral(), x: 1, heavy: true })
  charge.step(dt, neutral())
  assert.ok(charge.foes[0].broken > 0)
  assert.equal(charge.foes[0].pose, 'stun')
})

test('Fox Bridge rewards crossing the throw, dodging diagonally on return and striking at the catch', () => {
  for (const rollAgain of [false, true]) {
    const fight = new Fight(6, fresh())
    let keys
    for (let i = 0; i < 60 * 60 && !(fight.final && fight.boss.wave) && !fight.outcome; i++) {
      if (i % 6 === 0) keys = choose(fight)
      fight.step(dt, keys)
    }
    const fox = fight.boss
    assert.equal(fox.pose, 'leap')
    assert.ok(fox.hp <= fox.max / 2)
    const hp = fight.player.hp
    until(fight, () => fight.shots.length > 0)
    const shot = fight.shots[0]
    const x = Math.sign(fox.x - fight.player.x)
    until(fight, () => distance(fight.player, shot) < 135)
    fight.step(dt, { ...neutral(), dodge: true, x })
    until(fight, () => shot.back)
    assert.equal(hp, fight.player.hp)
    until(fight, () => distance(fight.player, shot) < 135)
    if (rollAgain) fight.step(dt, { ...neutral(), dodge: true, x, y: 1 })
    until(fight, () => !fight.shots.length)
    assert.equal(fox.pose, 'stun')
    assert.equal(fight.player.hp, rollAgain ? hp : hp - 2)
    if (rollAgain) {
      const before = fox.hp
      fight.step(dt, { ...neutral(), light: true })
      assert.equal(fox.hp, before - 3)
    }
  }
})

test('Entering the last court wave mid-swing clearly warns before each stomp', () => {
  const fight = new Fight(9, { ...fresh(), crew: 'hound' })
  for (let n = 0; n < 2400 && !fight.final && !fight.outcome; n++) {
    const keys = choose(fight)
    for (let i = 0; i < 6 && !fight.final; i++) fight.step(dt, keys)
  }
  assert.ok(fight.final)
  assert.equal(fight.camera, fight.origin)
  const king = fight.boss
  fight.player.hp = 10
  king.y = fight.player.y
  king.wave = 1
  king.hp = Math.ceil(king.max / 3)
  king.x = fight.player.x + 136
  king.pose = 'wind'
  king.timer = 0.1
  king.count = 2
  fight.step(dt, { ...neutral(), light: true })
  assert.equal(king.wave, 2)
  assert.equal(king.pose, 'slam')
  assert.ok(king.timer > 0.75)
  until(fight, () => fight.fx.some((e) => e.kind === 'slam'))
  assert.equal(king.pose, 'slam')
  assert.ok(king.timer > 0.65)
  assert.equal(fight.player.hp, 7)
  until(fight, () => king.pose === 'heavy')
  assert.equal(fight.player.hp, 4)
})

test('Cat Sign Alley waits for the player, lets them loot and retreat, then locks the next stop', () => {
  const run = fresh()
  const f = new Fight(0, run)
  for (let n = 0; n < 150 && f.phase === 'fight'; n++) {
    const k = choose(f)
    for (let i = 0; i < 6; i++) f.step(dt, k)
  }
  assert.equal(f.phase, 'walk')
  assert.equal(f.outcome, null)
  const gate = f.barrier
  for (let i = 0; i < 300; i++) f.step(dt, { ...neutral(), x: 1 })
  assert.equal(f.player.x, gate.x - 90)
  assert.equal(f.stopIndex, 0)
  const pan = f.camera
  until(f, () => f.player.x < 1230, { ...neutral(), x: -1, y: -1 })
  assert.ok(f.camera < pan && f.camera > 0)
  until(f, () => f.found, { ...neutral(), light: true, x: 1 })
  assert.equal(f.props.length, 2)
  assert.deepEqual(run, fresh())
  f.player.hp = 4
  for (let n = 0; n < 120 && !f.stopIndex; n++) {
    const k = choose(f)
    for (let i = 0; i < 6; i++) f.step(dt, k)
  }
  assert.ok(f.player.hp > 4)
  assert.equal(f.stopIndex, 1)
  assert.equal(f.phase, 'fight')
  assert.equal(f.props.length, 0)
  assert.ok(f.foes.every((e) => e.x > f.camera && e.x < f.camera + 1440))
  assert.ok(f.player.x >= f.camera + 112)
  for (let i = 0; i < 60 * 90 && !f.outcome; i++) f.step(dt, neutral())
  assert.equal(f.outcome, 'lost')
  assert.equal(new Fight(0, run).found, false)
  assert.deepEqual(run, fresh())
})

test('The first route choice changes combat, and only the pantry grants a single rescue', () => {
  const pantry = fresh(),
    pier = fresh()
  for (const id of [0, 2, 1, 10, 3, 4, 5]) assert.ok(complete(pantry, id))
  for (const id of [0, 1, 2, 4, 3, 5, 11]) assert.ok(complete(pier, id))
  const a = new Fight(6, pantry),
    b = new Fight(6, pier)
  assert.equal(a.breakTime, b.breakTime + 1)
  assert.ok(b.requiredCharge < a.requiredCharge)
  for (const f of [a, b]) {
    f.player.hp = 1
    until(f, () => f.player.hp !== 1)
  }
  assert.equal(b.outcome, 'lost')
  assert.equal(a.player.hp, 4)
  assert.equal(a.snack, false)
  a.player.hp = 1
  until(a, () => !!a.outcome)
  assert.equal(a.outcome, 'lost')
})

test('Harbour attacks commit to the marked spot, so stepping out avoids both leap and dust', () => {
  for (const id of [3, 4]) {
    for (const evade of [false, true]) {
      const f = new Fight(id, { ...fresh(), crew: 'hound' })
      for (let n = 0; n < 600 && !f.stopIndex && !f.outcome; n++) {
        const k = choose(f)
        for (let i = 0; i < 6 && !f.stopIndex; i++) f.step(dt, k)
      }
      const enemy = f.foes[0]
      assert.equal(enemy.kind, id === 3 ? 'rabbit' : 'pigeon')
      until(f, () => enemy.pose === 'slam')
      const aim = { ...enemy.aim }
      const hp = f.player.hp
      const k = { ...neutral(), x: evade ? 1 : 0 }
      if (id === 3) {
        until(f, () => enemy.pose === 'leap', k)
        until(f, () => enemy.pose === 'stun', k)
      } else {
        until(f, () => f.clouds.length === 1, k)
        assert.equal(distance(f.clouds[0], aim), 0)
        assert.equal(f.clouds[0].hit, !evade)
      }
      assert.deepEqual(enemy.aim, aim)
      assert.equal(f.player.hp, hp - (evade ? 0 : 2))
    }
  }
})

test('The pantry waits for the three marked bread crates before calling reinforcements', () => {
  const f = new Fight(10, fresh())
  assert.equal(f.props.length, 3)
  assert.ok(f.props.every((o) => o.loot === 'bread'))
  playUntil(f, () => f.foes.every((e) => !e.hp))
  for (let i = 0; i < 160; i++) f.step(dt, neutral())
  assert.equal(f.phase, 'fight')
  assert.ok(f.props.length > 0)
  playUntil(f, () => f.phase === 'incoming')
  assert.equal(f.props.length, 0)
  assert.equal(f.found, false)
  until(f, () => f.wave === 1)
  assert.equal(f.props.length, 0)
})

test('Deflecting the can at the fish market prevents a second wave at that stop only', () => {
  for (const deflect of [true, false]) {
    const f = new Fight(3, fresh())
    playUntil(f, () => f.stop.task === 'alarm')
    if (deflect) {
      until(f, () => f.shots.some((s) => distance(f.player, s) < 145))
      f.step(dt, { ...neutral(), light: true })
      assert.ok(f.shots.some((s) => s.reflected))
    }
    playUntil(f, () => f.phase !== 'fight')
    assert.equal(f.phase, deflect ? 'walk' : 'incoming')
    assert.equal(f.silenced, deflect)
    playUntil(f, () => f.stop.task !== 'alarm')
    assert.equal(f.silenced, false)
    assert.equal(f.wave, 0)
  }
})

test('Breaking the gate in the upper or lower lane picks birds or guards for both waves', () => {
  for (const lower of [false, true]) {
    const f = new Fight(8, fresh())
    playUntil(f, () => f.fork)
    until(f, () => f.barrier.x - f.player.x <= 100, { ...neutral(), x: 1 })
    until(f, () => (lower ? f.player.y > 660 : f.player.y < 470), { ...neutral(), y: lower ? 1 : -1 })
    f.step(dt, { ...neutral(), heavy: true })
    until(f, () => !f.barrier)
    assert.equal(f.lower, lower)
    until(f, () => f.stopIndex === 1, { ...neutral(), x: 1, y: lower ? -1 : 1 })
    for (const wave of [0, 1]) {
      playUntil(f, () => f.wave === wave)
      assert.equal(
        f.foes.some((e) => e.kind === 'crow'),
        !lower
      )
      assert.equal(
        f.foes.some((e) => e.kind === 'guard'),
        lower
      )
    }
  }
})

test('High tide ends a pier run even during the pause between stops', () => {
  const fight = new Fight(11, fresh())
  for (let n = 0; n < 340 && fight.phase !== 'walk'; n++) {
    const keys = choose(fight)
    for (let i = 0; i < 6; i++) fight.step(dt, keys)
  }
  assert.equal(fight.phase, 'walk')
  while (!fight.outcome && fight.elapsed < 120) fight.step(dt, neutral())
  assert.equal(fight.remaining, 0)
  assert.equal(fight.outcome, 'lost')
  assert.ok(fight.player.hp > 0)
})

test('All main streets and optional jobs are winnable with base health and no purchases', () => {
  const run = fresh()
  for (const [id, mission] of missions.entries()) {
    const fight = new Fight(id, run)
    const p = fight.player
    assert.equal(p.max, 10)
    const attackers = new Set()
    let frame = 0,
      keys
    const waves = new Set()
    const silent = new Set()
    while (!fight.outcome && fight.elapsed < 300) {
      if (fight.phase === 'fight') waves.add(fight.stopIndex + '/' + fight.wave)
      if (fight.silenced) {
        assert.equal(fight.stop.task, 'alarm')
        silent.add(fight.stopIndex)
      }
      const foes = fight.foes.filter((e) => e.hp > 0)
      const warnings = foes.filter((e) => ['wind', 'slam', 'rush'].includes(e.pose))
      assert.ok(warnings.length <= 1, mission.title[1])
      for (const foe of warnings) attackers.add(foe)
      if (frame++ % 6 === 0) keys = choose(fight)
      fight.step(dt, keys)
    }
    assert.equal(fight.outcome, 'won', mission.title[1])
    assert.equal(
      waves.size + silent.size,
      fight.street.reduce((n, stop) => n + stop.waves.length, 0)
    )
    assert.ok(fight.found)
    assert.equal(fight.camera, fight.origin)
    if (mission.foes.length > 1) {
      assert.ok(fight.elapsed > 5, mission.title[1] + ' ended too quickly')
      assert.ok(attackers.size >= 2, mission.title[1] + ' needs more than one active attacker')
    }
    if (id === 6) assert.equal(fight.boss.wave, 1)
    if (id === 9) assert.equal(fight.boss.wave, 2)
    assert.ok(complete(run, id))
  }
  assert.equal(run.wins.length, missions.length)
})
