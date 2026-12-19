import { missions, type Pair, type Rival } from './campaign.ts'

// Each stop locks one screen. A second wave arrives on the same cobbles,
// while the next stop is reached on foot, past the breakable supplies.
export interface Stop {
  name: Pair
  waves: Rival[][]
  captain?: Pair
}
export const span = 2160
const stop = (de: string, en: string, ...waves: Rival[][]): Stop => ({ name: [de, en], waves })
const captain = (de: string, en: string, ...foes: Rival[]): Stop => ({
  ...stop(de, en, foes),
  captain: [de, en],
})
const r = 'rat',
  c = 'crow',
  g = 'guard'

export const streets: Stop[][] = [
  [
    stop('Unter dem Katzenschild', 'Under the Cat Sign', missions[0].foes),
    stop('Die Backstube', 'The bakehouse', [r, r], [r, r, r]),
    captain('Knöchel-Kalle', 'Knuckles', r, r),
  ],
  [
    stop('Müllkippe', 'The dump', missions[1].foes),
    stop('Am Ofenrohr', 'The stovepipe', [c, r], [r, c, r]),
    stop('Hintertür', 'Back door', [r, r, r], [c, c]),
    captain('Madame Blech', 'Tin Lizzie', c, r, r),
  ],
  [
    stop('Der Schrottkran', 'Scrap crane', missions[2].foes),
    stop('Am Magneten', 'The magnet', [g, r], [r, r, g]),
    stop('Kesselflicker', 'Tinkers', [r, r, r], [g, g]),
    captain('Eisenfaust', 'Iron Fist', g, r),
  ],
  [
    stop('Heringe', 'Herring stalls', missions[3].foes),
    stop('Leere Netze', 'Empty nets', ['rabbit', r], [c, c, r]),
    stop('Die Auktion', 'The auction', [g, c], [c, 'rabbit', g]),
    stop('Auf dem Steg', 'Boardwalk', [c, c, r, r], [g, 'rabbit', r]),
    captain('Rübe', 'Turnip', 'rabbit', c, r),
  ],
  [
    stop('Reusen', 'Fish traps', missions[4].foes),
    stop('Durch den Hof', 'The yard', ['pigeon', r], [c, r, r]),
    stop('Am Kühlhaus', 'Cold storage', [g, g], [r, 'pigeon', r, g]),
    stop('Salzspeicher', 'Salt store', [r, r, r, r], [g, c, 'pigeon']),
    captain('Frau Feder', 'Mrs Feather', 'pigeon', g, r),
  ],
  [
    stop('Die Mole', 'The pier', missions[5].foes),
    stop('Frachtkisten', 'Cargo bay', [c, g, r], [c, c, r, r]),
    stop('Die Schleuse', 'The lock', [g, g], ['rabbit', 'pigeon', g, c]),
    stop('Im Trockendock', 'Dry dock', [r, g, r], [g, g, r]),
    stop('Das Zollhaus', 'Customs', [g, 'rabbit', c], [r, g, r, c]),
    captain('Kapitän Rost', 'Captain Rust', g, g, c),
  ],
  [
    stop('Duell am Geländer', 'Duel by the rail', ['fox']),
    stop('Über den Fluss', 'Across the river', ['fox']),
    stop('Die letzte Planke', 'The last plank', missions[6].foes),
  ],
  [
    stop('Lichtermeer', 'Sea of lights', missions[7].foes),
    stop('Die Ölmühle', 'Oil mill', [r, r, 'pigeon'], [g, g, c]),
    stop('Dunkle Ecke', 'Dark corner', [g, c, r, 'rabbit'], [r, r, r, r]),
    stop('Lampenlager', 'Lamp store', [c, c, 'pigeon'], [c, g, 'rabbit', r]),
    stop('Wachwechsel', 'Changing the guard', [g, g, r], [r, r, g, g]),
    captain('Die Nachtwache', 'Night Watch', c, g, r, c),
  ],
  [
    stop('Nordtor', 'North gate', missions[8].foes),
    stop('Die Waffenkammer', 'The armoury', [g, r, g], [c, c, r, r]),
    stop('Drillplatz', 'Parade ground', ['rabbit', r, r, g], [g, g, g]),
    stop('Alarmglocken', 'Alarm bells', [c, g, 'pigeon'], [g, 'rabbit', g, r]),
    stop('Die Kaserne', 'Barracks', [g, r, g, r], [r, c, c, g]),
    captain('Hauptmann Eisenbart', 'Captain Ironbeard', g, c, g, r),
  ],
  [
    stop('Das Fallgitter', 'Portcullis', [g, g, r], [c, c, r, g]),
    stop('Schatzkammer', 'Treasury', [r, 'rabbit', 'rabbit', r], [g, g, 'pigeon', c]),
    captain('Der Kerkermeister', 'The jailer', r, g, r),
    stop('Auf der Zinne', 'Battlements', [c, 'pigeon', g], [r, g, g, 'rabbit']),
    stop('Vor dem Thron', 'At the throne', [g, g, g], [c, r, r, g]),
    stop('Die Krone', 'The crown', missions[9].foes),
  ],
  [
    stop('Die Speisekammer', 'The larder', missions[10].foes, [r, r, r]),
    stop('Die Räucherei', 'Smokehouse', [r, r, c], [r, r, r, r]),
    captain('Der Vorkoster', 'The taster', r, r, r),
  ],
  [
    stop('Ebbe', 'Low tide', missions[11].foes),
    stop('Hinter dem Zoll', 'Past customs', [g, c, r], [r, c, 'pigeon']),
    stop('Letzte Fähre', 'Last ferry', [g, r, r]),
    captain('Schwarze Flut', 'Black Tide', c, g),
  ],
  [
    captain('Der Türsteher', 'The doorman', ...missions[12].foes),
    captain('Die Glöcknerin', 'The bell ringer', 'pigeon', r, c),
    captain('Meister Mitternacht', 'Master Midnight', 'rabbit', g, c),
  ],
]

export function roster(id: number) {
  return [...new Set(streets[id].flatMap((stop) => stop.waves.flat()))]
}

export interface Prop {
  x: number
  y: number
  kind: 'kiste' | 'fass' | 'sperre-a' | 'sperre-b'
  loot: 'scrap' | 'heart' | 'rage' | null
  hp: number
}

export function supplies(id: number, index: number): Prop[] {
  const start = index * span
  const flip = (id + index) % 2 === 1
  const treasure = id % (streets[id].length - 1) === index
  return [
    {
      x: start + 1430,
      y: flip ? 664 : 468,
      kind: flip ? 'fass' : 'kiste',
      loot: treasure ? 'scrap' : 'rage',
      hp: 1,
    },
    { x: start + 1650, y: flip ? 472 : 671, kind: flip ? 'kiste' : 'fass', loot: 'heart', hp: 1 },
    { x: start + 1970, y: 566, kind: flip ? 'sperre-b' : 'sperre-a', loot: null, hp: 3 },
  ]
}
