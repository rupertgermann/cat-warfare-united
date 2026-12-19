import {
  allies,
  available,
  buy,
  benefits,
  coreCount,
  complete,
  firstWin,
  forks,
  hqLevel,
  progress,
  train,
  training,
  trainingCost,
  fresh,
  missions,
  restore,
  reward,
  scrap,
  tier,
  upgrades,
  type Ally,
  type Upgrade,
} from './campaign.ts'
import { roster, streets } from './streets.ts'
import { Fight, neutral } from './fight.ts'
import { paint } from './render.ts'
import { districtMap } from './map.ts'
import { chapters, comic, opening } from './story.ts'
import { art, audioOn, preload, sound, soundtrack, volume } from './media.ts'

const stage = document.querySelector<HTMLElement>('#stage')!
const ui = document.querySelector<HTMLElement>('#ui')!
const saveKey = 'cat-warfare-united.v1'
let volatile = false
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    volatile = true
    return null
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    volatile = true
  }
}
let lastSave = read(saveKey)
let saved = restore(lastSave)
let conflict = false
let run = saved ?? fresh()
let de = read('cwu.language') !== 'en'
let off = read('cwu.mute') === '1'
let screen: 'home' | 'map' | 'hq' | 'battle' | 'result' | 'won' | 'story' | 'credits' = 'home'
let overlay: 'pause' | 'help' | 'confirm' | null = null
let selected = 0
let battle: Fight | null = null
let finish = 0
const keys = new Set<string>()
const taps = new Set<string>()
const t = (a: string, b: string) => (de ? a : b)
const label = (pair: [string, string]) => pair[de ? 0 : 1]
function checkSave() {
  const current = read(saveKey)
  if (!volatile && current !== lastSave) {
    conflict = true
    keys.clear()
    taps.clear()
    volume(off, true)
    render()
  }
  return !conflict
}
window.addEventListener('storage', (e) => {
  if (e.key === saveKey || e.key === null) checkSave()
})
function save() {
  if (!checkSave()) return
  saved = run
  lastSave = JSON.stringify(run)
  write(saveKey, lastSave)
}
const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
function resize() {
  stage.style.setProperty('--scale', String(Math.min(innerWidth / 1440, innerHeight / 810)))
}
resize()
window.addEventListener('resize', resize)
stage.style.setProperty('--brush', 'url(' + art('strich') + ')')
stage.style.setProperty('--paperimg', 'url(' + art('paper') + ')')
const btn = (action: string, name: string, cls = 'black') =>
  `<button data-action="${action}" class="${cls}">${name}</button>`
const cta = (action: string, name: string) =>
  btn(action, name + '<span aria-hidden="true">→</span>', 'primary')
const pic = (name: string, cls = '') => `<img alt="" class="${cls}" src="${art(name)}">`
const icon = (action: string, title: string, d: string) =>
  `<button aria-label="${title}" title="${title}" data-action="${action}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></button>`
