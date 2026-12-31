import { expect, it } from 'vitest'
import { generated } from '../../src/course/generate'
import { original } from '../../src/course/original'
import { readiness, revisionSet, tracks } from '../../src/course/revision'
import { initial, record } from '../../src/course/study'
import { topics } from '../../src/course/topics'

it('期末复习覆盖第 0～10 章所有一级小节，已读和答题分别统计', () => {
  expect(topics.map((t) => t.id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))).toEqual(
    [4, 6, 4, 6, 5, 5, 3, 5, 6, 5, 6].flatMap((n, i) =>
      Array.from({ length: n }, (_, j) => i + '.' + (j + 1)),
    ),
  )
  const p = { ...initial(), completed: topics.map((t) => t.id) }
  expect(readiness(p).every((r) => r.stage === '待检验')).toBe(true)
  expect(new Set(revisionSet(p, 5).map((q) => q.topic)).size).toBe(5)
  const q = original.find((q) => q.topic === '3.5' && q.type === 'single')!
  const once = record(p, q, [2])
  expect(readiness(once)[0].stage).toBe('需巩固')
  expect(readiness(record(once, q, [2])).at(-1)?.stage).toBe('较稳定')
})

it('到期优先保留原参数，提前重练不跳级，间隔中让其他知识点先练', () => {
  const date = new Date(2026, 11, 31)
  const q = generated('page', 214)
  const p = record(initial(), q, undefined, date)
  expect(revisionSet(p, 42, undefined, '2026-12-31')[0]).toEqual(q)
  const after = record(p, q, String(q.answer), date)
  expect(revisionSet(after, 42, undefined, '2026-12-31').some((x) => x.topic === q.topic)).toBe(false)
  expect(readiness(after, '2026-12-31').find((r) => r.topic.id === q.topic)?.stage).toBe('复习间隔中')
  expect(revisionSet(after, 42, undefined, '2027-01-01')[0]).toEqual(q)
})

it('每个专题可复现、严格限定范围且没有重复题干，全部稳定时不补题', () => {
  for (const { ids } of tracks) {
    const qs = revisionSet(initial(), 256, ids)
    expect(qs).toEqual(revisionSet(initial(), 256, ids))
    expect(new Set(qs.map((q) => q.stem)).size).toBe(5)
    expect(qs.every((q) => ids.includes(q.topic))).toBe(true)
  }
  const p = initial()
  for (const topic of topics) p.topics[topic.id] = { total: 5, correct: 4 }
  expect(revisionSet(p, 5)).toEqual([])
  p.topics['5.5'].correct = 3
  expect(revisionSet(p, 5).map((q) => q.topic)).toEqual(['5.5'])
})
