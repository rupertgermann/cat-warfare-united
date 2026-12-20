import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { Fight, distance } from '../src/fight.ts'
import { fresh, buy, complete, restore } from '../src/campaign.ts'
import { choose } from '../tests/controls.mjs'

// Renders the English trailer from the built game. Each shot plays in headless Chrome on a
// stepped clock and is screenshotted frame by frame, then ffmpeg adds music and effects.
// Usage: npm run build && node tools/trailer.mjs [shot ...]
// Without arguments every shot is rendered. With shot names only those are re-rendered.
// Needs ffmpeg and Chrome. Frames and the MP4 land in artifacts/trailer.
const fps = 60
const beat = 60 / 126.75 // music_alley
const unit = 480 / 192.25 // two bars of music_swing_01
const dir = 'artifacts/trailer'
const target = dir + '/Cat Warfare United Trailer EN.mp4'
const site = 'rupertgermann.github.io/cat-warfare-united'

// A fight shot starts `at` seconds into a street. `zoom` tightens the camera for duels.
const shots = [
  { name: 'title', kind: 'title', len: 4 * beat },
  { name: 'toll', kind: 'speech', index: 0, len: 6 * beat },
  { name: 'breakfast', kind: 'speech', index: 1, len: 6 * beat },
  { name: 'alley', kind: 'fight', id: 0, crew: 'hedgehog', at: 0.6, len: unit, hit: true, text: 'Brawl through ten streets' },
  { name: 'gate', kind: 'fight', id: 0, crew: 'hedgehog', at: 6.55, len: unit / 2 },
  { name: 'shields', kind: 'fight', id: 2, crew: 'hedgehog', at: 0.2, len: unit, text: 'Break their shields' },
  { name: 'crew', kind: 'fight', id: 1, crew: 'hound', at: 26.7, len: unit, text: 'Recruit a crew' },
  { name: 'map', kind: 'map', len: unit, text: 'Choose your route' },
  { name: 'rage', kind: 'fight', id: 3, crew: 'hedgehog', at: 62, len: unit, text: 'Unleash your rage' },
  { name: 'tide', kind: 'fight', id: 11, crew: 'hound', at: 15.1, len: unit, text: 'Race the tide' },
  { name: 'fox', kind: 'fight', id: 6, crew: 'hedgehog', at: 12, zoom: 1.5, len: unit, text: 'Duel the fox' },
  { name: 'fox-catch', kind: 'fight', id: 6, crew: 'hedgehog', at: 27.9, zoom: 1.5, len: unit / 2 },
  { name: 'hire', kind: 'fight', id: 7, crew: 'fox', at: 1.5, len: unit, text: 'Then hire him' },
  { name: 'king', kind: 'fight', id: 9, crew: 'fox', at: 107.7, zoom: 1.45, len: unit, text: 'Dethrone the Rat King' },
  { name: 'king-parry', kind: 'fight', id: 9, crew: 'fox', at: 111.3, zoom: 1.45, len: unit / 2 },
  { name: 'king-fall', kind: 'fight', id: 9, crew: 'fox', at: 113.6, zoom: 1.45, len: unit / 2 },
  { name: 'end', kind: 'end', len: 2 * unit },
]
let clock = 0
for (const shot of shots) {
  shot.start = Math.round(clock * fps)
  clock += shot.len
  shot.frames = Math.round(clock * fps) - shot.start
}
const total = Math.round(clock * fps)
const wanted = process.argv.slice(2)
for (const name of wanted) assert.ok(shots.some((shot) => shot.name === name), 'Unknown shot ' + name)

// A finished campaign, so every street and companion is open without playing all of it first.
const crown = fresh()
for (const id of [0, 2, 1, 10, 3, 4, 5, 11, 6, 8, 7, 12, 9]) {
  if (id < 10) ['heart', 'power', 'rage'].some((perk) => buy(crown, perk))
  complete(crown, id, true)
}
assert.ok(restore(JSON.stringify(crown)), 'The game rejects the trailer save')

