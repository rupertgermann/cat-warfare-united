export type Pair = [de: string, en: string]
export type Rival = 'rat' | 'guard' | 'crow' | 'fox' | 'king' | 'rabbit' | 'pigeon'
export type Ally = 'hedgehog' | 'hound' | 'fox'
export type Upgrade = 'heart' | 'power' | 'rage'

interface Mission {
  title: Pair
  district: 0 | 1 | 2
  requires: number[]
  foes: Rival[]
  at: [number, number]
  hint: Pair
  limit?: number
}

// Barricades and rival groups follow the playable Streetfight build, with three forks.
export const missions: Mission[] = [
  {
    title: ['Katzenschild-Gasse', 'Cat Sign Alley'],
    district: 0,
    requires: [],
    foes: ['rat', 'rat', 'rat'],
    at: [13, 77],
    hint: [
      'Geh mit WASD ran und schlag mit J zu. Drücke L kurz vor dem Treffer, dann J zum Kontern.',
      'Move in with WASD and strike with J. Press L just before a hit, then J to counter.',
    ],
  },
  {
    title: ['Hinter den Tonnen', 'Bin Row'],
    district: 0,
    requires: [0],
    foes: ['rat', 'rat', 'crow'],
    at: [33, 86],
    hint: [
      'Die Krähe wirft Dosen. Schlag sie mit dem Schirm zurück!',
      'The crow throws cans. Bat them back with your umbrella!',
    ],
  },
  {
    title: ['Schrottplatz', 'Scrapyard'],
    district: 0,
    requires: [0],
    foes: ['rat', 'rat', 'rat', 'guard'],
    at: [28, 59],
    hint: [
      'Geh mit gedrücktem K auf den Waschbären zu. Bei „LOS!“ loslassen und nachsetzen, solange sein Schild Risse hat.',
      'Hold K as you approach the raccoon. Release on “NOW!” and press the attack while his shield is cracked.',
    ],
  },
  {
    title: ['Fischmarkt', 'Fish Market'],
    district: 1,
    requires: [1, 2],
    foes: ['rat', 'crow', 'crow'],
    at: [49, 69],
    hint: [
      'Schlag die Dosen der Krähen zurück. Springt ein Hase, verlasse den roten Landekreis.',
      'Bat the cans back at the crows. When a rabbit jumps, leave the red landing circle.',
    ],
  },
  {
    title: ['Fischgrätenhof', 'Fishbone Yard'],
    district: 1,
    requires: [1, 2],
    foes: ['guard', 'rat', 'rat', 'crow'],
    at: [15, 35],
    hint: [
      'Die Tauben wirbeln Staub auf. Verlasse den Kreis oder rolle durch die Wolke.',
      'The pigeons kick up dust. Leave the circle or roll through the cloud.',
    ],
  },
  {
    title: ['Alter Kai', 'Old Quay'],
    district: 1,
    requires: [3, 4],
    foes: ['guard', 'guard', 'crow'],
    at: [42, 40],
    hint: [
      'Zwei Schilde. Der Igel trifft über die Deckung hinweg.',
      'Two shields. The hedgehog can strike over them.',
    ],
  },
  {
    title: ['Fuchsbrücke', 'Fox Bridge'],
    district: 1,
    requires: [5],
    foes: ['fox'],
    at: [61, 53],
    hint: [
      'Pariere die Hiebe des Fuchses. Sein Baguette fliegt zurück! Rolle zur Seite und greif an, wenn er es fängt.',
      'Parry the fox’s swings. His baguette flies back! Roll to the side and strike when he catches it.',
    ],
  },
  {
    title: ['Laternengasse', 'Lantern Lane'],
    district: 2,
    requires: [6],
    foes: ['rat', 'rat', 'crow', 'guard'],
    at: [53, 20],
    hint: [
      'Der Fuchs kennt den Weg zum Hof. Seine schnellen Hiebe unterbrechen Angriffe.',
      'The fox knows the way in. His quick jabs interrupt attacks.',
    ],
  },
  {
    title: ['Kronenwache', 'Crown Guard'],
    district: 2,
    requires: [6],
    foes: ['guard', 'guard', 'crow', 'crow'],
    at: [79, 37],
    hint: [
      'Spare drei Wutmarken für den gemeinsamen Angriff mit U.',
      'Save three rage marks and press U to rally your crew.',
    ],
  },
  {
    title: ['Hof des Rattenkönigs', 'Rat King’s Court'],
    district: 2,
    requires: [7, 8],
    foes: ['king'],
    at: [84, 12],
    hint: [
      'Der König ruft Verstärkung. Rolle durch die Stoßwelle. In der letzten Phase stampft er zweimal!',
      'The king calls for backup. Roll through the shockwave. In the last phase, he stomps twice!',
    ],
  },
  {
    title: ['Vorratskeller', 'The pantry'],
    district: 0,
    requires: [1, 2],
    foes: ['rat', 'rat', 'rat', 'rat'],
    at: [10, 53],
    hint: [
      'Hol die gestohlenen Vorräte zurück. In den Keller kommen die Ratten in Rudeln.',
      'Recover the stolen food. The rats in the cellar hunt in packs.',
    ],
  },
  {
    title: ['Schmugglersteg', 'Smugglers’ pier'],
    district: 1,
    requires: [5],
    foes: ['crow', 'guard', 'rat'],
    at: [32, 18],
    limit: 115,
    hint: [
      'Schlage die Schmuggler vor der Flut. Du hast 115 Sekunden. Lass im Zweifel die Vorräte liegen.',
      'Beat the smugglers before high tide. You have 115 seconds. Skip supplies if you have to.',
    ],
  },
  {
    title: ['Glockenturm', 'Bell tower'],
    district: 2,
    requires: [7, 8],
    foes: ['guard', 'rat'],
    at: [77, 63],
    hint: [
      'Drei Anführer halten den Turm. Besiege sie und läute zum Aufstand!',
      'Three captains hold the tower. Defeat them and ring the bells of revolt!',
    ],
  },
]
// The first ten ids are the original campaign. Optional jobs never gate the crown.
export const coreCount = 10
export const progress = (s: Campaign) => s.wins.filter((id) => id < coreCount).length
export const hqLevel = (s: Campaign) => [0, 5, 6, 9].filter((id) => s.wins.includes(id)).length
export const forks = [
  [1, 2],
  [3, 4],
  [7, 8],
]
export const firstWin = (s: Campaign, district: number) => s.wins.find((id) => forks[district].includes(id))
export const benefits: Record<number, Pair> = {
  1: ['Zurückgeschlagene Dosen treffen doppelt so hart.', 'Deflected cans deal double damage.'],
  2: ['Schildbrüche halten eine Sekunde länger.', 'Shields stay broken one second longer.'],
  3: ['Ein Fisch heilt ein zusätzliches Herz.', 'Each fish heals one extra heart.'],
  4: ['Nach einer Rolle bist du schneller wieder bereit.', 'Recover faster after a roll.'],
  7: ['Jeder neue Abschnitt gibt eine Wutmarke.', 'Gain one rage mark at every stop.'],
  8: ['Der König ruft nur einen Helfer pro Welle.', 'The king only calls one helper per wave.'],
  10: [
    'Brotzeit rettet dich einmal je Straße mit zwei Herzen.',
    'A snack revives you once per street with two hearts.',
  ],
  11: [
    'Der Silbergriff verkürzt die Ladezeit um ein Viertel.',
    'The silver grip cuts charge time by a quarter.',
  ],
  12: [
    'Dank Sturmglocke richtet Rally 3 Punkte mehr Schaden an.',
    'The alarm bell adds three damage to a rally.',
  ],
}
export const training: Record<Ally, Pair> = {
  hedgehog: [
    'Der Flegel knackt Schilde und trifft doppelt so hart.',
    'The flail breaks shields and hits twice as hard.',
  ],
  hound: ['Fängt alle 2,5 Sekunden einen Treffer ab.', 'Blocks one hit every 2.5 seconds.'],
  fox: ['Seine Hiebe treffen mehrere Gegner zugleich.', 'Jabs every nearby rival with one swing.'],
}
export const trainingCost = 3
export const allies: Record<Ally, { name: Pair; effect: Pair }> = {
  hedgehog: {
    name: ['Igel', 'Hedgehog'],
    effect: ['Knackt Schilde mit dem Flegel.', 'Smashes through shields.'],
  },
  hound: {
    name: ['Hund', 'Hound'],
    effect: ['Fängt alle 4 Sekunden einen Treffer ab.', 'Blocks one hit every 4 seconds.'],
  },
  fox: {
    name: ['Fuchs', 'Fox'],
    effect: ['Unterbricht Gegner mit schnellen Hieben.', 'Interrupts enemies with quick jabs.'],
  },
}
export const upgrades: Record<Upgrade, { label: Pair; cost: number }> = {
  heart: { label: ['+1 Herz', '+1 heart'], cost: 2 },
  power: { label: ['+1 Schaden mit K', '+1 heavy damage'], cost: 3 },
  rage: { label: ['+40 % Wut', '+40% rage'], cost: 2 },
}
export const levels = {
  easy: {
    name: ['Leicht', 'Easy'],
    description: ['Zwei zusätzliche Herzen und längere Warnungen.', 'Two extra hearts and longer warnings.'],
  },
  normal: {
    name: ['Normal', 'Normal'],
    description: [
      'Fünf Herzen. Konter und Rollen zahlen sich aus.',
      'Five hearts. Counters and rolls pay off.',
    ],
  },
  hard: {
    name: ['Schwer', 'Hard'],
    description: ['Kürzere Warnungen und härtere Treffer.', 'Shorter warnings and harder hits.'],
  },
} satisfies Record<string, { name: Pair; description: Pair }>
export type Difficulty = keyof typeof levels
type Records = Record<Difficulty, Partial<Record<number, number>>>

