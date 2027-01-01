import { z } from 'zod'
import { labIds, labs } from '../engine'
import { challenge } from './challenge'
import { calculations, essays } from './finals'
import { generated } from './generate'
import { imported, parseBank, type Pack } from './import'
import { original } from './original'
import { type Question, type Answer, essayOf, blanksOf, valid } from './questions'
import { finish, type Profile, type Session } from './study'
import { topics } from './topics'

export const maxBackupBytes = 12 * 1024 * 1024
const topic = z.enum(topics.map((t) => t.id))
const date = z.iso.date()
const natural = z.number().int().nonnegative()
const stamp = natural.positive().max(8640000000000000)
const name = z.string().min(1).max(240)
const count = z
  .strictObject({ total: natural.positive(), correct: natural })
  .refine((c) => c.correct <= c.total)
const indices = z
  .array(natural)
  .max(30)
  .refine((a) => new Set(a).size === a.length)
const answer = z.union([
  z.boolean(),
  z.string().max(40),
  indices,
  z.strictObject({ blanks: z.array(z.string().max(300)).min(1).max(30) }),
  z.strictObject({ text: z.string().max(3000), checks: indices.optional() }),
  z.strictObject({ values: z.array(z.string().max(40)).length(3), work: z.string().max(3000) }),
])
// 先检查题号，再在题库和实验参数都可用时逐题核对完整快照。
const question = z.custom<Question>(
  (v) =>
    v !== null && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && v.id.length <= 40000,
)
const key = z
  .string()
  .min(1)
  .max(40000)
  .regex(/^(os-|gen:|lab:|pack:|final:)/)
const sessionSchema = z.strictObject({
  mode: z.enum(['exam', 'practice', 'review']),
  name,
  list: z.array(question).min(1).max(30),
  answers: z.record(z.string().regex(/^(0|[1-9]\d?)$/), answer),
  marked: indices,
  index: natural,
  started: stamp,
  deadline: stamp.optional(),
  submitted: stamp.optional(),
  ended: stamp.optional(),
})
const envelope = z.strictObject({
  format: z.literal('oslab-backup'),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: stamp,
  profile: z.strictObject({
    target: natural.min(1).max(200),
    schedule: z
      .strictObject({ exam: date, date, done: z.array(key).max(200) })
      .refine((s) => s.date <= s.exam && new Set(s.done).size === s.done.length)
      .optional(),
    completed: z.array(topic).max(topics.length),
    lastTopic: topic.optional(),
    dark: z.boolean(),
    topics: z.record(
      z.string().refine((id) => topic.safeParse(id).success || /^[1-9]\d{0,2}$/.test(id)),
      count,
    ),
    days: z.record(date, count),
    seen: z.record(key, natural.positive()),
    wrong: z.record(
      key,
      z.strictObject({
        q: question,
        last: answer.optional(),
        errors: natural.positive(),
        due: date,
        stage: natural.max(3),
        updated: date,
      }),
    ),
    packs: z.array(z.unknown()),
    current: sessionSchema.optional(),
    recent: z
      .array(
        z
          .strictObject({
            name,
            end: stamp,
            total: natural.positive().max(30),
            score: natural,
            percent: natural.max(100).optional(),
          })
          .refine((r) => r.score <= r.total),
      )
      .max(20),
  }),
})
const scenario = z.strictObject({ lab: z.enum(labIds), params: z.record(z.string(), z.string().max(600)) })
const assertValid: (ok: unknown) => asserts ok = (ok) => {
  if (!ok) throw Error('备份中的题目、答卷或学习记录不完整或与当前版本不匹配。')
}

