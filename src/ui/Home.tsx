import {
  BookOpen,
  NotebookText,
  ArrowRight,
  Zap,
  Goal,
  FlaskConical,
  ChevronRight,
  SlidersHorizontal,
  ChartNoAxesGantt,
  MemoryStick,
  HardDrive,
  Blocks,
  Play,
  Check,
} from 'lucide-react'
import { modules, topics, topicsOf } from '../course/topics'
import { day, assemble, mistakes, dueNow, session } from '../course/study'
import { RevisionLink } from './Revision'
import { labs } from '../engine'
import { Icon, Progress, Tile, useApp } from './app'
export default function Home() {
  const { p, start, settings } = useApp()
  const next =
    (p.lastTopic && !p.completed.includes(p.lastTopic) ? p.lastTopic : undefined) ||
    topics.find((t) => !p.completed.includes(t.id))?.id ||
    topics[0].id
  const today = p.days[day()] || { total: 0, correct: 0 }
  const due = mistakes(p).filter((m) => dueNow(m))
  const active = p.current && !p.current.ended ? p.current : null
  const quick = () =>
    start(
      session(
        assemble(
          p,
          { count: 5, modules: modules.map((m) => m.id), source: 'mixed', difficulty: 'all' },
          Date.now(),
        ),
        'practice',
        '快速练习',
      ),
    )
  return (
    <>
      <section className="hero">
        <div className="banner-text">
          <h1>
            操作系统学习站
            <svg width="36" height="34" viewBox="0 0 36 34" aria-hidden="true">
              <path
                fill="#ffb032"
                stroke="#e89020"
                strokeWidth="1.5"
                d="M12 4h4v7h3v3h5v4h-5v3h-3v7h-4v-7H9v-3H4v-4h5v-3h3z"
              />
              <path fill="#fff57b" d="M12 11h4v3h3v4h-3v3h-4v-3H9v-4h3z" />
              <path fill="#ffae20" d="M28 1h3v4h4v3h-4v4h-3V8h-4V5h4zM26 25h3v3h3v3h-3v3h-3v-3h-3v-3h3z" />
            </svg>
          </h1>
          <p>跟着章节学原理，在交互实验中理解每一步。</p>
          <div className="actions">
            <a className="btn primary" href={'#/learn/' + next}>
              <BookOpen size={18} />
              {p.lastTopic ? '继续学习' : '开始学习'}
            </a>
            {active ? (
              <a className="btn white" href="#/session">
                <Play size={17} />
                继续答题
              </a>
            ) : (
              <button className="btn white" onClick={quick}>
                <Zap size={18} />
                快速练习
              </button>
            )}
          </div>
        </div>
      </section>
      <RevisionLink />
      <div className="dashboard">
        <div className="chapters">
          <div className="section-title">
            <h2>
              <BookOpen />
              章节学习
            </h2>
            <div className="row">
              <span>
                已学 <b>{p.completed.length}</b> / {topics.length} 个知识点
              </span>
              <a className="text-btn" href="#/recall">
                <NotebookText size={16} />
                考前速查
              </a>
            </div>
          </div>
          <div className="cards">
            {modules.map((m) => {
              const items = topicsOf(m.id),
                n = items.filter((t) => p.completed.includes(t.id)).length
              const id =
                items.find((t) => t.id === p.lastTopic && !p.completed.includes(t.id))?.id ||
                items.find((t) => !p.completed.includes(t.id))?.id ||
                items[0].id
              return (
                <a
                  href={'#/learn/' + id}
                  className="card chapter"
                  key={m.id}
                  style={{ '--color': m.color } as React.CSSProperties}
                >
                  <div className="between">
                    <Icon name={m.id} size={54} />
                    <span className="chapter-tag">{m.chapter}</span>
                  </div>
                  <h3>
                    {m.title}
                    <ChevronRight size={18} />
                  </h3>
                  <p>{m.brief}</p>
                  <div className="progress-line">
                    <Progress value={n} total={items.length} />
                    <small>{n === items.length ? <Check size={16} /> : n + ' / ' + items.length}</small>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
        <aside className="home-side">
          <section className="card goal">
            <div className="between">
              <h2>
                <Goal />
                今日学习
              </h2>
              <button className="icon" aria-label="设置学习目标" onClick={settings}>
                <SlidersHorizontal size={17} />
              </button>
            </div>
            <div className="stats">
              <div className="ring">
                <svg viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    className="fill"
                    pathLength="100"
                    strokeDasharray={`${Math.min(100, (today.total / p.target) * 100)} 100`}
                  />
                </svg>
                <div>
                  <strong>{today.total}</strong> / {p.target}
                  <small>{today.total >= p.target ? '目标达成' : '答题目标'}</small>
                </div>
              </div>
              <div className="stat-list">
                <div>
                  <span>正确率</span>
                  <b>{today.total ? Math.round((100 * today.correct) / today.total) + '%' : '—'}</b>
                </div>
                <a href="#/mistakes/due">
                  <span>待复习</span>
                  <b>{due.length} 题</b>
                </a>
              </div>
            </div>
            <a
              className="btn light"
              href={active ? '#/session' : due.length ? '#/mistakes/due' : '#/practice'}
            >
              {active ? '继续答题' : due.length ? '复习到期错题' : '开始智能练习'}
              <ArrowRight size={16} />
            </a>
          </section>
          <section className="card favorites">
            <div className="between">
              <h2>
                <FlaskConical />
                常用实验
              </h2>
              <a className="text-btn" href="#/labs">
                全部
                <ChevronRight size={15} />
              </a>
            </div>
            {(
              [
                ['cpu', ChartNoAxesGantt, 'blue'],
                ['page', MemoryStick, 'purple'],
                ['banker', Blocks, 'orange'],
                ['disk', HardDrive, 'green'],
              ] as const
            ).map(([id, I, c]) => (
              <Tile
                key={id}
                href={'labs/' + id}
                icon={
                  <span className={'mini ' + c}>
                    <I size={18} />
                  </span>
                }
                title={labs[id].name}
              />
            ))}
          </section>
        </aside>
      </div>
    </>
  )
}
