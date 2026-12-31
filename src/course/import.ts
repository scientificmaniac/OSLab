import { z } from 'zod'
import { topics } from './topics'
import type { Question } from './questions'
const line = (max = 1000) => z.string().trim().min(1).max(max)
const key = line(50).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)
const common = {
  id: key,
  topic: z.enum(topics.map((t) => t.id)),
  difficulty: z.enum(['basic', 'advanced']),
  stem: line(),
  explanation: line(1600),
}
const opts = z.array(line(300)).min(2).max(8)
const index = z.number().int().min(0).max(7)
const item = z.discriminatedUnion('type', [
  z.strictObject({ ...common, type: z.literal('single'), options: opts, answer: z.array(index).length(1) }),
  z.strictObject({
    ...common,
    type: z.literal('multiple'),
    options: opts,
    answer: z.array(index).min(2).max(8),
  }),
  z.strictObject({ ...common, type: z.literal('boolean'), answer: z.boolean() }),
  z.strictObject({
    ...common,
    type: z.literal('number'),
    answer: z.number().min(-1e12).max(1e12),
    tolerance: z.number().nonnegative().max(1e6).optional(),
    unit: line(20).optional(),
  }),
])
export const packSchema = z.strictObject({
  format: z.literal('oslab-bank'),
  version: z.literal(1),
  id: key,
  name: line(80),
  source: line(240),
  rights: line(240),
  questions: z.array(item).min(1).max(300),
})
export type Pack = z.infer<typeof packSchema>
export const maxBytes = 512 * 1024
export function parseBank(text: string): Pack {
  if (new TextEncoder().encode(text).length > maxBytes) throw Error('文件不能超过 512 KiB')
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('JSON 解析失败，请检查引号、逗号和编码。')
  }
  const result = packSchema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    const [head, n, prop] = issue.path
    const where =
      head === 'questions' && typeof n === 'number'
        ? `第 ${n + 1} 题的 ${String(prop ?? '题目结构')}`
        : String(head ?? '文件结构')
    throw Error(
      `${where} 不符合格式，请对照模板。${z.prettifyError(new z.ZodError([issue])).slice(0, 180)}`,
    )
  }
  const ids = new Set<string>()
  result.data.questions.forEach((q, i) => {
    const at = `第 ${i + 1} 题`
    if (ids.has(q.id)) throw Error(at + '的题号重复')
    ids.add(q.id)
    if (q.type === 'single' || q.type === 'multiple') {
      if (new Set(q.options).size !== q.options.length) throw Error(at + '的选项不能重复')
      if (new Set(q.answer).size !== q.answer.length || q.answer.some((n) => n >= q.options.length))
        throw Error(at + '的答案索引重复或越界，索引从 0 开始')
    }
  })
  return result.data
}
export function imported(pack: Pack): Question[] {
  return pack.questions.map((q) => ({ ...q, id: `pack:${pack.id}:${q.id}` }))
}
