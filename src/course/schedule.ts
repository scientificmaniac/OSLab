import { labIds } from '../engine'
import { generated, random } from './generate'
import { imported } from './import'
import { original } from './original'
import type { Question } from './questions'
import { readiness } from './revision'
import { day, dueNow, mistakes, type Profile } from './study'

export const doneToday = (p: Profile, today = day()) => (p.schedule?.date === today ? p.schedule.done : [])
export type Task = { q: Question; reason: '订正错题' | '巩固弱项' | '查漏补缺' | '综合回顾' }
type Daily = { date: string; tasks: Task[] }

// 只推算已知的到期日，不假定尚未进行的订正一定成功。新作答会刷新下一轮。
export function timetable(p: Profile, now = new Date()) {
  const days: Daily[] = []
  const today = day(now)
  if (!p.schedule || p.schedule.exam < today) return days
  const done = new Set(doneToday(p, today))
  const pending = mistakes(p).filter((m) => m.stage < 3)
  const scheduled = new Set<string>()
  const rows = readiness(p, today)
  const pool = new Map<string, Question[]>()
  const rand = random(Number(today.replaceAll('-', '')))
  const fixed = [...original, ...p.packs.flatMap(imported)]
    .filter((q) => !p.wrong[q.id] || p.wrong[q.id].stage === 3)
    .map((q) => ({ q, priority: (p.seen[q.id] ?? 0) + rand() }))
    .sort((a, b) => a.priority - b.priority)
  for (const { q } of fixed) {
    if (!pool.has(q.topic)) pool.set(q.topic, [])
    pool.get(q.topic)!.push(q)
  }
  const used = new Map<string, number>()
  for (let delta = 0; delta < 7; delta++) {
    const date = day(now, delta)
    if (date > p.schedule.exam) break
    const tasks: Task[] = []
    const limit = Math.max(0, p.target - (delta === 0 ? done.size : 0))
    const ids = new Set(delta === 0 ? done : [])
    const stems = new Set<string>()
    const add = (q: Question, reason: Task['reason']) => {
      if (ids.has(q.id) || stems.has(q.stem)) return false
      ids.add(q.id)
      stems.add(q.stem)
      tasks.push({ q, reason })
      used.set(q.topic, (used.get(q.topic) ?? 0) + 1)
      return true
    }
    for (const m of pending) {
      if (tasks.length >= limit) break
      if (dueNow(m, date) && !scheduled.has(m.q.id) && add(m.q, '订正错题')) scheduled.add(m.q.id)
    }
    // 每轮每节取一道。已安排过的主题靠后，让新内容轮换，弱项更频繁出现。
    const candidates = rows.filter((r) => r.rank !== 3 && pool.has(r.topic.id))
    const priority = (row: (typeof rows)[number]) => {
      const weak = row.rank <= 1
      // 考试当天先复习已经做过的题型，最后才引入尚未练过的知识点。
      const rank = date === p.schedule!.exam && row.rank === 2 ? 6 : row.rank
      return (used.get(row.topic.id) ?? 0) * (weak ? 2 : 4) + rank + row.rate
    }
    while (tasks.length < limit) {
      const before = tasks.length
      candidates.sort((a, b) => priority(a) - priority(b))
      for (const { topic, rank } of candidates) {
        if (tasks.length >= limit) break
        const options = pool.get(topic.id)!
        const i = options.findIndex((q) => !ids.has(q.id) && !stems.has(q.stem))
        if (i < 0) continue
        const [q] = options.splice(i, 1)
        options.push(q)
        add(q, rank <= 1 ? '巩固弱项' : rank === 2 ? '查漏补缺' : '综合回顾')
      }
      if (tasks.length === before) break
    }
    // 大目标分批完成。未来只预览固定题和已知错题，动态题到当天再生成。
    if (delta === 0) {
      for (let i = 0; tasks.length < Math.min(limit, 30) && i < 300; i++) {
        const q = generated(labIds[i % labIds.length], Math.floor(rand() * 0x100000000))
        if (!p.wrong[q.id]) add(q, '综合回顾')
      }
    }
    days.push({ date, tasks })
  }
  return days
}
