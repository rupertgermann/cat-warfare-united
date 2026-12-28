import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Fight } from '../src/fight.ts'
import { fresh, buy, complete, train } from '../src/campaign.ts'
import { choose } from './controls.mjs'

// Plan legal inputs against the same fixed-step rules. Only keys, clicks and frame
// timestamps go to the browser. No test hooks or direct save edits in the game.
function plan(id, run) {
  const match = new Fight(id, run)
  const frames = []
  const shots = new Map()
  function capture(name) {
    if (!shots.has(name)) shots.set(name, frames.length)
  }
  for (let i = 0; i < 3300 && !match.outcome; i++) {
    const k = choose(match)
    for (let j = 0; j < 6; j++) match.step(1 / 60, k)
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
    frames.push([keys, 6])
    if (id === 0 && match.camera > 680 && match.camera < 1150) capture('alley-supplies')
    if (id === 0 && match.phase === 'incoming') capture('alley-backup')
    if (id === 0 && match.captain?.wave === 1) capture('alley-captain')
    if (id === 0 && match.barrier && match.barrier.x - match.player.x < 190) capture('alley-gate')
    if (id === 0 && match.foes[0].pose === 'wind' && match.foes[0].timer < 0.44) capture('alley-windup')
    if (id === 0 && match.fx.some((o) => o.kind === 'parry')) capture('alley-parry')
    if (id === 0 && match.fx.some((o) => o.kind === 'finish')) capture('alley-finish')
    if (id === 2 && match.foes.some((o) => o.pose === 'slam' && o.timer < 0.83)) capture('scrapyard-charge')
    if (id === 2 && match.fx.some((o) => o.kind === 'break')) capture('scrapyard-break')
    if (id === 1 && match.stop.task === 'bread' && match.phase === 'fight' && match.props.length === 3)
      capture('bread')
    if (id === 3 && match.stop.task === 'alarm' && match.shots.length) capture('alarm')
    if (id === 7 && match.fork && match.barrier && match.barrier.x - match.player.x < 286) capture('fork')
    if (id === 3 && match.foes.some((e) => e.kind === 'rabbit' && e.pose === 'leap' && e.timer < 0.3))
      capture('rabbit')
    if (id === 4 && match.clouds.length) capture('dust-cloud')
    if (id === 6 && match.boss.pose === 'slam') capture('fox-windup')
    if (id === 6 && match.shots.some((s) => s.back)) capture('fox-return')
    if (id === 6 && match.boss.wave === 1 && match.boss.pose === 'stun' && match.boss.count === 0)
      capture('fox-catch')
    if (id === 9 && match.boss?.wave === 2 && match.boss.pose === 'slam') capture('king-last-phase')
    if ([5, 6, 7, 9, 11].includes(id) && i === 12) capture('arena-' + id)
  }
  assert.equal(match.outcome, 'won', 'Bot could not beat mission ' + id)
  if (id === 0 && !match.replay)
    assert.ok(shots.has('alley-supplies') && shots.has('alley-parry') && shots.has('alley-finish'))
  if (id === 2) assert.ok(shots.has('scrapyard-charge') && shots.has('scrapyard-break'))
  if (id === 6) assert.ok(shots.has('fox-return') && shots.has('fox-catch'))
  return { frames, shots, found: match.found }
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  await mkdir('artifacts', { recursive: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, offline: true })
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
  // Follow the same patch of wall and two depths of paving through a camera pan.
  const streetRows = () =>
    page.locator('canvas').evaluate((canvas) => {
      const ctx = canvas.getContext('2d')
      return [270, 412, 690].map((y) =>
        Array.from(ctx.getImageData(760, y, 440, 1).data.filter((_, i) => i % 4 === 0))
      )
    })
  const checkPan = async (step) => {
    const before = await streetRows()
    await advance([step], false)
    const after = await streetRows()
    const [wall, back, front] = after.map((row, i) => {
      const sample = row.slice(0, 320)
      const errors = Array.from({ length: row.length - sample.length + 1 }, (_, dx) =>
        sample.reduce((sum, value, x) => sum + Math.abs(value - before[i][x + dx]), 0)
      )
      return errors.indexOf(Math.min(...errors))
    })
    assert.ok(wall > 0, 'Camera did not scroll')
    assert.deepEqual([back, front], [wall, wall], 'Paving slipped relative to the wall')
  }
  await page.goto(pathToFileURL(process.argv[2] || 'Cat Warfare United.html').href)
  await page.locator('[data-action=new]').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await page.getByRole('button', { name: 'New game', exact: true }).waitFor()
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  assert.equal(await page.locator('.version').textContent(), 'v' + version)
  assert.equal(await page.title(), 'Cat Warfare United ' + version)
  await page.waitForTimeout(300)
  await shot('title')
  await press('license')
  const sourceLink = page.getByRole('link', { name: 'Download game and source (ZIP)' })
  const sourceUrl = await sourceLink.getAttribute('href')
  assert.match(sourceUrl, /^https:\/\/github\.com\/rupertgermann\/cat-warfare-united\/releases\/download\/web-[a-f0-9]{24}\/Cat-Warfare-United\.zip$/)
  assert.equal(await sourceLink.getAttribute('target'), '_blank')
  assert.match(await page.locator('.terms').textContent(), /5\. Source and editable files/)
  await page.keyboard.press('Escape')
  await press('language')
  await page.reload()
  await page.getByRole('button', { name: 'Neues Spiel', exact: true }).waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'de')
  await press('license')
  assert.equal(
    await page.getByRole('link', { name: 'Spiel und Quellmaterial herunterladen (ZIP)' }).getAttribute('href'),
    sourceUrl
  )
  assert.match(await page.locator('.terms').textContent(), /5\. Quellcode und bearbeitbare Dateien/)
  await press('close')
  await press('help')
  await shot('help')
  await press('close')
  await press('settings')
  const music = page.getByRole('slider', { name: 'Musik' })
  const fx = page.getByRole('slider', { name: 'Effekte' })
  await music.press('ArrowLeft')
  await fx.press('ArrowRight')
  assert.equal(await music.inputValue(), '25')
  assert.equal(await fx.inputValue(), '65')
  await shot('settings')
  await press('close')
  await press('sound')
  await press('new')
  await shot('difficulty')
  await press('level-normal')
  await check('story')
  await shot('opening')
  await page.keyboard.press('Enter')
  await check('map')
  await shot('map')
  // The resize event can arrive after setViewportSize resolves.
  const checkFit = () =>
    page.waitForFunction(
      () => {
        const { x, y, width, height } = document.querySelector('#stage').getBoundingClientRect()
        return (
          Math.abs(width - Math.min(innerWidth, (innerHeight * 16) / 9)) < 1 &&
          Math.abs(width / height - 16 / 9) < 0.001 &&
          Math.abs(2 * x + width - innerWidth) < 1 &&
          Math.abs(2 * y + height - innerHeight) < 1
        )
      },
      null,
      { polling: 25 }
    )
  await page.setViewportSize({ width: 1280, height: 800 })
  await checkFit()
  await page.setViewportSize({ width: 1366, height: 640 })
  await checkFit()
  await press('full')
  await page.waitForFunction(() => !!document.fullscreenElement, null, { polling: 50 })
  await checkFit()
  await press('full')
  await page.waitForFunction(() => !document.fullscreenElement, null, { polling: 50 })
  await page.setViewportSize({ width: 1440, height: 810 })
  await checkFit()
  await press('ally-hound')
  await press('fight')
  await idle(7)
  await shot('battle')
  await page.keyboard.press('Escape')
  await page.getByText('Weiter', { exact: false }).waitFor()
  await page.locator('.modal [data-action=settings]').click()
  await page.keyboard.press('Escape')
  await page.getByText('Weiter', { exact: false }).waitFor()
  await idle(10)
  await page.keyboard.press('Escape')
  await idle(440)
  await check('result')
  await page.getByText(/kurz L und kontere mit K/).waitFor()
  await shot('try-again')
  await press('fight')
  await check('battle')
  await page.keyboard.press('Escape')
  await press('map')
  await press('ally-hedgehog')
  const s = fresh()
  for (const id of [0, 2, 1, 10, 3, 4, 5, 11, 6, 8, 7, 12, 9]) {
    if (id === 10) {
      await press('hq')
      await check('hq')
      await shot('hideout')
      await press('job-10')
      await check('map')
      await shot('side-job')
    } else await press('place-' + id)
    if (id === 3 || id === 8) {
      await press('hq')
      assert.ok(train(s, s.crew))
      await press('train-' + s.crew)
      assert.ok(await page.locator('[data-action=train-' + s.crew + ']').isDisabled())
      await page.keyboard.press('Escape')
    }
    if (id < 10)
      for (const perk of ['heart', 'power', 'rage']) {
        if (buy(s, perk)) {
          await press('buy-' + perk)
          break
        }
      }
    if (id === 1) {
      await page.reload()
      await press('settings')
      assert.equal(await music.inputValue(), '25')
      assert.equal(await fx.inputValue(), '65')
      await press('close')
      await press('continue')
      await check('map')
      assert.equal(await page.locator('.panel h2').textContent(), 'Hinter den Tonnen')
      assert.match(await page.locator('[data-action=buy-heart]').innerText(), /MAX/)
    }
    if (id === 8) {
      await shot('court-map')
      assert.equal(await page.locator('[data-action=ally-fox]').getAttribute('aria-pressed'), 'true')
    }
    const { frames, shots, found } = plan(id, s)
    await press('fight')
    await check('battle')
    let start = 0
    for (const [name, end] of shots) {
      if (name === 'alley-supplies') {
        await advance(frames.slice(start, end - 1), false)
        await checkPan(frames[end - 1])
      } else await advance(frames.slice(start, end), false)
      await shot(name)
      start = end
    }
    await advance(frames.slice(start))
    await idle(9)
    assert.deepEqual(errors, [])
    await check('story')
    if ([3, 5, 6, 9].includes(id)) await shot('comic-' + id)
    for (let i = 0; i < 2; i++) {
      assert.equal(
        await page
          .locator('.speech p')
          .evaluateAll((nodes) => nodes.every((el) => el.clientHeight <= el.parentNode.clientHeight - 12)),
        true,
        'Speech overflow ' + id
      )
      await press('language')
    }
    await press('next')
    if (id === 9) {
      await check('credits')
      await shot('credits')
      await press('crown')
    }
    await check(id === 9 ? 'won' : 'result')
    complete(s, id, found)
    if (id === 6) await shot('fox')
    if (id !== 9) await press('map')
    console.log('Victory', id + 1)
  }
  await shot('crown')
  await press('hq')
  await page.getByText('Freie Stadt', { exact: true }).waitFor()
  await shot('free-city')
  await page.getByText('3/3', { exact: true }).waitFor()
  await page.reload()
  await press('continue')
  await check('won')
  await press('map')
  await check('map')
  // Drive the browser's standard Gamepad API. No game methods or saves are injected.
  await page.evaluate(() => {
    const pad = { mapping: 'standard', connected: true, buttons: [], axes: [0, 0] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => (pad.connected ? [pad] : []) })
    window.padTick = (codes, n = 0) => {
      pad.buttons = [
        'KeyJ',
        'Space',
        'KeyK',
        'KeyI',
        'KeyL',
        'KeyU',
        '',
        '',
        'Back',
        'Start',
        '',
        '',
        'Up',
        'Down',
        'Left',
        'Right',
      ].map((c) => ({ pressed: codes.includes(c) }))
      pad.axes = [
        +codes.includes('KeyD') - +codes.includes('KeyA'),
        +codes.includes('KeyS') - +codes.includes('KeyW'),
      ]
      pad.connected = !codes.includes('unplug')
      window.tick(n)
    }
  })
  const tapPad = (code) =>
    page.evaluate((c) => {
      window.padTick([c])
      window.padTick([])
    }, code)
  await tapPad('KeyK')
  await check('hq')
  await tapPad('Space')
  await check('map')
  for (let n = 0; n < 4; n++) await tapPad('Right')
  assert.equal(await page.locator('.panel h2').textContent(), 'Katzenschild-Gasse')
  assert.match(await page.locator('.panel .hint').innerText(), /Stick.* A .* LB /)
  assert.match(await page.locator('[data-action=buy-power]').innerText(), /Schaden mit X/)
  const money = await page.locator('.sub small').last().textContent()
  await shot('replay-map')
  await tapPad('KeyJ')
  await check('battle')
  await tapPad('Start')
  await tapPad('Down')
  await tapPad('KeyJ')
  await page.locator('.guide').waitFor()
  await tapPad('Space')
  await tapPad('Start')
  await tapPad('unplug')
  await page.locator('.modal').waitFor()
  await tapPad('Start')
  const replay = plan(0, s)
  await page.evaluate(
    (frames) => {
      for (const frame of frames) window.padTick(...frame)
    },
    replay.frames.slice(0, 12)
  )
  await shot('gamepad')
  await page.evaluate((frames) => {
    for (const frame of frames) window.padTick(...frame)
    window.padTick([])
  }, replay.frames.slice(12))
  await idle(9)
  await check('result')
  await shot('replay-result')
  await tapPad('KeyJ')
  await check('map')
  assert.equal(await page.locator('.sub small').last().textContent(), money)
  await page.getByText(/Bestzeit .*Kein weiterer Schrott/).waitFor()
  console.log('Gamepad menu, disconnect, replay and record passed')
  await press('home')
  await shot('title-saved')
  await press('saves')
  await shot('backup')
  const download = page.waitForEvent('download')
  await press('export')
  const file = await download
  await file.saveAs('artifacts/' + file.suggestedFilename())
  const backup = await readFile(await file.path())
  assert.equal(JSON.parse(backup).wins.length, 13)
  await press('close')
  await press('new')
  await press('close')
  await press('continue')
  await check('won')
  await press('home')
  await press('new')
  await press('reset')
  await press('level-easy')
  await page.keyboard.press('Escape')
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
  await press('home')
  const loadFile = async (buffer) => {
    const picker = page.waitForEvent('filechooser')
    await press('import')
    await (await picker).setFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer })
  }
  await press('saves')
  await loadFile(Buffer.from('{"wins":[9]}'))
  await page.getByText(/Ungültige Datei/).waitFor()
  await loadFile(backup)
  await page.locator('[data-action=restore]').waitFor()
  await shot('backup-confirm')
  await page.keyboard.press('Escape')
  await press('continue')
  assert.equal(await page.locator('[data-action=ally-hound]').getAttribute('aria-pressed'), 'true')
  await page.getByText('0 / 10', { exact: false }).waitFor()
  await press('home')
  await press('saves')
  await loadFile(backup)
  await press('restore')
  await page.reload()
  await press('continue')
  await check('won')
  await press('hq')
  await page.getByText('3/3', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Offline Chrome campaign passed, including loss, retry, save, reload, fox, crown, reset and backup restore.'
  )
} finally {
  await browser.close()
}
