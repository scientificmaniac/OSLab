import { labIds, labs } from '../engine'
import { generated, pick, random } from './generate'
import { type Pack, imported } from './import'
import { original } from './original'
import {
  earned,
  essayOf,
  grade,
  possible,
  valid,
  type Answer,
  type Level,
  type Question,
} from './questions'
import { moduleFor, type ModuleId } from './topics'

export type Count = { total: number; correct: number }
export type Mistake = {
  q: Question
  last?: Answer
  errors: number
  due: string
  stage: number
  updated: string
}
export type Mode = 'practice' | 'exam' | 'review'
export const modes = { practice: '即时练习', exam: '模拟考试', review: '错题重练' }
export type Session = {
  mode: Mode
  name: string
  list: Question[]
  answers: Record<number, Answer>
  marked: number[]
  index: number
  started: number
  deadline?: number
  submitted?: number
  ended?: number
}
export type Profile = {
  target: number
  schedule?: { exam: string; date: string; done: string[] }
  completed: string[]
  lastTopic?: string
  dark: boolean
  topics: Record<string, Count>
  days: Record<string, Count>
  seen: Record<string, number>
  wrong: Record<string, Mistake>
  packs: Pack[]
  current?: Session
  recent: { name: string; end: number; score: number; total: number; percent?: number }[]
}
export function initial(): Profile {
  return {
    target: 10,
    completed: [],
    dark: false,
    topics: {},
    days: {},
    seen: {},
    wrong: {},
    packs: [],
    recent: [],
  }
}
export function day(date = new Date(), delta = 0) {
  const d = new Date(date)
  d.setDate(d.getDate() + delta)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function mistakes(profile: Profile) {
  return Object.values(profile.wrong).sort(
    (a, b) => a.stage - b.stage || a.due.localeCompare(b.due) || b.updated.localeCompare(a.updated),
  )
}
export const dueNow = (m: Mistake, today = day()) => m.stage < 3 && m.due <= today
export const groupFor = (topic: string): ModuleId | 'extra' => moduleFor(topic)?.id ?? 'extra'
export type Plan = {
  modules: (ModuleId | 'extra')[]
  count: number
  difficulty: Level | 'all'
  source: 'mixed' | 'generate' | 'original' | `pack:${string}`
  topic?: string
  chapter?: string
  type?: Question['type']
}
export function assemble(profile: Profile, plan: Plan, seed: number): Question[] {
  const rand = random(seed)
  const match = (topic: string) =>
    (plan.chapter !== undefined
      ? !plan.chapter || plan.chapter === topic
      : plan.modules.includes(groupFor(topic))) &&
    (!plan.topic || plan.topic === topic)
  const available = plan.source.startsWith('pack:')
    ? profile.packs.filter((p) => 'pack:' + p.id === plan.source).flatMap(imported)
    : plan.source === 'mixed'
      ? [...original, ...profile.packs.flatMap(imported)]
      : plan.source === 'original'
        ? original
        : []
  const staticPool = available.filter(
    (q) =>
      match(q.topic) &&
      (!plan.type || q.type === plan.type) &&
      (plan.difficulty === 'all' || q.difficulty === plan.difficulty),
  )
  const allowed = labIds.filter(
    (id) =>
      (!plan.type || plan.type === 'number') &&
      match(labs[id].topic) &&
      (plan.source === 'mixed' || plan.source === 'generate'),
  )
  const list: Question[] = [],
    topics: Record<string, number> = {},
    modules: Record<string, number> = {}
  const candidates = new Set([...staticPool.map((q) => q.topic), ...allowed.map((id) => labs[id].topic)])
  const weak = new Set(
    mistakes(profile)
      .filter((m) => m.stage < 3)
      .map((m) => m.q.topic),
  )
  let failures = 0
  while (list.length < plan.count && candidates.size && failures < 60) {
    // 优先轮到本卷覆盖较少的模块与小节，再看未掌握的错题和历史正确率。
    const score = (id: string) => {
      const history = profile.topics[id]
      const weakness = history ? 1 - history.correct / history.total : 0.45
      return (
        (weak.has(id) ? 1 : 0) +
        weakness +
        rand() * 0.55 -
        4 * (topics[id] || 0) -
        6 * (modules[groupFor(id)] || 0)
      )
    }
    const id = Array.from(candidates)
      .map((id) => ({ id, s: score(id) }))
      .sort((a, b) => b.s - a.s)[0].id
    const items = staticPool.filter((q) => q.topic === id)
    const sims = allowed.filter((key) => labs[key].topic === id)
    let q: Question
    if (!items.length && !sims.length) {
      candidates.delete(id)
      continue
    }
    if (sims.length && (!items.length || rand() < 0.65)) {
      q = generated(
        pick(sims, rand),
        Math.floor(rand() * 0x100000000),
        plan.difficulty === 'all' ? pick(['basic', 'advanced'] as const, rand) : plan.difficulty,
      )
    } else {
      q = items.map((q) => ({ q, s: (profile.seen[q.id] || 0) + rand() })).sort((a, b) => a.s - b.s)[0].q
      staticPool.splice(staticPool.indexOf(q), 1)
    }
    if (list.some((x) => x.stem === q.stem)) {
      failures++
      continue
    }
    list.push(q)
    topics[id] = (topics[id] || 0) + 1
    const mod = groupFor(id)
    modules[mod] = (modules[mod] || 0) + 1
  }
  return list
}
export function session(
  list: Question[],
  mode: Mode,
  name: string,
  minutes = 20,
  now = Date.now(),
): Session {
  if (!list.length) throw Error('当前筛选下没有可用题目')
  return {
    list,
    mode,
    name,
    answers: {},
    marked: [],
    index: 0,
    started: now,
    deadline: mode === 'exam' ? now + minutes * 60000 : undefined,
  }
}
const count = (prev: Count | undefined, correct: boolean) => ({
  total: (prev?.total || 0) + 1,
  correct: (prev?.correct || 0) + Number(correct),
})
export function record(
  profile: Profile,
  q: Question,
  answer: Answer | undefined,
  date = new Date(),
): Profile {
  const today = day(date),
    correct = grade(q, answer),
    old = profile.wrong[q.id]
  const wrong = { ...profile.wrong }
  if (!correct) {
    wrong[q.id] = { q, last: answer, errors: (old?.errors || 0) + 1, stage: 0, due: today, updated: today }
  } else if (old && dueNow(old, today)) {
    const stage = old.stage + 1
    wrong[q.id] = { ...old, stage, updated: today, due: day(date, stage === 1 ? 1 : 3) }
  }
  const schedule = profile.schedule
  const done = schedule?.date === today ? schedule.done : []
  const track =
    schedule &&
    today >= schedule.date &&
    today <= schedule.exam &&
    valid(q, answer) &&
    !done.includes(q.id) &&
    done.length < 200
  return {
    ...profile,
    ...(track ? { schedule: { ...schedule, date: today, done: [...done, q.id] } } : {}),
    wrong,
    days: { ...profile.days, [today]: count(profile.days[today], correct) },
    topics: { ...profile.topics, [q.topic]: count(profile.topics[q.topic], correct) },
    seen: q.scenario ? profile.seen : { ...profile.seen, [q.id]: (profile.seen[q.id] || 0) + 1 },
  }
}
// 交卷时锁定整卷，先结算客观题与空题，再逐题核对有作答的主观题。
// marked 同时记录已计入历史的题号，刷新或跨天继续自评不会重复记分。
export function mark(profile: Profile, now = Date.now()): Profile {
  const s = profile.current
  if (!s || s.ended || (s.mode === 'exam' && !s.submitted) || s.marked.includes(s.index)) return profile
  const q = s.list[s.index],
    value = s.answers[s.index]
  if (q.type === 'essay' && (!valid(q, value) || !essayOf(value)?.checks)) return profile
  const next = {
    ...record(profile, q, value, new Date(s.submitted ?? now)),
    current: { ...s, marked: [...s.marked, s.index] },
  }
  return s.submitted ? finish(next, now) : next
}
export function score(s: Session) {
  return s.list.filter((q, i) => grade(q, s.answers[i])).length
}
export function points(s: Session) {
  const total = s.list.reduce((n, q) => n + possible(q), 0)
  const got = s.list.reduce((n, q, i) => n + earned(q, s.answers[i]), 0)
  return { total, got, percent: Math.round((100 * got) / total) }
}
export function finish(profile: Profile, now = Date.now()): Profile {
  const s = profile.current
  if (!s || s.ended) return profile
  const end = s.submitted ?? Math.min(now, s.deadline ?? now)
  const marked = [...s.marked]
  const answers = { ...s.answers }
  let result = profile
  let first = -1
  s.list.forEach((q, i) => {
    if (marked.includes(i)) return
    const a = essayOf(answers[i])
    if (q.type === 'essay' && a?.text.trim()) {
      if (first < 0) first = i
      answers[i] = { ...a, checks: a.checks ?? [] }
    } else {
      result = record(result, q, answers[i], new Date(end))
      marked.push(i)
    }
  })
  if (first >= 0) return { ...result, current: { ...s, answers, marked, submitted: end, index: first } }
  const recent = { end, name: s.name, total: s.list.length, score: score(s), percent: points(s).percent }
  return {
    ...result,
    current: { ...s, ended: end, marked: s.list.map((_, i) => i) },
    recent: [recent, ...profile.recent].slice(0, 20),
  }
}
export function removePack(p: Profile, id: string): Profile {
  const prefix = 'pack:' + id + ':'
  return {
    ...p,
    packs: p.packs.filter((pack) => pack.id !== id),
    wrong: Object.fromEntries(Object.entries(p.wrong).filter(([k]) => !k.startsWith(prefix))),
    seen: Object.fromEntries(Object.entries(p.seen).filter(([k]) => !k.startsWith(prefix))),
    current: p.current?.list.some((q) => q.id.startsWith(prefix)) ? undefined : p.current,
  }
}
