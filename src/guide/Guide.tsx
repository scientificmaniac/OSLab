import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Hand,
  Lightbulb,
  Columns2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { labs, type LabId, type Params } from '../engine'
import { Icon } from '../ui/app'
import { lessons, walkthrough, type SceneProps } from './lessons'
import { BufferScene, MailScene, ProcessScene } from './ProcessScenes'
import { BankerScene, CpuScene, DiskScene, FitScene } from './ResourceScenes'
import { AddressScene, FileScene, PageScene } from './MemoryScenes'
import { contrasts } from './contrasts'
import { Worksheet } from './Worksheet'
import './guide.css'
const views = {
  process: ProcessScene,
  buffer: BufferScene,
  mail: MailScene,
  cpu: CpuScene,
  banker: BankerScene,
  fit: FitScene,
  address: AddressScene,
  page: PageScene,
  disk: DiskScene,
  file: FileScene,
}
const letter = (i: number) => String.fromCharCode(65 + i)
function Board({
  id,
  scene,
  preview = false,
  answer,
  choice,
  hover,
  setHover,
  speed = 1,
}: {
  id: LabId
  scene: SceneProps
  preview?: boolean
  answer?: (i: number) => void
  choice?: number
  hover?: number
  setHover?: (i?: number) => void
  speed?: number
}) {
  const View = views[id]
  const beat = scene.episode.beats[scene.index],
    q = beat.ask
  return (
    <div
      className={'animation-board scene-' + id + (preview ? ' preview' : '')}
      style={{ '--pace': speed } as CSSProperties}
    >
      <div className="art-stage">
        <svg viewBox="0 0 660 344" role="img" aria-label={preview ? labs[id].name : beat.caption}>
          <View {...scene} preview={preview} speed={speed} />
        </svg>
        {answer &&
          q?.targets?.map(([x, y, w, h], i) => {
            const className =
              choice === undefined
                ? hover === i
                  ? 'pointing'
                  : ''
                : i === q.answer
                  ? 'right'
                  : i === choice
                    ? 'wrong'
                    : 'dimmed'
            return (
              <button
                key={scene.index + '-' + i}
                className={'target ' + className}
                style={{
                  left: (x - w / 2) / 6.6 + '%',
                  top: (y - h / 2) / 3.44 + '%',
                  width: w / 6.6 + '%',
                  height: h / 3.44 + '%',
                }}
                aria-label={'点图作答 · ' + q.options[i]}
                title={q.options[i]}
                onClick={() => answer(i)}
                onMouseEnter={() => setHover?.(i)}
                onMouseLeave={() => setHover?.(undefined)}
                aria-pressed={choice === i}
              >
                <span>
                  {choice !== undefined && i === q.answer ? <Check /> : choice === i ? <X /> : letter(i)}
                </span>
              </button>
            )
          })}
      </div>
    </div>
  )
}
export function Preview({ id }: { id: LabId }) {
  const ep = lessons[id].episodes[0]
  const index = {
    process: 3,
    buffer: 7,
    mail: 2,
    cpu: 1,
    banker: 0,
    fit: 2,
    address: 3,
    page: 3,
    disk: 2,
    file: 4,
  }[id]
  return <Board id={id} scene={walkthrough(id, ep)[index]} preview />
}