export interface Campaign {
  difficulty: Difficulty
  best: Records
  wins: number[]
  finds: number[]
  trained: Ally[]
  crew: Ally
  perks: Upgrade[]
  falls: number
  seconds: number
}
export function fresh(
  difficulty: Difficulty = 'normal',
  best: Records = { easy: {}, normal: {}, hard: {} }
): Campaign {
  return {
    difficulty,
    best,
    wins: [],
    finds: [],
    trained: [],
    crew: 'hedgehog',
    perks: [],
    falls: 0,
    seconds: 0,
  }
}
export const available = (s: Campaign, i: number) =>
  !!missions[i] && !s.wins.includes(i) && missions[i].requires.every((id) => s.wins.includes(id))
export const playable = (s: Campaign, id: number) => s.wins.includes(id) || available(s, id)
export const reward = (i: number) => (i === 6 || i === 9 ? 3 : 1)
export const scrap = (s: Campaign) =>
  s.wins.reduce((sum, id) => sum + reward(id), s.finds.length) -
  trainingCost * s.trained.length -
  s.perks.reduce((cost, type) => cost + upgrades[type].cost, 0)
export const tier = (s: Campaign, type: Upgrade) => s.perks.filter((p) => p === type).length

export function buy(s: Campaign, type: Upgrade) {
  if (tier(s, type) >= 2 || scrap(s) < upgrades[type].cost) return false
  s.perks.push(type)
  return true
}
export function train(s: Campaign, kind: Ally) {
  if (s.trained.includes(kind) || scrap(s) < trainingCost || (kind === 'fox' && !s.wins.includes(6)))
    return false
  s.trained.push(kind)
  return true
}
export function complete(s: Campaign, id: number, found = false) {
  if (!available(s, id)) return false
  s.wins.push(id)
  if (found) s.finds.push(id)
  if (id === 6) s.crew = 'fox'
  return true
}