function tools(playing = false) {
  return `<nav class="tools">${playing ? '' : btn('language', de ? 'EN' : 'DE', 'lang')}
   ${icon('sound', off ? t('Ton an', 'Enable audio') : t('Ton aus', 'Mute'), 'M3 9H7L12 5V19L7 15H3Z ' + (off ? 'M16 9L22 15M22 9L16 15' : 'M16 8Q20 12 16 16M19 5Q26 12 19 19'))}
   ${document.fullscreenEnabled ? icon('full', t('Vollbild', 'Fullscreen'), 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15') : ''}
   ${playing ? icon('pause', 'Pause', 'M8 5H10V19H8ZM15 5H17V19H15Z') : ''}
   </nav>`
}
function title() {
  const count = saved ? progress(saved) : 0
  return `<div class="fill cover" style="background-image:url(${art('titel')})">
    ${tools()}<div class="splash"><h1>CAT<span>WARFARE</span></h1><p>UNITED</p></div>
    <small class="version">v0.5</small>
    <div class="homeactions">
    ${saved ? cta('continue', count === 10 ? t('Gassenkrone', 'Alley Crown') : t('Fortsetzen', 'Continue')) : cta('new', t('Neues Spiel', 'New game'))}
    ${saved ? btn('new', t('Neues Spiel', 'New game'), 'flat') : ''}
    ${btn('help', t('Steuerung', 'Controls'), 'flat')}</div></div>`
}
function board() {
  const mission = missions[selected]
  const chapter = mission.district
  const badge = [
    t('Die Gassen', 'The alleys'),
    t('Fischhafen', 'Fish Harbour'),
    t('Königshof', 'Royal Court'),
  ][chapter]
  const bonus =
    selected >= coreCount
      ? label(benefits[selected])
      : forks[chapter].includes(selected) && firstWin(run, chapter) === undefined
        ? t('Zuerst hier? ', 'Go here first? ') + label(benefits[selected])
        : missions.some((_, i) => i >= coreCount && available(run, i))
          ? t('★ Ein optionaler Auftrag wartet auf der Karte.', '★ An optional job is waiting on the map.')
          : volatile
            ? ''
            : t('Fortschritt wird nach jedem Sieg gespeichert.', 'Progress saves after each victory.')
  const team = (Object.keys(allies) as Ally[])
    .map((id) => {
      const locked = id === 'fox' && !run.wins.includes(6)
      return `<button class="${run.crew === id ? 'on' : ''}" aria-pressed="${run.crew === id}" data-action="ally-${id}" ${locked ? 'disabled' : ''}>
      ${pic('portrait-' + id)}${locked ? t('Ab Fuchsbrücke', 'After Fox Bridge') : label(allies[id].name)}</button>`
    })
    .join('')
  const shop = (Object.keys(upgrades) as Upgrade[])
    .map((id) => {
      const n = tier(run, id)
      const u = upgrades[id]
      return `<button data-action="buy-${id}" ${n === 2 || scrap(run) < u.cost ? 'disabled' : ''}>
      ${label(u.label)}<small>${n === 2 ? 'MAX' : u.cost + t(' Schrott', ' scrap') + ' · ' + n + '/2'}</small></button>`
    })
    .join('')
  return `<div class="fill board">${districtMap(run, selected, de)}
   <div class="panel paper">
    <nav class="tools left">${btn('home', '‹ ' + t('Titel', 'Title'), 'wide')}${btn('help', '?', 'lang')}</nav>${tools()}
    <p class="eyebrow">${selected >= coreCount ? t('★ Optional', '★ Optional') : badge} &nbsp; / &nbsp; +${reward(selected)} ${t('Schrott', 'scrap')}</p>
    <h2>${label(mission.title)}</h2>
    <div class="enemies"><span>${streets[selected].length} ${t('Abschnitte', 'stops')}</span>${roster(
      selected
    )
      .map((kind) => pic('portrait-' + (kind === 'guard' ? 'raccoon' : kind === 'king' ? 'boss' : kind)))
      .join('')}</div>
    <p class="hint">${label(mission.hint)}</p>
    <div class="rule"></div>
    <h3 class="sub">${t('Gefährte', 'Companion')} <small>${selected === 6 ? t('Duell', 'Duel') : t('Wähle einen', 'Choose one')}</small></h3>
    ${
      selected === 6
        ? `<div class="duel">${pic('portrait-fox')}${t('Der Fuchs kämpft nur gegen dich. Deine Bande wartet am Kai.', 'The fox will only face you alone. Your crew waits on the quay.')}</div>`
        : `<div class="crew">${team}</div><p class="effect">${run.trained.includes(run.crew) ? '★ ' + label(training[run.crew]) : label(allies[run.crew].effect)}</p>`
    }
    <div class="rule"></div>
    <h3 class="sub">${t('Werkstatt', 'Workshop')} <small>${scrap(run)} ${t('Schrott', 'scrap')}</small></h3>
    <div class="shop">${shop}</div>
    <div class="mission-note">${bonus}</div>
    ${cta('fight', t('Kampf starten', 'Start fight'))}
   </div></div>`
}
function headquarters() {
  const level = hqLevel(run)
  const homes = [
    t('Hinterhof', 'Back yard'),
    t('Bandenversteck', 'Hideout'),
    t('Hafenhaus', 'Harbour house'),
    t('Gildenhaus', 'Guildhall'),
    t('Freie Stadt', 'Free city'),
  ]
  const buildings = ['haus1', 'haus3', 'hafen-haus2', 'hof-haus5', 'hof-haus2'].slice(0, level + 1)
  const routes = forks
    .map((pair, d) => {
      const winner = firstWin(run, d)
      return `<li><strong>${winner !== undefined ? label(missions[winner].title) : [t('Gassen', 'Alleys'), t('Fischhafen', 'Harbour'), t('Königshof', 'Court')][d]}</strong>
    <span>${winner !== undefined ? label(benefits[winner]) : pair.map((id) => label(missions[id].title)).join(t(' oder ', ' or '))}</span></li>`
    })
    .join('')
  const crew = (Object.keys(training) as Ally[])
    .map((id) => {
      const known = run.trained.includes(id),
        locked = id === 'fox' && !run.wins.includes(6)
      return `<button data-action="train-${id}" ${known || locked || scrap(run) < trainingCost ? 'disabled' : ''}>
      ${pic('portrait-' + id)}<span><b>${label(allies[id].name)}</b>${label(training[id])}</span>
      <strong>${known ? t('✓ Gelernt', '✓ Trained') : locked ? t('Ab Duell', 'After duel') : trainingCost + t(' Schrott', ' scrap')}</strong></button>`
    })
    .join('')
  const jobs = missions
    .slice(coreCount)
    .map((m, index) => {
      const id = coreCount + index
      const done = run.wins.includes(id),
        open = available(run, id)
      return `<button data-action="job-${id}" ${open ? '' : 'disabled'}><span><b>${label(m.title)}</b>${label(benefits[id])}</span>
      <strong>${done ? t('✓ Aktiv', '✓ Active') : open ? t('Ansehen →', 'View →') : t('Nach ', 'After ') + m.requires.map((i) => i + 1).join(' + ')}</strong></button>`
    })
    .join('')
  return `<div class="fill basecamp paper">
    <nav class="tools left">${btn('map', '‹ ' + (run.wins.length === missions.length ? t('Krone', 'Crown') : t('Karte', 'Map')), 'wide')}</nav>${tools()}
    <div class="hideout"><p class="eyebrow">${t('Hauptquartier', 'Headquarters')} · ${level + 1}/5</p>
      <h2>${homes[level]}</h2>
      <div class="village">
        ${buildings.map((b) => pic(b)).join('')}
        ${pic('katzenschild', 'emblem')}
      </div>
      <h3>${t('Eure Gebiete', 'Your territories')}</h3>
      <p>${t('Der erste Sieg an jeder Abzweigung bestimmt den Vorteil für den Rest der Kampagne.', 'The first win at each fork sets your bonus for the rest of the campaign.')}</p>
      <ol>${routes}</ol>
    </div>
    <div class="training">
      <h3>${t('Training', 'Training')} <small>${scrap(run)} ${t('Schrott', 'scrap')}</small></h3>
      ${crew}
      <h3>★ ${t('Optionale Aufträge', 'Optional jobs')}<small>${run.wins.length - progress(run)}/3</small></h3>
      ${jobs}
    </div>
  </div>`
}
function combat() {
  const rally = battle!.duel ? '' : '　 U  Rally'
  return `<div class="battle">${tools(true)}
    <div class="ribbon">${t(
      'WASD  Bewegen　 J  Schlag　 K  Aufladen　 L  Schirm　 Leertaste  Rolle　 I  Rundumschlag',
      'WASD  Move　 J  Strike　 K  Charge　 L  Guard　 Space  Roll　 I  Spin attack'
    )}${rally}</div></div>`
}
function result() {
  const won = battle!.outcome === 'won'
  const fox = selected === 6 && won
  const gained = selected >= coreCount || firstWin(run, missions[selected].district) === selected
  return `<div class="fill scrim result"><section class="sheet paper">
    <p class="eyebrow">${label(missions[selected].title)}</p>
    ${fox ? pic('portrait-fox', 'join') : ''}
    <h2>${fox ? t('Pfote drauf!', 'Paw shake!') : won ? t('Weg frei!', 'Street cleared!') : !battle!.remaining ? t('Flut!', 'High tide!') : t('K. o.!', 'Knocked out!')}</h2>
    <p>${
      fox
        ? t(
            'Der Fuchs wechselt die Seite. Ab jetzt kämpft er für dich.',
            'The fox switches sides. He’ll fight alongside you.'
          )
        : won
          ? gained
            ? '★ ' + label(benefits[selected])
            : t('Die Bande hat die Sperre geknackt.', 'Your crew broke the barricade.')
          : t('Deine Verbesserungen bleiben erhalten.', 'Your upgrades are safe.')
    }</p>
    ${won ? `<p class="eyebrow">+${reward(selected) + Number(battle!.found)} ${t('Schrott', 'scrap')} &nbsp; · &nbsp; ${progress(run)} / 10</p>` : cta('fight', t('Noch einmal', 'Retry'))}
    ${won && battle!.found ? '<p>' + t('Versteckten Schrott geborgen!', 'Hidden scrap recovered!') + '</p>' : ''}
    ${won ? cta('map', t('Zum Viertel', 'District map')) : btn('map', t('Zum Viertel', 'District map'))}
    </section></div>`
}
function story() {
  const page = battle ? chapters[selected] : opening
  return `<div class="fill paper comic">${tools()}
    <p class="eyebrow">${battle ? label(missions[selected].title) : t('Prolog', 'Prologue')}</p>
    <h2>${label(page.title)}</h2>
    ${comic(page, de)}
    ${cta('next', battle ? t('Weiter', 'Continue') : t('Ins Viertel', 'To the district'))}
  </div>`
}
function credits() {
  return `<div class="fill cover credits" style="background-image:url(${art('panel-finale')})">${tools()}
    <section><p class="eyebrow">Cat Warfare United</p>
    <h2>${t('Die Bande', 'The crew')}</h2>
    <dl><dt>${t('Ein Spiel von', 'A game by')}</dt><dd>Rupert Germann</dd>
    <dt>${t('Drei Spiele, ein Viertel', 'Three games, one district')}</dt>
    <dd>Cat Warfare<br>Streetfight<br>Gutter Kings</dd>
    <dt>${t('Musik', 'Music')}</dt><dd>Remiqora</dd>
    <dt>${t('Schrift', 'Typeface')}</dt><dd>Skranji</dd></dl>
    <p>${t('Danke fürs Mitkämpfen!', 'Thanks for joining the crew!')}</p>
    ${cta('crown', t('Zur Krone', 'Alley Crown'))}</section></div>`
}
function victory() {
  return `<div class="fill cover" style="background-image:url(${art('sieg')})">${tools()}<div class="winbox">
    <h2>${t('Die Gassenkrone gehört dir!', 'The Alley Crown is yours!')}</h2>
    <p>${t('Alle zehn Sperren sind gefallen.', 'All ten barricades have fallen.')} &nbsp; · &nbsp; ${clock(run.seconds)} &nbsp; · &nbsp; ${run.falls} K.o.</p>
    <div class="end-actions">${btn('home', t('Zum Titel', 'Back to title'))}${btn('hq', t('Hauptquartier', 'Headquarters'))}${btn('credits', t('Abspann', 'Credits'))}</div></div></div>`
}
function dialog() {
  if (overlay === 'confirm')
    return `<h2>${t('Neu anfangen?', 'Start over?')}</h2><p>${t('Damit ersetzt du deinen Spielstand.', 'This replaces your saved campaign.')}</p>
    ${btn('close', t('Abbrechen', 'Cancel'))}${btn('reset', t('Spielstand ersetzen', 'Replace save'))}`
  if (overlay === 'pause')
    return `<h2>Pause</h2><p>${label(missions[selected].title)}</p>
    ${cta('close', t('Weiter', 'Resume'))}${btn('help', t('Steuerung', 'Controls'))}
    ${btn('map', t('Kampf verlassen', 'Leave fight'))}${btn('home', t('Zum Titel', 'Title'))}`
  const rows = [
    ['WASD / ↑ ↓ ← →', t('Bewegen', 'Move')],
    [t('J / Linksklick', 'J / Left click'), t('Halten für Schlagserie', 'Hold for repeated strikes')],
    [t('K / Rechtsklick', 'K / Right click'), t('Aufladen und loslassen', 'Charge and release')],
    ['J · J · J → K', t('Nach drei Treffern abschließen', 'Finish after three hits')],
    ['L / Shift', t('Kurz vor dem Treffer parieren', 'Block just before impact')],
    [t('Leertaste', 'Space'), t('Rollen bei roter Warnung', 'Roll on a red warning')],
    [
      t('Nach Parade oder Rolle', 'After parry or close dodge'),
      t('Mit J oder K kontern', 'Counter with J or K'),
    ],
    ['I', t('Rundumschlag · 1 Wut', 'Spin attack · 1 rage')],
    ['U', t('Rally mit Gefährten · 3 Wut', 'Crew rally · 3 rage')],
    ['Esc', 'Pause'],
  ]
  return `<h2>${t('Steuerung', 'Controls')}</h2><div class="guide">${rows.map(([k, a]) => `<b>${k}</b><span>${a}</span>`).join('')}</div>
    ${btn('close', t('Zurück', 'Back'))}`
}
function render() {
  if (conflict) {
    ui.innerHTML = `<div class="modal"><section class="sheet paper"><h2>${t('Neuer Spielstand', 'Save changed')}</h2>
      <p>${t(
        'In einem anderen Tab hat sich dein Spielstand geändert. Lade ihn hier neu, um weiterzuspielen.',
        'Your progress changed in another tab. Reload here to continue.'
      )}</p>${btn('reload', t('Neu laden', 'Reload'))}</section></div>`
    return
  }
  document.documentElement.lang = de ? 'de' : 'en'
  ui.dataset.screen = screen
  const base = {
    home: title,
    map: board,
    hq: headquarters,
    battle: combat,
    result,
    won: victory,
    story,
    credits,
  }[screen]()
  ui.innerHTML =
    `<div ${overlay ? 'inert' : ''}>${base}</div>` +
    (overlay ? `<div class="modal"><div role="dialog" class="sheet paper">${dialog()}</div></div>` : '') +
    (volatile
      ? `<p class="warning">${t('Speichern nicht möglich. Spielstand nur für diese Sitzung.', 'Storage unavailable. Progress lasts until you close this tab.')}</p>`
      : '')
}
function go(next: typeof screen) {
  if (conflict) return
  overlay = null
  keys.clear()
  taps.clear()
  screen = next
  if (screen === 'map' || screen === 'home') battle = null
  if (screen === 'map' && !available(run, selected))
    selected = missions.findIndex((_, i) => available(run, i))
  if (screen === 'map' && selected < 0) screen = 'won'
  volume(off)
  soundtrack(screen === 'battle' ? 'music_swing_0' + (missions[selected].district + 1) : 'music_alley')
  render()
}
function modal(value: typeof overlay) {
  keys.clear()
  taps.clear()
  overlay = value
  volume(off, !!overlay && screen === 'battle')
  render()
}
function action(a: string) {
  if (conflict) {
    if (a === 'reload') location.reload()
    return
  }
  audioOn()
  if (a !== 'sound') sound('click')
  if (a === 'language') {
    de = !de
    write('cwu.language', de ? 'de' : 'en')
    render()
  }
  if (a === 'sound') {
    off = !off
    write('cwu.mute', off ? '1' : '0')
    volume(off)
    sound('select')
    render()
  }
  if (a === 'full') {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    void change.catch(() => {})
  }
  if (a === 'close') modal(overlay === 'help' && screen === 'battle' ? 'pause' : null)
  if (a === 'help') modal('help')
  if (a === 'pause' && !battle?.outcome) modal('pause')
  if (a === 'home') go('home')
  if (a === 'next') go(!battle ? 'map' : selected === 9 ? 'credits' : 'result')
  if (a === 'credits') go('credits')
  if (a === 'crown') go('won')
  if (a === 'hq') go('hq')
  if (a === 'map') go('map')
  if (a === 'continue') go(run.wins.includes(9) ? 'won' : 'map')
  if (a === 'new' && (saved || lastSave)) {
    modal('confirm')
    return
  }
  if (a === 'new' || a === 'reset') {
    run = fresh()
    selected = 0
    save()
    go('story')
  }
  const [type, id] = a.split('-')
  if (type === 'train' && Object.hasOwn(training, id) && train(run, id as Ally)) {
    save()
    sound('select')
    render()
  }
  if (type === 'job' && available(run, +id)) {
    selected = +id
    go('map')
  }
  if (type === 'place' && available(run, +id)) {
    selected = +id
    render()
  }
  if (type === 'ally' && Object.hasOwn(allies, id) && (id !== 'fox' || run.wins.includes(6))) {
    run.crew = id as Ally
    save()
    render()
  }
  if (type === 'buy' && Object.hasOwn(upgrades, id) && buy(run, id as Upgrade)) {
    save()
    sound('select')
    render()
  }
  if (a === 'fight' && available(run, selected)) {
    battle = new Fight(selected, run)
    carry = 0
    finish = 0
    paint(battle, de)
    go('battle')
  }
}
ui.addEventListener('click', (e) => {
  const button = (e.target as Element).closest('button')
  if (button?.dataset.action) action(button.dataset.action)
})
window.addEventListener('keydown', (e) => {
  if (conflict) return
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
  audioOn()
  if (e.code === 'Escape') {
    e.preventDefault()
    if (overlay) action('close')
    else if (screen === 'battle') action('pause')
    else if (screen === 'map') action('home')
    else if (screen === 'hq') action('map')
    else if (screen === 'story') action('next')
    else if (screen === 'credits') action('crown')
    return
  }
  if (screen === 'battle' && !overlay) {
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      return
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
    keys.add(e.code)
    taps.add(e.code)
  } else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
    ui.querySelector<HTMLButtonElement>(overlay ? '.modal button' : '.primary, .winbox button')?.click()
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
ui.addEventListener('contextmenu', (e) => e.preventDefault())
ui.addEventListener('pointerdown', (e) => {
  if (screen === 'battle' && !overlay && !(e.target as Element).closest('button')) {
    if (e.button === 0 || e.button === 2) {
      keys.add('Mouse' + e.button)
      taps.add('Mouse' + e.button)
    }
  }
})
window.addEventListener('pointerup', (e) => keys.delete('Mouse' + e.button))
window.addEventListener('blur', () => {
  keys.clear()
  taps.clear()
  if (!conflict && screen === 'battle' && !overlay && !battle?.outcome) modal('pause')
})
function controls() {
  const k = neutral()
  const down = (...codes: string[]) => codes.some((code) => keys.has(code) || taps.has(code))
  k.x = +down('KeyD', 'ArrowRight') - +down('KeyA', 'ArrowLeft')
  k.y = +down('KeyS', 'ArrowDown') - +down('KeyW', 'ArrowUp')
  k.light = down('KeyJ', 'Mouse0')
  k.heavy = down('KeyK', 'Mouse2')
  k.dodge = down('Space')
  k.guard = down('KeyL', 'ShiftLeft', 'ShiftRight')
  k.spin = down('KeyI')
  k.rally = down('KeyU')
  taps.clear()
  return k
}
let last = 0,
  carry = 0
function animate(now: number) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.1))
  last = now
  if (!conflict && screen === 'battle' && !overlay && battle) {
    carry += dt
    while (carry >= 1 / 60 - 1e-9) {
      battle.step(1 / 60, controls())
      carry -= 1 / 60
    }
    for (const s of battle.sounds.splice(0)) sound(s)
    paint(battle, de)
    if (battle.outcome) {
      if (!finish) {
        if (selected < coreCount) run.seconds += battle.elapsed
        if (battle.outcome === 'won') {
          complete(run, selected, battle.found)
          sound('victory')
        } else {
          if (selected < coreCount) run.falls++
          sound('defeat')
        }
        save()
        finish = now + 650
      }
      if (now >= finish) go(battle.outcome === 'won' ? 'story' : 'result')
    }
  }
  requestAnimationFrame(animate)
}
preload()
  .then(() => {
    go('home')
    requestAnimationFrame(animate)
  })
  .catch((e) => {
    console.error(e)
    ui.textContent = t('Grafik konnte nicht geladen werden.', 'Unable to load artwork.')
  })
