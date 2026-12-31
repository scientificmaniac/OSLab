import { check, field, integer, numbers, rows, tokens, type Trace, type Lab, type Step } from './core'
const le = (a: number[], b: number[]) => a.every((v, i) => v <= b[i])
const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i])
const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i])
const vec = (v: number[]) => '(' + v.join(', ') + ')'
export const banker: Lab = {
  id: 'banker',
  topic: '4.4',
  name: '银行家算法',
  description: '试分配资源，寻找安全序列或拒绝请求。',
  rule: '每行一个进程，编号从 P1 开始。反复选编号最小且 Need ≤ Work 的未完成进程。安全性检查是假想执行，不安全不等于已经死锁。',
  fields: [
    field('free', '可用资源 Available', '各类剩余数量，用空格分隔，最多 5 类'),
    field('max', '最大需求 Max', '最多 8 个进程，分号或换行分隔各行'),
    field('alloc', '已分配 Allocation', '行列与最大需求保持一致'),
    field('request', '新请求（可选）', '进程编号和各类申请量，例如 2 1 0 1。留空只检查安全性。'),
  ],
  presets: {
    查找安全序列: {
      free: '2 1 1',
      max: '5 2 2; 2 2 1; 4 2 2; 3 1 3',
      alloc: '1 0 1; 1 1 0; 2 0 1; 0 1 1',
      request: '',
    },
    拒绝试分配: { free: '1 1', max: '3 2; 2 2', alloc: '1 0; 1 1', request: '1 1 0' },
    可以分配: { free: '1 1', max: '3 2; 2 2', alloc: '1 0; 1 1', request: '2 1 0' },
  },
  run(p): Trace {
    const free = numbers(p.free, 5),
      n = free.length
    const matrix = (t: string) =>
      rows(t).map((r) => {
        const a = numbers(r, 5)
        check(a.length === n, '每行资源种类数应与 Available 相等')
        return a
      })
    const max = matrix(p.max),
      alloc = matrix(p.alloc)
    check(max.length === alloc.length, 'Max 和 Allocation 的行数不一致')
    const total = alloc.reduce(add, free)
    const need = max.map((m, i) => {
      check(le(alloc[i], m), `P${i + 1} 已分配量不能超过最大需求`)
      check(le(m, total), `P${i + 1} 最大需求不能超过系统资源总量 ${vec(total)}`)
      return sub(m, alloc[i])
    })
    let work = [...free]
    const sequence: number[] = [],
      steps: Step[] = []
    const snap = (title: string, why: string, index = -1) =>
      steps.push({
        title,
        why,
        operation: {
          type: 'bank',
          stock: [...work],
          remaining: need.map((row) => [...row]),
          alloc: alloc.map((row) => [...row]),
          completed: [...sequence],
          actual: steps.length === 0,
        },
        stats: [
          ['Work', vec(work)],
          ['已模拟完成', sequence.map((i) => 'P' + (i + 1)).join(' → ') || '无'],
        ],
        table: {
          head: ['进程', 'Max', 'Allocation', 'Need', '状态'],
          body: max.map((m, i) => [
            'P' + (i + 1),
            vec(m),
            vec(alloc[i]),
            vec(need[i]),
            sequence.includes(i) ? '已完成' : le(need[i], work) ? '可完成' : '等待',
          ]),
          active: [index],
        },
      })
    snap('计算剩余需求', 'Need = Max − Allocation。以当前可用向量初始化 Work，逐列比较资源数量。')
    const request = !!p.request.trim()
    if (request) {
      const [pid, ...values] = tokens(p.request, 6),
        i = integer(pid, 1, max.length) - 1
      check(values.length === n, '请求应包含进程编号和每种资源的申请量')
      const req = values.map((v) => integer(v))
      const reason = !le(req, need[i])
        ? '请求超出已声明的剩余需求。'
        : !le(req, work)
          ? '当前可用资源不足，进程需等待。'
          : ''
      if (reason) {
        snap('不进行试分配', reason, i)
        return { steps, summary: reason, metrics: { grant: 0 } }
      }
      work = sub(work, req)
      alloc[i] = add(alloc[i], req)
      need[i] = sub(need[i], req)
      snap(
        '试分配给 P' + (i + 1),
        `申请向量 ${vec(req)} 未超过 Need 和 Available。扣除可用量、更新矩阵，再进行安全性检查。`,
        i,
      )
    }
    const availableAfterTrial = [...work]
    while (sequence.length < max.length) {
      const i = need.findIndex((v, i) => !sequence.includes(i) && le(v, work))
      if (i === -1) break
      const before = work
      sequence.push(i)
      work = add(work, alloc[i])
      snap(
        '模拟完成 P' + (i + 1),
        `Need ${vec(need[i])} ≤ Work ${vec(before)}。假定它完成并归还原有分配，Work = ${vec(before)} + ${vec(alloc[i])} = ${vec(work)}。`,
        i,
      )
    }
    const safe = sequence.length === max.length
    const summary = safe
      ? `安全序列为 ${sequence.map((i) => 'P' + (i + 1)).join(' → ')}。${request ? '可以批准请求。' : ''}`
      : `无法再找到可完成的进程，状态不安全。${request ? '拒绝请求，撤销试分配。' : '这不代表当前已发生死锁。'}`
    snap(safe ? '通过安全性检查' : '未通过安全性检查', summary)
    if (request) {
      // Work 是模拟完成后的向量。最终决策要展示真实分配，不能将 Work 当作 Available。
      const committed = steps[safe ? 1 : 0]
      steps.push({
        title: safe ? '批准请求，保留分配' : '撤销试分配，恢复原状',
        why: summary + ' 表格展示决策后的实际资源状态，安全检查中的模拟完成不会真正释放资源。',
        table: committed.table,
        operation:
          committed.operation?.type === 'bank' ? { ...committed.operation, actual: true } : undefined,
        stats: [
          ['实际 Available', vec(safe ? availableAfterTrial : free)],
          ['本次申请', safe ? '批准' : '拒绝'],
        ],
      })
    }
    return { steps, metrics: { safe: Number(safe), grant: Number(safe), count: sequence.length }, summary }
  },
}
