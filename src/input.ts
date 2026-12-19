// The standard mapping uses positions, independently of the pad's button glyphs.
const buttons = [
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
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
]
export function padKeys() {
  let pad: Gamepad | null | undefined
  try {
    pad = Array.from(navigator.getGamepads?.() ?? []).find((p) => p?.connected && p.mapping === 'standard')
  } catch {
    // Some browsers restrict the Gamepad API on local files.
    return null
  }
  if (!pad) return null
  const held = new Set<string>()
  buttons.forEach((key, i) => {
    if (key && pad.buttons[i]?.pressed) held.add(key)
  })
  const [x, y] = pad.axes
  if (Math.abs(x) > 0.4) held.add(x < 0 ? 'KeyA' : 'KeyD')
  if (Math.abs(y) > 0.4) held.add(y < 0 ? 'KeyW' : 'KeyS')
  return held
}

const labels: Record<string, string> = {
  J: 'A',
  K: 'X',
  L: 'LB',
  I: 'Y',
  U: 'RB',
  Leertaste: 'B',
  Space: 'B',
  WASD: 'Stick',
}
export const padLabel = (s: string) => s.replace(/\b([JKLIU]|Leertaste|Space|WASD)\b/g, (key) => labels[key])

export function menuTarget(ui: HTMLElement, step = 0) {
  const root = ui.querySelector('.modal') ?? ui
  const choices = [...root.querySelectorAll<HTMLElement>('button:enabled,input:enabled')]
  const def =
    root.querySelector<HTMLElement>('.primary,[data-action="level-normal"],.winbox button') ?? choices[0]
  const current = choices.find((el) => el === document.activeElement) ?? def
  return choices[(choices.indexOf(current) + step + choices.length) % choices.length]
}
