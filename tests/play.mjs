import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Fight, distance, neutral } from '../src/fight.ts'
import { fresh, buy, complete } from '../src/campaign.ts'

// Plan legal inputs against the same fixed-step rules. Only keys, clicks and frame
// timestamps go to the browser. No test hooks or direct save edits in the game.
function plan(id, run) {
  const match = new Fight(id, run)
  const frames = []
  for (let i = 0; i < 60 * 90 && !match.outcome; i++) {
    const p = match.player
    const e = match.foes.filter((o) => o.hp > 0).sort((a, b) => distance(a, p) - distance(b, p))[0]
    const d = distance(e, p)
    const k = neutral()
    if (Math.abs(e.x - p.x) > 98) k.x = Math.sign(e.x - p.x)
    if (Math.abs(e.y - p.y) > 21) k.y = Math.sign(e.y - p.y)
    k.heavy = e.kind === 'guard' && d < 265 && match.charge < 0.56
    k.light = !k.heavy && d < 220
    k.rally = match.rage >= 3
    k.spin = match.duel && match.rage >= 1
    match.step(1 / 60, k)
    const keys = [
      k.x > 0 ? 'KeyD' : k.x < 0 ? 'KeyA' : '',
      k.y > 0 ? 'KeyS' : k.y < 0 ? 'KeyW' : '',
      k.light ? 'KeyJ' : '',
      k.heavy ? 'KeyK' : '',
      k.dodge ? 'Space' : '',
      k.rally ? 'KeyU' : '',
      k.spin ? 'KeyI' : '',
      k.guard ? 'KeyL' : '',
    ].filter(Boolean)
    const last = frames.at(-1)
    if (last && last[0].join() === keys.join() && last[1] < 6) last[1]++
    else frames.push([keys, 1])
  }
  assert.equal(match.outcome, 'won', 'Bot could not beat mission ' + id)
  return frames
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  await mkdir('artifacts', { recursive: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 } })
  const page = await context.newPage()
  page.setDefaultTimeout(7500)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push('Unexpected request ' + req.url())
  })
  await page.addInitScript(() => {
    let now = 0,
      callbacks = []
    window.requestAnimationFrame = (fn) => callbacks.push(fn)
    window.tick = (n) => {
      now += (n * 1000) / 60
      const pending = callbacks
      callbacks = []
      for (const cb of pending) cb(now)
    }
  })
  const press = async (a) => page.locator('[data-action="' + a + '"]').click()
  const check = async (name) =>
    assert.equal(await page.locator('#ui').getAttribute('data-screen'), name, errors.join('\n') || name)
  const shot = async (n) => page.screenshot({ path: 'artifacts/' + n + '.jpg', quality: 92 })
  const advance = async (frames, release = true) =>
    page.evaluate(
      ([list, release]) => {
        const held = (window.held ??= new Set())
        const set = (codes) => {
          for (const code of held)
            if (!codes.includes(code)) {
              window.dispatchEvent(new KeyboardEvent('keyup', { code }))
              held.delete(code)
            }
          for (const code of codes)
            if (!held.has(code)) {
              window.dispatchEvent(new KeyboardEvent('keydown', { code }))
              held.add(code)
            }
        }
        for (const [keys, count] of list) {
          set(keys)
          window.tick(count)
        }
        if (release) set([])
      },
      [frames, release]
    )
  const idle = (n) => advance(Array.from({ length: n }, () => [[], 6]))
  await page.goto(pathToFileURL(process.argv[2] || 'Cat Warfare United.html').href)
  await page.locator('[data-action=new]').waitFor()
  await page.waitForTimeout(300)
  await shot('title')
  await press('language')
  await page.getByText('New game', { exact: false }).waitFor()
  await press('language')
  await press('help')
  await press('close')
  await press('sound')
  await press('new')
  await check('map')
  await shot('map')
  await page.setViewportSize({ width: 1366, height: 640 })
  await press('full')
  await page.waitForFunction(() => !!document.fullscreenElement, null, { polling: 50 })
  const rect = await page.locator('#stage').boundingBox()
  assert.ok(Math.abs(rect.width / rect.height - 16 / 9) < 0.001)
  assert.ok(rect.x >= -1 && rect.y >= -1)
  await press('full')
  await page.waitForFunction(() => !document.fullscreenElement, null, { polling: 50 })
  await page.setViewportSize({ width: 1440, height: 810 })
  await press('ally-hound')
  await press('fight')
  await idle(7)
  await shot('battle')
  await page.keyboard.press('Escape')
  await page.getByText('Weiter', { exact: false }).waitFor()
  await idle(10)
  await page.keyboard.press('Escape')
  await idle(440)
  await check('result')
  await press('fight')
  await check('battle')
  await page.keyboard.press('Escape')
  await press('map')
  await press('ally-hedgehog')
  const s = fresh()
  for (const id of [0, 2, 1, 3, 4, 5, 6, 8, 7, 9]) {
    await press('place-' + id)
    for (const perk of ['heart', 'power', 'rage']) {
      if (buy(s, perk)) {
        await press('buy-' + perk)
        break
      }
    }
    if (id === 1) {
      await page.reload()
      await press('continue')
      await check('map')
      assert.match(await page.locator('[data-action=buy-heart]').innerText(), /1\/2/)
    }
    if (id === 8) {
      await shot('court-map')
      assert.equal(await page.locator('[data-action=ally-fox]').getAttribute('aria-pressed'), 'true')
    }
    const frames = plan(id, s)
    await press('fight')
    await check('battle')
    const cut = Math.min(12, Math.floor(frames.length / 3))
    if (cut > 0 && [5, 6, 9].includes(id)) {
      await advance(frames.splice(0, cut + 1), false)
      await shot('arena-' + id)
    }
    await advance(frames)
    await idle(9)
    assert.deepEqual(errors, [])
    await check(id === 9 ? 'won' : 'result')
    complete(s, id)
    if (id === 6) await shot('fox')
    if (id !== 9) await press('map')
    console.log('Victory', id + 1)
  }
  await shot('crown')
  await page.reload()
  await press('continue')
  await check('won')
  await press('home')
  await press('new')
  await press('close')
  await press('continue')
  await check('won')
  await press('home')
  await press('new')
  await press('reset')
  await check('map')
  await page.getByText('0 / 10', { exact: false }).waitFor()
  assert.deepEqual(errors, [])
  const stale = await page.context().newPage()
  await stale.goto(page.url())
  await stale.locator('[data-action=continue]').click()
  await press('ally-hound')
  await stale.locator('[data-action=reload]').waitFor()
  await stale.locator('[data-action=reload]').click()
  await stale.locator('[data-action=continue]').click()
  assert.equal(await stale.locator('[data-action=ally-hound]').getAttribute('aria-pressed'), 'true')
  await stale.close()
  console.log('Offline Chrome campaign passed, including loss, retry, save, reload, fox, crown and reset.')
} finally {
  await browser.close()
}
