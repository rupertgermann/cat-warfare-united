import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  available,
  complete,
  buy,
  restore,
  scrap,
  missions,
  coreCount,
  train,
  hqLevel,
  firstWin,
  progress,
  finishMission,
} from '../src/campaign.ts'

test('both branches must be cleared, rewards cannot be collected twice', () => {
  let paths = 0
  function visit(run) {
    const open = missions.slice(0, coreCount).flatMap((_, i) => (available(run, i) ? [i] : []))
    if (!open.length) {
      assert.equal(run.wins.length, 10)
      assert.equal(run.wins.at(-1), 9)
      assert.equal(run.crew, 'fox')
      assert.equal(scrap(run), 14)
      paths++
    }
    for (const id of open) {
      const next = structuredClone(run)
      assert.ok(complete(next, id))
      assert.equal(complete(next, id), false)
      assert.deepEqual(restore(JSON.stringify(next)), next)
      visit(next)
    }
  }
  visit(fresh())
  assert.equal(paths, 8)
})

test('workshop respects costs and caps, earned gear survives a reload', () => {
  const run = fresh()
  assert.equal(buy(run, 'heart'), false)
  for (const id of [0, 2, 1, 4, 3, 5, 6]) complete(run, id)
  assert.ok(buy(run, 'heart'))
  assert.ok(buy(run, 'heart'))
  assert.equal(buy(run, 'heart'), false)
  assert.ok(buy(run, 'power'))
  assert.equal(buy(run, 'power'), false)
  assert.equal(scrap(run), 2)
  assert.deepEqual(restore(JSON.stringify(run)), run)
})

test('locked companions, forged progression and broken saves are rejected', () => {
  const run = fresh()
  for (const bad of [
    { wins: [0, 0] },
    { wins: [9] },
    { wins: [-1] },
    { perks: ['power'] },
    { crew: 'fox' },
    { finds: [0] },
    { wins: [0], finds: [0, 0] },
    { wins: [0], finds: [1] },
    { seconds: -1 },
    { difficulty: 'fantasy' },
    { best: { easy: { 99: 7 } } },
    { best: { hard: { 1: -7 } } },
  ])
    assert.equal(restore(JSON.stringify({ ...run, ...bad })), null)
  assert.equal(restore('broken'), null)
})

test('Replays preserve the campaign, keep only faster wins and separate records by difficulty', () => {
  const run = fresh()
  for (let id = 0; id <= 6; id++) finishMission(run, id, true, false, 75)
  run.crew = 'hound'
  const old = structuredClone(run)
  assert.ok(finishMission(run, 6, false, true, 26).replay)
  assert.equal(finishMission(run, 6, true, true, 85).improved, false)
  assert.deepEqual(run, old)
  assert.ok(finishMission(run, 6, true, true, 53).improved)
  old.best.normal[6] = 53
  assert.deepEqual(run, old)
  const hard = fresh('hard', run.best)
  finishMission(hard, 0, true, false, 95)
  assert.equal(hard.best.hard[0], 95)
  assert.equal(hard.best.normal[0], 75)
  assert.deepEqual(restore(JSON.stringify(hard)), hard)
})

test('A 0.2 save keeps purchases, a hidden cache only pays on the first win', () => {
  const old = { wins: [0, 1], crew: 'hound', perks: ['heart'], falls: 2, seconds: 37 }
  const s = restore(JSON.stringify(old))
  assert.deepEqual(s, { ...fresh(), ...old })
  assert.equal(scrap(s), 0)
  assert.ok(complete(s, 2, true))
  assert.equal(complete(s, 2, true), false)
  assert.equal(scrap(s), 2)
  assert.ok(buy(s, 'rage'))
  assert.deepEqual(restore(JSON.stringify(s)), s)
})

test('Route bonuses follow the first win, jobs leave the main path and training budget intact', () => {
  const run = fresh()
  assert.equal(complete(run, 10), false)
  for (const id of [0, 2, 1, 10]) assert.ok(complete(run, id))
  assert.equal(progress(run), 3)
  assert.equal(hqLevel(run), 1)
  assert.equal(firstWin(run, 0), 2)
  assert.equal(train(run, 'fox'), false)
  assert.ok(train(run, 'hound'))
  assert.equal(train(run, 'hound'), false)
  assert.equal(scrap(run), 1)
  assert.equal(train(run, 'hedgehog'), false)
  assert.equal(restore(JSON.stringify({ ...run, trained: ['fox'] })), null)
  assert.equal(restore(JSON.stringify({ ...run, trained: ['hound', 'hound'] })), null)
  for (const id of [3, 4, 5, 6, 8, 7, 9]) assert.ok(complete(run, id))
  assert.equal(progress(run), 10)
  assert.equal(hqLevel(run), 4)
  assert.ok(available(run, 11) && available(run, 12))
  assert.ok(train(run, 'fox'))
  assert.deepEqual(restore(JSON.stringify(run)), run)
})
