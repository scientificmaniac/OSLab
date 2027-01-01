import { isDeepStrictEqual } from 'node:util'
import type { Question } from '../src/course/questions'
import { original } from '../src/course/original.ts'
import { calculations, essays } from '../src/course/finals.ts'
import v1 from '../tests/fixtures/backup-v1.json' with { type: 'json' }

// 仅使用随仓库发布的原创题快照。无需在客户端再打包一份相同题库。
export function history(current: Question[] = [...original, ...calculations, ...essays]) {
  const live = new Map(current.map((q) => [q.id, JSON.parse(JSON.stringify(q))]))
  const saved = Object.values(v1.profile.wrong).map((m) => m.q)
  return saved.filter((q) => !isDeepStrictEqual(live.get(q.id), q))
}
