import { topics } from './topics'
import { assemble, day, dueNow, mistakes, groupFor, type Profile } from './study'
import type { Question } from './questions'

export const tracks = [
  { title: '进程与线程', ids: ['2.1', '2.2', '2.3', '2.4'] },
  { title: '同步与互斥', ids: ['3.1', '3.2', '3.4', '3.5', '3.3'] },
  { title: '调度与性能', ids: ['4.1', '4.2', '2.2'] },
  { title: '死锁与安全序列', ids: ['4.3', '4.4', '4.5', '3.3'] },
  { title: '地址转换与置换', ids: ['5.3', '5.4', '5.5', '6.1', '6.2'] },
  { title: '磁盘与文件', ids: ['7.4', '7.5', '8.2', '8.3', '8.4'] },
  { title: '中断与系统调用', ids: ['0.3', '0.4', '1.4', '2.3', '7.2'] },
  { title: '系统实现对照', ids: ['9.2', '10.3', '9.3', '10.4', '10.5'] },
]

export const stages = ['今日到期', '需巩固', '待检验', '复习间隔中', '较稳定'] as const
export function readiness(p: Profile, today = day()) {
  const pending = mistakes(p).filter((m) => m.stage < 3)
  const sections: { id: string; title: string }[] = [...topics]
  for (const pack of p.packs) {
    if (pack.format !== 'oslab-bank-extended') continue
    for (const c of pack.chapters) {
      const id = String(c.number)
      if (c.total && !sections.some((s) => s.id === id)) sections.push({ id, title: c.name })
    }
  }
  return sections
    .map((topic) => {
      const count = p.topics[topic.id]
      const open = pending.filter((m) => m.q.topic === topic.id)
      const due = open.filter((m) => dueNow(m, today))
      const rate = count?.total ? count.correct / count.total : 0
      const rank = due.length
        ? 0
        : open.length
          ? 3
          : !count?.total
            ? 2
            : count.total < 2 || rate < 0.8
              ? 1
              : 4
      return { topic, count, due, next: open.map((m) => m.due).sort()[0], rate, rank, stage: stages[rank] }
    })
    .sort((a, b) => a.rank - b.rank || a.rate - b.rate || b.due.length - a.due.length)
}

// 推荐只在到期时复现错题原快照，专题手动训练则允许提前多练，不改变复习间隔。
export function revisionSet(p: Profile, seed: number, ids?: string[], today = day()) {
  const rows = readiness(p, today).filter(({ topic, rank }) => (ids ? ids.includes(topic.id) : rank < 3))
  const result: Question[] = []
  const add = (q: Question) => {
    if (result.length < 5 && !result.some((x) => x.id === q.id || x.stem === q.stem)) result.push(q)
  }
  for (const row of rows) for (const m of row.due) add(m.q)
  const pools = []
  for (const { topic, due } of rows) {
    if (result.length === 5) break
    if (due.length && !ids) continue
    const list = assemble(
      p,
      {
        topic: topic.id,
        count: 5,
        source: 'mixed',
        modules: [groupFor(topic.id)],
        difficulty: 'all',
      },
      seed + pools.length,
    )
    pools.push(list)
    if (list.length) add(list[0])
  }
  if (ids) for (let i = 1; i < 5; i++) for (const pool of pools) if (pool[i]) add(pool[i])
  return result
}
