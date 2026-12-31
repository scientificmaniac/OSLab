import { field, integer, numbers, round, check, type Trace, type Lab, type Step } from './core'
export const disk: Lab = {
  id: 'disk',
  topic: '7.4',
  name: '磁盘调度',
  description: '跟随磁头移动，比较总寻道长度。',
  rule: '请求均已到达，起点请求先就地处理（FCFS 严格按输入顺序）。SSTF 同距按原序。SCAN 和 C-SCAN 仅在另一侧还有请求时到达物理端点，LOOK 在最远请求处折返。循环回绕距离也计入总量。',
  fields: [
    field('algo', '调度算法', undefined, ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK']),
    field('head', '磁头起点'),
    field('limit', '最大柱面号', '最小柱面为 0'),
    field('direction', '初始方向', undefined, ['递增', '递减']),
    field('refs', '请求队列', '最多 20 项，可重复'),
  ],
  presets: {
    双向请求: { algo: 'SCAN', head: '58', limit: '199', direction: '递增', refs: '84 12 153 39 90 18 160' },
    循环扫描: { algo: 'C-LOOK', head: '105', limit: '199', direction: '递减', refs: '35 160 8 96 155 82' },
    重复柱面: { algo: 'SSTF', head: '50', limit: '99', direction: '递增', refs: '50 30 70 30 90' },
  },
  run(p): Trace {
    const limit = integer(p.limit, 1),
      head = integer(p.head, 0, limit),
      refs = numbers(p.refs, 20, 0, limit)
    let current = head,
      total = 0,
      count = 0
    const served: number[] = []
    const points = [head],
      steps: Step[] = []
    const snap = (title: string, why: string) =>
      steps.push({
        title,
        why,
        visual: { type: 'disk', points: [...points], limit, served: [...served] },
        stats: [
          ['当前柱面', current],
          ['累计移动', total],
          ['已服务', count + '/' + refs.length],
        ],
      })
    snap('定位初始磁头', `磁头位于柱面 ${head}，队列为 ${refs.join('、')}。`)
    function move(dest: number, reason: string, serve = true) {
      if (!serve && current === dest) return
      const d = Math.abs(current - dest)
      total += d
      points.push(dest)
      if (serve) {
        count++
        served.push(dest)
      }
      const from = current
      current = dest
      snap(
        `${serve ? '服务柱面' : '移动到端点'} ${dest}`,
        `${reason}。本次移动 |${dest} − ${from}| = ${d}，累计 ${total}。`,
      )
    }
    if (p.algo === 'FCFS') refs.forEach((n) => move(n, '按请求进入队列的顺序处理'))
    else if (p.algo === 'SSTF') {
      const todo = [...refs]
      while (todo.length) {
        const next = todo.reduce((a, b) => (Math.abs(current - b) < Math.abs(current - a) ? b : a))
        todo.splice(todo.indexOf(next), 1)
        move(next, '选择与磁头距离最近的未服务请求')
      }
    } else {
      const dir = p.direction === '递增' ? 1 : -1,
        circular = p.algo.startsWith('C-')
      const order = (a: number, b: number) => (a - b) * dir
      refs
        .filter((n) => order(n, head) >= 0)
        .sort(order)
        .forEach((n) => move(n, '沿初始方向服务'))
      const back = refs.filter((n) => order(n, head) < 0).sort(order)
      if (back.length) {
        if (p.algo.endsWith('SCAN')) {
          const end = dir === 1 ? limit : 0
          move(end, '到达该方向的物理端点', false)
          if (circular) move(limit - end, '回绕到另一端，途中不服务', false)
        }
        if (!circular) back.reverse()
        back.forEach((n, i) =>
          move(
            n,
            circular
              ? p.algo === 'C-LOOK' && i === 0
                ? '回绕到另一侧最远请求'
                : '保持原方向服务'
              : '反向扫描',
          ),
        )
      }
    }
    const average = round(total / refs.length)
    return {
      steps,
      metrics: { total, average },
      summary: `路线 ${points.join(' → ')}。总移动量 ${total}，平均每个请求移动 ${average} 个柱面。`,
    }
  },
}
export const file: Lab = {
  id: 'file',
  topic: '8.4',
  name: '文件空间分配',
  description: '比较连续、链接和索引三种分配方式。',
  rule: '磁盘共 24 块（0～23）。从低地址开始选块。链接指针存放在数据块内，输入大小已经换算成数据块数。单级索引额外占一块，足以容纳所有指针。忽略目录开销。',
  fields: [
    field('algo', '分配方式', undefined, ['连续分配', '链接分配', '索引分配']),
    field('occupied', '已占用块号', '空格分隔，可留空'),
    field('size', '需要的数据块数', '1～24'),
  ],
  presets: {
    零散空间: { algo: '索引分配', occupied: '0 2 4 7 9 10 14 17 21', size: '5' },
    连续空间不足: { algo: '连续分配', occupied: '3 7 11 15 19 23', size: '4' },
    空白磁盘: { algo: '链接分配', occupied: '', size: '6' },
  },
  run(p): Trace {
    const used = p.occupied.trim() ? numbers(p.occupied, 24, 0, 23) : []
    check(new Set(used).size === used.length, '已占用块号不能重复')
    const slots: string[] = Array.from({ length: 24 }, (_, n) => (used.includes(n) ? '占用' : '空闲'))
    const free = slots.flatMap((s, n) => (s === '空闲' ? [n] : []))
    const size = integer(p.size, 1, 24),
      indexed = p.algo === '索引分配',
      linked = p.algo === '链接分配'
    const steps: Step[] = [],
      data: number[] = []
    const snap = (title: string, why: string, selected: number[] = []) =>
      steps.push({
        title,
        why,
        visual: { type: 'slots', slots: [...slots], selected, caption: '磁盘块 · D 表示文件的逻辑数据块' },
        stats: [
          ['空闲块', slots.filter((v) => v === '空闲').length],
          ['已写数据块', data.length],
          ['索引块', slots.indexOf('索引') === -1 ? '无' : slots.indexOf('索引')],
        ],
        table: data.length
          ? {
              head: ['逻辑块', '物理块', linked ? '后继块' : indexed ? '索引项' : '起点 + 偏移'],
              body: data.map((b, i) => [
                'D' + i,
                b,
                linked ? (data[i + 1] ?? '结束') : indexed ? `[${i}] → ${b}` : `${data[0]} + ${i}`,
              ]),
            }
          : undefined,
      })
    snap('读取空闲块位图', `需 ${size} 个数据块${indexed ? '和 1 个索引块' : ''}。`)
    const start = free.findIndex((b, i) => free[i + size - 1] === b + size - 1)
    if (free.length < size + Number(indexed) || (!linked && !indexed && start < 0)) {
      const summary =
        free.length < size + Number(indexed) ? '空闲块总数不足。' : '空闲总量足够，但没有足够长的连续空间。'
      snap('无法分配', summary)
      return { steps, summary, metrics: { success: 0, blocks: 0 } }
    }
    if (indexed) {
      const block = free.shift()!
      slots[block] = '索引'
      snap('建立索引块', `先用块 ${block} 存放指针。该块不装文件正文。`, [block])
    }
    for (let i = 0; i < size; i++) {
      const block = free[(indexed || linked ? 0 : start) + i]
      slots[block] = 'D' + i
      data.push(block)
      snap(
        `D${i} → 块 ${block}`,
        indexed
          ? `在索引块中写入第 ${i} 项，指向物理块 ${block}。`
          : linked
            ? i
              ? `更新块 ${data[i - 1]} 的后继指针，指向块 ${block}。`
              : '记录首块位置。'
            : `从首块 ${data[0]} 加偏移 ${i}，定位到块 ${block}。`,
        [block],
      )
    }
    const blocks = size + Number(indexed)
    return {
      steps,
      summary: `数据分布为 ${data.join(' → ')}。共占用 ${blocks} 块。`,
      metrics: { success: 1, blocks, last: data.at(-1)! },
    }
  },
}
