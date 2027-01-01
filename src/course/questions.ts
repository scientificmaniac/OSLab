import type { Scenario } from '../engine'
export type Level = 'basic' | 'advanced'
export type Question = {
  id: string
  topic: string
  difficulty: Level
  stem: string
  explanation: string
  scenario?: Scenario
  metric?: string
  step?: number
  note?: string
  weight?: number
  chapterName?: string
  images?: string[]
} & (
  | { type: 'single' | 'multiple'; options: string[]; answer: number[] }
  | { type: 'boolean'; answer: boolean }
  | { type: 'fill'; answer: string[]; blankCount: number }
  | { type: 'number'; answer: number; tolerance?: number; unit?: string }
  | {
      type: 'calculation'
      title: string
      answer: number[]
      parts: { label: string; unit: string; solution: string }[]
    }
  | { type: 'essay'; title: string; answer: string; rubric: string[] }
)
export const types = {
  single: '单选题',
  multiple: '多选题',
  boolean: '判断题',
  fill: '填空题',
  number: '计算题',
  calculation: '综合计算',
  essay: '主观题',
}
export const levels = { basic: '基础', advanced: '进阶' }
export type CalculationAnswer = { values: string[]; work: string }
export type EssayAnswer = { text: string; checks?: number[] }
export type Answer = number[] | boolean | string | CalculationAnswer | EssayAnswer | { blanks: string[] }
export const blanksOf = (v?: Answer) => (typeof v === 'object' && 'blanks' in v ? v.blanks : undefined)
const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
export const blankCorrect = (expected: string, value?: string) =>
  value !== undefined && normalize(expected) === normalize(value)
export const calculationOf = (v?: Answer) =>
  typeof v === 'object' && !Array.isArray(v) && 'work' in v ? v : undefined
export const essayOf = (v?: Answer) => (typeof v === 'object' && 'text' in v ? v : undefined)
export const label = (n: number) => String.fromCharCode(65 + n)
export function display(q: Question, value: Answer | number | string[] | undefined) {
  if (value === undefined || value === '') return '未作答'
  if (typeof value === 'boolean') return value ? '正确' : '错误'
  if (q.type === 'fill') {
    const fields = Array.isArray(value)
      ? value
      : typeof value === 'object' && 'blanks' in value
        ? value.blanks
        : []
    return fields.map((s, i) => `（${i + 1}）${s || '未填'}`).join('　')
  }
  if (Array.isArray(value))
    return value.length
      ? value
          .map((n) => label(Number(n)))
          .sort()
          .join('、')
      : '未作答'
  return String(value) + (q.type === 'number' && q.unit ? ' ' + q.unit : '')
}
const numeric = (v: unknown): v is string =>
  typeof v === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()) && Number.isFinite(Number(v))
export function valid(q: Question, v?: Answer) {
  if (q.type === 'fill') {
    const fields = blanksOf(v)
    return !!fields && fields.length === q.blankCount && fields.every((s) => !!s.trim())
  }
  if (q.type === 'calculation') {
    const a = calculationOf(v)
    return !!a && a.values.length === q.parts.length && a.values.every(numeric)
  }
  if (q.type === 'essay') return !!essayOf(v)?.text.trim()
  if (q.type === 'number') return numeric(v)
  if (q.type === 'boolean') return typeof v === 'boolean'
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    (q.type === 'multiple' || v.length === 1) &&
    new Set(v).size === v.length &&
    v.every((n) => Number.isInteger(n) && n >= 0 && n < q.options.length)
  )
}
export function possible(q: Question) {
  if (q.type === 'calculation') return 5 * q.parts.length
  if (q.type === 'essay') return 2 * q.rubric.length
  return q.weight ?? 1
}
export const partCorrect = (answer: number, field?: string) => numeric(field) && Number(field) === answer
export function earned(q: Question, v?: Answer): number {
  if (q.type === 'calculation') {
    const fields = calculationOf(v)?.values
    return 5 * q.answer.filter((n, i) => partCorrect(n, fields?.[i])).length
  }
  if (!valid(q, v)) return 0
  if (q.type === 'fill')
    return q.answer.every((s, i) => blankCorrect(s, blanksOf(v)?.[i])) ? possible(q) : 0
  if (q.type === 'essay') {
    const checks = essayOf(v)?.checks
    return 2 * q.rubric.filter((_, i) => checks?.includes(i)).length
  }
  const correct =
    q.type === 'number'
      ? Math.abs(Number(v) - q.answer) <= (q.tolerance ?? 0) + Number.EPSILON * Math.abs(q.answer)
      : q.type === 'boolean'
        ? v === q.answer
        : Array.isArray(v) && q.answer.length === v.length && q.answer.every((n) => v.includes(n))
  return correct ? possible(q) : 0
}
export const grade = (q: Question, v?: Answer) => earned(q, v) === possible(q)
