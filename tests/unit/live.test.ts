import { describe, expect, it } from 'vitest'
import { labIds, labs, run, type LabId, type Step } from '../../src/engine'
import { handwork } from '../../src/guide/handwork'
import {
  alternative,
  bookmark,
  contrastData,
  cpuAt,
  cpuTime,
  diskState,
  firstDifference,
  insight,
  liveMetric,
  policies,
  program,
  remap,
  slotState,
  stat,
  timeline,
} from '../../src/live/playback'

const pairs: LabId[] = ['cpu', 'page', 'disk', 'fit', 'file', 'mail']
const first = (id: LabId) => Object.values(labs[id].presets)[0]
function screen(s: Step) {
  if (s.visual?.type !== 'pages') throw Error('应当是页框')
  return s.visual
}
describe('动画取数与计算明细', () => {
  for (const id of labIds)
    it(id + ' 所有预设的单屏一步对应一次真实计算', () => {
      for (const preset of Object.values(labs[id].presets)) {
        const p = program(id, preset)
        expect(p.lanes).toHaveLength(1)
        expect(p.moments.map((m) => m.frames[0].step)).toEqual(run(labs[id], preset).steps)
        expect(firstDifference(p)).toBe(-1)
        p.moments.forEach((m, i) => {
          const f = m.frames[0]
          expect(f.at).toBe(i)
          expect(f.before).toBe(p.lanes[0].trace.steps[Math.max(0, i - 1)])
          expect(remap(p, bookmark(p, i))).toBe(i)
        })
      }
    })
  it('只有存在替代策略的实验可以并排', () => {
    expect(labIds.filter((id) => policies(id).length > 1).sort()).toEqual([...pairs].sort())
    for (const id of labIds) expect(!!alternative(id, first(id).algo)).toBe(pairs.includes(id))
    expect(() => program('page', first('page'), 'LRU')).toThrow('不同')
    expect(() => program('cpu', first('cpu'), 'LRU')).toThrow('不同')
    expect(() => program('process', first('process'), 'FCFS')).toThrow()
    expect(() => program('cpu', { ...first('cpu'), q: '0' }, 'FCFS')).toThrow()
  })
  it('每一对策略都能找到一组确实出现分歧的输入', () => {
    let count = 0
    for (const id of pairs)
      for (const a of policies(id))
        for (const b of policies(id))
          if (a !== b) {
            const sample = contrastData(id, a, b)
            expect(sample.algo).toBe(a)
            expect(firstDifference(program(id, sample, b))).toBeGreaterThan(0)
            count++
          }
    expect(count).toBe(86)
  })
  for (const id of pairs)
    it(id + ' 每种有序组合只替换算法，不跳步、不改原始数据、不丢结果', () => {
      for (const preset of Object.values(labs[id].presets))
        for (const a of policies(id))
          for (const b of policies(id)) {
            if (a === b) continue
            const params = Object.freeze({ ...preset, algo: a })
            const p = program(id, params, b)
            expect(p.lanes[1].params).toEqual({ ...params, algo: b })
            const observed = [new Set<Step>(), new Set<Step>()]
            p.moments.forEach((m, i) => {
              expect(m.frames).toHaveLength(2)
              expect(remap(p, bookmark(p, i))).toBe(i)
              expect(insight(p, i)).not.toMatch(/undefined|NaN|null/)
              m.frames.forEach((f, k) => {
                const lane = p.lanes[k]
                if (!f.partial) observed[k].add(f.step)
                if (f.hold) expect(f.step).toBe(p.moments[i - 1].frames[k].step)
                expect(liveMetric(id, f.step)).not.toMatch(/undefined|NaN|null/)
                expect(JSON.stringify(handwork(id, lane.params, f.at, f.step, f.before))).not.toMatch(
                  /undefined|NaN|null/,
                )
              })
            })
            p.lanes.forEach((l, k) => {
              expect([...observed[k]]).toEqual(l.trace.steps)
              expect(p.moments.at(-1)!.frames[k].step).toBe(l.trace.steps.at(-1))
            })
          }
    })
})

