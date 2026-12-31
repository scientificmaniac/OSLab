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
} & (
  | { type: 'single' | 'multiple'; options: string[]; answer: number[] }
  | { type: 'boolean'; answer: boolean }
  | { type: 'number'; answer: number; tolerance?: number; unit?: string }
)
export const types = { single: '单选题', multiple: '多选题', boolean: '判断题', number: '计算题' }
export const levels = { basic: '基础', advanced: '进阶' }
export type Answer = number[] | boolean | string
export const label = (n: number) => String.fromCharCode(65 + n)
export function display(q: Question, value: Answer | number | undefined) {
  if (value === undefined || value === '') return '未作答'
  if (typeof value === 'boolean') return value ? '正确' : '错误'
  if (Array.isArray(value)) return value.length ? value.map(label).sort().join('、') : '未作答'
  return String(value) + (q.type === 'number' && q.unit ? ' ' + q.unit : '')
}
export function valid(q: Question, v?: Answer) {
  if (q.type === 'number')
    return (
      typeof v === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()) && Number.isFinite(Number(v))
    )
  if (q.type === 'boolean') return typeof v === 'boolean'
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    (q.type === 'multiple' || v.length === 1) &&
    new Set(v).size === v.length &&
    v.every((n) => Number.isInteger(n) && n >= 0 && n < q.options.length)
  )
}
export function grade(q: Question, v?: Answer) {
  if (!valid(q, v)) return false
  if (q.type === 'number')
    return Math.abs(Number(v) - q.answer) <= (q.tolerance ?? 0) + Number.EPSILON * Math.abs(q.answer)
  if (q.type === 'boolean') return v === q.answer
  return Array.isArray(v) && q.answer.length === v.length && q.answer.every((n) => v.includes(n))
}
