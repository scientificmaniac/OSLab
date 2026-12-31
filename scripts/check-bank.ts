import { readFileSync, statSync } from 'node:fs'
import { maxBytes, parseBank } from '../src/course/import'
const file = process.argv[2]
try {
  if (!file) throw Error('请提供题库路径，例如 npm run bank:check -- public/example-bank.json')
  if (statSync(file).size > maxBytes) throw Error('文件不能超过 512 KiB')
  const pack = parseBank(readFileSync(file, 'utf8'))
  console.log(`校验通过 · ${pack.id} · ${pack.questions.length} 题`)
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
