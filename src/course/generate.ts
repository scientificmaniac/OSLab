import { labs, simulate, type LabId, type Params } from '../engine'
import type { Question, Level } from './questions'
export function random(seed: number) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export const pick = <T>(a: readonly T[], rand: () => number) => a[Math.floor(rand() * a.length)]
export function generated(lab: LabId, seed: number, difficulty: Level = 'advanced'): Question {
  const rand = random(seed),
    int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))
  const sample = <T>(values: readonly T[]) => pick(values, rand)
  const seq = (n: number, min: number, max: number) =>
    Array.from({ length: n }, () => int(min, max)).join(' ')
  const hard = difficulty === 'advanced'
  function make(params: Params, metric: string, stem: string, reason: string, unit = ''): Question {
    const scenario = { lab, params }
    const t = simulate(scenario),
      answer = t.metrics[metric]
    if (!Number.isFinite(answer)) throw Error('无可用的推演结果')
    const explanation = reason + ' ' + t.summary
    return {
      id: `gen:${lab}:${difficulty}:${seed}`,
      type: 'number',
      topic: labs[lab].topic,
      stem,
      explanation,
      answer,
      difficulty,
      unit,
      scenario,
      metric,
    }
  }
  switch (lab) {
    case 'process': {
      const events =
        '接纳 调度 ' +
        Array.from({ length: int(2, hard ? 6 : 3) }, () => sample(['等待 唤醒 调度', '抢占 调度'])).join(
          ' ',
        ) +
        ' 退出'
      const runs = rand() < 0.5
      return make(
        { events },
        runs ? 'runs' : 'blocks',
        `一个新建进程依次经历以下事件。\n${events.replaceAll(' ', ' → ')}\n统计它${runs ? '从就绪变为运行' : '从运行变为阻塞'}的次数。`,
        runs ? '每次调度成功都获得一次 CPU。' : '只有等待事件会让它阻塞，抢占后仍就绪。',
        '次',
      )
    }
    case 'buffer': {
      const size = String(int(1, 4)),
        events = Array.from({ length: hard ? 9 : 5 }, () => sample(['P', 'C'])).join(' ')
      return make(
        { size, events },
        hard ? 'blocked' : 'items',
        `空缓冲区容量 ${size}。以下每个 P 是一次生产请求，C 是一次消费请求，分别来自独立线程。资源不够就阻塞，被唤醒者优先完成。\n${events}\n${hard ? '总共发生几次资源不足导致的阻塞（含后来被唤醒的）？' : '最后缓冲区中有几件产品？'}`,
        '满时生产要等空位，空时消费要等产品。新释放的许可优先给等待者。',
        hard ? '次' : '件',
      )
    }
    case 'mail': {
      const size = String(int(1, 3)),
        events = Array.from({ length: hard ? 12 : 7 }, () => sample(['S', 'R'])).join(' ')
      return make(
        { size, events, algo: '非阻塞' },
        'failed',
        `容量为 ${size} 的空信箱，依次执行以下非阻塞操作。S 发一条，R 收一条，每次失败后不重试。\n${events}\n一共有几次操作立即失败？`,
        '空时接收、满时发送均失败，不改变信箱内容。',
        '次',
      )
    }
    case 'cpu': {
      const algo = sample(hard ? ['RR', 'SRTF', 'SJF', 'HRRN'] : ['FCFS', 'SJF']),
        q = String(int(1, 3))
      const pairs = Array.from({ length: hard ? 4 : 2 }, (_, i) => [i * int(1, 2), int(1, 7)])
      const jobs = pairs.map((a) => a.join(' ')).join(';')
      const wait = rand() < 0.5
      return make(
        { jobs, q, algo },
        wait ? 'wait' : 'turn',
        `单核 ${algo}${algo === 'RR' ? '，时间片为 ' + q + '，片末新到达的进程先于原进程入队' : ''}，无 I/O 和切换开销。进程（到达，服务）如下。\n${pairs.map(([a, b], i) => `P${i + 1} (${a}, ${b})`).join('，')}。\n同分按到达再按编号，求平均${wait ? '等待' : '周转'}时间。`,
        wait ? '等待 = 完成 − 到达 − 服务，再对所有进程取平均。' : '周转 = 完成 − 到达，再取平均。',
      )
    }
    case 'banker': {
      const a = int(1, 4),
        b = int(1, 4),
        x = int(1, 4),
        y = int(1, 4)
      const params = {
        free: `${a} ${b}`,
        max: `${x + a + int(0, 1)} ${y + b}; ${x + a + 1} ${y + b + 1}`,
        alloc: `${x} ${y}; 1 1`,
        request: '',
      }
      return make(
        params,
        hard ? 'count' : 'safe',
        `两类资源，Available = (${a}, ${b})。按 P1、P2 排列，行以分号分隔。\nMax = [${params.max}]，Allocation = [${params.alloc}]。\n${hard ? '反复模拟能完成的进程直到无法继续，一共有几个进程能模拟完成？' : '能否找到安全序列？安全填 1，不安全填 0。'}`,
        '计算 Need。先尝试 P1，仅在两类资源都满足时才可完成，并把其 Allocation 加回 Work。',
      )
    }
    case 'fit': {
      const holes = seq(4, 20, 90),
        asks = seq(hard ? 5 : 3, 18, 65),
        algo = sample(['首次适应', '最佳适应', '最坏适应'])
      return make(
        { holes, asks, algo },
        'largest',
        `独立空闲区按地址升序，大小为 ${holes} KiB。依次申请 ${asks} KiB。用${algo}，失败则跳过，不回收。同等大小先用低地址。最后最大空闲区有多大？`,
        '每次只从一个足够大的块中扣除请求量，不跨空闲区合并。',
        'KiB',
      )
    }
    case 'address': {
      const size = sample(hard ? [2, 4, 8] : [1, 2]),
        n = int(0, 4),
        offset = int(0, size * 1024 - 1)
      const logical = n * size * 1024 + offset
      const frames = Array.from({ length: 5 }, (_, i) => i * 5 + int(0, 4)).reverse()
      return make(
        { size: String(size), logical: String(logical), table: frames.join(' ') },
        'physical',
        `按字节编址，页大小为 ${size} KiB。从页 0 开始，页表中的物理块号为 ${frames.join('、')}。逻辑地址 ${logical} 对应的十进制物理地址是多少？`,
        `页号 ${n}，偏移 ${offset}。`,
        'B',
      )
    }
    case 'page': {
      const size = String(int(2, 4)),
        refs = seq(hard ? 12 : 8, 0, 5),
        algo = sample(hard ? ['CLOCK', 'LRU', 'OPT', 'FIFO'] : ['FIFO', 'LRU'])
      return make(
        { size, refs, algo },
        'faults',
        `初始有 ${size} 个空页框，按 ${algo} 置换，访问序列如下。\n${refs}\n${algo === 'CLOCK' ? '访问置 1，命中不移指针，装入后前进一格。' : ''}求缺页次数（首次装入也计入）。`,
        '访问时若该页不在任何页框中，就记一次缺页。',
        '次',
      )
    }
    case 'disk': {
      const algo = sample(hard ? ['SSTF', 'SCAN', 'C-SCAN', 'LOOK', 'C-LOOK'] : ['FCFS', 'SSTF'])
      const direction = sample(['递增', '递减']),
        head = String(int(35, 75)),
        refs = seq(hard ? 6 : 4, 1, 99)
      return make(
        { limit: '100', algo, direction, head, refs },
        'total',
        `柱面范围 0～100，磁头从 ${head} 出发。所有请求均已到达，按 ${algo} 处理以下队列。\n${refs}\n${algo === 'FCFS' ? '按输入顺序。' : algo === 'SSTF' ? '同距按输入顺序。' : '初始方向' + direction + '，只在另一侧还有请求时折返或回绕，回绕计入距离。'}求总移动量。`,
        '从起点开始，累加连续两个位置之差的绝对值。',
        '个柱面',
      )
    }
    case 'file': {
      const algo = sample(['链接分配', '索引分配']),
        size = String(int(3, 9)),
        occupied = [0, 1, 2, 3, 4].map((i) => i * 3 + int(0, 2)).join(' ')
      return make(
        { algo, size, occupied },
        hard ? 'last' : 'blocks',
        `磁盘共 24 块，编号 0～23。已占用块号为 ${occupied}。文件需 ${size} 个数据块，采用${algo}，按块号从小到大取空闲块。${algo === '索引分配' ? '先分配单独的一个索引块。' : '指针已计入块内开销。'}${hard ? '最后一个数据块的物理块号是多少？' : '总共要新占用多少块？'}`,
        '跳过所有已占位置，再按分配顺序计数。',
      )
    }
  }
}
