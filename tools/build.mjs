import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const files = {}
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const mime = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
}
for (const name of (await readdir('art')).sort()) {
  if (name.startsWith('.')) continue
  const { name: key, ext } = path.parse(name)
  const type = mime[ext.slice(1)]
  if (!type || Object.hasOwn(files, key)) throw Error('Invalid asset: ' + name)
  files[key] = 'data:' + type + ';base64,' + (await readFile('art/' + name)).toString('base64')
}
const output = await build({
  entryPoints: ['src/main.ts'],
  define: { GAME_VERSION: JSON.stringify(version) },
  format: 'iife',
  bundle: true,
  write: false,
  target: 'es2022',
})
const css = await readFile('src/ui.css', 'utf8')
const notice = await readFile('LICENSE.md', 'utf8')
const licenseEn = await readFile('docs/licensing/LICENSE.en.md', 'utf8')
const licenseDe = await readFile('docs/licensing/LICENSE.de.md', 'utf8')
const fontLicense = await readFile('docs/licensing/Skranji-OFL-1.1.txt', 'utf8')
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cat Warfare United ${version}</title><link rel="icon" href="${files.marke}">
<style>@font-face{font-family:Ink;font-weight:700;src:url(${files.title})}
@font-face{font-family:Ink;font-weight:400;src:url(${files.body})}
${css}</style></head>
<body><main id="stage"><canvas width="1440" height="810" aria-label="Cat Warfare"></canvas>
<section id="ui"><p class="loading">CAT WARFARE</p></section></main>
<script type="text/plain" id="game-license-en">${licenseEn}</script>
<script type="text/plain" id="game-license-de">${licenseDe}</script>
<script type="text/plain" id="license-notice">${notice}</script>
<script type="text/plain" id="font-license">${fontLicense}</script>
<script>const media=${JSON.stringify(files)};\n${output.outputFiles[0].text.replaceAll('</script>', '<\\/script>')}</script>
</body></html>`
// Hash before inserting the link so a rebuild of the same game keeps the same URL.
export const sourceTag = 'web-' + createHash('sha256').update(html).digest('hex').slice(0, 24)
export const sourceUrl = `https://github.com/rupertgermann/cat-warfare-united/releases/download/${sourceTag}/Cat-Warfare-United.zip`
if (!html.includes('__GAME_SOURCE_ZIP__')) throw Error('Missing source link in the game')
await writeFile('Cat Warfare United.html', html.replace('__GAME_SOURCE_ZIP__', sourceUrl))
console.log(
  Object.keys(files).length,
  'assets bundled into Cat Warfare United.html',
  (Buffer.byteLength(html) / 1048576).toFixed(1),
  'MiB'
)
