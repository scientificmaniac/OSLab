import { it, expect, describe } from 'vitest'
import { labs, simulate, run, type Params } from '../../src/engine'

for (const lab of Object.values(labs)) {
  describe(lab.name, () => {
    for (const [name, params] of Object.entries(lab.presets)) {
      it(name + ' · 快照可复现且无非有限值', () => {
        const t = run(lab, Object.freeze({ ...params }))
        expect(t).toEqual(run(lab, params))
        expect(t.steps.length).toBeGreaterThan(1)
        expect(Object.values(t.metrics).every(Number.isFinite)).toBe(true)
        expect(JSON.stringify(t)).not.toMatch(/undefined|NaN|null/)
      })
    }
  })
}
const cpu = (algo: string, jobs = '0 5; 1 2; 2 1', q = '2') => labs.cpu.run({ algo, jobs, q })
it('空闲时刻不计为等待，带权周转先除后平均', () => {
  expect(cpu('FCFS', '2 3; 3 2; 10 1').metrics).toEqual({
    turn: 2.67,
    weighted: 1.33,
    wait: 0.67,
    response: 0.67,
    finish: 11,
  })
})
it('RR 时间片边界与新到达，SRTF 剩余相同不抢占', () => {
  expect(
    cpu('RR')
      .steps.map((s) => s.title.split(' ')[0])
      .slice(1),
  ).toEqual(['P1', 'P2', 'P3', 'P1', 'P1'])
  expect(cpu('SRTF').metrics.wait).toBe(1.33)
  expect(
    cpu('SRTF')
      .steps.at(-1)!
      .table!.body.map((r) => r[6]),
  ).toEqual([8, 3, 4])
  expect(cpu('SJF').metrics.wait).toBe(2.67)
  expect(cpu('HRRN').steps[2].title).toContain('P3')
  expect(cpu('优先权', '0 2 3; 0 2 1').steps[1].title).toContain('P2')
})
it('不同到达顺序及时间片下，甘特图连续、无提前运行、无丢失时长', () => {
  for (const algo of labs.cpu.fields[0].options!)
    for (let k = 1; k <= 25; k++) {
      const jobs = Array.from({ length: 5 }, (_, i) => [
        (k * i + 3) % 9,
        ((k + 5 * i) % 7) + 1,
        (k + i) % 5,
      ])
      const t = cpu(algo, jobs.map((j) => j.join(' ')).join(';'), String(1 + (k % 4)))
      const last = t.steps.at(-1)!,
        v = last.visual!
      if (v.type !== 'timeline') throw Error()
      let time = 0
      const remaining = jobs.map((j) => j[1])
      for (const b of v.bars) {
        expect(b.start).toBe(time)
        if (b.id !== '空闲') {
          const i = Number(b.id.slice(1)) - 1
          expect(time).toBeGreaterThanOrEqual(jobs[i][0])
          remaining[i] -= b.end - b.start
          if (algo === 'SRTF') {
            expect(
              jobs.every(
                ([a], j) =>
                  a > time || !remaining[j] || j === i || remaining[j] >= remaining[i] + b.end - b.start,
              ),
            ).toBe(true)
          }
        } else expect(jobs.every(([a], j) => a >= b.end || !remaining[j])).toBe(true)
        time = b.end
      }
      expect(remaining).toEqual([0, 0, 0, 0, 0])
    }
})
it('缺页不等于置换，FIFO 的 Belady 异常', () => {
  const page = (algo: string, size: string) =>
    labs.page.run({ algo, size, refs: '1 2 3 4 1 2 5 1 2 3 4 5' }).metrics
  expect(page('FIFO', '3')).toMatchObject({ faults: 9, evictions: 6, rate: 75 })
  expect(page('FIFO', '4').faults).toBe(10)
  expect(page('LRU', '3').faults).toBe(10)
  expect(page('OPT', '3').faults).toBe(7)
  expect(labs.page.run({ algo: 'CLOCK', size: '3', refs: '1 2 3 4 2 5' }).metrics.faults).toBe(5)
})
it('OPT 与穷举所有淘汰方案的最小缺页数一致', () => {
  function brute(refs: number[], frames: number[]): number {
    if (!refs.length) return 0
    const [r, ...rest] = refs
    if (frames.includes(r)) return brute(rest, frames)
    if (frames.length < 2) return 1 + brute(rest, [...frames, r])
    return 1 + Math.min(...frames.map((f) => brute(rest, [f, r])))
  }
  for (let k = 0; k < 729; k++) {
    const refs = k.toString(3).padStart(6, '0').split('').map(Number)
    expect(labs.page.run({ algo: 'OPT', size: '2', refs: refs.join(' ') }).metrics.faults).toBe(
      brute(refs, []),
    )
  }
})
it('安全检查考虑资源逐列比较、请求拒绝及输入不变性', () => {
  const bank = labs.banker
  const base = Object.freeze(bank.presets['拒绝试分配'])
  expect(bank.run(base).metrics.grant).toBe(0)
  expect(bank.run({ ...base, request: '2 1 0' }).metrics.grant).toBe(1)
  expect(bank.run({ ...base, request: '2 2 0' }).summary).toContain('超出')
  expect(bank.run({ ...base, request: '1 2 0' }).summary).toContain('不足')
  expect(bank.run({ ...base, request: '' }).metrics.safe).toBe(1)
})
it('信号量可负，唤醒后不重复 P 操作，最终数量守恒', () => {
  for (let n = 0; n < 128; n++)
    for (const size of [1, 3]) {
      const events = n.toString(2).padStart(7, '0').replaceAll('0', 'C').replaceAll('1', 'P')
      const m = labs.buffer.run({ size: String(size), events: events.split('').join(' ') }).metrics
      const net = events.split('').reduce((a, c) => a + (c === 'P' ? 1 : -1), 0)
      expect(m.items).toBe(Math.min(size, Math.max(net, 0)))
      expect(m.waiting).toBe(Math.abs(net - m.items))
      expect(m.items + Math.max(0, m.empty)).toBe(size)
      expect(m.items).toBe(Math.max(0, m.full))
    }
  expect(labs.mail.run({ size: '1', events: 'S S R R', algo: '阻塞' }).metrics.delivered).toBe(2)
  expect(labs.mail.run({ size: '1', events: 'S S R R', algo: '非阻塞' }).metrics.failed).toBe(2)
  expect(labs.process.run({ events: '接纳 调度 等待 调度' }).metrics.state).toBe(3)
})
it('磁盘扫描、端点与回绕计费、单侧请求', () => {
  const disk = (algo: string, refs = '10 90 60', direction = '递增') =>
    labs.disk.run({ algo, head: '50', refs, limit: '100', direction }).metrics.total
  expect(disk('SCAN')).toBe(140)
  expect(disk('C-SCAN')).toBe(160)
  expect(disk('LOOK')).toBe(120)
  expect(disk('C-LOOK', '10 90 60 30')).toBe(140)
  expect(disk('FCFS')).toBe(150)
  expect(disk('SSTF')).toBe(120)
  expect(disk('SCAN', '60 90')).toBe(40)
  expect(disk('C-SCAN', '60 30', '递减')).toBe(190)
  expect(disk('SCAN', '50 50')).toBe(0)
})
it('地址边界和碎片，索引块计入占用', () => {
  const addr = (logical: string) => labs.address.run({ size: '1', table: '4 0 x', logical })
  expect(addr('1024').metrics.physical).toBe(0)
  expect(addr('2048').summary).toContain('调页')
  expect(addr('3072').summary).toContain('越界')
  expect(labs.fit.run({ algo: '最佳适应', holes: '10 8', asks: '8 10' }).metrics.failed).toBe(0)
  expect(labs.fit.run({ algo: '首次适应', holes: '10 8', asks: '8 10' }).metrics.failed).toBe(1)
  const file = (algo: string, size = '4') =>
    labs.file.run({ algo, occupied: '3 7 11 15 19 23', size }).metrics
  expect(file('连续分配').success).toBe(0)
  expect(file('链接分配').last).toBe(4)
  expect(file('索引分配').blocks).toBe(5)
  expect(file('索引分配', '18').success).toBe(0)
})
it('拒绝无效输入', () => {
  const invalid: Partial<Record<keyof typeof labs, Params>> = {
    cpu: { q: '0' },
    buffer: { events: 'V' },
    file: { occupied: '1 1' },
    disk: { refs: '200' },
    process: { events: '创建' },
    page: { size: '-2' },
    banker: { max: '0 0' },
    fit: { holes: '' },
    address: { logical: '5.1' },
    mail: { algo: '未知' },
  }
  for (const lab of Object.values(labs))
    expect(() =>
      simulate({ lab: lab.id, params: { ...Object.values(lab.presets)[0], ...invalid[lab.id] } }),
    ).toThrow()
})
