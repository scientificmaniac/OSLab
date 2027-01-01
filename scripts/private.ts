// 私有题库只在公开构建完成后注入单独的文件，永远不写回 dist 或 public。
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { parseBank, imported } from '../src/course/import'

const path = process.argv[2]
if (!path) throw Error('请提供有权使用的题库 JSON 路径')
const pack = parseBank(readFileSync(path, 'utf8'))
const files: Record<string, string> = {}
for (const q of imported(pack)) {
  for (const url of q.images ?? []) {
    const name = new URL(url).pathname.split('/').pop()!
    if (!/^[a-zA-Z0-9_-]+\.png$/i.test(name) || !existsSync('private/figures/' + name)) {
      console.warn('未找到本地 PNG，保留题图链接', q.id)
      continue
    }
    files[url] = 'data:image/png;base64,' + readFileSync('private/figures/' + name).toString('base64')
  }
}
const safe = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c')
const payload = `window.oslabTextbook=${safe(JSON.stringify(pack))}; Object.assign(window.oslabFiles,${safe(files)});`
const html = readFileSync('dist/OSLab.html', 'utf8')
const marker = /window\.oslabFiles=\{[^\n]*?\};\n/
if (!marker.test(html)) throw Error('离线模板不匹配')
mkdirSync('private', { recursive: true })
writeFileSync(
  'private/OSLab.html',
  html.replace(marker, (match) => match + payload + '\n'),
)
console.log(
  '个人离线版 private/OSLab.html ·',
  pack.questions.length,
  '题 ·',
  Object.keys(files).length,
  '张题图，请勿公开传播',
)
