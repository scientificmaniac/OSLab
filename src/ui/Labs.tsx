import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  RefreshCw,
  FlaskConical,
  SlidersHorizontal,
  ChartNoAxesColumn,
  RotateCcw,
  Lightbulb,
  ArrowLeft,
  PencilLine,
} from 'lucide-react'
import { labs, run, type Step, type Visual, type Params, type LabId, type Lab } from '../engine'
import { stateNames } from '../engine/process'
import { moduleFor, modules, topicById } from '../course/topics'
import { Heading, useApp } from './app'
import { Guide, Preview, type Position } from '../guide/Guide'
import { lessons } from '../guide/lessons'
import { shortRule } from '../guide/rules'
import { Worksheet } from '../guide/Worksheet'
import { Book } from '../guide/Art'
import { challenge } from '../course/challenge'
import { session } from '../course/study'
export function LabList() {
  const [filter, choose] = useState('all')
  return (
    <>
      <Heading
        title="算法实验室"
        info="从一个生活问题开始，跟着动画猜下一步。想亲手改数据时，切到自由实验。"
      />
      <div className="chips">
        <button aria-pressed={filter === 'all'} onClick={() => choose('all')}>
          全部实验
        </button>
        {modules.map((m) => (
          <button key={m.id} aria-pressed={filter === m.id} onClick={() => choose(m.id)}>
            {m.title}
          </button>
        ))}
      </div>
      <div className="lab-grid">
        {Object.values(labs)
          .filter((l) => filter === 'all' || moduleFor(l.topic).id === filter)
          .map((l) => {
            const mod = moduleFor(l.topic)
            return (
              <a key={l.id} className="card lab-card" href={'#/labs/' + l.id}>
                <Preview id={l.id} />
                <div className="lab-intro">
                  <small>
                    {mod.title} · {l.topic}
                  </small>
                  <h3>
                    {l.name}
                    <ArrowRight size={18} />
                  </h3>
                  <p>{lessons[l.id].question}</p>
                </div>
              </a>
            )
          })}
      </div>
    </>
  )
}
function States({ v }: { v: Extract<Visual, { type: 'states' }> }) {
  const nodes = [
    [50, 72],
    [206, 72],
    [408, 72],
    [306, 206],
    [564, 72],
  ]
  const edges: [number, number, string, string, number, number][] = [
    [0, 1, '接纳', 'M94 72 H156', 125, 61],
    [1, 2, '调度', 'M250 61 H358', 304, 49],
    [2, 1, '抢占', 'M364 84 H256', 307, 105],
    [2, 3, '等待', 'M408 97 V206 H356', 436, 156],
    [3, 1, '唤醒', 'M262 206 H206 V103', 178, 156],
    [2, 4, '退出', 'M452 72 H514', 483, 61],
  ]
  return (
    <svg
      className="states"
      viewBox="0 0 618 255"
      role="img"
      aria-label={'进程状态图，当前为' + stateNames[v.state]}
    >
      <defs>
        {['normal', 'active'].map((k) => (
          <marker key={k} id={k} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6Z" fill={k === 'active' ? 'var(--brand)' : 'var(--hint)'} />
          </marker>
        ))}
      </defs>
      {edges.map(([a, b, name, d, x, y]) => {
        const on = a === v.previous && b === v.state
        return (
          <g key={name} className={on ? 'on' : ''}>
            <path
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth={on ? 3 : 2}
              markerEnd={on ? 'url(#active)' : 'url(#normal)'}
            />
            <text x={x} y={y}>
              {name}
            </text>
          </g>
        )
      })}
      {nodes.map(([x, y], i) => (
        <g key={i} className={'node ' + (i === v.state ? 'here' : '')}>
          <rect x={x - 44} y={y - 24} width="88" height="48" rx="10" />
          <text x={x} y={y + 6}>
            {stateNames[i]}
          </text>
        </g>
      ))}
      <circle
        className="trace-dot"
        style={{ transform: 'translate(' + nodes[v.state][0] + 'px,' + (nodes[v.state][1] - 25) + 'px)' }}
        r={6}
      />
    </svg>
  )
}
function FrameTray({ v }: { v: Extract<Visual, { type: 'pages' }> }) {
  const c = v.columns.at(-1)
  return (
    <div className="frame-tray" role="group" aria-label="当前内存">
      {Array.from({ length: v.size }, (_, i) => {
        const n = c?.frames[i]
        const lit = c?.index === i
        return (
          <div key={i} className={lit ? (c.fault ? 'loaded' : 'reread') : ''}>
            {typeof n === 'number' ? (
              <svg key={n} viewBox="-52 -53 104 106" role="img" aria-label={'页 ' + n}>
                <Book num={n} lit={lit} />
              </svg>
            ) : (
              <span>空位</span>
            )}
            <small>
              框 {i}
              {lit ? (c.fault ? ' · 调入' : ' · 命中') : ''}
            </small>
          </div>
        )
      })}
    </div>
  )
}
function Drawing({ v }: { v: Visual }) {
  const area = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = area.current
    if (el)
      el.scrollLeft =
        v.type === 'pages' ? Math.max(0, v.columns.length * 42 + 62 - el.clientWidth) : el.scrollWidth
  }, [v])
  if (v.type === 'states') return <States v={v} />
  if (v.type === 'timeline')
    return (
      <div ref={area} className="timeline scroller">
        <b>甘特图</b>
        {v.bars.length ? (
          <div
            className="bars"
            style={{
              minWidth: (v.bars.at(-1)!.end * 44) / Math.min(...v.bars.map((b) => b.end - b.start)),
            }}
          >
            {v.bars.map((b) => (
              <div
                key={b.start}
                className={'bar c' + (b.id === '空闲' ? '0' : b.id.slice(1))}
                style={{ flexGrow: b.end - b.start }}
                title={`${b.id} · ${b.start}–${b.end}`}
              >
                {b.id}
                <small>{b.start}</small>
              </div>
            ))}
            <small>{v.bars.at(-1)!.end}</small>
          </div>
        ) : (
          <p>点击“下一步”观察第一个运行区间。</p>
        )}
      </div>
    )
  if (v.type === 'slots')
    return (
      <div>
        <small>{v.caption}</small>
        <div className={'slots ' + (v.slots.length === 24 ? 'blocks' : '')}>
          {v.slots.map((s, i) => (
            <span
              key={i + '-' + s}
              className={
                v.selected?.includes(i)
                  ? 'current'
                  : s === '占用'
                    ? 'taken'
                    : s === '空闲' || s === '—'
                      ? ''
                      : 'used'
              }
            >
              <small>{v.slots.length === 24 ? i : i + 1}</small>
              {s}
            </span>
          ))}
        </div>
      </div>
    )
  if (v.type === 'pages')
    return (
      <>
        <FrameTray v={v} />
        <div className="scroller" ref={area}>
          <table className="page-table">
            <thead>
              <tr>
                <th>页号</th>
                {v.refs.map((n, i) => (
                  <th key={i} className={i === v.columns.length - 1 ? 'here' : ''}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: v.size }, (_, j) => (
                <tr key={j}>
                  <th>框 {j}</th>
                  {v.refs.map((_, i) => {
                    const c = v.columns[i]
                    return (
                      <td className={c?.index === j ? (c.fault ? 'fault' : 'hit') : ''} key={i}>
                        {c ? (c.frames[j] ?? '—') : ''}
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr>
                <th>结果</th>
                {v.refs.map((_, i) => (
                  <td className={!v.columns[i] ? '' : v.columns[i].fault ? 'fault' : 'hit'} key={i}>
                    {v.columns[i] ? (v.columns[i].fault ? '缺' : '中') : ''}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </>
    )
  if (v.type === 'disk') {
    const pos = (n: number) => 42 + (n / v.limit) * 536
    const y = (i: number) => 58 + i * 30
    const xs = Array.from(new Set(Array.from({ length: 6 }, (_, i) => Math.round((i * v.limit) / 5))))
    return (
      <svg
        className="plot"
        viewBox={`0 0 628 ${Math.max(155, y(v.points.length))}`}
        role="img"
        aria-label={'磁头路线 ' + v.points.join(' 到 ')}
      >
        {xs.map((x) => (
          <g key={x}>
            <text x={pos(x)} y="23">
              {x}
            </text>
            <path
              d={`M${pos(x)} 34 V${Math.max(148, y(v.points.length))}`}
              stroke="var(--line)"
              strokeDasharray="4 4"
            />
          </g>
        ))}
        <polyline
          fill="none"
          stroke="var(--brand)"
          strokeWidth="3"
          points={v.points.map((n, i) => [pos(n), y(i)].join(',')).join(' ')}
        />
        {v.points.map((n, i) => (
          <g key={i}>
            <circle
              cx={pos(n)}
              cy={y(i)}
              r="6"
              fill={i === v.points.length - 1 ? '#f59039' : 'var(--brand)'}
            />
            <text
              x={pos(n) + (n > v.limit / 2 ? -13 : 13)}
              style={{ textAnchor: n > v.limit / 2 ? 'end' : 'start' }}
              y={y(i) + 5}
            >
              {n}
            </text>
          </g>
        ))}
        <circle
          className="trace-dot"
          r="7"
          style={{
            transform: 'translate(' + pos(v.points.at(-1)!) + 'px,' + y(v.points.length - 1) + 'px)',
          }}
        />
      </svg>
    )
  }
  return (
    <div className="flow">
      {v.labels.map((text, i) => (
        <span key={i}>
          {i > 0 && <ArrowRight size={20} />}
          <b>{text}</b>
        </span>
      ))}
    </div>
  )
}
function Frame({ step }: { step: Step }) {
  const table = step.table
  return (
    <>
      <div className="callout frame-explain" aria-live="polite">
        <h3>
          <Lightbulb />
          {step.title}
        </h3>
        <p>{step.why}</p>
      </div>
      {step.stats && (
        <div className="frame-stats">
          {step.stats.map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
      )}
      {step.visual && (
        <div className="canvas">
          <Drawing v={step.visual} />
        </div>
      )}
      {table && (
        <div className="scroller matrix">
          <table>
            <thead>
              <tr>
                {table.head.map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.body.map((row, i) => (
                <tr key={i} className={table.active?.includes(i) ? 'highlight' : ''}>
                  {row.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
function compare(lab: Lab, p: Params) {
  const options = lab.fields.find((f) => f.key === 'algo')?.options
  if (!options) return []
  return options.map((algo) => ({ algo, ...run(lab, { ...p, algo }) }))
}
export function Player({ id, query }: { id: LabId; query: string }) {
  const lab = labs[id],
    first = Object.values(lab.presets)[0]
  const preset = new URLSearchParams(query)
  const [intro, showIntro] = useState(!query)
  const [guideKey, remember] = useState<Position>()
  const { start } = useApp()
  const fromMistakes = preset.get('_from') === 'mistakes'
  const resume = Number(preset.get('_step'))
  const [p, set] = useState<Params>(() =>
    Object.fromEntries(lab.fields.map((f) => [f.key, preset.get(f.key) ?? first[f.key]])),
  )
  const [index, jump] = useState(Number.isInteger(resume) && resume >= 0 ? resume : 0),
    [speed, rate] = useState(1),
    [playing, play] = useState(false)
  const [comparison, toggle] = useState(false)
  const result = useMemo(() => {
    try {
      return { data: run(lab, p) }
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [lab, p])
  const data = result.data,
    n = data ? data.steps.length - 1 : 0
  const rows = useMemo(() => (data && comparison ? compare(lab, p) : []), [p, lab, data, comparison])
  const i = Math.min(index, n)
  useEffect(() => {
    if (!playing || intro || i >= n) {
      play(false)
      return
    }
    const timer = setTimeout(() => jump(i + 1), 1900 / speed)
    return () => clearTimeout(timer)
  }, [playing, i, n, speed, intro])
  function move(index: number) {
    jump(Math.min(n, Math.max(0, index)))
    play(false)
  }
  function change(next: Params) {
    if (
      id === 'cpu' &&
      next.algo !== 'RR' &&
      (!/^\d+$/.test(next.q) || Number(next.q) < 1 || Number(next.q) > 99)
    )
      next = { ...next, q: '2' }
    set(next)
    move(0)
    toggle(false)
  }
  useEffect(() => {
    if (intro) return
    const onKey = (e: KeyboardEvent) => {
      if (
        document.querySelector('dialog[open]') ||
        /INPUT|TEXTAREA|SELECT|BUTTON|A/.test((e.target as HTMLElement).tagName)
      )
        return
      if (e.key === 'ArrowRight') move(i + 1)
      if (e.key === 'ArrowLeft') move(i - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (intro)
    return (
      <Guide
        id={id}
        resume={guideKey}
        open={(params, step, position) => {
          remember(position)
          if (params) {
            set(params)
            jump(step || 0)
            toggle(false)
          }
          play(false)
          showIntro(false)
          window.scrollTo(0, 0)
        }}
      />
    )
  return (
    <>
      <Heading title={lab.name} back="labs" backText="算法实验室" info={lab.description}>
        <div className="actions">
          <button
            className="btn"
            onClick={() => {
              play(false)
              showIntro(true)
              window.scrollTo(0, 0)
            }}
          >
            <Play size={16} />
            动画入门
          </button>
          {query && (
            <a className="btn primary" href={fromMistakes ? '#/mistakes' : '#/session'}>
              <ArrowLeft size={16} />
              {fromMistakes ? '返回错题本' : '返回答题'}
            </a>
          )}
          {!query && (
            <button
              className="btn primary"
              disabled={!data}
              onClick={() => {
                play(false)
                start(session(challenge({ lab: id, params: p }), 'practice', lab.name + ' · 手算挑战'))
              }}
            >
              <PencilLine size={16} />
              用当前参数出题
            </button>
          )}
          <a className="btn" href={'#/learn/' + lab.topic}>
            <BookOpen size={17} />
            {lab.topic} {topicById[lab.topic].title}
          </a>
        </div>
      </Heading>
      <div className="two-col lab-page">
        <aside className="card settings stack">
          <div className="between">
            <h2>
              <SlidersHorizontal />
              实验参数
            </h2>
            <button className="icon" aria-label="重置参数" title="重置参数" onClick={() => change(first)}>
              <RotateCcw size={17} />
            </button>
          </div>
          <div className="chips dense">
            {Object.entries(lab.presets).map(([k, v]) => (
              <button
                key={k}
                onClick={() => change(v)}
                aria-pressed={Object.keys(v).every((key) => v[key] === p[key])}
              >
                {k}
              </button>
            ))}
          </div>
          {lab.fields
            .filter((f) => f.key !== 'q' || p.algo === 'RR')
            .map((f) => (
              <div className="lab-field" key={f.key}>
                <label htmlFor={'param-' + f.key}>
                  {f.label}
                  {f.options ? (
                    <select
                      id={'param-' + f.key}
                      aria-label={f.label}
                      aria-describedby={f.key === 'algo' ? 'strategy-rule' : undefined}
                      value={p[f.key]}
                      onChange={(e) => change({ ...p, [f.key]: e.target.value })}
                    >
                      {f.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : ['jobs', 'alloc', 'max', 'events', 'refs', 'table', 'occupied'].includes(f.key) ? (
                    <textarea
                      id={'param-' + f.key}
                      rows={['max', 'jobs', 'alloc'].includes(f.key) ? 3 : 2}
                      maxLength={600}
                      value={p[f.key]}
                      onChange={(e) => change({ ...p, [f.key]: e.target.value })}
                    />
                  ) : (
                    <input
                      id={'param-' + f.key}
                      maxLength={600}
                      value={p[f.key]}
                      onChange={(e) => change({ ...p, [f.key]: e.target.value })}
                    />
                  )}
                  {f.hint && <small>{f.hint}</small>}
                </label>
                {f.key === 'algo' && (
                  <small id="strategy-rule" className="plain-rule" aria-live="polite">
                    {shortRule(id, p.algo)}
                  </small>
                )}
              </div>
            ))}
          <div className="rules">
            <b>推演约定</b>
            <p>{lab.rule}</p>
          </div>
        </aside>
        <div className="stack stage">
          <section className="card player">
            <div className="between">
              <h2>
                <FlaskConical />
                逐步推演
              </h2>
              {data && (
                <span className="tag">
                  第 {i} / {n} 步
                </span>
              )}
            </div>
            {!data ? (
              <p className="warn" role="alert">
                {result.error}
              </p>
            ) : (
              <>
                <input
                  type="range"
                  className="range"
                  aria-label="推演进度"
                  min={0}
                  max={n}
                  value={i}
                  onChange={(e) => move(Number(e.target.value))}
                />
                <div className="transport">
                  <button
                    className="icon"
                    disabled={!i}
                    aria-label="回到起点"
                    title="回到起点"
                    onClick={() => move(0)}
                  >
                    <ChevronsLeft />
                  </button>
                  <button className="btn" disabled={!i} onClick={() => move(i - 1)}>
                    <ChevronLeft />
                    上一步
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => {
                      if (i === n) jump(0)
                      play(!playing)
                    }}
                  >
                    {playing ? <Pause /> : i === n ? <RefreshCw /> : <Play />}
                    {playing ? '暂停' : i === n ? '重播' : '播放'}
                  </button>
                  <button className="btn" disabled={i === n} onClick={() => move(i + 1)}>
                    下一步
                    <ChevronRight />
                  </button>
                  <button
                    className="icon"
                    aria-label="跳到结果"
                    title="跳到结果"
                    disabled={i === n}
                    onClick={() => move(n)}
                  >
                    <ChevronsRight />
                  </button>
                  <select aria-label="播放速度" value={speed} onChange={(e) => rate(+e.target.value)}>
                    {[0.5, 1, 1.5, 2, 3].map((s) => (
                      <option value={s} key={s}>
                        {s}×
                      </option>
                    ))}
                  </select>
                </div>
                <Frame step={data.steps[i]} />
                <Worksheet
                  id={id}
                  params={p}
                  at={i}
                  step={data.steps[i]}
                  before={data.steps[Math.max(0, i - 1)]}
                />
                {i === n && (
                  <div className="summary">
                    <b>推演结果</b>
                    <p>{data.summary}</p>
                  </div>
                )}
              </>
            )}
          </section>
          {data && p.algo && (
            <section className="card compare">
              <button className="between" aria-expanded={comparison} onClick={() => toggle(!comparison)}>
                <h2>
                  <ChartNoAxesColumn />
                  同一输入，比较算法
                </h2>
                <span>{comparison ? '收起' : '展开对比'}</span>
              </button>
              {rows.map((r) => (
                <div className="compare-row" key={r.algo}>
                  <b>{r.algo}</b>
                  <div>
                    <p>{r.summary}</p>
                    <small>{shortRule(id, r.algo)}</small>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </>
  )
}
