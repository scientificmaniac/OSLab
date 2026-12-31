import { labs, run, round, type LabId, type Params, type Step, type Trace, type Visual } from '../engine'

export type Lane = { params: Params; trace: Trace }
export type Sample = { step: Step; before: Step; at: number; partial?: boolean; hold?: boolean }
export type Moment = { frames: Sample[]; clock?: number; label: string; different: boolean }
export type Program = { id: LabId; lanes: Lane[]; moments: Moment[] }
export const policies = (id: LabId) => labs[id].fields.find((f) => f.key === 'algo')?.options ?? []
const recommended: Partial<Record<LabId, string>> = {
  cpu: 'FCFS',
  mail: '非阻塞',
  fit: '最佳适应',
  page: 'FIFO',
  disk: 'SSTF',
  file: '链接分配',
}
export function alternative(id: LabId, primary: string) {
  const choice = recommended[id]
  return choice && choice !== primary ? choice : policies(id).find((o) => o !== primary)
}
function sample(lane: Lane, at: number, hold = false): Sample {
  const { steps } = lane.trace
  return { at, step: steps[at], before: steps[Math.max(0, at - 1)], hold }
}
export function timeline(step: Step) {
  if (step.visual?.type !== 'timeline') throw Error('缺少调度时间轴')
  return step.visual
}
export function diskState(step: Step) {
  if (step.visual?.type !== 'disk') throw Error('缺少磁头轨迹')
  return step.visual
}
export function slotState(step: Step) {
  if (step.visual?.type !== 'slots') throw Error('缺少分配状态')
  return step.visual
}
export const stat = (step: Step, n: number) => step.stats![n][1]
export function cpuTime(step: Step) {
  return Number(stat(step, 0))
}

