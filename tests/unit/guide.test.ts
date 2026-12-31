import { describe, expect, it } from 'vitest'
import { labIds, labs, simulate, type LabId } from '../../src/engine'
import { lessons, walkthrough } from '../../src/guide/lessons'
import { handwork } from '../../src/guide/handwork'
import { shortRule } from '../../src/guide/rules'
const cases = (id: LabId) => lessons[id].episodes.map((ep) => simulate({ lab: id, params: ep.params }))
describe('入门动画与正式算法逐幕对应', () => {
  it.each(labIds)('%s 覆盖每种策略，全程可前进、回看、答题', (id) => {
    const { episodes, terms } = lessons[id]
    const options = labs[id].fields.find((f) => f.key === 'algo')?.options
    if (options) {
      expect(new Set(episodes.map((ep) => ep.params.algo))).toEqual(new Set(options))
      for (const algo of options) expect(shortRule(id, algo)).toBeTruthy()
    }
    expect(terms).toHaveLength(3)
    expect(new Set(episodes.map((ep) => ep.label)).size).toBe(episodes.length)
    expect(episodes.some((ep) => ep.beats.some((b) => b.ask?.targets))).toBe(true)
    for (const ep of episodes) {
      const frames = walkthrough(id, ep)
      const steps = simulate({ lab: id, params: ep.params }).steps
      const at = ep.beats.map((b) => b.at)
      expect(at[0]).toBe(0)
      expect(at.at(-1)).toBe(steps.length - 1)
      expect(at).toEqual([...at].sort((a, b) => a - b))
      expect(ep.beats.some((b) => b.ask)).toBe(true)
      for (const [i, b] of ep.beats.entries()) {
        expect(Number.isInteger(b.at)).toBe(true)
        expect(frames[i].frame).toEqual(steps[b.at])
        expect(frames[i].before).toEqual(steps[at[Math.max(0, i - 1)]])
        expect(frames[i].frame.title).toBeTruthy()
        expect(b.title && b.body && b.caption).toBeTruthy()
        if (!b.ask) continue
        const { answer, options, why, targets } = b.ask
        expect(options[answer]).toBeTruthy()
        expect(new Set(options).size).toBe(options.length)
        expect(why).toBeTruthy()
        if (!targets) continue
        expect(targets.length).toBe(options.length)
        for (const [x, y, w, h] of targets) {
          expect(x - w / 2).toBeGreaterThanOrEqual(0)
          expect(y - h / 2).toBeGreaterThanOrEqual(0)
          expect(x + w / 2).toBeLessThanOrEqual(660)
          expect(y + h / 2).toBeLessThanOrEqual(344)
        }
      }
    }
  })
  it('每个入门分镜、实验预设和可选算法都有与当步匹配的手算提示', () => {
    for (const id of labIds) {
      const options = labs[id].fields.find((f) => f.key === 'algo')?.options
      const presets = Object.values(labs[id].presets).flatMap((p) =>
        options ? options.map((algo) => ({ ...p, algo })) : [p],
      )
      const params = [...presets, ...lessons[id].episodes.map((ep) => ep.params)]
      for (const p of params) {
        const { steps } = simulate({ lab: id, params: p })
        steps.forEach((s, i) => {
          const work = handwork(id, p, i, s, steps[Math.max(0, i - 1)])
          for (const value of Object.values(work)) {
            expect(value.length).toBeGreaterThan(0)
            expect(value).not.toMatch(/undefined|NaN|Infinity/)
          }
        })
      }
    }
  })
  it('同一组书桌输入的缺页、命中和实际置换分开计算', () => {
    const p = lessons.page.episodes[0].params
    const { steps } = simulate({ lab: 'page', params: p })
    const work = steps.map((s, i) => handwork('page', p, i, s, steps[Math.max(0, i - 1)]))
    expect(work[1].line).toContain('缺页 0 + 1 = 1 次，累计置换 0 次')
    expect(work[3].line).toContain('命中')
    expect(work[4].first).toBe('框 1 · 页 2')
    expect(work[4].second).toBe('框 1 · 页 3')
    expect(work[4].line).toContain('缺页 2 + 1 = 3 次，累计置换 1 次')
  })
  it('相册的三次运行和一次等待读盘', () => {
    expect(cases('process')[0].steps.map((s) => s.visual?.type === 'states' && s.visual.state)).toEqual([
      0, 1, 2, 3, 1, 2, 1, 2, 4,
    ])
  })
  it('面包柜分开记录实物与预订名额，取件后唤醒等待者', () => {
    const beats = walkthrough('buffer', lessons.buffer.episodes[0])
    expect(
      beats.map((b) =>
        b.frame.visual?.type === 'slots' ? b.frame.visual.slots.filter((c) => c !== '—') : null,
      ),
    ).toEqual([[], [], [], [1], [1], [], [2], [2, 3], [2, 3], [3], [3, 4]])
    expect(beats.map((b) => b.frame.stats!.map((s) => s[1]).slice(0, 3))).toEqual([
      [2, 0, 1],
      [2, -1, 1],
      [1, -1, 1],
      [1, -1, 0],
      [1, 0, 1],
      [2, 0, 1],
      [1, 1, 1],
      [0, 2, 1],
      [-1, 2, 1],
      [0, 1, 1],
      [0, 2, 1],
    ])
  })
  it('两种信箱规则下的交付与失败', () => {
    expect(cases('mail').map((t) => t.metrics)).toEqual([
      { delivered: 3, failed: 0, waiting: 0 },
      { delivered: 2, failed: 2, waiting: 0 },
    ])
  })
  it('三份工作共七秒，分别核对每个上台区间和顺序', () => {
    const expected = [
      ['P1:2', 'P2:3', 'P3:5', 'P1:7'],
      ['P1:4', 'P2:5', 'P3:7'],
      ['P2:1', 'P3:3', 'P1:7'],
      ['P1:1', 'P2:2', 'P3:4', 'P1:7'],
      ['P3:2', 'P1:6', 'P2:7'],
      ['P1:4', 'P2:5', 'P3:7'],
    ]
    expect(
      cases('cpu').map((t) => {
        const v = t.steps.at(-1)!.visual
        return v?.type === 'timeline' ? v.bars.map((b) => b.id + ':' + b.end) : []
      }),
    ).toEqual(expected)
  })
  it('模拟归还不改变批准后的真实库存', () => {
    const [blue, orange] = cases('banker')
    expect(blue.metrics.grant).toBe(0)
    expect(orange.metrics.grant).toBe(1)
    expect(blue.steps.map((s) => s.stats![0][1])).toEqual(['(1)', '(0)', '(0)', '(1)'])
    expect(orange.steps.map((s) => s.stats![0][1])).toEqual(['(1)', '(0)', '(3)', '(4)', '(4)', '(0)'])
  })
  it('三组连座逐段分配与外部碎片', () => {
    expect(
      cases('fit').map((t) =>
        t.steps.map((s) => (s.visual?.type === 'slots' ? s.visual.slots : [])).slice(1),
      ),
    ).toEqual([
      [
        [2, 3, 6],
        [2, 3, 1],
        [2, 3, 1],
      ],
      [
        [5, 0, 6],
        [0, 0, 6],
        [0, 0, 0],
      ],
      [
        [5, 3, 3],
        [0, 3, 3],
        [0, 3, 3],
      ],
    ])
  })
  it('2053 额外偏移 5，查不到时绝不合成地址', () => {
    expect(cases('address').map((t) => t.metrics)).toEqual([
      { page: 2, offset: 5, physical: 1029 },
      { page: 2, offset: 5 },
    ])
  })
  it('第三本书换走谁，最后一次再看 1 号是否命中', () => {
    for (const [i, t] of cases('page').entries()) {
      const evictFirst = i === 1 || i === 3
      const v = t.steps.at(-1)!.visual
      if (v?.type !== 'pages') throw Error('missing pages')
      expect(v.columns[3].frames).toEqual(evictFirst ? [3, 2] : [1, 3])
      expect(v.columns[4].fault).toBe(evictFirst)
      expect(t.metrics.faults).toBe(evictFirst ? 4 : 3)
      expect(t.metrics.evictions).toBe(evictFirst ? 2 : 1)
      expect(lessons.page.episodes[i].beats[3].ask?.answer).toBe(evictFirst ? 0 : 1)
      expect(lessons.page.episodes[i].beats[4].ask?.answer).toBe(evictFirst ? 1 : 0)
    }
  })
  it('四个磁盘请求的六条路线与距离，包括回绕和端点', () => {
    const traces = cases('disk')
    expect(traces.map((t) => t.metrics.total)).toEqual([170, 100, 148, 100, 178, 110])
    expect(
      traces.map((t) => {
        const v = t.steps.at(-1)!.visual
        return v?.type === 'disk' ? v.points : []
      }),
    ).toEqual([
      [40, 75, 20, 55, 10],
      [40, 55, 75, 20, 10],
      [40, 55, 75, 99, 20, 10],
      [40, 55, 75, 20, 10],
      [40, 55, 75, 99, 0, 10, 20],
      [40, 55, 75, 10, 20],
    ])
  })
  it('视频数据三块，索引多占一块，连续方案失败不写入', () => {
    expect(cases('file').map((t) => t.metrics)).toEqual([
      { success: 1, blocks: 4, last: 8 },
      { success: 1, blocks: 3, last: 5 },
      { success: 0, blocks: 0 },
    ])
  })
})
