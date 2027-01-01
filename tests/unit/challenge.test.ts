import { expect, it } from 'vitest'
import { labs, simulate } from '../../src/engine'
import { challenge } from '../../src/course/challenge'
import { grade } from '../../src/course/questions'
for (const lab of Object.values(labs)) {
  it(lab.name + ' 所有预设均能从参数生成题目并定位检查点', () => {
    for (const p of Object.values(lab.presets))
      for (const algo of lab.fields.find((f) => f.key === 'algo')?.options || [undefined]) {
        const scenario = { lab: lab.id, params: algo ? { ...p, algo } : p }
        const trace = simulate(scenario)
        const quiz = challenge(scenario)
        expect(quiz.length).toBeGreaterThanOrEqual(1)
        expect(new Set(quiz.map((q) => q.id)).size).toBe(quiz.length)
        for (const q of quiz) {
          expect(trace.steps[q.step!]).toBeDefined()
          expect(q.stem).not.toMatch(/undefined|NaN/)
          expect(q.explanation).toContain(trace.steps[q.step!].title)
          if (q.type !== 'single' && q.type !== 'number') throw Error('非手算题型')
          expect(grade(q, q.type === 'number' ? String(q.answer) : q.answer)).toBe(true)
        }
      }
  })
}
it('自定义 RR 切片与 LRU 输入的答案取自正确时刻', () => {
  const cpu = challenge({ lab: 'cpu', params: { algo: 'RR', jobs: '0 3; 2 2', q: '2' } })
  expect(cpu.map((q) => q.answer)).toEqual([5, 1])
  expect(cpu[0].step).toBe(3)
  const page = challenge({ lab: 'page', params: { algo: 'LRU', size: '2', refs: '1 2 1 3 5 1' } })
  expect(page[0].step).toBe(3)
  expect(page.map((q) => q.answer)).toEqual([0, 3])
})
