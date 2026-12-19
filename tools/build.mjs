import { build } from 'esbuild'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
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
const license = await readFile('FONT-LICENSE.txt', 'utf8')
const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cat Warfare United ${version}</title><link rel="icon" href="${files.marke}">
<style>@font-face{font-family:Ink;font-weight:700;src:url(${files.title})}
@font-face{font-family:Ink;font-weight:400;src:url(${files.body})}
${css}</style></head>
<body><main id="stage"><canvas width="1440" height="810" aria-label="Cat Warfare"></canvas>
<section id="ui"><p class="loading">CAT WARFARE</p></section></main>
<script type="text/plain" id="font-license">${license}</script>
<script>const media=${JSON.stringify(files)};\n${output.outputFiles[0].text.replaceAll('</script>', '<\\/script>')}</script>
</body></html>`
await writeFile('Cat Warfare United.html', html)
console.log(
  Object.keys(files).length,
  'assets bundled into Cat Warfare United.html',
  (Buffer.byteLength(html) / 1048576).toFixed(1),
  'MiB'
)

if (process.argv.includes('--pages')) {
  const dir = 'artifacts/pages'
  const publish = [
    'index.html', 'Cat Warfare United.html', 'FONT-LICENSE.txt',
    'pages/style.css', 'pages/site.js', 'pages/trailer.mp4',
    'pages/alley.webp', 'pages/map.webp', 'pages/pier.webp',
    'art/title.woff2', 'art/paper.jpg', 'art/marke.webp', 'art/panel-finale.webp',
    'art/strich.webp', 'art/strich-hell.webp', 'art/cast-hedgehog.webp',
  ]
  await mkdir(dir, { recursive: true })
  const allowed = new Set(['art', 'pages', '.nojekyll', ...publish])
  for (const item of await readdir(dir, { recursive: true, withFileTypes: true })) {
    const file = path.relative(dir, path.join(item.parentPath, item.name)).split(path.sep).join('/')
    if (item.isSymbolicLink() || !allowed.has(file)) throw Error('Unexpected file in Pages output: ' + file)
  }
  await mkdir(path.join(dir, 'art'), { recursive: true })
  await mkdir(path.join(dir, 'pages'), { recursive: true })
  for (const file of publish) await copyFile(file, path.join(dir, file))
  await writeFile(path.join(dir, '.nojekyll'), '')
  console.log('GitHub Pages:', dir + '/index.html')
}
