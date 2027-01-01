import { useState } from 'react'
import { ArrowRight, ChevronRight, ListChecks, Target, Route } from 'lucide-react'
import { modules, moduleFor, topics } from '../course/topics'
import { session } from '../course/study'
import { readiness, revisionSet, tracks } from '../course/revision'
import { Heading, useApp } from './app'

export function RevisionLink() {
  const { p } = useApp()
  const rows = readiness(p)
  const due = rows.reduce((n, row) => n + row.due.length, 0)
  return (
    <a href="#/revision" className="card revision-link">
      <span className="revision-symbol">
        <Route />
      </span>
      <span>
        <strong>期末复习</strong>
        <small>{due ? '到期 ' + due + ' 题' : '掌握度地图'} · 专题突破 · 模拟卷</small>
      </span>
      <ArrowRight size={20} />
    </a>
  )
}

export default function Revision() {
  const { p, start } = useApp()
  const [module, choose] = useState('')
  const [seed] = useState(Date.now)
  const rows = readiness(p)
  const list = revisionSet(p, seed)
  const stable = rows.filter((r) => r.rank === 4).length
  const pending = rows.filter((r) => r.rank === 3).length
  const active = p.current && !p.current.ended
  return (
    <>
      <Heading title="期末复习" back="" info="从到期错题开始，接着巩固薄弱小节，再检验还没练过的知识点。">
        <div className="actions">
          <a className="btn primary" href="#/finals">
            大题与模拟卷
            <ArrowRight />
          </a>
          {active && (
            <a className="btn" href="#/session">
              继续上次答题
            </a>
          )}
        </div>
      </Heading>
      <div className="revision-layout">
        <div className="stack">
          <section className="card pad stack revision-plan">
            <h2>
              <ListChecks />
              本轮建议
            </h2>
            {list.length ? (
              <>
                <div>
                  {list.map((q) => {
                    const row = rows.find((r) => r.topic.id === q.topic)!
                    return (
                      <a className="revision-row" href={'#/learn/' + q.topic} key={q.id}>
                        <span className={'readiness r' + row.rank}>{row.stage}</span>
                        <span>
                          {q.topic}　{row.topic.title}
                        </span>
                        <ChevronRight size={16} />
                      </a>
                    )
                  })}
                </div>
                <button
                  className="btn primary"
                  onClick={() => start(session(list, 'practice', '期末复习 · 本轮建议'))}
                >
                  开始复习 · {list.length} 题 <ArrowRight />
                </button>
              </>
            ) : (
              <p>
                {pending
                  ? '已练完当前任务。等错题到期后再来，也可以自选专题加练。'
                  : '所有小节均较稳定，可以做一套限时卷检验效果。'}
              </p>
            )}
          </section>
          <section className="card pad stack">
            <h2>
              <Target />
              专题突破
            </h2>
            <small>按掌握情况挑选 5 题，含本地题库。提前做对错题不会缩短复习间隔。</small>
            <div className="track-picker">
              {tracks.map(({ title, ids }) => (
                <button
                  key={title}
                  onClick={() =>
                    start(session(revisionSet(p, Date.now(), ids), 'practice', '专题 · ' + title))
                  }
                >
                  <b>{title}</b>
                  <small>{ids.join(' / ')}</small>
                </button>
              ))}
            </div>
            <a className="btn" href="#/practice">
              自选章节与限时组卷
            </a>
          </section>
        </div>
        <section className="card pad stack mastery">
          <div className="between">
            <h2>掌握度地图</h2>
            <small>
              较稳定 {stable} / {topics.length} 节
            </small>
          </div>
          <p>
            每节至少答 2 题次、累计正确率达 80%
            且没有待掌握错题，记为较稳定。仅标记已学不计入。点击小节可回看讲解。
          </p>
          <select aria-label="筛选掌握度章节" value={module} onChange={(e) => choose(e.target.value)}>
            <option value="">全部章节 · 优先复习</option>
            {modules.map((m) => (
              <option value={m.id} key={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          <div>
            {rows
              .filter(({ topic }) => !module || moduleFor(topic.id).id === module)
              .map(({ topic, count, rank, stage, next, rate }) => (
                <a className="revision-row" key={topic.id} href={'#/learn/' + topic.id}>
                  <span className={'readiness r' + rank}>{stage}</span>
                  <span>
                    {topic.id}　{topic.title}
                    <small>
                      {count
                        ? '答对 ' +
                          count.correct +
                          ' / ' +
                          count.total +
                          ' · ' +
                          Math.round(rate * 100) +
                          '%'
                        : '还没答过题'}
                      {rank === 3 && ' · ' + next + ' 再练'}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </a>
              ))}
          </div>
        </section>
      </div>
    </>
  )
}
