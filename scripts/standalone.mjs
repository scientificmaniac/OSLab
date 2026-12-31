// Distribute the exact tested build as a double-clickable file as well as a static site.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync('dist/' + path, 'utf8')
const data = (path, mime) => 'data:' + mime + ';base64,' + readFileSync('dist/' + path).toString('base64')
const files = {}
for (const name of readdirSync('dist/art')) {
  if (name.endsWith('.png')) files['art/' + name] = data('art/' + name, 'image/png')
}
for (const json of ['example-bank.json', 'oslab-bank.schema.json'])
  files[json] = data(json, 'application/json')
const output = read('index.html')
  .replace('./art/logo.png', files['art/logo.png'])
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, name) => {
    const css = read(name).replaceAll('../art/valley.png', files['art/valley.png'])
    return '<style>' + css + '</style>'
  })
  .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/, (_, name) => {
    const code = read(name).replace(/<\/script/gi, '<\\/script')
    return '<script type="module">window.oslabFiles=' + JSON.stringify(files) + ';\n' + code + '\n</script>'
  })
if (
  !output.includes('window.oslabFiles=') ||
  !output.includes('<style>') ||
  output.includes('../art/valley.png')
)
  throw Error('请检查 Vite 构建资源路径')
writeFileSync('dist/OSLab.html', output)
console.log('离线版 dist/OSLab.html · ' + Math.round(Buffer.byteLength(output) / 1024) + ' KiB')
