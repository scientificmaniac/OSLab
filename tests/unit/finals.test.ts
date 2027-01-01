import { expect, it } from 'vitest'
import { calculations, essays, paperQuestions, papers } from '../../src/course/finals'
import { earned, valid, grade, possible, type Question, type Answer } from '../../src/course/questions'
import { session, initial, mark, finish, day, points } from '../../src/course/study'
import { topicById } from '../../src/course/topics'
import { simulate } from '../../src/engine'

function full(q: Question): Answer {
  if (q.type === 'essay') return { text: q.answer, checks: q.rubric.map((_, i) => i) }
  if (q.type === 'calculation') return { work: '', values: q.answer.map(String) }
  return q.type === 'number' ? String(q.answer) : q.type === 'fill' ? { blanks: q.answer } : q.answer
}

it('两套固定卷互不重题，章节有效，分值与各类题数量符合蓝图', () => {
  const all = papers.flatMap(paperQuestions)
  expect(new Set(all.map((q) => q.id)).size).toBe(32)
  expect(new Set(all.map((q) => q.stem)).size).toBe(32)
  for (const p of papers) {
    const list = paperQuestions(p)
    expect(list.map((q) => q.type)).toEqual([
      ...Array(6).fill('single'),
      'multiple',
      'multiple',
      'boolean',
      'boolean',
      ...Array(4).fill('calculation'),
      'essay',
      'essay',
    ])
    expect(list.every((q) => topicById[q.topic])).toBe(true)
    expect(list.reduce((n, q) => n + possible(q), 0)).toBe(100)
    const s = session(list, 'exam', p.name, 60)
    list.forEach((q, i) => (s.answers[i] = full(q)))
    expect(points(s)).toEqual({ got: 100, total: 100, percent: 100 })
  }
})
it('全部计算题分小问判分，空白、误填、部分正确均不冒充全对', () => {
  for (const q of calculations) {
    const v = { values: [String(q.answer[0]), '', '2+3'], work: '记录' }
    expect(valid(q, v)).toBe(false)
    expect(earned(q, v)).toBe(5)
    expect(grade(q, v)).toBe(false)
    expect(grade(q, full(q))).toBe(true)
    expect(earned(q, undefined)).toBe(0)
  }
  for (const q of essays) {
    expect(earned(q, { text: ' ', checks: [0, 1, 2] })).toBe(0)
    expect(earned(q, { text: '答', checks: [0, 0, 9, 2] })).toBe(4)
    expect(grade(q, full(q))).toBe(true)
  }
})
it('核对六个实验回放与两道独立算例，逐问验证原始数据', () => {
  const [rr, bank, tlb, inode, srtf, lru, scan, buffers] = calculations
  for (const q of [rr, srtf]) {
    const trace = simulate(q.scenario!)
    const second = trace.steps.at(-1)!.table!.body[1][6]
    const { turn, wait, response } = trace.metrics
    expect(q.answer).toEqual(q === rr ? [second, wait, response] : [second, turn, wait])
  }
  const a = simulate(bank.scenario!)
  expect(a.metrics.grant).toBe(0)
  expect(bank.answer).toEqual([4 - 1, 1 + 1, a.metrics.count])
  const { offset, physical } = simulate(tlb.scenario!).metrics
  expect(tlb.answer).toEqual([offset, physical, 10 + 100 + 0.1 * 100])
  const blocks = Math.ceil((270 * 1024 + 13) / 1024)
  const indirect = blocks - 8 - 1024 / 4
  expect(inode.answer).toEqual([blocks, indirect, blocks + 2 + Math.ceil(indirect / 256)])
  const memory = simulate(lru.scenario!)
  const pages = memory.steps.at(-1)!.visual!
  if (pages.type !== 'pages') throw Error()
  const victim = pages.columns[3].frames[pages.columns[4].index]
  expect(lru.answer).toEqual([victim, memory.metrics.evictions, 10 + memory.metrics.faults * 100])
  const { total } = simulate(scan.scenario!).metrics
  expect(scan.answer).toEqual([total, 30000 / 6000, total / 10 + 5 * 5])
  let read = 0,
    process = 0
  const slots = [0, 0]
  for (let i = 0; i < 6; i++) {
    read = Math.max(slots[i % 2], read) + 5
    process = Math.max(process, read) + 8
    slots[i % 2] = process
  }
  expect(buffers.answer).toEqual([5 + 8, process, 6 * (5 + 8) - process])
})
it('到期后先锁卷，再跨日评阅。空题直接判错，部分得分入错题本，已判不重记', () => {
  const now = +new Date(2026, 11, 31, 20)
  const current = session([calculations[0], ...essays.slice(0, 3)], 'exam', '自测', 5, now)
  current.answers[0] = { work: '', values: ['11', '5', ''] }
  current.answers[1] = { text: '我的作答' }
  current.answers[2] = { text: '另一个作答' }
  const p = { ...initial(), current }
  expect(mark(p)).toBe(p)
  const submitted = finish(p, now + 86400000)
  expect(submitted.current?.marked).toEqual([0, 3])
  expect(submitted.current?.index).toBe(1)
  expect(submitted.current?.submitted).toBe(current.deadline)
  expect(submitted.recent).toEqual([])
  expect(finish(submitted).days).toEqual(submitted.days)
  const saved = JSON.parse(JSON.stringify(submitted))
  saved.current.answers[1].checks = [0, 2]
  const next = mark(saved, now + 86400000)
  expect(next.current?.index).toBe(2)
  next.current!.answers[2] = full(essays[1])
  const done = mark(next, now + 86400000)
  expect(done.current?.ended).toBe(current.deadline)
  expect(done.days).toEqual({ [day(new Date(now))]: { total: 4, correct: 1 } })
  expect(points(done.current!)).toEqual({ got: 24, total: 45, percent: 53 })
  expect(done.recent).toHaveLength(1)
  expect(Object.keys(done.wrong)).toHaveLength(3)
  expect(finish(done)).toBe(done)
  expect(mark(done)).toBe(done)
})
