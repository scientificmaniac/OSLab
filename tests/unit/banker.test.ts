import { expect, it } from 'vitest'
import { labs } from '../../src/engine'
it('试分配决策后的表格显示真正的分配，不误用模拟完成时的 Work', () => {
  const bank = labs.banker
  const rejected = bank.run(bank.presets['拒绝试分配'])
  expect(rejected.steps.at(-1)?.table).toEqual(rejected.steps[0].table)
  expect(rejected.steps.at(-1)?.stats?.[0][1]).toBe('(1, 1)')
  const granted = bank.run(bank.presets['可以分配'])
  expect(granted.steps.at(-1)?.table).toEqual(granted.steps[1].table)
  expect(granted.steps.at(-1)?.stats?.[0][1]).toBe('(0, 1)')
})
it('银行家安全性与所有完成顺序的独立检验一致', () => {
  const orders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]
  // 三个进程各占一份不同组合的资源，两类资源的系统总量均为 3。
  const held = [
    [1, 0],
    [0, 1],
    [1, 1],
  ]
  for (let n = 0; n < 729; n++) {
    const digits = n.toString(3).padStart(6, '0').split('').map(Number)
    const need = held.map((_, i) => digits.slice(i * 2, i * 2 + 2))
    const max = held.map((row, i) => row.map((v, k) => v + need[i][k]))
    const safe = orders.some((order) =>
      order.every((id, i) => {
        const rest = order.slice(i + 1)
        return [0, 1].every((k) => max[id][k] <= 3 - rest.reduce((sum, other) => sum + held[other][k], 0))
      }),
    )
    const m = labs.banker.run({
      free: '1 1',
      alloc: '1 0;0 1;1 1',
      max: max.map((v) => v.join(' ')).join(';'),
      request: '',
    })
    expect(m.metrics.safe).toBe(Number(safe))
  }
})