describe('用实际时刻同步不同的调度区间', () => {
  it('长进程被分段观察时，首次运行和剩余量正确，不能被误记为抢占或提前完成', () => {
    const params = { algo: 'FCFS', jobs: '0 6;1 2;2 1', q: '2' }
    const p = program('cpu', params, 'SRTF')
    expect(p.moments.map((m) => m.clock)).toEqual([0, 1, 2, 3, 4, 6, 8, 9])
    expect(firstDifference(p)).toBe(2)
    const m = p.moments[3]
    expect(m.frames[0].partial).toBe(true)
    const left = m.frames[0].step,
      right = m.frames[1].step
    expect(timeline(left)).toEqual({
      type: 'timeline',
      bars: [{ id: 'P1', start: 0, end: 3 }],
      running: 'P1',
      ready: ['P2', 'P3'],
    })
    expect(left.table!.body[0].slice(4)).toEqual([3, 0, '—', '—', '—', '—'])
    expect(right.table!.body[1].slice(4)).toEqual([0, 1, 3, 2, 0, 1])
    expect(p.lanes.map((l) => l.trace.metrics.wait)).toEqual([3.67, 1.33])
    expect(remap(program('cpu', params), bookmark(p, 3))).toBe(0)
    expect(remap(p, bookmark(program('cpu', params), 1))).toBe(5)
    expect(remap(program('cpu', { ...params, algo: 'SRTF' }, 'FCFS'), bookmark(p, 3))).toBe(3)
    expect(() => cpuAt(p.lanes[0], 10)).toThrow('超出')
  })
  it('切入空闲区间和同时到达时不漏人，轮转按片末到达者优先入队', () => {
    const p = program('cpu', { algo: 'RR', jobs: '2 5;4 1;4 2;13 2', q: '2' }, 'FCFS')
    expect(timeline(cpuAt(p.lanes[0], 1).step).ready).toEqual([])
    expect(timeline(cpuAt(p.lanes[0], 4).step).ready).toEqual(['P2', 'P3', 'P1'])
    expect(timeline(cpuAt(p.lanes[1], 4).step).ready).toEqual(['P2', 'P3'])
    expect(timeline(cpuAt(p.lanes[0], 12).step).bars.at(-1)).toMatchObject({
      id: '空闲',
      start: 10,
      end: 12,
    })
    expect(cpuAt(p.lanes[1], 12).step.table!.body[3][5]).toBe('—')
  })
  it('所有策略逐时刻独立回数已执行的 CPU 时间，核对剩余、完成、已到达和进度', () => {
    for (const algo of policies('cpu')) {
      const p = program(
        'cpu',
        { algo, jobs: '6 6 4;2 4 3;3 4 2;3 2 3;18 3 1;27 1', q: '2' },
        algo === 'RR' ? 'FCFS' : 'RR',
      )
      const lane = p.lanes[0],
        total = lane.trace.metrics.finish
      const ticks = timeline(lane.trace.steps.at(-1)!).bars.flatMap((b) =>
        Array<string>(b.end - b.start).fill(b.id),
      )
      expect(ticks).toHaveLength(total)
      for (let t = 0; t <= total; t++) {
        const { step } = cpuAt(lane, t),
          v = timeline(step)
        expect(cpuTime(step)).toBe(t)
        expect(v.bars.reduce((sum, b) => sum + b.end - b.start, 0)).toBe(t)
        for (const [name, arrive, burst, , left, start, finish] of step.table!.body) {
          const used = ticks.slice(0, t).filter((id) => id === name).length
          expect(left).toBe(Number(burst) - used)
          expect(start).toBe(used ? ticks.indexOf(String(name)) : '—')
          expect(finish).toBe(left ? '—' : ticks.lastIndexOf(String(name)) + 1)
          expect(v.ready.includes(String(name))).toBe(!!left && Number(arrive) <= t && v.running !== name)
        }
      }
    }
  })
  it('最大轮转样例只保留实际的时间边界', () => {
    const p = program('cpu', { algo: 'FCFS', q: '1', jobs: Array(8).fill('0 99').join(';') }, 'RR')
    expect(p.moments).toHaveLength(793)
    expect(p.moments[791].frames[0].step.table!.body[7][4]).toBe(1)
    expect(p.moments.at(-1)!.frames[1].step.table!.body[7][6]).toBe(792)
  })
})