function ContrastViewer({ id, close }: { id: LabId; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [n, jump] = useState(0)
  const { pair, names, beats, title } = contrasts[id]
  const tracks = useMemo(() => pair.map((i) => walkthrough(id, lessons[id].episodes[i])), [id, pair])
  const frame = beats[n],
    last = beats.length - 1
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      className="contrast-view"
      aria-labelledby="contrast-title"
      ref={ref}
      onClose={close}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          jump(Math.max(0, n - 1))
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          jump(Math.min(last, n + 1))
        }
      }}
    >
      <div className="contrast-head">
        <div>
          <small>
            <Columns2 size={16} />
            并排对照 · {labs[id].name}
          </small>
          <h2 id="contrast-title">{title}</h2>
        </div>
        <button className="icon" aria-label="关闭对照" onClick={() => ref.current?.close()}>
          <X />
        </button>
      </div>
      <div className="contrast-scenes">
        {([0, 1] as const).map((side) => {
          const scene = tracks[side][frame[side]]
          return (
            <section key={side}>
              <h3>
                <i>{side ? 'B' : 'A'}</i>
                {names[side]}
              </h3>
              <Board id={id} scene={scene} />
              <p>{scene.episode.beats[scene.index].caption}</p>
            </section>
          )
        })}
      </div>
      <div className="contrast-why" aria-live="polite">
        <span>
          {n + 1} / {beats.length}
        </span>
        <p>{frame[2]}</p>
      </div>
      <div className="contrast-actions">
        <button className="btn" disabled={!n} onClick={() => jump(n - 1)}>
          <ChevronLeft />
          退回一步
        </button>
        <div className="contrast-dots">
          {beats.map((_, i) => (
            <button
              key={i}
              aria-current={n === i ? 'step' : undefined}
              aria-label={'对照第 ' + (i + 1) + ' 步'}
              onClick={() => jump(i)}
            />
          ))}
        </div>
        {n === last ? (
          <button className="btn primary" onClick={() => jump(0)}>
            <RotateCcw />
            再看一次
          </button>
        ) : (
          <button className="btn primary" onClick={() => jump(n + 1)}>
            同时走一步
            <ChevronRight />
          </button>
        )}
      </div>
    </dialog>
  )
}
export type Position = {
  example: number
  index: number
  attempts: Record<number, boolean>
  choice?: number
  speed: number
}
export function Guide({
  id,
  open: enter,
  resume,
}: {
  id: LabId
  open: (p: Params | undefined, at: number | undefined, position: Position) => void
  resume?: Position
}) {
  const lab = labs[id],
    lesson = lessons[id]
  const [example, select] = useState(resume?.example ?? 0),
    [index, set] = useState(resume?.index ?? 0),
    [playing, play] = useState(false)
  const [choice, choose] = useState<number | undefined>(resume?.choice),
    [speed, rate] = useState(resume?.speed ?? 1)
  const [attempts, log] = useState<Record<number, boolean>>(resume?.attempts ?? {})
  const [hover, setHover] = useState<number>()
  const modal = useRef<HTMLDialogElement>(null)
  const [expanded, expand] = useState(false)
  const [comparing, setComparing] = useState(false)
  const compare = () => {
    play(false)
    setComparing(true)
  }
  const ep = lesson.episodes[example],
    beats = ep.beats,
    last = beats.length - 1
  const scenes = useMemo(() => walkthrough(id, ep), [id, ep])
  const beat = beats[index],
    question = beat.ask,
    done = index === last
  const questions = beats.filter((b) => b.ask).length
  const tried = Object.values(attempts)
  const [paused, stop] = useState(false)
  function open(params?: Params, step?: number) {
    enter(params, step, { example, index, attempts, choice, speed })
  }
  function move(i: number) {
    set(Math.max(0, Math.min(i, last)))
    choose(undefined)
    play(false)
    setHover(undefined)
    stop(false)
  }
  function change(n: number) {
    move(0)
    select(n)
    log({})
  }
  function answer(i: number) {
    if (!question) return
    play(false)
    stop(playing)
    choose(i)
    log((a) => (index in a ? a : { ...a, [index]: i === question.answer }))
  }
  function toggle() {
    if (playing) {
      play(false)
      return
    }
    if (done) change(example)
    else move(index + 1)
    play(true)
  }
  useEffect(() => {
    if (!playing || done) {
      play(false)
      return
    }
    const timer = setTimeout(
      () => {
        choose(undefined)
        setHover(undefined)
        set(index + 1)
      },
      (5000 + Math.min(5200, beat.body.length * 65)) / speed,
    )
    return () => clearTimeout(timer)
  }, [playing, index, done, speed, beat.body])
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]:not(.cinema)') ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return
      if (e.key === 'ArrowLeft') move(index - 1)
      if (e.key === 'ArrowRight') move(index + 1)
    }
    const pause = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('keydown', keydown)
    document.addEventListener('visibilitychange', pause)
    return () => {
      document.removeEventListener('keydown', keydown)
      document.removeEventListener('visibilitychange', pause)
    }
  })
  useEffect(() => {
    if (expanded) modal.current?.showModal()
  }, [expanded])
  const variants = (
    <div className="story-variants">
      {lesson.episodes.length > 1 ? (
        <>
          {lesson.episodes.slice(0, lesson.episodes.length > 3 ? 2 : 3).map(({ label }, i) => (
            <button
              key={label}
              aria-pressed={example === i}
              onClick={() => {
                if (i !== example) change(i)
              }}
            >
              {label}
            </button>
          ))}
          {lesson.episodes.length > 3 && (
            <select
              className={'switch-rule' + (example > 1 ? ' selected' : '')}
              aria-label="更多规则"
              value={example > 1 ? example : ''}
              onChange={(e) => change(Number(e.target.value))}
            >
              <option value="" disabled>
                更多规则
              </option>
              {lesson.episodes.slice(2).map(({ label }, i) => (
                <option value={i + 2} key={label}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </>
      ) : (
        <b>{ep.label}</b>
      )}
      <div className="theatre-tools">
        <button className="replay" onClick={() => change(example)} aria-label="从头开始" title="从头开始">
          <RotateCcw size={17} />
        </button>
        <button
          className="zoom"
          onClick={() => {
            play(false)
            if (expanded) modal.current?.close()
            else expand(true)
          }}
          aria-label={expanded ? '收起动画' : '放大动画'}
          title={expanded ? '收起动画' : '放大动画'}
        >
          {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>
      </div>
    </div>
  )
  const board = (
    <Board
      key={example}
      id={id}
      scene={scenes[index]}
      answer={answer}
      choice={choice}
      hover={hover}
      setHover={setHover}
      speed={speed}
    />
  )
  const transport = (
    <>
      <div className="caption" key={index + '-' + example}>
        <span>
          {index + 1} / {beats.length}
        </span>
        <b>{beat.caption}</b>
      </div>
      <div className="scrub">
        {beats.map((b, i) => (
          <button
            key={i}
            title={b.title}
            onClick={() => move(i)}
            className={i <= index ? 'passed' : ''}
            aria-current={i === index ? 'step' : undefined}
            aria-label={`第 ${i + 1} 幕 · ${b.title}`}
          />
        ))}
      </div>
      <div className="story-controls">
        <button className="btn light" onClick={toggle}>
          {playing ? <Pause /> : <Play />}
          {playing ? '暂停' : done ? '重新播放' : '自动播放'}
        </button>
        <select aria-label="动画速度" value={speed} onChange={(e) => rate(Number(e.target.value))}>
          {[0.75, 1, 1.5, 2].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
        <button className="btn prev" disabled={index === 0} onClick={() => move(index - 1)}>
          <ChevronLeft />
          上一步
        </button>
        {done ? (
          <button className="btn primary" onClick={() => open(ep.params, 0)}>
            自己试试
            <ArrowRight />
          </button>
        ) : (
          <button className="btn primary" onClick={() => move(index + 1)}>
            下一步
            <ChevronRight />
          </button>
        )}
      </div>
    </>
  )
  const prediction = question && (
    <div className="predict">
      <b>
        <Lightbulb size={18} />
        先猜一猜
        {question.targets && (
          <span className="tap-hint">
            <Hand size={14} />
            可以直接点图
          </span>
        )}
      </b>
      <p>{question.prompt}</p>
      <div className="predictions">
        {question.options.map((option, i) => (
          <button
            key={option}
            aria-pressed={i === choice}
            className={
              choice === undefined
                ? hover === i
                  ? 'pointing'
                  : ''
                : i === question.answer
                  ? 'yes'
                  : i === choice
                    ? 'no'
                    : ''
            }
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(undefined)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(undefined)}
            onClick={() => answer(i)}
          >
            <span>{letter(i)}</span>
            {option}
            {choice !== undefined &&
              (i === question.answer ? <Check size={18} /> : i === choice ? <X size={18} /> : null)}
          </button>
        ))}
      </div>
      {choice !== undefined && (
        <p className="predict-why" role="status">
          <strong>{choice === question.answer ? '猜对了！' : '再看一眼图。'}</strong>
          {question.why}
          {paused && ' 已暂停播放。'}
        </p>
      )}
    </div>
  )
  const notes = (
    <div className="tutor-text" aria-live="polite">
      <div className="row">
        <Icon name="logo" size={31} />
        <span>{done ? '这一课的收获' : '跟着看 · 第 ' + (index + 1) + ' 幕'}</span>
      </div>
      <div key={index + '-' + example} className="reveal">
        <h2>{beat.title}</h2>
        <p>{beat.body}</p>
      </div>
    </div>
  )
  const recap = done && (
    <div className="coach-note">
      {tried.length > 0 && (
        <p>
          本轮预测首次答对 {tried.filter(Boolean).length} / {tried.length} 次
          {tried.length < questions ? '，还有 ' + (questions - tried.length) + ' 次没猜。' : '。'}
        </p>
      )}
      {lesson.episodes.length > 1 && (
        <button onClick={() => change((example + 1) % lesson.episodes.length)}>
          换个规则 · {lesson.episodes[(example + 1) % lesson.episodes.length].label}
          <ArrowRight size={16} />
        </button>
      )}
      {!expanded && (
        <button onClick={compare}>
          把两种情况并排看
          <Columns2 size={16} />
        </button>
      )}
      <button onClick={() => open(ep.params, 0)}>
        用这组数据自己推演
        <ArrowRight size={16} />
      </button>
    </div>
  )
  return (
    <div className="guide">
      <div className="guide-path">
        <a className="back" href="#/labs">
          <ArrowLeft size={16} />
          算法实验室
        </a>
        <ChevronRight size={15} />
        <span>{lab.name}</span>
      </div>
      <div className="guide-heading">
        <h1>{lesson.question}</h1>
        <div className="guide-modes">
          <button aria-pressed="true" disabled>
            <Sparkles />
            动画入门
          </button>
          <button aria-haspopup="dialog" onClick={compare}>
            <Columns2 />
            并排对照
          </button>
          <button aria-pressed="false" onClick={() => open()}>
            <SlidersHorizontal />
            自由实验
          </button>
        </div>
      </div>
      {comparing && <ContrastViewer id={id} close={() => setComparing(false)} />}
      <dialog
        className="cinema"
        aria-label={lesson.question}
        ref={modal}
        onClose={() => {
          expand(false)
          play(false)
        }}
      >
        {expanded && (
          <>
            {variants}
            <div className="cinema-stage">{board}</div>
            {transport}
            <div className="cinema-notes">
              {notes}
              {prediction}
              {recap}
            </div>
          </>
        )}
      </dialog>
      {!expanded && (
        <div className="story-layout">
          <section className="card theatre">
            {variants}
            {board}
            {question?.targets && (
              <div className="mobile-instruction">
                {choice === undefined ? (
                  <>
                    <Hand size={15} />
                    {question.prompt}
                  </>
                ) : (
                  <>
                    <strong>{choice === question.answer ? '对！' : '再想想。'}</strong>
                    {question.why}
                  </>
                )}
              </div>
            )}
            {transport}
          </section>
          <section className="card tutor">
            {notes}
            {prediction}
            {!question && !done && (
              <div className="coach-note">
                <small>接下来</small>
                <button onClick={() => move(index + 1)}>
                  {beats[index + 1].title}
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
            {recap}
            <Worksheet
              id={id}
              params={ep.params}
              at={beat.at}
              step={scenes[index].frame}
              before={scenes[index].before}
            />
            <div className="tutor-foot">
              <a className="text-btn" href={'#/learn/' + lab.topic}>
                <BookOpen size={16} />
                {lab.topic} 知识卡
              </a>
              <button className="text-btn" onClick={() => open(ep.params, beat.at)}>
                看这一步的计算
                <ChevronRight size={16} />
              </button>
            </div>
          </section>
        </div>
      )}
      <section className="terms" aria-label="对照课本">
        {lesson.terms.map(([k, v], i) => (
          <div key={k}>
            <b>
              <i style={{ background: ['#4e76e8', '#10ae92', '#ee9446'][i] }} />
              {k}
            </b>
            <p>{v}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