// Let the test bot play the street. Returns the key groups before the shot, then keys,
// sounds and the point between the cat and her closest rival for every tick inside it.
function plan({ id, crew, at, frames }) {
  const match = new Fight(id, { ...crown, crew })
  const from = Math.round(at * 10)
  const lead = []
  const ticks = []
  for (let group = 0; ticks.length < frames; group++) {
    assert.ok(!match.outcome, 'Street ' + id + ' ends before the shot does')
    const k = choose(match)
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
    if (group < from) lead.push([keys, 6])
    for (let j = 0; j < 6; j++) {
      match.step(1 / 60, k)
      const sounds = match.sounds.splice(0)
      if (group < from || ticks.length === frames) continue
      const cat = match.player
      const rival = match.foes.filter((o) => o.hp > 0).sort((a, b) => distance(a, cat) - distance(b, cat))[0]
      ticks.push({ keys, sounds, x: (cat.x + (rival ?? cat).x) / 2 - match.camera })
    }
  }
  return { lead, ticks }
}
for (const shot of shots) if (shot.kind === 'fight') shot.plan = plan(shot)

// Runs inside the page before the game. Replaces the clock, mutes playback, draws the
// canvas at `detail` times its size and adds film(), which poses one frame of the trailer.
function rig([detail, site]) {
  let now = 0
  let callbacks = []
  window.requestAnimationFrame = (fn) => callbacks.push(fn)
  const tick = () => {
    now += 1000 / 60
    const pending = callbacks
    callbacks = []
    for (const cb of pending) cb(now)
  }
  HTMLMediaElement.prototype.play = () => Promise.resolve()
  const context = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (...args) {
    const stage = this.isConnected && this.width === 1440
    if (stage) {
      this.width *= detail
      this.height *= detail
    }
    const c = context.apply(this, args)
    if (stage) c.scale(detail, detail)
    return c
  }
  const held = new Set()
  const hold = (codes) => {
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
  window.skip = (groups) => {
    for (const [keys, count] of groups) {
      hold(keys)
      for (let i = 0; i < count; i++) tick()
    }
  }
  const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
  window.film = ({ keys, z = 1, x = 720, y = 405, text = '', age = 0, left = 99, flash = 0, dark = 0, call = -1, menu = false }) => {
    if (keys) {
      hold(keys)
      tick()
    }
    const stage = document.querySelector('#stage')
    if (!document.querySelector('#film')) {
      document.body.classList.add('film')
      document.body.insertAdjacentHTML(
        'beforeend',
        `<style>.film :is(.tools,.ribbon,.cover footer,.warning),.film:not(.menu) .homeactions{display:none}
        *,*:before,*:after{animation:none!important;transition:none!important}
        #film{position:fixed;inset:0;font-family:Ink;font-weight:700;color:#fff0d3;text-transform:uppercase}
        #film div{position:absolute;inset:0}
        #film p{position:absolute;margin:0;padding:20px 96px 26px 84px;white-space:nowrap;isolation:isolate;
          font-size:58px;letter-spacing:3px;text-shadow:2px 4px 3px #2b0d05;filter:drop-shadow(4px 9px 0 #200e09c4)}
        #film p:before{content:'';position:absolute;inset:0;z-index:-1;background:#b52516;
          mask:var(--brush) 18% center/124% 111% no-repeat}
        #film .cap{left:50%;bottom:74px}
        #film .play{right:120px;bottom:196px;font-size:50px;padding:18px 70px 24px 60px}
        #film .site{right:120px;bottom:104px;width:726px;padding:0;text-align:center;text-transform:none;
          font-size:35px;letter-spacing:1px;filter:none;text-shadow:0 2px 3px #180b06,0 0 18px #180b06}
        #film .site:before{display:none}</style>
        <div id="film"><p class="cap"></p><p class="play">Play free in your browser</p><p class="site">${site}</p>
        <div class="flash" style="background:#fff3d6"></div><div class="dark" style="background:#000"></div></div>`
      )
      document.querySelector('#film').style.setProperty('--brush', stage.style.getPropertyValue('--brush'))
    }
    document.body.classList.toggle('menu', menu)
    const w = 720 / z
    const h = 405 / z
    const cx = Math.min(1440 - w, Math.max(w, x))
    const cy = Math.min(810 - h, Math.max(h, y))
    stage.style.transform = `translate(-50%,-50%) scale(${(innerWidth / 1440) * z}) translate(${720 - cx}px,${405 - cy}px)`
    const pose = (el, shown, pop, origin = '-50%') => {
      el.style.opacity = shown
      el.style.transform = `translateX(${origin}) rotate(-2deg) scale(${1.7 - 0.7 * pop})`
    }
    const cap = document.querySelector('#film .cap')
    cap.textContent = text
    pose(cap, text ? Math.min(1, (age + 1) / 4, left / 5) : 0, ease(age / 9))
    pose(document.querySelector('#film .play'), call < 0 ? 0 : Math.min(1, call / 4), ease(call / 10), '0')
    document.querySelector('#film .site').style.opacity = ease((call - 24) / 20)
    document.querySelector('#film .flash').style.opacity = flash
    document.querySelector('#film .dark').style.opacity = dark
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
async function open() {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => {
    throw e
  })
  await page.addInitScript(rig, [2, site])
  await page.goto(pathToFileURL('Cat Warfare United.html').href)
  await page.locator('[data-action=new]').waitFor()
  return page
}
const press = (page, action) => page.locator('[data-action="' + action + '"]').click()
let saved
// The title screen of a player who holds the Alley Crown.
async function champion() {
  if (!saved) {
    saved = await open()
    await press(saved, 'saves')
    const picker = saved.waitForEvent('filechooser')
    await press(saved, 'import')
    await (await picker).setFiles({
      name: 'crown.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(crown)),
    })
    await press(saved, 'restore')
  }
  await saved.reload()
  await saved.locator('[data-action=continue]').waitFor()
  return saved
}
async function district(id) {
  const page = await champion()
  await press(page, 'continue')
  await press(page, 'map')
  await press(page, 'place-' + id)
  return page
}

const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
// Centre and size of an element in stage pixels, measured before the camera moves.
function place(el) {
  const r = el.getBoundingClientRect()
  const s = document.querySelector('#stage').getBoundingClientRect()
  const k = 1440 / s.width
  return { x: (r.x - s.x + r.width / 2) * k, y: (r.y - s.y + r.height / 2) * k, w: r.width * k, h: r.height * k }
}
// Each scene returns the page to film and a function that poses frame i of the shot.
const scenes = {
  async speech({ index, frames }) {
    const page = await open()
    await press(page, 'new')
    await press(page, 'level-normal')
    const box = await page.locator('.speech').nth(index).evaluate(place)
    const fit = Math.min((0.9 * 1440) / box.w, (0.86 * 810) / box.h)
    return [
      page,
      (i) => ({
        ...box,
        z: fit * (0.93 + (0.1 * i) / frames),
      }),
    ]
  },
  async title({ frames }) {
    return [await open(), (i) => ({ z: 1 + (0.05 * i) / frames, menu: true })]
  },
  async map({ frames }) {
    const page = await district(9)
    const city = await page.locator('.city').evaluate(place)
    // Fill the frame with the map alone and travel from Cat Sign Alley up to the court.
    const z = 1440 / city.w
    const smooth = (t) => t * t * (3 - 2 * t)
    return [page, (i) => ({ x: city.x, y: 810 - 405 / z - (810 - 810 / z) * smooth(i / frames), z })]
  },
  async fight({ id, crew, zoom = 1.34, frames, plan }) {
    const page = await district(id)
    if (id !== 6) await press(page, 'ally-' + crew)
    await press(page, 'fight')
    await page.evaluate((lead) => window.skip(lead), plan.lead)
    let x = plan.ticks[0].x
    // Follow the action from below the status bars, which start 190 pixels down.
    return [
      page,
      (i) => {
        x += (plan.ticks[i].x - x) * 0.07
        const z = zoom + (0.06 * i) / frames
        return { keys: plan.ticks[i].keys, x, y: 190 + 405 / z, z }
      },
    ]
  },
  async end({ frames }) {
    return [
      await champion(),
      (i) => ({ x: 640, y: 405, z: 1 + (0.05 * i) / frames, call: i - 18, dark: ease((i - frames + 30) / 26) }),
    ]
  },
}

const frame = (n) => dir + '/frames/' + String(n).padStart(5, '0') + '.jpg'
await mkdir(dir + '/frames', { recursive: true })
try {
  for (const shot of shots) {
    if (wanted.length && !wanted.includes(shot.name)) continue
    const [page, pose] = await scenes[shot.kind](shot)
    for (let i = 0; i < shot.frames; i++) {
      await page.evaluate((f) => window.film(f), {
        text: shot.text,
        age: i,
        left: shot.frames - i,
        flash: shot.hit ? 0.85 * (1 - ease(i / 12)) : 0,
        ...pose(i),
      })
      await page.screenshot({ path: frame(shot.start + i), type: 'jpeg', quality: 96 })
    }
    console.log('Filmed', shot.name, shot.frames, 'frames')
  }
} finally {
  await browser.close()
}

// Stereo 48 kHz samples of one bundled sound.
function pcm(key) {
  const file = ['mp3', 'wav'].map((ext) => 'art/' + key + '.' + ext).find(existsSync)
  const { stdout, status } = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'],
    { maxBuffer: 1 << 28 }
  )
  assert.equal(status, 0, 'ffmpeg could not decode ' + key)
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length))
}
const rate = 48000
const mix = new Float32Array(Math.round((total / fps) * rate) * 2)
// Loop a track between two times and fade its last `tail` seconds.
function music(key, from, to, tail) {
  const track = pcm(key)
  const first = Math.round(from * rate)
  const count = Math.round(to * rate) - first
  for (let n = 0; n < count; n++) {
    const gain = 0.5 * Math.min(1, (count - n) / (tail * rate))
    mix[(first + n) * 2] += gain * track[(n * 2) % track.length]
    mix[(first + n) * 2 + 1] += gain * track[(n * 2 + 1) % track.length]
  }
}
const cache = new Map()
function effect(key, at, gain = 0.55) {
  if (!cache.has(key)) cache.set(key, pcm(key))
  const samples = cache.get(key)
  const first = Math.round(at * rate) * 2
  for (let n = 0; n < samples.length && first + n < mix.length; n++) mix[first + n] += gain * samples[n]
}
const opening = shots.find((shot) => shot.hit).start / fps
music('music_alley', 0, opening, 0.05)
music('music_swing_01', opening, total / fps, 1.6)
effect('select', shots[1].start / fps)
effect('select', shots[2].start / fps)
effect('treffer-abflug', opening, 0.8)
effect('parade', opening, 0.8)
for (const shot of shots)
  shot.plan?.ticks.forEach((tick, i) => {
    for (const key of tick.sounds) effect(key, (shot.start + i) / fps)
  })
await writeFile(dir + '/mix.f32', Buffer.from(mix.buffer))

const missing = Array.from({ length: total }, (_, n) => n).filter((n) => !existsSync(frame(n)))
assert.equal(missing.length, 0, 'Render every shot once before encoding. First missing frame: ' + missing[0])
const encode = spawnSync(
  'ffmpeg',
  [
    ['-v', 'error', '-y', '-framerate', fps, '-i', dir + '/frames/%05d.jpg'],
    ['-f', 'f32le', '-ar', rate, '-ac', 2, '-i', dir + '/mix.f32'],
    ['-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p'],
    ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', 20, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', rate],
    ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', target],
  ]
    .flat()
    .map(String),
  { stdio: 'inherit' }
)
assert.equal(encode.status, 0, 'ffmpeg could not encode the trailer')
console.log('Wrote', target, (total / fps).toFixed(1) + ' s')
