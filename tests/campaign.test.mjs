import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, available, complete, buy, restore, scrap, missions } from '../src/campaign.ts'

test('both branches must be cleared, rewards cannot be collected twice', () => {
  let paths = 0
  function visit(run) {
    const open = missions.flatMap((_, i) => (available(run, i) ? [i] : []))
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
  ])
    assert.equal(restore(JSON.stringify({ ...run, ...bad })), null)
  assert.equal(restore('broken'), null)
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
