import { expect, it } from 'vitest'
import demo from '../fixtures/textbook.json'
import { parseBackup, exportBackup } from '../../src/course/backup'
import { imported, parseBank } from '../../src/course/import'
import { display, grade, valid } from '../../src/course/questions'
import { readiness, revisionSet } from '../../src/course/revision'
import { assemble, initial, record, removePack, session, type Plan } from '../../src/course/study'

const parse = (data: unknown) => parseBank(JSON.stringify(data))
const pack = parse(demo)
const qs = imported(pack)
const profile = { ...initial(), packs: [pack] }
const plan: Plan = { modules: ['process'], source: 'pack:demo-book', count: 10, difficulty: 'all' }

it('教材包支持超过 300 题，章、模拟卷与小节分别统计，按题型筛选', () => {
  const questions = Array.from({ length: 457 }, (_, i) => ({
    ...demo.questions[0],
    sourceId: i + 1,
    id: String(i + 1),
  }))
  expect(
    parse({ ...demo, summary: { total: 457 }, chapters: [{ ...demo.chapters[0], total: 457 }], questions })
      .questions,
  ).toHaveLength(457)
  expect(assemble(profile, plan, 1)).toEqual([qs[0]])
  expect(assemble(profile, { ...plan, chapter: '13' }, 1)).toHaveLength(2)
  expect(assemble(profile, { ...plan, chapter: '', type: 'single' }, 1)).toEqual([qs[1]])
  expect(qs[1]).toMatchObject({ topic: '13', chapterName: '综合练习甲', options: ['1024', '1000'] })
  const p = record(profile, qs[2], true)
  expect(p.topics['13']).toEqual({ total: 1, correct: 0 })
  expect(readiness(p)[0].topic.title).toBe('综合练习甲')
  expect(revisionSet(p, 42)[0]).toEqual(qs[2])
  expect(parseBackup(exportBackup(removePack(p, pack.id))).profile.packs).toEqual([])
})
it('多空必须按序全部正确，保存未填完的草稿和上次错答', () => {
  const q = qs[0]
  expect(valid(q, { blanks: ['P', '  '] })).toBe(false)
  expect(grade(q, { blanks: [' pＣb ', 'pid'] })).toBe(true)
  expect(grade(q, { blanks: ['pid', 'pcb'] })).toBe(false)
  expect(display(q, q.answer)).toContain('PCB')
  const current = session(qs, 'practice', '练习')
  current.answers[0] = { blanks: ['P', ''] }
  const p = record({ ...profile, current }, q, { blanks: ['A', 'B'] })
  expect(parseBackup(exportBackup(p)).profile).toEqual(JSON.parse(JSON.stringify(p)))
  current.answers[0] = { blanks: ['P'] }
  expect(() => parseBackup(exportBackup(p))).toThrow()
})
it('教材清单、空数、选项与外链逐项校验', () => {
  for (const modify of [
    { blankCount: 1 },
    { answer: ['A'] },
    { stem: '只留___' },
    { chapterNumber: 3 },
    { chapterName: '不存在' },
    { sourceId: 1 },
    { sourceType: 3 },
    { sourceDifficulty: 2 },
    { images: ['javascript:alert(1)'] },
  ])
    expect(() =>
      parse({ ...demo, questions: [{ ...demo.questions[0], ...modify }, ...demo.questions.slice(1)] }),
    ).toThrow()
  expect(() => parse({ ...demo, summary: { total: 4 } })).toThrow()
  expect(() => parse({ ...demo, chapters: [...demo.chapters, demo.chapters[0]] })).toThrow()
  expect(() =>
    parse({
      ...demo,
      questions: [demo.questions[0], { ...demo.questions[1], options: ['x', 'x<img>'] }, demo.questions[2]],
    }),
  ).toThrow()
})
