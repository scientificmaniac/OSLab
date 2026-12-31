import { check, field, integer, numbers, round, type Lab, type Step, type Cell } from './core'

export const page: Lab = {
  id: 'page',
  topic: '6.2',
  name: '页面置换',
  description: '按访问序列推演缺页、命中和淘汰。',
  rule: '初始页框为空，首次装入计缺页。OPT 并列选最小框号。简化 CLOCK 从框 0 开始，访问置 1，命中不移动指针，装入后指针前进一格。',
  fields: [
    field('algo', '置换算法', undefined, ['FIFO', 'LRU', 'OPT', 'CLOCK']),
    field('size', '页框数', '1～8'),
    field('refs', '页面访问序列', '最多 30 项，页号 0～99'),
  ],
  presets: {
    局部访问: { algo: 'LRU', size: '3', refs: '2 1 4 2 3 1 5 2 1 4' },
    'Belady 异常': { algo: 'FIFO', size: '3', refs: '1 2 3 4 1 2 5 1 2 3 4 5' },
    时钟扫描: { algo: 'CLOCK', size: '3', refs: '0 2 1 0 3 2 4 0 3 1' },
  },
  run(p) {
    const size = integer(p.size, 1, 8),
      refs = numbers(p.refs, 30, 0, 99)
    const frames: number[] = [],
      used: number[] = [],
      bits: number[] = []
    const columns: { fault: boolean; frames: Cell[]; index: number }[] = []
    let hand = 0,
      faults = 0,
      evictions = 0
    const steps: Step[] = []
    const snap = (title: string, why: string, cleared: number[] = []) =>
      steps.push({
        title,
        why,
        visual: {
          type: 'pages',
          refs,
          size,
          columns: [...columns],
          clock: p.algo === 'CLOCK' ? { hand, bits: [...bits], cleared } : undefined,
        },
        stats: [
          ['缺页', faults],
          ['命中', columns.length - faults],
          ['置换', evictions],
          ...(p.algo === 'CLOCK'
            ? ([
                ['指针', '框 ' + hand],
                ['访问位', bits.join(' ') || '—'],
              ] as [string, Cell][])
            : []),
        ],
      })
    snap('清空页框', '从左向右读入访问序列。空框可以直接装入，只有全部占满后才需要选择牺牲页。')
    refs.forEach((ref, i) => {
      let index = frames.indexOf(ref)
      const fault = index < 0
      const cleared: number[] = []
      let why = `页 ${ref} 已在框 ${index}，无需调入。`
      if (fault) {
        faults++
        if (frames.length < size) {
          index = frames.length
          why = `框 ${index} 空闲，直接装入页 ${ref}。这也算一次缺页。`
        } else {
          evictions++
          if (p.algo === 'FIFO') {
            index = hand
            why = '按装入次序，最早进入内存的是'
          } else if (p.algo === 'LRU') {
            index = used.indexOf(Math.min(...used))
            why = '回看访问历史，最久未被使用的是'
          } else if (p.algo === 'OPT') {
            const future = frames.map((n) => {
              const pos = refs.indexOf(n, i + 1)
              return pos < 0 ? Infinity : pos
            })
            index = future.indexOf(Math.max(...future))
            why = '向后看，最晚再用或不再使用的是'
          } else {
            while (bits[hand]) {
              bits[hand] = 0
              cleared.push(hand)
              hand = (hand + 1) % size
            }
            index = hand
            why =
              (cleared.length ? `将框 ${cleared.join('、')} 的访问位清零。` : '') + '遇到的首个 0 位对应'
          }
          why += `框 ${index} 的页 ${frames[index]}，换入页 ${ref}。`
        }
        frames[index] = ref
        hand = (index + 1) % size
      }
      used[index] = i
      bits[index] = 1
      columns.push({ fault, frames: [...frames], index })
      snap(`访问页 ${ref} · ${fault ? '缺页' : '命中'}`, why, cleared)
    })
    const rate = round((100 * faults) / refs.length)
    return {
      steps,
      metrics: { faults, evictions, rate, hits: refs.length - faults },
      summary: `共访问 ${refs.length} 次，缺页 ${faults} 次，置换 ${evictions} 次，缺页率 ${rate}%。`,
    }
  },
}
export const fit: Lab = {
  id: 'fit',
  topic: '5.2',
  name: '动态分区分配',
  description: '观察选择空闲区的策略如何影响碎片。',
  rule: '各空闲区按地址递增排列，区间之间有已占用空间。每次从所选区低地址端切分；同等条件选地址小者。失败后继续尝试下一请求，不回收、不紧凑。',
  fields: [
    field('algo', '适应算法', undefined, ['首次适应', '最佳适应', '最坏适应']),
    field('holes', '空闲区大小 / KiB', '按地址顺序，最多 10 个'),
    field('asks', '请求大小 / KiB', '最多 16 项'),
  ],
  presets: {
    分散空闲区: { algo: '首次适应', holes: '110 420 180 300 500', asks: '160 400 108 320' },
    外部碎片: { algo: '最佳适应', holes: '40 60 90', asks: '100 48 40' },
  },
  run(p) {
    const holes = numbers(p.holes, 10, 1),
      asks = numbers(p.asks, 16, 1),
      original = [...holes]
    let failed = 0
    const steps: Step[] = []
    const snap = (title: string, why: string, index = -1) =>
      steps.push({
        title,
        why,
        stats: [
          ['空闲总量', holes.reduce((a, b) => a + b) + ' KiB'],
          ['最大空闲区', Math.max(...holes) + ' KiB'],
          ['失败次数', failed],
        ],
        table: {
          head: ['分区', '原始大小', '已分配', '剩余 KiB'],
          body: holes.map((h, i) => ['区 ' + (i + 1), original[i], original[i] - h, h]),
          active: [index],
        },
        visual: { type: 'slots', slots: [...holes], selected: [index], caption: '各分区剩余空间 / KiB' },
      })
    snap('按起始地址排列', '每项代表一个独立的连续空闲区。')
    asks.forEach((a, i) => {
      const candidates = holes.map((_, j) => j).filter((j) => holes[j] >= a)
      if (p.algo !== '首次适应')
        candidates.sort((j, k) => (holes[j] - holes[k]) * (p.algo === '最佳适应' ? 1 : -1))
      const j = candidates[0]
      if (j === undefined) {
        failed++
        snap(
          `请求 ${i + 1} · 分配失败`,
          `没有独立空闲区能容纳 ${a} KiB。${holes.reduce((a, b) => a + b) >= a ? '总量足够，却被外部碎片隔开。' : '剩余总量不足。'}`,
        )
      } else {
        holes[j] -= a
        snap(
          `请求 ${i + 1} · 分到区 ${j + 1}`,
          `${p.algo}选中区 ${j + 1}，剩余 ${holes[j] + a} − ${a} = ${holes[j]} KiB。`,
          j,
        )
      }
    })
    return {
      steps,
      metrics: { failed, largest: Math.max(...holes) },
      summary: `分配成功 ${asks.length - failed} 次，失败 ${failed} 次，最大空闲区 ${Math.max(...holes)} KiB。`,
    }
  },
}
export const address: Lab = {
  id: 'address',
  topic: '5.3',
  name: '分页地址变换',
  description: '拆分逻辑地址，查页表并拼出物理地址。',
  rule: '地址按字节编址，从 0 开始。页大小单位为 KiB，1 KiB = 1024 B。页表下标就是页号，未驻留与超出页表范围分开处理。',
  fields: [
    field('size', '页面大小 / KiB', undefined, ['1', '2', '4', '8', '16']),
    field('logical', '逻辑地址 / B', '十进制非负整数'),
    field('table', '页表中的物理块号', '从第 0 页起填写，x 表示未驻留，最多 16 项'),
  ],
  presets: {
    正常访问: { size: '2', logical: '5337', table: '3 x 7 1 9' },
    缺页中断: { size: '1', logical: '2857', table: '3 1 x 2' },
    地址越界: { size: '4', logical: '16400', table: '3 8 0 9' },
  },
  run(p) {
    const size = Number(p.size) * 1024,
      logical = integer(p.logical, 0, 999999)
    const frames = p.table
      .trim()
      .split(/[\s,，]+/)
      .map((v) => (v.toLowerCase() === 'x' ? '未驻留' : integer(v)))
    check(frames.length <= 16, '最多可填 16 个页表项')
    const n = Math.floor(logical / size),
      offset = logical % size,
      frame = frames[n]
    const table = { head: ['页号', '物理块号'], body: frames.map((f, i) => [i, f]), active: [n] }
    const steps: Step[] = [
      {
        title: '拆分逻辑地址',
        why: `${logical} ÷ ${size} = ${n} 余 ${offset}。商是页号，余数是页内偏移。`,
        visual: { type: 'flow', labels: ['地址 ' + logical, '页号 ' + n, '偏移 ' + offset] },
      },
      {
        title: '检查页表边界',
        why: `页表长 ${frames.length}，合法页号为 0～${frames.length - 1}。${n >= frames.length ? '页号越界，终止转换。' : '页号合法，检查驻留位。'}`,
        table,
      },
    ]
    const metrics: Record<string, number> = { offset, page: n }
    if (n < frames.length) {
      if (typeof frame === 'number') {
        metrics.physical = frame * size + offset
        steps.push({
          title: '合成物理地址',
          why: `页号替换成物理块号，偏移不变。${frame} × ${size} + ${offset} = ${metrics.physical} B。`,
          table,
          visual: {
            type: 'flow',
            labels: ['块号 ' + frame, '偏移 ' + offset, '物理地址 ' + metrics.physical],
          },
        })
      } else
        steps.push({
          title: '触发缺页中断',
          why: '页号合法，但页面当前不在内存。调页并更新页表后才能重试。',
          table,
        })
    }
    return { steps, metrics, summary: steps.at(-1)!.why }
  },
}