describe('同步不同的动作数与现场信息', () => {
  it('磁头的端点动作单列，回绕不吞掉重复或恰在端点的请求', () => {
    const p = program(
      'disk',
      { algo: 'C-SCAN', head: '50', limit: '99', direction: '递增', refs: '50 30 70 30 90 0' },
      'LOOK',
    )
    expect(p.moments.map((m) => m.frames.map((f) => diskState(f.step).served.length))).toEqual(
      [0, 1, 2, 3, 3, 3, 4, 5, 6].map((k) => [k, k]),
    )
    expect(p.moments.map((m) => m.frames[0].step.stats![0][1])).toEqual([50, 50, 70, 90, 99, 0, 0, 30, 30])
    expect(p.moments[4].frames[1].hold).toBe(true)
    expect(p.moments[5].frames[1].hold).toBe(true)
    expect(p.lanes.map((l) => l.trace.metrics.total)).toEqual([178, 130])
    const reversed = program('disk', p.lanes[1].params, 'C-SCAN')
    expect(remap(reversed, bookmark(p, 5))).toBe(5)
  })
  it('索引先独占一块，连续分配失败后保留原盘，另一边继续写完', () => {
    const inputs = { occupied: '3 7 11 15 19 23', size: '4' }
    const p = program('file', { ...inputs, algo: '连续分配' }, '索引分配')
    expect(p.moments.map((m) => m.frames.map((f) => f.at))).toEqual([
      [0, 0],
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
      [1, 5],
    ])
    expect(p.moments[2].frames[0].hold).toBe(true)
    expect(slotState(p.moments.at(-1)!.frames[0].step).slots).toEqual(
      slotState(p.moments[0].frames[0].step).slots,
    )
    expect(slotState(p.moments.at(-1)!.frames[1].step).slots.slice(0, 6)).toEqual([
      '索引',
      'D0',
      'D1',
      '占用',
      'D2',
      'D3',
    ])
    const q = program('file', { ...inputs, algo: '链接分配' }, '索引分配')
    expect(q.moments[1].frames[0].hold).toBe(true)
    for (const m of q.moments) expect(stat(m.frames[0].step, 1)).toBe(stat(m.frames[1].step, 1))
    expect(q.lanes.map((l) => l.trace.metrics.blocks)).toEqual([4, 5])
  })
  it('CLOCK 逐格清零，命中不移动指针，页 0 正常参与替换', () => {
    const p = program('page', { algo: 'CLOCK', refs: '0 26 0 99 26 28', size: '2' }, 'LRU')
    const cols = p.moments.map((m) => screen(m.frames[0].step))
    expect(cols[3].clock).toEqual({ hand: 0, bits: [1, 1], cleared: [] })
    expect(cols[4].clock).toEqual({ hand: 1, bits: [1, 0], cleared: [0, 1] })
    expect(cols[4].columns.at(-1)?.frames).toEqual([99, 26])
    expect(firstDifference(p)).toBe(4)
    expect(insight(p, 4)).toContain('换出页 0')
    expect(insight(p, 4)).toContain('换出页 26')
  })
  it('同一信箱接收指令，两种策略分别等待和失败，直接交付不多占一个格子', () => {
    const p = program('mail', { algo: '阻塞', events: 'R S S S R', size: '1' }, '非阻塞')
    expect(p.moments[1].frames[0].step.operation).toMatchObject({ waiting: ['R1'], refused: false })
    expect(p.moments[1].frames[1].step.operation).toMatchObject({ waiting: [], refused: true })
    expect(p.moments[2].frames[0].step.operation).toMatchObject({ delivered: 'M1', waiting: [] })
    expect(slotState(p.moments[2].frames[0].step).slots).toEqual(['—'])
    expect(slotState(p.moments.at(-1)!.frames[0].step).slots).toEqual(['M3'])
    expect(p.lanes.map((l) => l.trace.metrics.delivered)).toEqual([2, 1])
  })
  it('被唤醒者继续原操作，持锁和实际货物来自同一步', () => {
    const trace = program('buffer', { size: '1', events: 'C P' }).lanes[0].trace
    const op = trace.steps.map((s) => s.operation)
    expect(op[1]).toMatchObject({ actor: 'C1', waiting: ['C1'] })
    expect(op[4]).toMatchObject({ active: 'insert', actor: 'P2', item: 1 })
    expect(op[6]).toMatchObject({ woke: 'C1', waiting: [] })
    expect(op[7]).toMatchObject({ active: 'lock', actor: 'C1' })
    expect(op[8]).toMatchObject({ active: 'remove', item: 1 })
    expect(trace.steps[8].stats![2][1]).toBe(0)
  })
  it('银行家安全检查模拟量与批准、撤销后的实际库存分离', () => {
    const ok = program('banker', labs.banker.presets['可以分配']).lanes[0].trace.steps
    const no = program('banker', labs.banker.presets['拒绝试分配']).lanes[0].trace.steps
    expect(ok[1].operation).toMatchObject({ stock: [0, 1], actual: false })
    expect(ok.at(-2)?.operation).toMatchObject({ stock: [3, 2], actual: false })
    expect(ok.at(-1)?.operation).toMatchObject({ stock: [0, 1], completed: [], actual: true })
    expect(no[0].operation).toEqual(no.at(-1)?.operation)
  })
  it('没有差异时给出换数据的提示，保留进度能跟随新结果', () => {
    const p = program('page', { algo: 'LRU', size: '3', refs: '0 1 2' }, 'FIFO')
    expect(firstDifference(p)).toBe(-1)
    expect(insight(p, 0)).toContain('减少页框')
    const next = program('page', { algo: 'LRU', size: '2', refs: '0 1 2 3 4' }, 'FIFO')
    expect(remap(next, bookmark(p, 2))).toBe(2)
    expect(remap(next, bookmark(p, 3))).toBe(5)
    expect(remap(p, bookmark(next, 4))).toBe(3)
  })
})
