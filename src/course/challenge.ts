import { labs, simulate, type Scenario } from '../engine'
import { stateNames } from '../engine/process'
import type { Question } from './questions'

// Choose checkpoints from the same immutable trace used by the player.
// Each prompt is self-contained so an archived mistake survives later edits to the lab.
export function challenge(scenario: Scenario): Question[] {
  const lab = labs[scenario.lab],
    p = scenario.params
  const { steps, metrics, summary } = simulate(scenario),
    end = steps.length - 1
  const values = lab.fields
    .filter((f) => f.key !== 'q' || p.algo === 'RR')
    .map((f) => f.label + '　' + (p[f.key].trim() || '无'))
    .join('\n')
  const hints: Partial<Record<typeof lab.id, string>> = {
    cpu: '各行或分号分隔的进程从 P1 编号。每行依次为到达、服务和可选的优先数。进程只有一段 CPU 服务。',
    file: '需要的块数仅指数据块。物理块号从 0 开始。',
    mail: 'S 发送一条新消息，R 接收一条。信箱初始为空。',
    buffer: '缓冲区初始为空。P 表示生产请求，C 表示消费请求。操作序列按请求到达次序给出。',
    banker: '各行用换行或分号分隔，请求的首个数字为进程编号。',
    fit: '按地址递增列出各独立空闲区。',
  }
  const questions: Question[] = []
  function add(step: number, prompt: string, answer: number, explain?: string, options?: string[]) {
    const base = {
      id: 'lab:' + scenario.lab + ':' + new URLSearchParams(p).toString() + ':' + questions.length,
      topic: lab.topic,
      difficulty: 'advanced' as const,
      scenario,
      step,
      stem: values + '\n\n' + prompt,
      note: [hints[scenario.lab], lab.rule].filter(Boolean).join(''),
      explanation: `第 ${step} 步 · ${steps[step].title}\n${explain || steps[step].why}`,
    }
    questions.push(
      options
        ? { ...base, type: 'single', options, answer: [answer] }
        : { ...base, type: 'number', answer },
    )
  }
  const mid = Math.ceil(end / 2)
  switch (scenario.lab) {
    case 'process': {
      const v = steps[mid].visual
      if (v?.type === 'states')
        add(mid, `处理到第 ${mid} 个事件后，进程是什么状态？`, v.state, undefined, stateNames)
      add(end, '推演停止时，一共成功获得多少次 CPU？', metrics.runs, summary)
      break
    }
    case 'cpu': {
      const last = steps[end].table!
      const col = last.head.indexOf('完成')
      const finish = Number(last.body[0][col])
      const stop = steps.findIndex((s) => s.table?.body[0][col] === finish)
      add(stop, 'P1 在什么时刻完成？', finish)
      add(
        end,
        '求全部进程的平均等待时间。若有需要，四舍五入保留两位小数。',
        metrics.wait,
        '对每个进程用完成时刻减到达和服务，最后取平均。' + summary,
      )
      break
    }
    case 'page': {
      const v = steps[mid].visual
      if (v?.type === 'pages') {
        const c = v.columns[mid - 1]
        add(
          mid,
          `第 ${mid} 次访问刚结束时，本次访问的页在几号框中？框从 0 编号，空框从低到高使用。`,
          c.index,
        )
      }
      add(end, '给定序列访问结束时，实际发生过几次页面置换（不含装入空框）？', metrics.evictions, summary)
      break
    }
    case 'disk': {
      const v = steps[mid].visual
      if (v?.type === 'disk') {
        const path = v.points.slice(0, -1).join(' → ')
        add(
          mid,
          `磁头已走过的路线为 ${path}（含起点和端点，每服务一个请求记一次，重复位置也记录）。下一步到达的柱面号是多少？`,
          v.points.at(-1)!,
        )
      }
      add(end, '从起点到服务完最后一个请求，磁头总共移动多少个柱面？', metrics.total, summary)
      break
    }
    case 'buffer': {
      add(end, '全部请求处理到无法继续时，仍然等待资源的线程有几个？', metrics.waiting, summary)
      add(
        end,
        '此时记录型信号量 full 的值是多少（可能为负）？',
        metrics.full,
        '从 0 开始，每次消费请求先减 1，成功生产后加 1。唤醒后不再重复执行 P(full)。',
      )
      break
    }
    case 'mail': {
      const v = steps[mid].visual
      if (v?.type === 'slots')
        add(mid, `前 ${mid} 次请求处理后，信箱里有几条消息？`, v.slots.filter((s) => s !== '—').length)
      add(end, '整段序列总共成功交付了多少条消息？', metrics.delivered, summary)
      break
    }
    case 'fit': {
      const v = steps[mid].visual
      if (v?.type === 'slots')
        add(mid, `前 ${mid} 次请求处理后，最大的空闲区还有多少 KiB？`, Math.max(...v.slots.map(Number)))
      add(end, '整段申请序列中共有几次分配失败？', metrics.failed, summary)
      break
    }
    case 'address': {
      add(0, '从 0 开始编号，逻辑地址属于几号页？', metrics.page)
      add(0, '页内偏移为多少字节？', metrics.offset)
      if (metrics.physical !== undefined) add(end, '转换后的物理地址是多少字节？', metrics.physical)
      else
        add(end, '此次访问遇到什么情况？', end === 1 ? 1 : 0, summary, [
          '页面未驻留',
          '页号越界',
          '正常访问',
        ])
      break
    }
    case 'file': {
      const v = steps[end].visual
      if (v?.type === 'slots' && metrics.success) {
        const i = Math.floor(Number(p.size) / 2),
          n = v.slots.indexOf('D' + i)
        const at = steps.findIndex((s) => s.visual?.type === 'slots' && s.visual.slots[n] === 'D' + i)
        add(at, `数据块从 D0 编号，D${i} 对应的物理块号是多少？`, n)
      }
      add(end, '该次分配共占用多少个新块？若分配失败填 0。', metrics.blocks, summary)
      break
    }
    case 'banker': {
      const need =
        Number(p.max.trim().split(/[\s,，、;；]/)[0]) - Number(p.alloc.trim().split(/[\s,，、;；]/)[0])
      add(0, '试分配前，P1 对第一类资源的剩余需求是多少？', need)
      add(
        end,
        p.request.trim() ? '能否批准此次请求？' : '初始状态是否安全？',
        metrics.grant ? 0 : 1,
        summary,
        ['是', '否'],
      )
      break
    }
  }
  return questions
}
