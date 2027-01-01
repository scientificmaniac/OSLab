import { expect, it } from 'vitest'
import { timetable, doneToday } from '../../src/course/schedule'
import { initial, record, day, session, finish, type Profile } from '../../src/course/study'
import { original } from '../../src/course/original'
import { generated } from '../../src/course/generate'
import { parseBackup, exportBackup } from '../../src/course/backup'

const now = new Date(2026, 11, 31, 10)
const today = day(now)
const tomorrow = new Date(2027, 0, 1, 10)
const profile: Profile = {
  ...initial(),
  target: 4,
  schedule: { exam: '2027-01-03', date: today, done: [] },
}

it('跨年排到考试日，优先到期原题与薄弱小节，按期复现且不提前', () => {
  const q = generated('page', 191)
  const p = record(profile, q, undefined, now)
  p.topics['8.2'] = { correct: 1, total: 6 }
  const table = timetable(p, now)
  expect(table).toEqual(timetable(p, now))
  expect(table.map((x) => x.date)).toEqual([today, '2027-01-01', '2027-01-02', '2027-01-03'])
  expect(table[0].tasks[0]).toEqual({ q, reason: '订正错题' })
  expect(table[0].tasks[1]).toMatchObject({ q: { topic: '8.2' }, reason: '巩固弱项' })
  const once = record(p, q, String(q.answer), now)
  const after = timetable(once, now)
  expect(after[0].tasks).toHaveLength(3)
  expect(after[0].tasks.some((t) => t.q.topic === q.topic)).toBe(false)
  expect(after[1].tasks[0].q).toEqual(q)
  expect(doneToday(once, day(tomorrow))).toEqual([])
  expect(timetable(once, new Date(2027, 0, 4))).toEqual([])
  expect(timetable(initial(), now)).toEqual([])
})
it('完整判分才计进度，每日同题只计一次，换日与备份可继续', () => {
  const current = session(original.slice(0, 4), 'practice', '练习', 5, +now)
  current.answers[0] = [0]
  const p = finish({ ...profile, target: 1, current }, +now)
  const again = record(p, original[0], [1], now)
  expect(doneToday(again, today)).toEqual([original[0].id])
  expect(timetable(again, now)[0].tasks).toEqual([])
  const restored = parseBackup(exportBackup(again)).profile
  expect(restored.schedule).toEqual(again.schedule)
  expect(timetable(restored, tomorrow)[0].tasks).toHaveLength(1)
  expect(doneToday(record(restored, original[1], [0], tomorrow), day(tomorrow))).toEqual([original[1].id])
})
it('大目标不重复凑题，未排完的错题顺延，考前优先回顾', () => {
  const p = original.slice(0, 3).reduce((state, q) => record(state, q, undefined, now), profile)
  const days = timetable({ ...p, target: 1 }, now)
  expect(new Set(days.slice(0, 3).map((d) => d.tasks[0].q.id)).size).toBe(3)
  const large = timetable({ ...p, target: 200 }, now)[0].tasks
  expect(new Set(large.map((t) => t.q.stem)).size).toBe(large.length)
  const last = { ...profile, topics: { '8.2': { total: 9, correct: 9 } } }
  expect(timetable(last, new Date(2027, 0, 3))[0].tasks[0].q.topic).toBe('8.2')
})
