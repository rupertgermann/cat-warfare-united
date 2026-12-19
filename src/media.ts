declare const media: Record<string, string>
const pictures = new Map<string, HTMLImageElement>()
export const img = (key: string) => {
  const sprite = pictures.get(key)
  if (!sprite) throw Error('Missing sprite: ' + key)
  return sprite
}
export const art = (key: string) => media[key]
export async function preload() {
  const tasks: Promise<unknown>[] = [document.fonts.load('700 36px Ink'), document.fonts.load('400 24px Ink')]
  for (const [key, url] of Object.entries(media)) {
    if (!url.startsWith('data:image/')) continue
    const pic = new Image()
    pic.src = url
    pictures.set(key, pic)
    tasks.push(pic.decode())
  }
  await Promise.all(tasks)
}

let music: HTMLAudioElement | undefined
let current = ''
let active = false
let muted = false
let paused = false
const pool = new Map<string, HTMLAudioElement[]>()
function play(a: HTMLAudioElement) {
  void a.play().catch(() => {
    /* Browsers require a user gesture for audio. */
  })
}
export function audioOn() {
  if (!active && !muted && music) play(music)
  active = true
}
export function soundtrack(track: string) {
  if (current === track) return
  music?.pause()
  current = track
  music = new Audio(media[track])
  music.loop = true
  music.volume = 0.29
  if (active && !muted && !paused) play(music)
}
export function volume(off: boolean, halt = false) {
  muted = off
  paused = halt
  if (muted || paused) {
    music?.pause()
    for (const variants of pool.values()) for (const a of variants) a.pause()
  } else if (active && music) play(music)
}
export function sound(key: string) {
  if (muted || paused || !active) return
  const variants = pool.get(key) ?? []
  let a = variants.find((v) => v.paused)
  if (!a) {
    if (variants.length >= 3) return
    a = new Audio(media[key])
    variants.push(a)
    pool.set(key, variants)
  }
  a.volume = key === 'click' ? 0.28 : 0.62
  a.currentTime = 0
  play(a)
}
