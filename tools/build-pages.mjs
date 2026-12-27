import { cp, rm } from 'node:fs/promises'

const output = 'artifacts/github-pages'
await rm(output, { recursive: true, force: true })

// Keep the public URLs and copy only the assets used outside the standalone game.
for (const file of [
  'index.html',
  'Cat Warfare United.html',
  'pages/site.js',
  'pages/style.css',
  'pages/trailer.mp4',
  'art/cast-hedgehog.webp',
  'art/marke.webp',
  'art/panel-finale.webp',
  'art/paper.jpg',
  'art/strich-hell.webp',
  'art/strich.webp',
  'art/title.woff2',
  'docs/licensing/Skranji-OFL-1.1.txt',
  'docs/social-preview.jpg',
  'docs/screenshots/alley-de.webp',
  'docs/screenshots/alley-en.webp',
  'docs/screenshots/district-de.webp',
  'docs/screenshots/district-en.webp',
  'docs/screenshots/pier-de.webp',
  'docs/screenshots/pier-en.webp',
]) {
  await cp(file, `${output}/${file}`)
}
