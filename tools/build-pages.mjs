import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { sourceTag, sourceUrl } from './build.mjs'

const output = 'artifacts/github-pages'
await rm(output, { recursive: true, force: true })

// Keep the public URLs and copy only the assets used outside the standalone game.
for (const file of [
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

const page = (await readFile('index.html', 'utf8'))
  .replaceAll('https://github.com/rupertgermann/cat-warfare-united/releases"', sourceUrl + '"')
  .replace('/blob/main/LICENSE.md', `/blob/${sourceTag}/LICENSE.md`)
if (page.split(sourceUrl).length !== 3) throw Error('Expected two source downloads on the homepage')
await writeFile(`${output}/index.html`, page)
await writeFile('artifacts/source-tag.txt', sourceTag)
