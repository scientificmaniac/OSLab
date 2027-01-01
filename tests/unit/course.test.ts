import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { generated } from '../../src/course/generate'
import { imported, parseBank, packSchema, maxBytes } from '../../src/course/import'
import { original } from '../../src/course/original'
import { grade, valid, type Answer, type Question } from '../../src/course/questions'
import {
  assemble,
  day,
  dueNow,
  finish,
  initial,
  mark,
  record,
  removePack,
  session,
  type Plan,
} from '../../src/course/study'
import { topics, modules, coreModules, moduleFor, topicsOf } from '../../src/course/topics'
import { labIds, labs, simulate } from '../../src/engine'
const template = readFileSync('public/example-bank.json', 'utf8')
const pack = parseBank(template)
const answerOf = (q: Question): Answer =>
  q.type === 'number' ? String(q.answer) : q.type === 'fill' ? { blanks: q.answer } : q.answer
const plan: Plan = { count: 20, source: 'mixed', difficulty: 'all', modules: modules.map((m) => m.id) }
describe('题库接口', () => {
  it('模板与内置题均符合规范，题目 ID 唯一，所有小节都有随堂题', () => {
    expect(JSON.parse(readFileSync('public/oslab-bank.schema.json', 'utf8'))).toEqual(
      z.toJSONSchema(packSchema, { target: 'draft-2020-12' }),
    )
    expect(parseBank(JSON.stringify({ ...pack, questions: original })).questions).toHaveLength(110)
    expect(new Set(original.map((q) => q.stem)).size).toBe(original.length)
    expect(modules.flatMap((m) => topicsOf(m.id))).toEqual(topics)
    for (const t of topics) expect(original.filter((q) => q.topic === t.id)).toHaveLength(2)
    expect(imported(pack).every((q) => q.id.startsWith('pack:my-sample:'))).toBe(true)
  })
  it('拒绝错误版本、重复、无权属信息、未知节号、越界与超大文件', () => {
    const q = pack.questions[0]
    for (const diff of [
      { id: '../test' },
      { version: 2 },
      { rights: ' ' },
      { questions: [] },
      { questions: [q, q] },
      ...[
        { topic: '2.99' },
        { answer: [4] },
        { type: 'multiple', answer: [1, 1] },
        { options: ['x', 'x'] },
        { answer: 'A' },
        { script: 'x' },
      ].map((d) => ({ questions: [{ ...q, ...d }] })),
    ])
      expect(() => parseBank(JSON.stringify({ ...pack, ...diff }))).toThrow()
    expect(() => parseBank('x'.repeat(maxBytes + 1))).toThrow(/512/)
    expect(() => parseBank('{')).toThrow(/JSON/)
  })
  it('所有标答及四类边界', () => {
    for (const q of [...original, ...imported(pack)]) {
      expect(grade(q, answerOf(q))).toBe(true)
      expect(grade(q, undefined)).toBe(false)
      if (q.type === 'multiple' || q.type === 'single') {
        expect(grade(q, q.answer.slice(1))).toBe(false)
        expect(grade(q, [...q.answer].reverse())).toBe(true)
        expect(grade(q, [...q.answer, 0])).toBe(false)
        expect(grade(q, [8])).toBe(false)
      }
      if (q.type === 'boolean') expect(grade(q, !q.answer)).toBe(false)
    }
    const q: Question = { ...imported(pack)[3], type: 'number', answer: 0, tolerance: 0.01 }
    for (const invalid of ['0x0', 'Infinity', ' ', '−', '2+3', '0.5.1', '1e-10'])
      expect(valid(q, invalid)).toBe(false)
    expect(grade(q, '0.0101')).toBe(false)
    expect(grade(q, '-.01')).toBe(true)
  })
})
describe('动态出题、题源隔离和组卷', () => {
  for (const lab of labIds)
    it(labs[lab].name + ' · 两档难度各 50 组回放', () => {
      const answers = new Set()
      for (const level of ['basic', 'advanced'] as const)
        for (let i = 0; i < 50; i++) {
          const q = generated(lab, i * 2117, level)
          expect(q).toEqual(generated(lab, i * 2117, level))
          expect(q.answer).toEqual(simulate(q.scenario!).metrics[q.metric!])
          expect(grade(q, answerOf(q))).toBe(true)
          answers.add(q.answer)
        }
      expect(answers.size).toBeGreaterThan(1)
    })
  it('组卷可复现、覆盖所有模块、同卷无重复题干', () => {
    for (let i = 0; i < 30; i++) {
      const list = assemble(initial(), plan, i)
      expect(assemble(initial(), plan, i)).toEqual(list)
      expect(new Set(list.map((q) => q.stem)).size).toBe(20)
      expect(new Set(list.map((q) => moduleFor(q.topic).id)).size).toBe(modules.length)
    }
    for (const m of coreModules) {
      const list = assemble(
        initial(),
        { ...plan, modules: [m.id], source: 'generate', difficulty: 'advanced' },
        200,
      )
      expect(
        list.every((q) => q.scenario && q.difficulty === 'advanced' && moduleFor(q.topic).id === m.id),
      ).toBe(true)
      expect(list.length).toBe(20)
    }
  })
  it('错题所在小节得到更高优先级，指定题源只取本包，题量不足不重复', () => {
    const p = record({ ...initial(), packs: [pack] }, original[3], undefined)
    const list = assemble(p, { ...plan, source: 'original', count: 1 }, 192)
    expect(list[0].topic).toBe(original[3].topic)
    const local = assemble(p, { ...plan, source: 'pack:my-sample' }, 123)
    expect(local).toHaveLength(4)
    expect(local.every((q) => q.id.startsWith('pack:my-sample:'))).toBe(true)
    const after = removePack(
      record({ ...p, current: session(local, 'exam', '考试') }, local[0], undefined),
      pack.id,
    )
    expect(after.packs).toHaveLength(0)
    expect(after.current).toBeUndefined()
    expect(Object.keys(after.wrong)).toEqual([original[3].id])
  })
})
describe('学习记录', () => {
  const q = original[0],
    date = new Date(2026, 11, 31, 9),
    today = day(date)
  it('到期才晋级，连续三轮掌握，答错重置，跨年按当地日期处理', () => {
    const bad = record(initial(), q, undefined, date)
    const once = record(bad, q, answerOf(q), date)
    expect(once.wrong[q.id].due).toBe('2027-01-01')
    expect(record(once, q, answerOf(q), date).wrong[q.id].stage).toBe(1)
    const twice = record(once, q, answerOf(q), new Date(2027, 0, 1))
    expect(twice.wrong[q.id].due).toBe('2027-01-04')
    const learned = record(twice, q, answerOf(q), new Date(2027, 0, 4))
    expect(learned.wrong[q.id].stage).toBe(3)
    expect(dueNow(learned.wrong[q.id], '2027-02-01')).toBe(false)
    const again = record(learned, q, undefined, new Date(2027, 0, 9))
    expect(again.wrong[q.id]).toMatchObject({ stage: 0, errors: 2 })
  })
  it('先判后交不重复记分，未答入错题本，重复交卷无效', () => {
    const current = session(original.slice(0, 3), 'practice', '即时', 10, +date)
    current.answers[0] = answerOf(q)
    const p = mark({ ...initial(), current }, +date)
    expect(mark(p, +date)).toBe(p)
    const result = finish(p, +date)
    expect(result.days[today]).toEqual({ total: 3, correct: 1 })
    expect(Object.keys(result.wrong)).toHaveLength(2)
    expect(finish(result, +date)).toBe(result)
  })
  it('模拟考试只在交卷时计分，跨天重开以截止时间归档', () => {
    const current = session([q], 'exam', '考试', 5, +date)
    current.answers[0] = answerOf(q)
    const before = { ...initial(), current }
    expect(mark(before)).toBe(before)
    const result = finish(before, +date + 86400000)
    expect(result.current?.ended).toBe(+date + 300000)
    expect(result.days[today]).toEqual({ total: 1, correct: 1 })
  })
})