// A time shared by two schedulers can lie strictly inside one dispatch.
// Cut only the visible prefix of that bar. Never reschedule, preempt or
// count a task as complete just because the *other* algorithm changed jobs.
export function cpuAt(lane: Lane, t: number): Sample {
  const steps = lane.trace.steps
  let lo = 0,
    hi = steps.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (cpuTime(steps[mid]) >= t) hi = mid
    else lo = mid + 1
  }
  const frame = sample(lane, lo)
  if (t === cpuTime(frame.step)) return frame
  if (lo === 0 || t > cpuTime(frame.step)) throw Error('时刻超出调度范围')
  const { step, before } = frame
  const visual = timeline(step),
    prior = timeline(before),
    active = visual.bars.at(-1)!
  const { start, id } = active
  const running = id !== '空闲' ? id : undefined
  const rows = before.table!.body.map((row) => {
    if (row[0] !== running) return row
    const copy = [...row]
    copy[4] = Number(row[4]) - (t - start)
    if (copy[5] === '—') copy[5] = start
    return copy
  })
  const ready = prior.ready.filter((p) => p !== running)
  const arriving = rows
    .filter((row) => Number(row[1]) > start && Number(row[1]) <= t)
    .sort((a, b) => Number(a[1]) - Number(b[1]))
  ready.push(...arriving.map((r) => String(r[0])))
  const projected: Step = {
    title: (running ?? 'CPU 空闲') + ' · ' + start + ' → ' + t + '（本段未结束）',
    why: running
      ? '两边同时看到时刻 ' +
        t +
        '。' +
        running +
        ' 从时刻 ' +
        start +
        ' 开始，本段已运行 ' +
        (t - start) +
        '，仍在使用 CPU。'
      : '尚无就绪进程，CPU 还在等待任务到达。',
    stats: [
      ['当前时刻', t],
      ['就绪进程', ready.join(' · ') || '无'],
      ['已完成', stat(before, 2)],
    ],
    table: { ...step.table!, body: rows },
    visual: { type: 'timeline', ready, running, bars: [...prior.bars, { ...active, end: t }] },
  }
  return { ...frame, partial: true, step: projected }
}
function differs(id: LabId, a: Sample, b: Sample) {
  const x = a.step,
    y = b.step
  if (id === 'cpu') return timeline(x).bars.at(-1)?.id !== timeline(y).bars.at(-1)?.id
  if (id === 'page' && x.visual?.type === 'pages' && y.visual?.type === 'pages') {
    const left = x.visual.columns.at(-1),
      right = y.visual.columns.at(-1)
    return left?.frames.join() !== right?.frames.join() || left?.fault !== right?.fault
  }
  if (id === 'disk') return stat(x, 0) !== stat(y, 0) || !!a.hold !== !!b.hold
  if (id === 'mail')
    return (
      x.stats?.some((item, i) => item[1] !== stat(y, i)) ||
      slotState(x).slots.join() !== slotState(y).slots.join()
    )
  return slotState(x).slots.join() !== slotState(y).slots.join() || x.title !== y.title
}
function units(id: LabId, s: Step) {
  return id === 'disk' ? diskState(s).served.length : Number(stat(s, 1))
}
const eventName: Partial<Record<LabId, string>> = {
  page: '次访问',
  file: '个数据块',
  fit: '次分配',
  mail: '次收发',
  disk: '个请求',
}
export function program(id: LabId, params: Params, second?: string): Program {
  const lab = labs[id]
  const lanes: Lane[] = [{ params, trace: run(lab, params) }]
  if (second) {
    if (second === params.algo || !policies(id).includes(second)) throw new Error('请选择两种不同的策略')
    const other = { ...params, algo: second }
    lanes.push({ params: other, trace: run(lab, other) })
  }
  const moments: Moment[] = []
  const append = (frames: Sample[], label: string, clock?: number) => {
    moments.push({
      frames,
      label,
      clock,
      different: frames.length === 2 && differs(id, frames[0], frames[1]),
    })
  }
  if (lanes.length === 1) {
    lanes[0].trace.steps.forEach((s, i) =>
      append([sample(lanes[0], i)], s.title, id === 'cpu' ? cpuTime(s) : undefined),
    )
  } else if (id === 'cpu') {
    const times = new Set(lanes.flatMap((l) => l.trace.steps.map(cpuTime)))
    for (const row of lanes[0].trace.steps[0].table!.body) times.add(Number(row[1]))
    for (const time of [...times].sort((a, b) => a - b))
      append(
        lanes.map((l) => cpuAt(l, time)),
        '时刻 ' + time,
        time,
      )
  } else if (id === 'disk' || id === 'file') {
    // Extra seek endpoints and the dedicated index block are real movements.
    // Pause the other lane there. A failed allocation stays final while the
    // other side can finish writing the remaining logical blocks.
    const cursor = [0, 0]
    const done = (k: number) => cursor[k] === lanes[k].trace.steps.length - 1
    append(
      lanes.map((l) => sample(l, 0)),
      '初始状态',
    )
    while (!done(0) || !done(1)) {
      const extra = lanes.map(
        ({ trace }, k) =>
          !done(k) && units(id, trace.steps[cursor[k] + 1]) === units(id, trace.steps[cursor[k]]),
      )
      const preparing = extra.some(Boolean)
      const frames = lanes.map((lane, k) => {
        const hold = done(k) || (preparing && !extra[k])
        if (!hold) cursor[k]++
        return sample(lane, cursor[k], hold)
      })
      const count = Math.max(...frames.map((f) => units(id, f.step)))
      const label = preparing
        ? id === 'disk'
          ? '端点移动 · 已服务 ' + count
          : '分配检查与索引准备'
        : '第 ' + count + ' ' + eventName[id]
      append(frames, label)
    }
  } else {
    lanes[0].trace.steps.forEach((_, i) =>
      append(
        lanes.map((l) => sample(l, i)),
        i ? '第 ' + i + ' ' + eventName[id] : '初始状态',
      ),
    )
  }
  return { id, lanes, moments }
}
export function firstDifference(p: Program, after = -1) {
  return p.moments.findIndex((m, i) => i > after && m.different)
}
// Preserve the learner's place even across temporarily invalid text input.
// Keep only coordinates, not a stale trace. A dispatch in progress maps back
// to its preceding real boundary when leaving the time-aligned view.
export type Bookmark = { at: number; finished: boolean; clock?: number; count?: number; extra?: number }
function countAt(p: Program, i: number) {
  return Math.max(...p.moments[i].frames.map((f) => units(p.id, f.step)))
}
export function bookmark(p: Program, i: number): Bookmark {
  const m = p.moments[i],
    point: Bookmark = { at: m.frames[0].at, clock: m.clock, finished: i === p.moments.length - 1 }
  if ((p.id === 'disk' || p.id === 'file') && p.lanes.length === 2) {
    const count = countAt(p, i)
    let first = i
    while (first > 0 && countAt(p, first - 1) === count) first--
    point.count = count
    point.extra = i - first
  }
  return point
}
export function remap(p: Program, point: Bookmark | number) {
  const last = p.moments.length - 1
  if (typeof point === 'number') return Math.min(point, last)
  if (point.finished) return last
  if (point.clock !== undefined) {
    const clock = point.clock
    for (let i = last; i >= 0; i--) if (p.moments[i].clock! <= clock) return i
    return 0
  }
  if (p.lanes.length === 2 && point.count !== undefined) {
    let at = p.moments.findIndex((_, i) => countAt(p, i) === point.count)
    if (at < 0) return last
    for (
      let extra = 0;
      extra < (point.extra ?? 0) && at < last && countAt(p, at + 1) === point.count;
      extra++
    )
      at++
    return at
  }
  const index = p.moments.findIndex((m) => m.frames[0].at === point.at)
  return index < 0 ? last : index
}
// A short, deterministic set of examples for the "same all the way" case.
// Verify a visible difference with the selected pair before offering any data.
const examples: Partial<Record<LabId, Params[]>> = {
  cpu: [{ jobs: '0 6 1; 1 7 2; 2 3 9; 5 1 5', q: '2' }],
  page: [
    { size: '3', refs: '0 1 2 3 1 4 1 2' },
    { size: '2', refs: '1 2 1 3 1' },
  ],
  disk: [{ head: '50', limit: '99', direction: '递增', refs: '33 90 49 70 10 20' }],
  fit: [{ holes: '300 500 200', asks: '180 480 270' }],
  file: [{ occupied: '1 4 9', size: '4' }],
  mail: [{ size: '1', events: 'R S S S R' }],
}
export function contrastData(id: LabId, a: string, b: string) {
  for (const row of [...(examples[id] ?? []), ...Object.values(labs[id].presets)]) {
    const candidate = { ...row, algo: a }
    if (firstDifference(program(id, candidate, b)) >= 0) return candidate
  }
  throw new Error('没有适用于这一组合的示例')
}
type Bars = Extract<Visual, { type: 'timeline' }>['bars']
export function liveMetric(id: LabId, s: Step) {
  switch (id) {
    case 'cpu':
      return '完成 ' + stat(s, 2)
    case 'page':
      return '缺页 ' + stat(s, 0) + ' · 置换 ' + stat(s, 2)
    case 'fit':
      return '最大空闲 ' + String(stat(s, 1)).split(' ')[0] + ' · 失败 ' + stat(s, 2)
    case 'file':
      return '已写 ' + stat(s, 1) + ' · 空闲 ' + stat(s, 0)
    case 'disk':
      return '累计 ' + stat(s, 1) + ' 格'
    case 'mail':
      return '交付 ' + stat(s, 0) + ' · 失败 ' + stat(s, 1)
    default:
      return ''
  }
}
const atCpu = (bars: Bars) => bars.at(-1)?.id ?? '准备'
function cpuChoice(l: Lane, f: Sample, from: number) {
  const { algo, q } = l.params,
    bar = timeline(f.step).bars.at(-1)!
  if (bar.id === '空闲') return algo + ' 暂时空闲'
  const id = bar.id
  if (bar.start < from) return algo + ' 让 ' + id + ' 继续，本段从时刻 ' + bar.start + ' 开始'
  const row = f.before.table!.body.find((r) => r[0] === id)!
  const wait = from - Number(row[1])
  switch (algo) {
    case 'RR':
      return 'RR 轮到队首 ' + id + '，最多运行 ' + Number(q) + ' 个时间单位'
    case 'SJF':
      return 'SJF 选 ' + id + '，服务时间最短（' + row[2] + '）'
    case 'SRTF':
      return 'SRTF 选 ' + id + '，剩余时间最短（' + row[4] + '）'
    case '优先权':
      return '优先权选 ' + id + '，优先数最小（' + row[3] + '）'
    case 'HRRN':
      return (
        'HRRN 选 ' +
        id +
        '，响应比最高（1 + ' +
        wait +
        ' ÷ ' +
        row[2] +
        ' ≈ ' +
        round(1 + wait / Number(row[2])) +
        '）'
      )
    default:
      return 'FCFS 选先到的 ' + id + '（时刻 ' + row[1] + ' 到达）'
  }
}
function pageAction(s: Step) {
  if (s.visual?.type !== 'pages') return ''
  const { columns } = s.visual,
    c = columns.at(-1)!,
    old = columns.at(-2)?.frames[c.index]
  if (!c.fault) return '直接命中框 ' + c.index
  if (old === undefined) return '装进空框 ' + c.index
  return '换出页 ' + old + '（框 ' + c.index + '）'
}
function pageInsight(p: Program, i: number, a: Step, b: Step) {
  const [x, y] = p.lanes.map((l) => l.params.algo)
  const look = pageAction(a),
    other = pageAction(b)
  const page = a.visual?.type === 'pages' ? a.visual.refs[i - 1] : undefined
  if (look === other)
    return (
      '访问页 ' +
      page +
      '，两边都' +
      look +
      '。' +
      (p.moments[i].different ? '其他页框仍有差别。' : '') +
      '目前累计缺页 ' +
      stat(a, 0) +
      ' 和 ' +
      stat(b, 0) +
      ' 次。'
    )
  return (
    '同样读页 ' +
    page +
    '，' +
    x +
    ' ' +
    look +
    '，' +
    y +
    ' ' +
    other +
    '。' +
    (stat(a, 0) === stat(b, 0)
      ? '缺页次数暂时相同，留意后面再读被换出的页。'
      : '累计缺页 ' + stat(a, 0) + ' 和 ' + stat(b, 0) + ' 次。')
  )
}
function actionsMatch(id: LabId) {
  switch (id) {
    case 'cpu':
      return '两边在每个时段都运行同一任务。可以试试让一个短任务晚到一步。'
    case 'page':
      return '两边的页框变化与命中情况一致。可以减少页框，或多次访问同一页。'
    case 'mail':
      return '这组指令没有触发等待或失败。试试先在空信箱接收一次。'
    case 'disk':
      return '两条路线重合。试试把请求分布在起点两侧。'
    case 'fit':
      return '两边挑中了相同的空闲区。试试让多个分区都能放下第一份请求。'
    default:
      return '这组数据的分配结果相同。试试在磁盘上多放几个分散的已占用块。'
  }
}
function difference(a: number, b: number, unit: string, goal: '少' | '多' = '少') {
  if (a === b) return '两边相同'
  const winner = (goal === '少' ? a < b : a > b) ? 'A' : 'B'
  return '图 ' + winner + ' ' + goal + ' ' + round(Math.abs(a - b)) + ' ' + unit
}
export function insight(p: Program, i: number): string {
  const { id, lanes, moments } = p,
    now = moments[i]
  const [a, b] = now.frames.map((f) => f.step)
  const [x, y] = lanes.map((l) => l.trace.metrics)
  const final = i === moments.length - 1
  if (!b) return a.why
  if (firstDifference(p) < 0 && i === 0) return actionsMatch(id)
  if (!i) {
    const start: Partial<Record<LabId, string>> = {
      cpu: '按同一时刻对齐。遇到任务到达、完成或时间片结束，两边会一起停下，正在运行的任务可以继续。',
      disk: '按已服务的请求数对齐。单独走到端点或从端点回绕时，另一边等一拍，额外路程仍计入。',
      page: '从空页框开始，每次读同一页。观察桌上第一次出现不同的书，再比较缺页次数。',
      file: '按写入的数据块数对齐。先占用索引块时，另一边会等一拍。分配失败的一侧会保留现场。',
      fit: '从相同的空闲区出发，每一步处理同一个请求。比较剩余总量和最大连续空间。',
      mail: '左右两侧依次收到同一条发送或接收指令。留意信箱满或空时，是等待还是返回失败。',
    }
    return start[id]!
  }
  if (final) {
    switch (id) {
      case 'cpu':
        return (
          '平均等待时间为 ' +
          x.wait +
          ' 和 ' +
          y.wait +
          '，' +
          difference(x.wait, y.wait, '个时间单位') +
          '。平均首次响应时间为 ' +
          x.response +
          ' 和 ' +
          y.response +
          '。'
        )
      case 'page':
        return (
          '缺页次数为 ' +
          x.faults +
          ' 和 ' +
          y.faults +
          '，' +
          difference(x.faults, y.faults, '次') +
          '。缺页率分别为 ' +
          x.rate +
          '% 和 ' +
          y.rate +
          '%。'
        )
      case 'disk':
        return (
          '总移动距离为 ' +
          x.total +
          ' 和 ' +
          y.total +
          '，' +
          difference(x.total, y.total, '格') +
          '。包括走到端点和回绕的路程。'
        )
      case 'fit':
        return (
          '分配失败 ' +
          x.failed +
          ' 次和 ' +
          y.failed +
          ' 次，' +
          difference(x.failed, y.failed, '次') +
          '。最长空闲区为 ' +
          x.largest +
          ' 和 ' +
          y.largest +
          ' KiB。'
        )
      case 'file':
        return x.success && y.success
          ? '两边都写入成功，共占用 ' +
              x.blocks +
              ' 和 ' +
              y.blocks +
              ' 块。' +
              (lanes.some((l) => l.params.algo === '索引分配')
                ? '索引块也占用磁盘空间。'
                : '链接分配还要在块内存放后继指针。')
          : !x.success && !y.success
            ? '两边都未写入。请检查总空闲量、连续空间与索引开销。'
            : '图 ' + (x.success ? 'A' : 'B') + ' 写入成功。另一个方案失败，保留原来的磁盘布局。'
      case 'mail':
        return (
          '已交付 ' +
          x.delivered +
          ' 和 ' +
          y.delivered +
          ' 条，仍等待 ' +
          x.waiting +
          ' 和 ' +
          y.waiting +
          ' 个，失败 ' +
          x.failed +
          ' 和 ' +
          y.failed +
          ' 次。等待中的请求仍可能被唤醒。'
        )
    }
  }
  if (id === 'cpu') {
    const left = atCpu(timeline(a).bars),
      right = atCpu(timeline(b).bars)
    const interval = moments[i - 1].clock + ' → ' + now.clock
    if (left !== right)
      return (
        interval +
        ' 这段时间，' +
        lanes.map((l, k) => cpuChoice(l, now.frames[k], moments[i - 1].clock!)).join('。') +
        '。'
      )
    return (
      interval +
      ' 这段时间，' +
      (left === '空闲'
        ? '两个 CPU 都空闲，等待进程到达。'
        : '两边都执行 ' +
          left +
          '。' +
          (now.frames.some((f) => f.partial)
            ? '标有“执行中”的一侧只截取到这个时刻，没有额外抢占。'
            : '看看下一次谁会先用上 CPU。'))
    )
  }
  if (id === 'disk') {
    const reasons = now.frames.map((f, k) =>
      f.hold
        ? '图 ' + (k ? 'B' : 'A') + ' 在柱面 ' + stat(f.step, 0) + ' 等一拍'
        : lanes[k].params.algo + ' ' + f.step.why.split('。')[0] + '，到 ' + stat(f.step, 0),
    )
    return (
      reasons.join('。') +
      '。' +
      (now.frames.some((f) => f.hold)
        ? '额外移动也计入路程。'
        : '都已处理 ' + diskState(a).served.length + ' 个请求。')
    )
  }
  if (id === 'page') return pageInsight(p, i, a, b)
  if (id === 'fit') {
    const job = Number(lanes[0].params.asks.trim().split(/[，,、\s]+/)[i - 1])
    const choice = (f: Sample) => {
      const target = slotState(f.step).selected![0]
      return target < 0
        ? '最大一块也只有 ' + stat(f.step, 1) + '，装不下'
        : '选区 ' +
            (target + 1) +
            '，从 ' +
            slotState(f.before).slots[target] +
            ' 减到 ' +
            slotState(f.step).slots[target]
    }
    return (
      '本次申请 ' + job + ' KiB。图 A ' + choice(now.frames[0]) + '。图 B ' + choice(now.frames[1]) + '。'
    )
  }
  if (id === 'mail')
    return now.different
      ? '检查等待队列。阻塞的请求可以在条件满足后自动继续，失败的请求则需要重新发起。'
      : '这一步两边的队列和统计结果相同。'
  return (
    '图 A 剩 ' +
    stat(a, 0) +
    ' 个空块，图 B 剩 ' +
    stat(b, 0) +
    ' 个空块。对照数据块编号，看位置和索引开销有什么不同。'
  )
}
