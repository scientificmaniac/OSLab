import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  CircleCheck,
  Lightbulb,
  TriangleAlert,
  NotebookPen,
  FlaskConical,
  BookOpen,
  Search,
  ArrowRight,
  PencilLine,
} from 'lucide-react'
import { labs } from '../engine'
import { moduleFor, modules, topics, topicById, topicsOf } from '../course/topics'
import { assemble, session } from '../course/study'
import { useApp, go, Dialog, Icon, Tile, Progress } from './app'
export function Learn({ id }: { id: string }) {
  const { p, set, start } = useApp()
  const topic = topicById[id] || topics[0],
    m = moduleFor(topic.id),
    group = topicsOf(m.id)
  const done = p.completed.includes(topic.id),
    n = group.filter((t) => p.completed.includes(t.id)).length
  const index = topics.indexOf(topic),
    next = topics[index + 1]
  const lab = Object.values(labs).find((l) => l.topic === topic.id)
  useEffect(() => {
    set((old) => ({ ...old, lastTopic: topic.id }))
    const selected = document.querySelector<HTMLElement>('.outline [aria-current]')
    if (
      selected &&
      selected.parentElement &&
      selected.parentElement.scrollWidth > selected.parentElement.clientWidth
    ) {
      selected.parentElement.scrollLeft = selected.offsetLeft - selected.parentElement.offsetLeft - 8
    }
  }, [topic.id, set])
  const complete = () =>
    set((old) =>
      old.completed.includes(topic.id) ? old : { ...old, completed: [...old.completed, topic.id] },
    )
  function drill() {
    const list = assemble(
      p,
      { count: 3, modules: [m.id], source: 'original', topic: topic.id, difficulty: 'all' },
      Date.now(),
    )
    start(session(list, 'practice', topic.title))
  }
  return (
    <>
      <div className="crumbs">
        <a href="#/">
          <ArrowLeft size={16} />
          学习首页
        </a>
        <ChevronRight />
        {m.title}
        <ChevronRight />
        {topic.id}
      </div>
      <div className="two-col">
        <div className="card outline">
          <div className="row">
            <Icon name={m.id} size={44} />
            <div>
              <small>{m.chapter}</small>
              <h2>{m.title}</h2>
            </div>
          </div>
          <div className="progress-line">
            <Progress value={n} total={group.length} />
            <small>
              {n} / {group.length}
            </small>
          </div>
          <nav aria-label="知识点">
            {group.map((t) => (
              <a key={t.id} href={'#/learn/' + t.id} aria-current={id === t.id ? 'page' : undefined}>
                <span>{t.id}</span>
                {t.title}
                {p.completed.includes(t.id) && <CircleCheck size={16} />}
              </a>
            ))}
          </nav>
          <a className="btn light stretch" href={'#/practice/' + m.id}>
            <PencilLine size={16} />
            本章练习
          </a>
        </div>
        <article className="card lesson">
          <div className="between">
            <span className="tag">
              {m.chapter}　/　{topic.id}
            </span>
            <button
              className={'text-btn ' + (done ? 'green-text' : '')}
              onClick={() =>
                done ? set({ ...p, completed: p.completed.filter((t) => t !== topic.id) }) : complete()
              }
            >
              <CircleCheck size={16} />
              {done ? '已学完 · 撤销' : '标记为已学'}
            </button>
          </div>
          <h1>{topic.title}</h1>
          <p>{topic.idea}</p>
          <h3>
            <NotebookPen />
            解题方法
          </h3>
          <p>{topic.method}</p>
          <div className="callout">
            <h3>
              <Lightbulb />
              举个例子
            </h3>
            <p>{topic.example}</p>
          </div>
          <div className="callout warm">
            <h3>
              <TriangleAlert />
              易错提醒
            </h3>
            <p>{topic.trap}</p>
          </div>
          <div className="actions">
            {lab && (
              <a className="btn primary" href={'#/labs/' + lab.id}>
                <FlaskConical size={17} />
                动手推演
              </a>
            )}
            <button className={'btn ' + (!lab ? 'primary' : '')} onClick={drill}>
              <PencilLine size={17} />
              随堂练习 · 2 题
            </button>
          </div>
          <div className="between lesson-next">
            <a className="text-btn" href={index ? '#/learn/' + topics[index - 1].id : '#/'}>
              <ArrowLeft size={16} />
              {index ? '上一节' : '回到首页'}
            </a>
            <button
              className="text-btn"
              onClick={() => {
                complete()
                go(next ? 'learn/' + next.id : '')
              }}
            >
              {done ? '' : '学完并'}
              {next ? '进入下一节' : '返回首页'}
              <ArrowRight size={16} />
            </button>
          </div>
        </article>
      </div>
    </>
  )
}
export function Finder({ close }: { close: () => void }) {
  const [term, setTerm] = useState('')
  const query = term.trim().toLowerCase()
  const results = topics.filter((t) =>
    [t.id, t.title, t.idea, t.trap, t.method, t.example, moduleFor(t.id).title]
      .join(' ')
      .toLowerCase()
      .includes(query),
  )
  const sims = Object.values(labs).filter((l) =>
    [l.name, l.rule, l.description, ...l.fields.flatMap((f) => f.options ?? [])]
      .join(' ')
      .toLowerCase()
      .includes(query),
  )
  return (
    <Dialog title="搜索知识点和实验" close={close}>
      <label className="search">
        <Search size={18} />
        <input
          autoFocus
          type="search"
          placeholder="试试「死锁」、LRU 或 5.3"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>
      <div
        className="results"
        onClick={(e) => {
          if ((e.target as Element).closest('a')) close()
        }}
      >
        {!query ? (
          <>
            {modules.map((m) => (
              <Tile
                key={m.id}
                icon={<Icon name={m.id} size={36} />}
                title={m.title}
                info={m.brief}
                href={'learn/' + topicsOf(m.id)[0].id}
              />
            ))}
          </>
        ) : (
          <>
            {sims.map((l) => (
              <Tile
                key={l.id}
                href={'labs/' + l.id}
                title={l.name}
                info={'交互实验 · ' + l.description}
                icon={<FlaskConical />}
              />
            ))}
            {results.map((t) => (
              <Tile
                key={t.id}
                href={'learn/' + t.id}
                title={t.id + '　' + t.title}
                info={moduleFor(t.id).title}
                icon={<BookOpen />}
              />
            ))}
            {!sims.length && !results.length && <p className="empty">没有匹配结果，试试更短的关键词。</p>}
          </>
        )}
      </div>
    </Dialog>
  )
}
