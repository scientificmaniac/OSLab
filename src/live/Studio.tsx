import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  RefreshCw,
  Columns2,
  Maximize2,
  Minimize2,
  Focus,
  MonitorPlay,
  BookOpenCheck,
} from 'lucide-react'
import { type LabId } from '../engine'
import { shortRule } from '../guide/rules'
import { Processor } from './Cpu'
import { ReadingDesk, Addresses, Cinema } from './Memory'
import { Countertop, Lending, Life } from './Exchange'
import { VideoFile, Disk } from './Storage'
import { type Moment, type Program, firstDifference, insight, liveMetric, policies } from './playback'
import './studio.css'

const scenes = {
  process: Life,
  cpu: Processor,
  page: ReadingDesk,
  buffer: Countertop,
  mail: Countertop,
  banker: Lending,
  address: Addresses,
  fit: Cinema,
  disk: Disk,
  file: VideoFile,
}
type StudioProps = {
  plan: Program
  position: number
  speed: number
  playing: boolean
  move: (n: number) => void
  rate: (s: number) => void
  play: (b: boolean) => void
  flipMode: () => void
  example: () => void
  canRestore: boolean
  choose: (a: string, b: string) => void
}
export function PolicyPicker({
  id,
  values,
  choose,
}: {
  id: LabId
  values: string[]
  choose: StudioProps['choose']
}) {
  const opts = policies(id)
  return (
    <div className="policy-picker">
      {values.map((value, k) => {
        const first = k === 0,
          letter = first ? 'A' : 'B'
        return (
          <div key={letter} className={'pick pick-' + letter}>
            <label>
              <b>{letter}</b>
              <select
                aria-label={'算法 ' + letter}
                value={value}
                onChange={(e) => {
                  const pick = e.target.value
                  if (pick === values[1 - k]) choose(values[1], values[0])
                  else if (first) choose(pick, values[1])
                  else choose(values[0], pick)
                }}
              >
                {opts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <span className="strategy-brief">{shortRule(id, value)}</span>
          </div>
        )
      })}
      <button
        className="icon swap"
        aria-label="交换两侧算法"
        title="交换两侧算法"
        onClick={() => choose(values[1], values[0])}
      >
        <ArrowLeftRight size={17} />
      </button>
    </div>
  )
}
function summaryText(plan: Program, now: Moment, index: number) {
  const frame = now.frames[index]
  if (frame.hold)
    return frame.at === plan.lanes[index].trace.steps.length - 1
      ? '已结束 · 保留结果'
      : '等另一边完成额外动作'
  return frame.step.title
}
function Movie({
  plan,
  now,
  index,
  position,
  speed,
}: {
  plan: Program
  now: Moment
  index: number
  position: number
  speed: number
}) {
  const { id, lanes } = plan
  const lane = lanes[index],
    frame = now.frames[index]
  const View = scenes[id],
    name = (index === 0 ? '图 A' : '图 B') + ' ' + (lane.params.algo ?? '') + ' '
  const caption = summaryText(plan, now, index)
  return (
    <div
      className={'live-lane lane-' + index}
      data-strategy={lane.params.algo}
      data-step={frame.at}
      data-held={frame.hold || undefined}
    >
      <div className={'animation-board live-art scene-' + id} style={{ '--pace': speed } as CSSProperties}>
        <svg viewBox="0 0 720 360" role="img" aria-label={name + caption + '。' + frame.step.why}>
          <View lane={lane} frame={frame} position={position} pace={speed} />
        </svg>
      </div>
      {lanes.length > 1 && (
        <div className="lane-caption">
          <b>
            <i>{index === 0 ? 'A' : 'B'}</i>
            <span className="narrow-name">{lane.params.algo}</span>
            {caption}
          </b>
          <span>{liveMetric(id, frame.step)}</span>
        </div>
      )}
    </div>
  )
}
export function Studio({
  plan,
  position,
  speed,
  playing,
  move,
  rate,
  play,
  flipMode,
  choose,
  example,
  canRestore,
}: StudioProps) {
  const [zoom, show] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const { id, lanes, moments } = plan,
    now = moments[position],
    last = moments.length - 1,
    paired = lanes.length === 2
  const diff = firstDifference(plan, position),
    first = firstDifference(plan)
  const values = lanes.map((l) => l.params.algo)
  const ready = position === last
  useEffect(() => {
    if (zoom) modal.current?.showModal()
  }, [zoom])
  function start() {
    if (playing) {
      play(false)
      return
    }
    move(ready ? 0 : position + 1)
    play(true)
  }
  const stage = (
    <>
      <div className="studio-title">
        <h2>
          <MonitorPlay />
          {paired ? '同步演示' : '实时动画'}
        </h2>
        <span className="tag">
          第 {position} / {last} 步
        </span>
        {paired && <span className="moment-tag">{now.label}</span>}
        <div className="studio-tools">
          {policies(id).length > 1 && (
            <button className="btn light pair-button" aria-pressed={paired} onClick={flipMode}>
              <Columns2 />
              {paired ? '返回单屏' : '并排演示'}
            </button>
          )}
          <button
            className="icon"
            title={zoom ? '收起动画' : '放大动画'}
            aria-label={zoom ? '收起动画' : '放大动画'}
            onClick={() => {
              play(false)
              if (zoom) modal.current?.close()
              else show(true)
            }}
          >
            {zoom ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      {paired && <PolicyPicker id={id} values={values} choose={choose} />}
      <div className={'live-film' + (paired ? ' side-by-side' : '')} data-lab={id}>
        {lanes.map((l, k) => (
          <Movie
            key={l.params.algo ?? id}
            plan={plan}
            index={k}
            now={now}
            position={position}
            speed={speed}
          />
        ))}
      </div>
      <div className="movie-controller">
        {paired && first >= 0 && (
          <div className="difference-track" aria-hidden="true">
            {moments.map(
              (m, k) =>
                m.different && (
                  <i
                    key={k}
                    style={{ left: (100 * k) / last + '%' }}
                    className={k === position ? 'here' : undefined}
                  />
                ),
            )}
          </div>
        )}
        <input
          type="range"
          className="range"
          aria-label="推演进度"
          aria-valuetext={'第 ' + position + ' 步，' + now.label + (now.different ? '，有差异' : '')}
          min={0}
          max={last}
          value={position}
          onChange={(e) => move(Number(e.target.value))}
        />
        <div className="transport">
          <button
            className="icon"
            disabled={!position}
            aria-label="回到起点"
            title="回到起点"
            onClick={() => move(0)}
          >
            <ChevronsLeft />
          </button>
          <button className="btn" disabled={!position} onClick={() => move(position - 1)}>
            <ChevronLeft />
            上一步
          </button>
          <button className="btn primary" onClick={start}>
            {playing ? <Pause /> : ready ? <RefreshCw /> : <Play />}
            {playing ? '暂停' : ready ? '重播' : '播放'}
          </button>
          <button className="btn" disabled={ready} onClick={() => move(position + 1)}>
            下一步
            <ChevronRight />
          </button>
          <button
            className="icon"
            aria-label="跳到结果"
            title="跳到结果"
            disabled={ready}
            onClick={() => move(last)}
          >
            <ChevronsRight />
          </button>
          <select aria-label="播放速度" value={speed} onChange={(e) => rate(+e.target.value)}>
            {[0.5, 1, 1.5, 2, 3].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </div>
      </div>
      {(paired || zoom || canRestore) && (
        <div className="live-insight" aria-live="polite">
          <BookOpenCheck size={18} />
          <p>
            {paired
              ? insight(plan, position) + (!position && first >= 0 ? ' 橙色刻度标出不同的步骤。' : '')
              : now.frames[0].step.title + '。' + now.frames[0].step.why}
          </p>
          {(canRestore || (paired && first < 0)) && (
            <button className="btn light try-example" onClick={example}>
              {canRestore ? '还原我的数据' : '试一组有差异的数据'}
            </button>
          )}
          {paired && first >= 0 && (
            <button
              className="btn light"
              onClick={() => {
                move(diff >= 0 ? diff : first)
                if (!zoom)
                  requestAnimationFrame(() => {
                    const screen = document.querySelector('.live-page .stage')
                    if (screen && screen.getBoundingClientRect().top < 0)
                      screen.scrollIntoView({ block: 'start' })
                  })
              }}
            >
              <Focus />
              {diff >= 0 ? '下个差异' : '首个差异'}
            </button>
          )}
        </div>
      )}
    </>
  )
  return (
    <>
      <dialog
        className={'studio-zoom' + (paired ? ' paired' : '')}
        aria-label="自由实验动画"
        ref={modal}
        onClose={() => {
          show(false)
          play(false)
        }}
      >
        {zoom && stage}
      </dialog>
      {!zoom && stage}
    </>
  )
}
