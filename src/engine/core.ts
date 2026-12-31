export const labIds = [
  'process',
  'buffer',
  'mail',
  'cpu',
  'banker',
  'fit',
  'address',
  'page',
  'disk',
  'file',
] as const
export type LabId = (typeof labIds)[number]
export type Params = Record<string, string>
export type Scenario = { lab: LabId; params: Params }
export type Field = { key: string; label: string; hint?: string; options?: string[] }
export type Lab = {
  id: LabId
  topic: string
  name: string
  description: string
  rule: string
  fields: Field[]
  presets: Record<string, Params>
  run: (params: Params) => Trace
}
export type Cell = string | number
export type Table = { head: string[]; body: Cell[][]; active?: number[] }
export type Visual =
  | { type: 'states'; state: number; previous?: number }
  | {
      type: 'timeline'
      ready: string[]
      running?: string
      bars: { id: string; start: number; end: number }[]
    }
  | { type: 'slots'; slots: Cell[]; selected?: number[]; caption: string }
  | {
      type: 'pages'
      refs: number[]
      columns: { fault: boolean; frames: Cell[]; index: number }[]
      size: number
      clock?: { hand: number; bits: number[]; cleared: number[] }
    }
  | { type: 'disk'; points: number[]; limit: number; served: number[] }
  | { type: 'flow'; labels: string[] }
// Typed event data lets the interactive scenes follow the engine without
// decoding translated explanations or guessing an actor from the step number.
export type Operation =
  | {
      type: 'buffer'
      actor: string
      waiting: string[]
      active: 'reserve' | 'lock' | 'insert' | 'remove' | 'release' | 'signal'
      item?: number
      woke?: string
    }
  | { type: 'mail'; actor: string; waiting: string[]; delivered?: string; refused: boolean }
  | {
      type: 'bank'
      stock: number[]
      remaining: number[][]
      alloc: number[][]
      completed: number[]
      actual: boolean
    }
export type Step = {
  operation?: Operation
  title: string
  why: string
  stats?: [string, Cell][]
  table?: Table
  visual?: Visual
}
export type Trace = { steps: Step[]; metrics: Record<string, number>; summary: string }

export function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message)
}
export function integer(value: string, min = 0, max = 9999) {
  check(
    /^\d+$/.test(value.trim()) && Number(value) >= min && Number(value) <= max,
    `请输入 ${min}～${max} 之间的整数`,
  )
  return Number(value)
}
export function tokens(value: string, max = 24) {
  const list = value.trim().split(/[\s,，、]+/)
  check(value.trim() && list.length <= max, `请输入 1～${max} 项，用空格或逗号分隔`)
  return list
}
export function numbers(value: string, max = 24, min = 0, upper = 9999) {
  return tokens(value, max).map((t) => integer(t, min, upper))
}
export function rows(value: string, max = 8) {
  const list = value.trim().split(/[;；\n]+/)
  check(list.length <= max, `最多支持 ${max} 行数据`)
  return list.map((t) => t.trim())
}
export const round = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100
export const field = (key: string, label: string, hint?: string, options?: string[]): Field => ({
  key,
  label,
  hint,
  options,
})
export function run(lab: Lab, params: Params) {
  for (const f of lab.fields) {
    const v = params[f.key]
    check(typeof v === 'string' && v.length <= 600, `请检查「${f.label}」`)
    if (f.options) check(f.options.includes(v), `请选择「${f.label}」`)
  }
  return lab.run(params)
}