function sameSnapshot(expected: unknown, actual: unknown): boolean {
  if (expected === actual) return true
  if (
    !expected ||
    !actual ||
    typeof expected !== 'object' ||
    typeof actual !== 'object' ||
    Array.isArray(expected) !== Array.isArray(actual)
  )
    return false
  const entries = Object.entries(expected).filter(([, v]) => v !== undefined)
  return (
    entries.length === Object.keys(actual).length &&
    entries.every(
      ([k, v]) => Object.hasOwn(actual, k) && sameSnapshot(v, (actual as Record<string, unknown>)[k]),
    )
  )
}
// Vite 在构建时取出有变动或已下架的历史原题，使用旧答卷当时的评分规则。
declare const __OSLAB_HISTORY__: Question[]
const archived: Question[] = typeof __OSLAB_HISTORY__ === 'undefined' ? [] : __OSLAB_HISTORY__
function checker(packs: Pack[], changes: Set<string>) {
  const fixed = new Map<string, Question>(
    [...original, ...calculations, ...essays, ...packs.flatMap(imported)].map((q) => [q.id, q]),
  )
  return (q: Question, v?: Answer) => {
    let expected = fixed.get(q.id)
    if (expected && q.id.startsWith('os-') && q.weight === 2) expected = { ...expected, weight: 2 }
    if (q.id.startsWith('gen:') || q.id.startsWith('lab:')) {
      const { lab, params } = scenario.parse(q.scenario)
      assertValid(Object.keys(params).length === labs[lab].fields.length)
      if (q.id.startsWith('gen:')) {
        const seed = Number(q.id.split(':').at(-1))
        assertValid(Number.isSafeInteger(seed) && (q.difficulty === 'basic' || q.difficulty === 'advanced'))
        expected = generated(lab, seed, q.difficulty)
      } else expected = challenge({ lab, params }).find((item) => item.id === q.id)
    }
    if (!expected || !sameSnapshot(expected, q)) {
      assertValid(!q.id.startsWith('pack:'))
      const text = (s: unknown) => typeof s === 'string' && s.trim() && s.length <= 20000
      assertValid(text(q.stem) && text(q.explanation))
      const candidates = [
        expected,
        ...archived
          .filter((old) => old.id === q.id)
          .map((old) => (old.id.startsWith('os-') && q.weight === 2 ? { ...old, weight: 2 } : old)),
      ]
      const match = candidates.find(
        (item) => item && sameSnapshot(item, { ...q, stem: item.stem, explanation: item.explanation }),
      )
      assertValid(match)
      // q 属于刚解析的 JSON，替换显示文字，不改旧作答、阶段或分数。
      q.stem = match.stem
      q.explanation = match.explanation
      changes.add(q.id)
    }
    if (v === undefined) return
    if (q.type === 'fill') assertValid(blanksOf(v)?.length === q.blankCount)
    else if (q.type === 'calculation')
      assertValid(typeof v === 'object' && 'work' in v && v.values.length === q.parts.length)
    else if (q.type === 'essay') {
      const a = essayOf(v)
      assertValid(a && (!a.checks || (a.text.trim() && a.checks.every((i) => i < q.rubric.length))))
    } else if (q.type === 'number')
      assertValid(typeof v === 'string') // 未交卷时可暂存负号等不完整输入
    else assertValid(valid(q, v) || (q.type === 'multiple' && Array.isArray(v) && !v.length))
  }
}
function checkSession(s: Session, verify: ReturnType<typeof checker>) {
  const n = s.list.length
  assertValid(
    s.index < n && s.marked.every((i) => i < n) && Object.keys(s.answers).every((k) => Number(k) < n),
  )
  assertValid(new Set(s.list.map((q) => q.id)).size === n)
  assertValid(
    s.mode === 'exam'
      ? s.deadline && s.deadline > s.started && s.deadline - s.started <= 3600000
      : !s.deadline,
  )
  if (s.ended)
    assertValid(s.ended >= s.started && s.marked.length === n && (!s.deadline || s.ended <= s.deadline))
  if (s.submitted)
    assertValid(
      s.ended
        ? s.ended === s.submitted
        : s.submitted >= s.started &&
            !s.marked.includes(s.index) &&
            (!s.deadline || s.submitted <= s.deadline),
    )
  const timed = s.mode === 'exam' && !s.submitted && !s.ended
  if (timed) assertValid(!s.marked.length)
  s.list.forEach((q, i) => {
    const v = s.answers[i]
    verify(q, v)
    const checks = essayOf(v)?.checks
    if (timed) assertValid(!checks)
    if (s.submitted && !s.marked.includes(i)) assertValid(q.type === 'essay' && checks)
    if (s.marked.includes(i) && q.type === 'essay' && valid(q, v)) assertValid(checks)
  })
}

export function exportBackup(profile: Profile, now = Date.now()) {
  return JSON.stringify({ format: 'oslab-backup', version: 2, exportedAt: now, profile })
}
export type Backup = { profile: Profile; exportedAt: number; version: number; migrated: number }
export function parseBackup(raw: string): Backup {
  if (new TextEncoder().encode(raw).length > maxBackupBytes) throw Error('备份不能超过 12 MiB。')
  let data: unknown
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('无法解析 JSON，请选择 OSLab 导出的完整备份文件。')
  }
  const result = envelope.safeParse(data)
  if (!result.success)
    throw Error('备份格式、版本或记录不正确。请选择 OSLab 学习备份，题库文件请在题库管理中导入。')
  const { profile: p, exportedAt, version } = result.data
  assertValid(new Set(p.completed).size === p.completed.length)
  const packs = p.packs.map((item) => parseBank(JSON.stringify(item)))
  assertValid(new Set(packs.map((pack) => pack.id)).size === packs.length)
  assertValid(new TextEncoder().encode(JSON.stringify(packs)).length <= 1024 * 1024)
  const changes = new Set<string>()
  const verify = checker(packs, changes)
  try {
    for (const [id, m] of Object.entries(p.wrong)) {
      assertValid(id === m.q.id && m.due >= m.updated)
      verify(m.q, m.last)
    }
    if (p.current) checkSession(p.current, verify)
  } catch {
    throw Error('备份中的试题、实验参数或答卷状态无效，无法恢复。')
  }
  return { profile: { ...p, packs }, exportedAt, version, migrated: changes.size }
}

// 一次写入整个记录，浏览器拒绝时让调用者保留原来的内存状态。
export function restoreBackup(
  backup: Backup,
  storage: Pick<Storage, 'setItem'>,
  key: string,
  now = Date.now(),
) {
  const p = backup.profile,
    s = p.current
  const next = s?.deadline && !s.ended && !s.submitted && now >= s.deadline ? finish(p, now) : p
  try {
    storage.setItem(key, JSON.stringify(next))
  } catch {
    throw Error('本地存储空间不足或不可写。未覆盖原记录，请先导出当前数据。')
  }
  return next
}
