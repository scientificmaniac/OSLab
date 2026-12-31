import { check, field, integer, numbers, round, rows, type Lab, type Step } from './core'
export const cpu: Lab = {
  id: 'cpu',
  topic: '4.2',
  name: '处理机调度',
  description: '对比甘特图、等待时间和周转时间。',
  rule: '单核，无切换开销，进程只有一段 CPU 时间。并列按到达时间、输入顺序。RR 在片末先接纳新到达者，再将原进程放到队尾。优先数小者优先，只有 SRTF 和 RR 可抢占。',
  fields: [
    field('algo', '调度算法', undefined, ['FCFS', 'SJF', 'SRTF', 'RR', '优先权', 'HRRN']),
    field(
      'jobs',
      '进程参数',
      '每行或分号分隔一个进程，依次填到达时间、服务时间、优先数（可省略），均为 0～99，服务时间须大于 0。',
    ),
    field('q', '时间片', 'RR 使用，1～99'),
  ],
  presets: {
    错峰到达: { algo: 'RR', jobs: '0 5 3; 1 3 2; 2 1 1; 4 2 4', q: '2' },
    短作业插队: { algo: 'SRTF', jobs: '0 8; 1 4; 2 2; 12 3', q: '2' },
    空闲区间: { algo: 'FCFS', jobs: '1 3; 2 2; 9 3', q: '1' },
  },
  run({ algo, jobs, q }) {
    const quantum = integer(q, 1, 99)
    const all = rows(jobs).map((line, i) => {
      const raw = numbers(line, 3, 0, 99)
      check(raw.length >= 2 && raw[1] > 0, '每行至少填到达时间和正的服务时间')
      const [arrival, burst, priority = 1] = raw
      return { id: 'P' + (i + 1), arrival, burst, priority, left: burst, finish: -1, first: -1 }
    })
    const pending = [...all].sort((a, b) => a.arrival - b.arrival)
    const ready: typeof all = []
    let t = 0
    const steps: Step[] = []
    const bars: { id: string; start: number; end: number }[] = []
    const admit = () => {
      while (pending.length && pending[0].arrival <= t) ready.push(pending.shift()!)
    }
    const capture = (title: string, why: string, active?: (typeof all)[number]) => {
      steps.push({
        title,
        why,
        visual: { type: 'timeline', bars: [...bars], ready: ready.map((p) => p.id) },
        stats: [
          ['当前时刻', t],
          ['就绪进程', ready.map((p) => p.id).join(' · ') || '无'],
          ['已完成', all.filter((p) => p.finish >= 0).length + '/' + all.length],
        ],
        table: {
          head: ['进程', '到达', '服务', '优先数', '剩余', '首次运行', '完成', '周转', '等待', '带权周转'],
          body: all.map((p) => {
            const turnaround = p.finish - p.arrival
            return [
              p.id,
              p.arrival,
              p.burst,
              p.priority,
              p.left,
              p.first < 0 ? '—' : p.first,
              ...(p.finish < 0
                ? ['—', '—', '—', '—']
                : [p.finish, turnaround, turnaround - p.burst, round(turnaround / p.burst)]),
            ]
          }),
          active: active ? [all.indexOf(active)] : [],
        },
      })
    }
    const score = (p: (typeof all)[number]) => {
      switch (algo) {
        case 'SJF':
          return p.burst
        case 'SRTF':
          return p.left
        case '优先权':
          return p.priority
        case 'HRRN':
          return -(1 + (t - p.arrival) / p.burst)
        default:
          return p.arrival
      }
    }
    admit()
    capture('初始化就绪队列', '从时刻 0 开始，只有到达时间不大于当前时刻的进程可以参与调度。')
    while (ready.length || pending.length) {
      if (!ready.length) {
        const end = pending[0].arrival
        bars.push({ start: t, end, id: '空闲' })
        t = end
        admit()
        capture('等待进程到达', `此前没有就绪进程，CPU 空闲到时刻 ${t}。`)
        continue
      }
      const ordered =
        algo === 'RR'
          ? ready
          : [...ready].sort(
              (a, b) => score(a) - score(b) || a.arrival - b.arrival || all.indexOf(a) - all.indexOf(b),
            )
      const p = ordered[0]
      const why =
        algo === 'RR'
          ? `队首获得最多 ${quantum} 个时间单位`
          : algo === 'HRRN'
            ? `响应比最高，为 ${round(-score(p))}`
            : algo === '优先权'
              ? `优先数最小，为 ${p.priority}`
              : algo === 'SJF'
                ? '服务时间最短'
                : algo === 'SRTF'
                  ? '剩余时间最短'
                  : '最早到达'
      ready.splice(ready.indexOf(p), 1)
      if (p.first === -1) p.first = t
      const start = t
      const len = Math.min(
        p.left,
        algo === 'RR' ? quantum : algo === 'SRTF' && pending.length ? pending[0].arrival - t : p.left,
      )
      t += len
      p.left -= len
      bars.push({ id: p.id, start, end: t })
      admit()
      if (!p.left) p.finish = t
      else ready.push(p)
      capture(
        `${p.id} 运行 · ${start} → ${t}`,
        `${p.id} ${why}。运行 ${len} 个时间单位后${p.left ? (algo === 'RR' ? '时间片用尽，回到队尾' : '有新进程到达，重新比较剩余时间') : '完成，周转时间 = ' + t + ' − ' + p.arrival + ' = ' + (t - p.arrival)}。`,
        p,
      )
    }
    const mean = (f: (p: (typeof all)[number]) => number) =>
      round(all.reduce((s, p) => s + f(p), 0) / all.length)
    const metrics = {
      turn: mean((p) => p.finish - p.arrival),
      wait: mean((p) => p.finish - p.arrival - p.burst),
      response: mean((p) => p.first - p.arrival),
      weighted: mean((p) => (p.finish - p.arrival) / p.burst),
      finish: t,
    }
    return {
      steps,
      metrics,
      summary: `平均周转 ${metrics.turn}，平均等待 ${metrics.wait}，平均响应 ${metrics.response}，平均带权周转 ${metrics.weighted}。`,
    }
  },
}
