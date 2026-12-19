import { type Pair } from './campaign.ts'
import { art } from './media.ts'

const cast = {
  leader: ['Tatters', 'Tatters'],
  boss: ['Rattenkönig', 'Rat King'],
  kitten: ['Späher', 'Scout'],
  hedgehog: ['Igel', 'Hedgehog'],
  hound: ['Hund', 'Hound'],
  fox: ['Fuchs', 'Fox'],
  rat: ['Kalle', 'Knuckles'],
  rabbit: ['Rübe', 'Turnip'],
  pigeon: ['Frau Feder', 'Mrs Feather'],
} satisfies Record<string, Pair>
type Line = [speaker: keyof typeof cast, de: string, en: string]
interface Page {
  art: string
  title: Pair
  caption: Pair
  lines: [Line, Line]
}

export const opening: Page = {
  art: '05',
  title: ['Vier Pfoten Zoll', 'A four-paw toll'],
  caption: [
    'Jeden Morgen hängt ein Korb voller Brot unter dem Katzenschild. Heute hängt da ein Zettel.',
    'Every morning, a basket of bread hangs under the cat sign. Today there’s just a note.',
  ],
  lines: [
    [
      'boss',
      'Ab heute kostet die Brücke einen Laib pro Pfote. Auch rückwirkend!',
      'From now on, the bridge toll is one loaf per paw. Backdated!',
    ],
    [
      'leader',
      'Und wovon sollen wir leben? Komm, wir holen unser Frühstück zurück.',
      'What are we supposed to live on? Come on. Let’s get our breakfast back.',
    ],
  ],
}

