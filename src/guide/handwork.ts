import type { LabId, Params, Step } from '../engine'
import { stateNames } from '../engine/process'

// Keep the example on the worksheet tied to the current simulation snapshots.
// In a story, "before" can be several engine instructions earlier.
export type Handwork = { first: string; second: string; line: string }
const link = (first: string, second: string, line: string): Handwork => ({ first, second, line })
const stat = (s: Step, i: number) => s.stats![i][1]
const bits = (s: Step) =>
  s
    .stats!.slice(0, 3)
    .map((x) => x[1])
    .join(', ')
const slots = (s: Step) => (s.visual?.type === 'slots' ? s.visual.slots : [])
const occupied = (s: Step) => slots(s).filter((v) => v !== '—')
const queue = (s: Step) => occupied(s).join(' · ') || '空信箱'
const numbers = (s: string) =>
  s
    .trim()
    .split(/[，,、\s]+/)
    .map(Number)
export function handwork(id: LabId, p: Params, at: number, s: Step, before: Step): Handwork {
  const v = s.visual
  switch (id) {
    case 'process': {
      if (v?.type !== 'states') break
      const why = [
        '创建进程控制块 PCB，填入进程标识与初始状态。',
        '只要系统分配 CPU 就能运行，这就是就绪。',
        '只有运行态占用 CPU。记下本次调度，累计获得 CPU ' + (s.stats?.[1][1] ?? '0 次') + '。',
        '运行时等待 I/O，先让出处理器。I/O 完成后先回到就绪。',
        '进程终止，释放资源。',
      ]
      return link(
        !at ? '程序文件' : stateNames[v.previous ?? v.state],
        stateNames[v.state],
        at && v.previous === undefined ? s.why : why[v.state],
      )
    }
    case 'buffer': {
      const waiting = stat(s, 3)
      return link(
        '(' + bits(before) + ')',
        '(' + bits(s) + ')',
        '依次填空位 empty、产品 full、钥匙 mutex。柜中实有 ' +
          occupied(s).length +
          ' 个产品。' +
          (waiting === '无'
            ? '当前没有线程在等待。'
            : '负值的绝对值表示等待数，正在等的是 ' + waiting + '。'),
      )
    }
    case 'mail': {
      return link(
        queue(before),
        queue(s),
        '从左到右写队列，先到先取。已交付 ' +
          stat(s, 0) +
          ' 条，失败 ' +
          stat(s, 1) +
          ' 次，等待者为' +
          (stat(s, 2) === '无' ? '空。' : ' ' + stat(s, 2) + '。'),
      )
    }
    case 'cpu': {
      if (v?.type !== 'timeline') break
      const recent = v.bars.at(-1)
      if (!recent)
        return link(
          '时刻 0',
          '就绪 · ' + stat(s, 1),
          '先按到达时刻排队。计算等待时间时，从周转时间中扣掉真正运行的时间。',
        )
      const duration = recent.end - recent.start
      if (recent.id === '空闲')
        return link(
          '时刻 ' + recent.start,
          '时刻 ' + recent.end,
          '这段空闲长 ' + duration + '，没有任务可以运行。还没到达的进程不累计等待。',
        )
      const row = s.table!.body.find((r) => r[0] === recent.id)!
      const left = Number(row[4])
      return link(
        recent.id + ' 剩 ' + (left + duration),
        '剩 ' + left,
        left
          ? '本段运行 ' +
              recent.end +
              ' − ' +
              recent.start +
              ' = ' +
              duration +
              '，还需 ' +
              (left + duration) +
              ' − ' +
              duration +
              ' = ' +
              left +
              '。'
          : '周转 = 完成 − 到达 = ' +
              recent.end +
              ' − ' +
              row[1] +
              ' = ' +
              row[7] +
              '。等待 = 周转 − 服务 = ' +
              row[7] +
              ' − ' +
              row[2] +
              ' = ' +
              row[8] +
              '。',
      )
    }
    case 'banker': {
      const row = s.table!.body[Math.max(0, s.table!.active?.[0] ?? 0)]
      const stock = String(stat(s, 0))
      const decision = s.stats![0][0] === '实际 Available'
      return link(
        String(before.stats![0][0]) + ' ' + stat(before, 0),
        String(s.stats![0][0]) + ' ' + stock,
        decision
          ? '实际可用量按批准或撤销后的分配计算。检查中假设归还的资源不能直接计入。'
          : row[4] === '已完成' && s.table!.active?.[0] !== -1
            ? row[0] +
              ' 可完成。模拟归还后，Work = ' +
              stat(before, 0) +
              ' + ' +
              row[2] +
              ' = ' +
              stock +
              '。'
            : row[0] +
              ' 的 Need = 最大量 − 已分配 = ' +
              row[1] +
              ' − ' +
              row[2] +
              ' = ' +
              row[3] +
              '。每类资源的需求都不超过 Work，才可保证它能完成。',
      )
    }
    case 'fit': {
      const left = slots(s).map(Number),
        right = slots(before).map(Number)
      const j = v?.type === 'slots' ? v.selected![0] : -1
      const request = numbers(p.asks)[at - 1]
      const format = (a: number[]) => a.join(' · ')
      return link(
        format(right),
        format(left),
        !at
          ? '依地址顺序写出各空闲区大小，单位 KiB。区间之间已有其他任务，不能相加后一起用。'
          : j < 0
            ? '最大空闲区 ' + Math.max(...left) + ' KiB < 请求 ' + request + ' KiB。分配失败，空闲表不变。'
            : '第 ' +
              (j + 1) +
              ' 区剩余 ' +
              right[j] +
              ' − ' +
              request +
              ' = ' +
              left[j] +
              ' KiB。其他区保持不变。',
      )
    }
    case 'address': {
      const size = Number(p.size) * 1024,
        n = Math.floor(Number(p.logical) / size),
        offset = Number(p.logical) % size
      if (!at)
        return link(
          p.logical + ' B',
          '页 ' + n + '，偏移 ' + offset,
          p.logical + ' ÷ ' + size + ' = ' + n + ' 余 ' + offset + '。页号取整商，偏移取余数。',
        )
      const block = s.table!.body[n]?.[1]
      if (block === undefined)
        return link('页 ' + n, '越界', '合法页号从 0 到 ' + (s.table!.body.length - 1) + '，停止查表。')
      if (block === '未驻留')
        return link('页 ' + n, '缺页', '合法页还没有驻留。调页完成后重试，偏移仍为 ' + offset + '。')
      return link(
        '页 ' + n,
        '块 ' + block,
        '物理地址 = 块号 × 页大小 + 偏移 = ' +
          block +
          ' × ' +
          size +
          ' + ' +
          offset +
          ' = ' +
          (Number(block) * size + offset) +
          ' B。',
      )
    }
    case 'page': {
      if (v?.type !== 'pages') break
      const col = v.columns.at(-1)
      if (!col)
        return link(
          '内存空着',
          v.size + ' 个页框',
          '先画 ' + v.size + ' 行，按访问顺序从左往右填。装入空框也计一次缺页。',
        )
      const old = v.columns.at(-2)?.frames[col.index]
      const total = Number(stat(s, 0))
      return link(
        '框 ' + col.index + ' · ' + (old === undefined ? '空' : '页 ' + old),
        '框 ' + col.index + ' · 页 ' + col.frames[col.index],
        !col.fault
          ? '命中，其他位置也照抄。缺页仍为 ' + total + ' 次，置换仍为 ' + stat(s, 2) + ' 次。'
          : (old === undefined ? '有空框，只增加缺页次数。' : '原框非空，还要记一次置换。') +
              '缺页 ' +
              (total - 1) +
              ' + 1 = ' +
              total +
              ' 次，累计置换 ' +
              stat(s, 2) +
              ' 次。',
      )
    }
    case 'disk': {
      if (v?.type !== 'disk') break
      const now = v.points.at(-1)!,
        from = v.points.at(-2)
      if (from === undefined)
        return link('起点 ' + now, '累计 0', '写下起点，依次连接经过的柱面。每一段都取两端编号差的绝对值。')
      return link(
        '柱面 ' + from,
        '柱面 ' + now,
        '累计距离 = ' +
          stat(before, 1) +
          ' + |' +
          now +
          ' − ' +
          from +
          '| = ' +
          stat(s, 1) +
          '。折返和回绕也要计入。',
      )
    }
    case 'file': {
      const extra = p.algo === '索引分配' ? 1 : 0
      const row = s.table?.body.at(-1)
      return link(
        '空闲 ' + stat(before, 0) + ' 块',
        '空闲 ' + stat(s, 0) + ' 块',
        row
          ? row[0] +
              ' 放在物理块 ' +
              row[1] +
              '。当前写入 ' +
              stat(s, 1) +
              ' 个数据块，另有 ' +
              extra +
              ' 个索引块。'
          : '本次需要 ' +
              p.size +
              ' 个数据块 + ' +
              extra +
              ' 个索引块 = ' +
              (Number(p.size) + extra) +
              ' 块。' +
              (p.algo === '连续分配' ? '连续分配还要确认空闲块相邻。' : '数据块允许分散。'),
      )
    }
  }
  throw new Error('实验与可视化类型不匹配')
}
