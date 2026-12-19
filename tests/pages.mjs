import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { sep } from 'node:path'
import { chromium } from 'playwright-core'

// Serve only the packaged files under a project path, without opening a network port.
const root = 'artifacts/pages/'
const base = 'https://pages.test/cat-warfare-united/'
const files = (await readdir(root, { recursive: true })).map((file) => file.split(sep).join('/'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  const requests = new Set()
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (route) => {
    const url = decodeURIComponent(route.request().url())
    const file = url === base ? 'index.html' : url.slice(base.length)
    if (!url.startsWith(base) || !files.includes(file)) {
      errors.push(url)
      return route.abort()
    }
    requests.add(file)
    return route.fulfill({ path: root + file })
  })
  await page.goto(base)
  assert.ok(!requests.has('Cat Warfare United.html') && !requests.has('pages/trailer.mp4'))
  await page.getByRole('link', { name: 'Trailer' }).click()
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => document.querySelector('video').paused)
  for (const link of await page.locator('.gallery a').all()) {
    await link.click()
    await page.locator('dialog img').evaluate((img) => img.decode())
    await page.getByRole('button', { name: /Schließen/ }).click()
  }

  // Chrome's download manager bypasses route interception. Check the target against
  // the actual offline build, then use the same URL for the in-browser playthrough.
  const download = page.getByRole('link', { name: 'Offline spielen' })
  const game = 'Cat Warfare United.html'
  assert.equal(await download.getAttribute('download'), game)
  assert.equal(await download.evaluate((link) => link.href), base + encodeURIComponent(game))
  assert.ok((await readFile(root + game)).equals(await readFile(game)))

  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('link', { name: 'Play now' }).click()
  assert.equal(page.url(), base + encodeURIComponent(game))
  await page.getByText('New game', { exact: false }).click()
  await page.locator('[data-action="level-normal"]').click()
  await page.keyboard.press('Enter')
  await page.locator('[data-action="fight"]').click()
  await page.locator('#ui[data-screen="battle"]').waitFor()
  assert.deepEqual(errors, [])
  console.log('Pages OK: project path, trailer, gallery, offline file, English game and first fight')
} finally {
  await browser.close()
}