// Each fork can be read in either order. The pantry, pier and tower also work after the ending.
export const chapters: Page[] = [
  {
    art: '05',
    title: ['Ein ziemlich leeres Versteck', 'A very empty hideout'],
    caption: [
      'Hinter der letzten Sperre steht Kalles Brotwagen. Nicht ein Krümel ist übrig.',
      'Knuckles’ bread cart is behind the last gate. There’s not a crumb left.',
    ],
    lines: [
      [
        'rat',
        'Ich bewache nur die Räder! Die Ladung ging auf zwei Wagen zum Hafen.',
        'I just guard the wheels! Two carts took the bread to the harbour.',
      ],
      [
        'kitten',
        'Eine Spur führt zu den Tonnen, die andere zum Schrottplatz. Wo fangen wir an?',
        'One track leads to Bin Row, the other to the scrapyard. Which one first?',
      ],
    ],
  },
  {
    art: '09',
    title: ['Königliche Post', 'Royal mail'],
    caption: [
      'Im falschen Boden einer Blechdose steckt ein Befehl mit Wachssiegel.',
      'A tin can has a false bottom. Inside is an order sealed with wax.',
    ],
    lines: [
      [
        'boss',
        'Jeden Laib in den Palast. Dem Brückenbäcker sagt ihr, wir hätten alles verteilt.',
        'Take every loaf to the palace. Tell the bridge baker we gave it all away.',
      ],
      [
        'leader',
        'Der Bäcker sollte das lesen. Heb den Zettel auf.',
        'The baker needs to read this. Keep that note safe.',
      ],
    ],
  },
  {
    art: '05',
    title: ['Die vierte Schraube', 'The fourth bolt'],
    caption: [
      'Auf dem Schrottplatz wartet ein ganzer Berg verbogener Brotkörbe.',
      'A mountain of crushed bread baskets fills the scrapyard.',
    ],
    lines: [
      [
        'hedgehog',
        'Drei Schrauben fehlen. Mit der vierten kann ich das Hafentor aufhebeln.',
        'Three bolts are missing. I can use the fourth to pry the harbour gate open.',
      ],
      [
        'leader',
        'Behalt den Rest. Wir bauen hier etwas, das länger hält als seine Krone.',
        'Keep the rest. We’ll build something here that outlasts his crown.',
      ],
    ],
  },
  {
    art: '08',
    title: ['Ein Sprung zu viel', 'One hop too far'],
    caption: [
      'Zwischen zwei Fischkisten landet Rübe. Die Karottenkette hängt am Nagel.',
      'Turnip lands between two fish crates. His carrot chain catches on a nail.',
    ],
    lines: [
      [
        'rabbit',
        'Wenn wir den Zoll nicht eintreiben, sperrt er den Markt. Was würdest du tun?',
        'If we don’t collect the toll, he’ll close the market. What would you do?',
      ],
      [
        'kitten',
        'Die Kette vom Nagel nehmen. Und dann vom Markttor. Ich helfe dir.',
        'Take that chain off the nail. Then the one off the market gate. I’ll help.',
      ],
    ],
  },
  {
    art: '09',
    title: ['Mehl in der Luft', 'Flour in the air'],
    caption: [
      'Der Staub im Fischgrätenhof riecht verdächtig nach einer Backstube.',
      'The dust in Fishbone Yard smells suspiciously like a bakery.',
    ],
    lines: [
      [
        'pigeon',
        'Ich fege hier seit Sonnenaufgang. Die Säcke am Kai sind alle aufgeschlitzt!',
        'I’ve swept since dawn. Every sack on the quay’s been slit open!',
      ],
      [
        'hound',
        'Gut für uns. Auch ein König kann eine Mehlspur nicht zurückpfeifen.',
        'Good for us. Even a king can’t order a trail of flour to turn back.',
      ],
    ],
  },
  {
    art: '06',
    title: ['Ein Handel mit der Krone', 'A deal with the crown'],
    caption: [
      'Am anderen Ufer steht der Bäcker mit einem steinharten Baguette. Der König flüstert ihm zu.',
      'On the far bank, the baker holds a rock-hard baguette. The king whispers to him.',
    ],
    lines: [
      [
        'boss',
        'Halte die Katze auf. Solange du die Brücke hältst, bekommt jedes Kind sein Brot.',
        'Stop the cat. As long as you hold the bridge, every kit gets bread.',
      ],
      [
        'fox',
        'Mein Wort steht. Wer über diese Brücke will, muss erst an mir vorbei.',
        'I gave my word. Anyone who wants to cross this bridge has to get past me.',
      ],
    ],
  },
  {
    art: '07',
    title: ['Schwarz auf Weiß', 'In black and white'],
    caption: [
      'Das Baguette bricht. Tatters zieht den versiegelten Befehl aus der Manteltasche.',
      'The baguette snaps. Tatters takes the sealed order from her coat.',
    ],
    lines: [
      [
        'leader',
        '„Jeden Laib in den Palast.“ Du hast für die Kleinen gebacken. Er hat alles behalten.',
        '“Every loaf to the palace.” You baked for the kits. He kept it all.',
      ],
      [
        'fox',
        'Dann schuldet er uns ein Frühstück. Gib mir die andere Hälfte. Ich kenne den Hintereingang.',
        'Then he owes us breakfast. Give me the other half. I know a back way in.',
      ],
    ],
  },
  {
    art: '07',
    title: ['Licht an!', 'Lights up!'],
    caption: [
      'Eine Laterne nach der anderen leuchtet auf. Im Fenster gegenüber blitzt eine Pfanne.',
      'One by one the lamps light up. Across the street, a pan flashes in a window.',
    ],
    lines: [
      [
        'kitten',
        'Das heißt „Weg frei“. Zwei Pfannen heißen „Gefahr“. Und drei …',
        'That means “all clear”. Two pans mean “danger”. And three …',
      ],
      [
        'fox',
        '… heißen, dass jemand endlich die Küche aufmacht.',
        '… mean someone’s finally opening the kitchen.',
      ],
    ],
  },
  {
    art: '06',
    title: ['Der letzte Befehl', 'The last order'],
    caption: [
      'Vor der Kaserne fällt ein Schild nach dem anderen zu Boden. Die Wache hört mit.',
      'One shield after another hits the cobbles. The guards are listening.',
    ],
    lines: [
      [
        'boss',
        'Wer jetzt noch Hunger hat, soll gefälligst seine Krone verkaufen!',
        'If anyone’s still hungry, they can sell their crown!',
      ],
      ['hound', 'Da hätten wir sogar eine im Auge.', 'As it happens, we’ve got one in mind.'],
    ],
  },
  {
    art: 'finale',
    title: ['Die Gassenkrone', 'The Alley Crown'],
    caption: [
      'Das Tor steht offen. Unter dem Katzenschild duftet es nach frischem Brot. Ein Korb reicht längst nicht mehr.',
      'The gate stands open. Fresh bread scents the alley. One basket under the cat sign is no longer enough.',
    ],
    lines: [
      [
        'kitten',
        'Und die Krone? Trägst du sie jetzt jeden Tag?',
        'What about the crown? Are you going to wear it every day?',
      ],
      [
        'leader',
        'Nur sonntags. Die übrige Woche stechen wir damit Kekse aus.',
        'Only on Sundays. The rest of the week it’s a biscuit cutter.',
      ],
    ],
  },
  {
    art: '08',
    title: ['Die eiserne Reserve', 'Emergency supplies'],
    caption: [
      'Im Vorratskeller kommt hinter dem letzten Sack ein winziger Tisch zum Vorschein.',
      'Behind the last sack in the pantry there’s a tiny table.',
    ],
    lines: [
      [
        'kitten',
        'Ein Gedeck für jeden von uns. Und eins zu viel.',
        'A place for each of us. And one too many.',
      ],
      [
        'hedgehog',
        'Das ist für den Heimweg. Steck die Brote ein.',
        'That one’s for the road. Pack the sandwiches.',
      ],
    ],
  },
  {
    art: '09',
    title: ['Ein Griff ins Wasser', 'A silver lining'],
    caption: [
      'Die Flut bringt eine kleine, merkwürdig schwere Schachtel ans Ufer.',
      'The tide washes up a small, strangely heavy box.',
    ],
    lines: [
      [
        'hound',
        'Ein Schirmgriff aus Silber. Drück mal die kleine Feder.',
        'A silver umbrella handle. Try pressing that little spring.',
      ],
      [
        'leader',
        'Autsch. Gut. Damit bin ich gleich viel schneller.',
        'Ouch. Good. That’ll make me much quicker.',
      ],
    ],
  },
  {
    art: '07',
    title: ['Alle auf einmal', 'All together now'],
    caption: [
      'Hoch oben im Glockenturm hängt ein ausgefranstes Seil.',
      'A frayed rope hangs high up in the bell tower.',
    ],
    lines: [
      [
        'fox',
        'Wenn ich dreimal ziehe, hört man das bis zum Hafen.',
        'Pull three times and they’ll hear us all the way to the harbour.',
      ],
      [
        'leader',
        'Einmal reicht. Die ganze Straße zieht mit.',
        'Once will do. The whole street’s pulling with you.',
      ],
    ],
  },
]

export function comic(page: Page, de: boolean) {
  const i = de ? 0 : 1
  const frames = page.lines
    .map(
      ([who, german, english], index) =>
        `<div class="speech ${index ? 'reverse' : ''}" style="background-image:url(${art(page.art === '06' ? 'backdrop-courtyard' : 'backdrop')})">
      <img alt="" src="${art('cast-' + who)}">
      <p><b>${cast[who][i]}</b>${de ? german : english}</p>
    </div>`
    )
    .join('')
  return `<div class="panels">
    <figure><img alt="" src="${art('panel-' + page.art)}"><figcaption>${page.caption[i]}</figcaption></figure>
    ${frames}
  </div>`
}
