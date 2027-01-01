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
const fill = {
  type: z.literal('fill'),
  answer: z.array(line(300)).min(1).max(30),
  blankCount: z.number().int().min(1).max(30),
}
const item = z.discriminatedUnion('type', [
  z.strictObject({ ...common, ...fill }),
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
const header = {
  version: z.literal(1),
  id: key,
  name: line(80),
  source: line(240),
  rights: line(240),
}
export const packSchema = z.strictObject({
  format: z.literal('oslab-bank'),
  ...header,
  questions: z.array(item).min(1).max(300),
})
// 保留章级归属，不能把一章的成绩记入某个虚构的小节。
const chapter = z.number().int().min(1).max(999)
const sourceId = z.number().int().positive()
const book = {
  ...common,
  topic: z.null(),
  chapterNumber: chapter,
  chapterName: line(120),
  chapterId: sourceId,
  sourceId,
  sourceDifficulty: z.union([z.literal(1), z.literal(2)]),
  explanation: z.string().trim().max(1600),
  images: z
    .array(z.url({ protocol: /^https$/ }).max(1000))
    .max(8)
    .optional(),
}
const textbookItem = z.discriminatedUnion('type', [
  z.strictObject({
    ...book,
    type: z.literal('single'),
    sourceType: z.literal(1),
    options: opts,
    answer: z.array(index).length(1),
  }),
  z.strictObject({
    ...book,
    type: z.literal('multiple'),
    sourceType: z.literal(2),
    options: opts,
    answer: z.array(index).min(2).max(8),
  }),
  z.strictObject({ ...book, type: z.literal('boolean'), sourceType: z.literal(3), answer: z.boolean() }),
  z.strictObject({ ...book, ...fill, sourceType: z.literal(4) }),
])
// 源文件的导出说明和分包统计不参与判分，只保留核验所需的清单。
export const extendedSchema = z.strictObject({
  format: z.literal('oslab-bank-extended'),
  ...header,
  capturedAt: z.iso.date().optional(),
  note: z.string().max(2000).optional(),
  summary: z.object({ total: z.number().int().positive() }).optional(),
  chapters: z
    .array(
      z.object({
        chapterId: sourceId,
        number: chapter,
        name: line(120),
        total: z.number().int().nonnegative(),
      }),
    )
    .min(1)
    .max(999),
  questions: z.array(textbookItem).min(1).max(1000),
})
export type Pack = z.infer<typeof packSchema> | z.infer<typeof extendedSchema>
export const maxBytes = 512 * 1024
const plain = (s: string) => s.replace(/<img\b[^>]*>/gi, '').trim()
export function parseBank(text: string): Pack {
  if (new TextEncoder().encode(text).length > maxBytes) throw Error('文件不能超过 512 KiB')
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('JSON 解析失败，请检查引号、逗号和编码。')
  }
  const result =
    raw && typeof raw === 'object' && 'format' in raw && raw.format === 'oslab-bank-extended'
      ? extendedSchema.safeParse(raw)
      : packSchema.safeParse(raw)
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
  const pack = result.data
  if (pack.format === 'oslab-bank-extended') {
    const chapters = new Map(pack.chapters.map((c) => [c.number, c]))
    if (
      chapters.size !== pack.chapters.length ||
      new Set(pack.chapters.map((c) => c.chapterId)).size !== chapters.size ||
      (pack.summary && pack.summary.total !== pack.questions.length)
    )
      throw Error('教材章节重复或题目总数不符')
    const totals = new Map<number, number>()
    pack.questions.forEach((q, i) => {
      const c = chapters.get(q.chapterNumber)
      if (
        !c ||
        c.chapterId !== q.chapterId ||
        c.name !== q.chapterName ||
        String(q.sourceId) !== q.id ||
        q.difficulty !== (q.sourceDifficulty === 1 ? 'basic' : 'advanced')
      )
        throw Error(`第 ${i + 1} 题的来源、难度或章节与清单不符`)
      totals.set(c.number, (totals.get(c.number) ?? 0) + 1)
      q.stem = plain(q.stem)
      if ('options' in q) q.options = q.options.map(plain)
      if (!q.stem || ('options' in q && q.options.some((o) => !o)))
        throw Error(`第 ${i + 1} 题缺少文字题干或选项`)
    })
    for (const c of chapters.values())
      if ((totals.get(c.number) ?? 0) !== c.total) throw Error(`${c.name} 题数不符`)
  }
  const ids = new Set<string>()
  result.data.questions.forEach((q, i) => {
    const at = `第 ${i + 1} 题`
    if (ids.has(q.id)) throw Error(at + '的题号重复')
    ids.add(q.id)
    if (
      q.type === 'fill' &&
      (q.blankCount !== q.answer.length || q.blankCount !== (q.stem.match(/_{2,}/g)?.length ?? 0))
    )
      throw Error(at + '的填空数量与题干或答案不符')
    if (q.type === 'single' || q.type === 'multiple') {
      if (new Set(q.options).size !== q.options.length) throw Error(at + '的选项不能重复')
      if (new Set(q.answer).size !== q.answer.length || q.answer.some((n) => n >= q.options.length))
        throw Error(at + '的答案索引重复或越界，索引从 0 开始')
    }
  })
  return pack
}
export function imported(pack: Pack): Question[] {
  return pack.questions.map((q) => {
    const id = `pack:${pack.id}:${q.id}`
    if (q.topic !== null) return { ...q, id }
    const { sourceId, sourceType, sourceDifficulty, chapterId, chapterNumber, ...data } = q
    return { ...data, id, topic: String(chapterNumber) }
  })
}
