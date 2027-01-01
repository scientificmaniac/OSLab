import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { exportBackup, parseBackup, restoreBackup, maxBackupBytes } from '../../src/course/backup'
import { labIds, labs } from '../../src/engine'
import { challenge } from '../../src/course/challenge'
import { generated } from '../../src/course/generate'
import { imported, parseBank } from '../../src/course/import'
import { day, initial, session, record, mark, type Profile } from '../../src/course/study'
import { calculations, essays, papers, paperQuestions } from '../../src/course/finals'
import { original } from '../../src/course/original'
import { history } from '../../scripts/history'

const pack = parseBank(readFileSync('public/example-bank.json', 'utf8'))
const now = +new Date(2026, 11, 30, 12)
it('构建时只收录已修改或已下架的旧题，过滤未变更题目', () => {
  const previous = JSON.parse(readFileSync('tests/fixtures/backup-v1.json', 'utf8')).profile as Profile
  const prior = Object.values(previous.wrong).map((m) => m.q)
  expect(history(prior)).toEqual([])
  const [removed, changed, ...rest] = prior
  expect(history([{ ...changed, answer: false, type: 'boolean' }, ...rest])).toEqual([removed, changed])
})
it('a4e1787 导出的 v1 备份，保留全部固定题与大题的错题记录', () => {
  const sample = readFileSync('tests/fixtures/backup-v1.json', 'utf8')
  const previous = parseBackup(sample)
  expect(previous.version).toBe(1)
  expect(Object.keys(previous.profile.wrong)).toHaveLength(124)
  expect(parseBackup(exportBackup(previous.profile)).version).toBe(2)
})
it('同题号修订文案后，错题与答卷一起迁移，不能替换答案和实验参数', () => {
  const q = original[0]
  const gen = generated('page', 321)
  const p = record(initial(), q, [0])
  p.current = session([{ ...q, weight: 2 }, gen], 'exam', '旧版')
  p.current.answers[0] = [2]
  const old = JSON.parse(exportBackup(p))
  old.version = 1
  old.profile.wrong[q.id].q.stem = '原版表述'
  old.profile.current.list[0].explanation = '原版解析'
  old.profile.current.list[1].stem = '早期动态题'
  const result = parseBackup(JSON.stringify(old))
  expect(result.migrated).toBe(2)
  expect(result.profile).toEqual(JSON.parse(JSON.stringify(p)))
  old.profile.current.list[0].answer = [3]
  expect(() => parseBackup(JSON.stringify(old))).toThrow()
})
function roundtrip(p: Profile) {
  const backup = parseBackup('\uFEFF' + exportBackup(p, now))
  expect(backup.exportedAt).toBe(now)
  expect(backup.profile).toEqual(JSON.parse(JSON.stringify(p)))
  return backup
}
it('原生备份兼容空白记录、旧历史、全部实验预设、两档动态题及内外题库', () => {
  roundtrip(initial())
  let p: Profile = {
    ...initial(),
    packs: [pack],
    dark: true,
    lastTopic: '3.5',
    completed: ['2.1', '3.5'],
    recent: [{ end: now, total: 1, score: 1, name: '旧版' }],
  }
  for (const q of [...original, ...calculations, ...essays, ...imported(pack)]) p = record(p, q, undefined)
  for (const id of labIds) {
    for (const level of ['basic', 'advanced'] as const) p = record(p, generated(id, 430, level), '-')
    for (const params of Object.values(labs[id].presets)) {
      for (const q of challenge({ lab: id, params })) p = record(p, q, undefined)
    }
  }
  roundtrip(p)
})
it('保留未完成的计算、主观自评和到期时刻，超时只交一次', () => {
  const current = session(paperQuestions(papers[0]), 'exam', '考试', 60, now)
  current.answers[0] = [1]
  current.answers[6] = []
  current.answers[10] = { values: ['11', '-', ''], work: '0 P1 2' }
  current.answers[14] = { text: '我的答案' }
  const backup = roundtrip({ ...initial(), current })
  const storage = { setItem: vi.fn() }
  expect(restoreBackup(backup, storage, 'test', now + 1)).toEqual(backup.profile)
  const next = restoreBackup(backup, storage, 'test', now + 86400000)
  expect(next.current?.index).toBe(14)
  expect(next.current?.submitted).toBe(current.deadline)
  expect(next.days[day(new Date(now))].total).toBe(15)
  const pending = roundtrip(next)
  pending.profile.current!.answers[14] = { text: '我的答案', checks: [1, 2] }
  const after = mark(restoreBackup(pending, storage, 'test', now + 86400000))
  expect(after.recent).toHaveLength(1)
  expect(after.days[day(new Date(now))].total).toBe(16)
  const done = roundtrip(after)
  expect(restoreBackup(done, storage, 'test', now + 86400000)).toBe(done.profile)
  expect(storage.setItem).toHaveBeenLastCalledWith('test', JSON.stringify(done.profile))
})
it('拒绝超限、错误版本、无效章节、破损统计、重复题库、变造快照或答案索引', () => {
  const p = record(
    {
      ...initial(),
      packs: [pack],
      current: session([original[0], generated('page', 14), essays[0]], 'exam', '期末'),
    },
    original[0],
    undefined,
  )
  const raw = exportBackup(p)
  for (const text of [
    '{',
    'x'.repeat(maxBackupBytes + 1),
    JSON.stringify(pack),
    raw.replace('"version":2', '"version":99'),
  ])
    expect(() => parseBackup(text)).toThrow()
  for (const mutate of [
    (p: Profile) => (p.completed = ['2.1', '2.1']),
    (p: Profile) => (p.target = 201),
    (p: Profile) => (p.lastTopic = '2.99'),
    (p: Profile) => (p.days = { '2026-02-30': { correct: 1, total: 1 } }),
    (p: Profile) => (p.topics['2.1'].correct = 5),
    (p: Profile) => p.packs.push(pack),
    (p: Profile) => (p.packs[0].rights = ''),
    (p: Profile) => (p.wrong[original[0].id].q.id = 'os-3.1-1'),
    (p: Profile) => (p.current!.index = 3),
    (p: Profile) => (p.current!.answers[0] = [4]),
    (p: Profile) => (p.current!.answers[2] = { text: '答', checks: [0] }),
    (p: Profile) => (p.current!.marked = [0]),
    (p: Profile) => (p.current!.list[1].scenario!.params.refs = 'not valid'),
    (p: Profile) => (p.current!.list[1].answer = 2027),
    (p: Profile) => (p.current!.deadline = undefined),
    (p: Profile) => (p.current!.submitted = now),
  ]) {
    const data = JSON.parse(raw)
    mutate(data.profile)
    expect(() => parseBackup(JSON.stringify(data))).toThrow()
  }
})
it('存储失败不修改原备份对象', () => {
  const backup = roundtrip({ ...initial(), current: session([original[0]], 'exam', '限时', 5, now) })
  const storage = {
    setItem: vi.fn(() => {
      throw Error()
    }),
  }
  expect(() => restoreBackup(backup, storage, 'test', now + 3600000)).toThrow(/未覆盖/)
  expect(storage.setItem).toHaveBeenCalledTimes(1)
  expect(backup.profile.current?.ended).toBeUndefined()
  expect(backup.profile.recent).toHaveLength(0)
})