// Replays compete with the best for this difficulty. They never change route,
// party, campaign clock or rewards, even if a different cache was opened.
export function finishMission(s: Campaign, id: number, won: boolean, found: boolean, seconds: number) {
  if (!playable(s, id)) throw Error('Locked mission')
  const replay = s.wins.includes(id)
  const best = s.best[s.difficulty]
  const previous = best[id]
  const improved = won && (previous === undefined || seconds < previous)
  if (!replay && id < coreCount) {
    s.seconds += seconds
    if (!won) s.falls++
  }
  if (won && !replay) complete(s, id, found)
  if (improved) best[id] = seconds
  return { replay, improved, previous }
}

export function restore(raw: string | null): Campaign | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw)
    if (
      !Array.isArray(data.wins) ||
      !Array.isArray(data.perks) ||
      !Number.isSafeInteger(data.falls) ||
      data.falls < 0 ||
      !Number.isFinite(data.seconds) ||
      data.seconds < 0 ||
      !Object.hasOwn(allies, data.crew) ||
      typeof data.crew !== 'string'
    )
      return null
    const s = fresh()
    if (data.difficulty !== undefined) {
      if (typeof data.difficulty !== 'string' || !Object.hasOwn(levels, data.difficulty)) return null
      s.difficulty = data.difficulty
    }
    if (data.best !== undefined) {
      if (!data.best || typeof data.best !== 'object' || Array.isArray(data.best)) return null
      for (const [key, record] of Object.entries(data.best)) {
        if (!Object.hasOwn(levels, key) || !record || typeof record !== 'object' || Array.isArray(record))
          return null
        for (const [id, value] of Object.entries(record)) {
          if (
            !missions[+id] ||
            String(+id) !== id ||
            typeof value !== 'number' ||
            !Number.isFinite(value) ||
            value <= 0
          )
            return null
          s.best[key as Difficulty][+id] = value
        }
      }
    }
    for (const id of data.wins) if (!Number.isInteger(id) || !complete(s, id)) return null
    // Older versions have no hidden scrap.
    if (data.finds !== undefined) {
      if (!Array.isArray(data.finds)) return null
      for (const id of data.finds) {
        if (!s.wins.includes(id) || s.finds.includes(id)) return null
        s.finds.push(id)
      }
    }
    for (const type of data.perks) {
      if (typeof type !== 'string' || !Object.hasOwn(upgrades, type) || !buy(s, type as Upgrade)) return null
    }
    if (data.trained !== undefined) {
      if (!Array.isArray(data.trained)) return null
      for (const kind of data.trained) {
        if (typeof kind !== 'string' || !Object.hasOwn(allies, kind) || !train(s, kind as Ally)) return null
      }
    }
    if (data.crew === 'fox' && !s.wins.includes(6)) return null
    return { ...s, crew: data.crew, falls: data.falls, seconds: data.seconds }
  } catch {
    return null
  }
}
