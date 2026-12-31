import { Arrow, Bot, Chip, Move, Text, blue, coral, ink, mint, soft, violet } from '../guide/Art'
import { useStages } from '../guide/useStages'
import { Panel, Token, pidColor, type Scene } from './art'
import { cpuTime, timeline } from './playback'

export function Processor({ lane, frame, position, pace }: Scene) {
  const { step, partial } = frame
  const v = timeline(step),
    bar = v.bars.at(-1),
    now = cpuTime(step)
  const total = lane.trace.metrics.finish
  const transit =
    useStages({ index: position, speed: pace }, 1, 1090, lane.params) === 0 &&
    !!bar &&
    bar.id !== '空闲' &&
    !frame.hold
  const moving = transit || partial
  const active = moving ? bar?.id : undefined
  const rows = step.table!.body
  const future = rows.filter((r) => Number(r[1]) > now).sort((a, b) => Number(a[1]) - Number(b[1]))
  const queue = v.ready.filter((id) => id !== active)
  const todo = [...queue, ...future.map((r) => String(r[0]))]
  const done = rows
    .filter((r) => r[4] === 0 && r[0] !== active)
    .sort((x, y) => Number(x[6]) - Number(y[6]))
    .map((r) => String(r[0]))
  const sideWidth = 247
  const center = 360
  const color = bar ? pidColor(bar.id) : violet
  const next = timeline(lane.trace.steps[frame.at + 1] ?? step).bars.at(-1)
  const title = bar ? bar.id + ' · ' + bar.start + ' → ' + bar.end : '等待首次调度'
  const running = bar && bar.id !== '空闲' && moving
  const rr = lane.params.algo === 'RR'
  const status = partial
    ? '执行中'
    : running
      ? rr
        ? '用了 ' + (bar.end - bar.start) + ' / ' + lane.params.q
        : '执行中'
      : now === total
        ? '全部完成'
        : next?.id === '空闲'
          ? '等下次到达'
          : '接下来 ' + next?.id
  return (
    <g
      className={'cpu-world ' + (transit ? 'travelling-cpu' : 'stopped-cpu')}
      data-time={now}
      data-last={bar?.id ?? ''}
      data-ready={v.ready.join(',')}
    >
      <Panel x={12} y={51} w={sideWidth} h={202} stroke="#b5c5ef" />
      <Panel x={461} y={51} w={sideWidth} h={202} stroke="#9bdacb" fill="#effff6d9" />
      <Panel x={277} y={51} w={166} h={202} stroke="#b59fea" fill="#e9e2ff" />
      <Text x={135} y={28} color={blue} size={18}>
        就绪 {queue.length} · 未到 {future.length}
      </Text>
      <Token x={center} y={28} w={166} label={'时刻 ' + now + ' / ' + total} color={violet} fill={violet} />
      <Text x={585} y={28} color={mint} size={18}>
        已完成 {done.length} / {rows.length}
      </Text>
      <Arrow d="M251 141H303" active={!!bar} color={color} />
      <Arrow d="M418 141H468" active={!!done.length} color={mint} />
      <g transform="translate(360 122) scale(1.08)" opacity={active && active !== '空闲' ? 0.14 : 1}>
        <Chip on={!!bar && bar.id !== '空闲'} />
      </g>
      <Text x={center} y={188} color={color} size={17}>
        {!bar && rr ? '时间片 ' + Number(lane.params.q) : title}
      </Text>
      <Token
        x={center}
        y={224}
        w={143}
        h={32}
        label={status}
        color={running ? coral : now === total ? mint : violet}
        size={16}
      />
      {!todo.length && (
        <Text x={135} y={148} color={soft}>
          没有待调度的任务
        </Text>
      )}
      {!done.length && (
        <Text x={584} y={148} color={soft}>
          完成后会来到这里
        </Text>
      )}
      {rows.map((row) => {
        const [key, arrival, burst, priority, left, , , turn, wait] = row,
          id = String(key)
        const here = active === id,
          finished = !here && left === 0,
          pending = Number(arrival) > now
        const rank = (finished ? done : todo).indexOf(id),
          dense = (finished ? done : todo).length > 4
        const x = here
          ? center
          : (finished ? 461 : 12) + (dense ? (rank % 2 === 0 ? 64 : 183) : sideWidth / 2)
        const y = here ? 122 : 79 + 48 * (dense ? Math.floor(rank / 2) : rank)
        const w = dense ? 112 : 224,
          c = pidColor(id)
        const caption = finished
          ? '等 ' + wait
          : pending
            ? '到 ' + arrival
            : lane.params.algo === '优先权'
              ? (dense ? '优 ' : '优先数 ') + priority
              : '剩 ' + left
        const extra = finished
          ? '周转 ' + turn
          : pending
            ? '需 ' + burst
            : lane.params.algo === '优先权'
              ? '剩 ' + left
              : '到 ' + arrival
        return (
          <Move key={id} x={x} y={y}>
            <g
              data-pid={id}
              data-state={here ? 'running' : finished ? 'done' : pending ? 'pending' : 'ready'}
              data-remaining={left}
            >
              {!here && (
                <rect
                  x={-w / 2}
                  y={-20}
                  width={w}
                  height={40}
                  rx={9}
                  fill={pending ? '#eef2fc' : '#fff'}
                  stroke={pending ? '#a5b4d3' : c}
                  strokeDasharray={pending ? '4 4' : undefined}
                  strokeWidth={2}
                />
              )}
              <g
                className="frequent-job"
                style={{
                  transform:
                    'translateX(' +
                    (here ? 0 : -w / 2 + (dense ? 19 : 25)) +
                    'px) scale(' +
                    (here ? 1.03 : dense ? 0.37 : 0.44) +
                    ')',
                }}
              >
                <Bot scale={1} color={c} active={here} face={pending ? 'sleep' : 'happy'} />
              </g>
              {!here && (
                <>
                  <Text x={dense ? 16 : -41} y={dense ? -8 : 0} size={dense ? 14 : 17} color={c}>
                    {dense ? id + ' ' + caption : id}
                  </Text>
                  <Text x={dense ? 16 : 20} y={dense ? 9 : 0} size={dense ? 13 : 16} color={ink}>
                    {dense ? extra : caption}
                  </Text>
                  {!dense && (
                    <Text x={79} y={0} size={14} color={soft}>
                      {extra}
                    </Text>
                  )}
                </>
              )}
            </g>
          </Move>
        )
      })}
      <rect x={22} y={273} width={676} height={41} rx={9} fill="#d8def6" />
      {v.bars.map((b, i) => {
        const width = (676 * (b.end - b.start)) / total,
          x = 22 + (676 * b.start) / total
        return (
          <g key={b.start} className="cpu-slice" style={{ transformOrigin: x + 'px 0' }}>
            <title>{b.id + ' · ' + b.start + ' → ' + b.end}</title>
            <rect
              className="slice-fill"
              x={x}
              y={273}
              width={Math.max(0.6, width - (width > 10 ? 1.6 : 0))}
              height={41}
              rx={Math.min(7, width * 0.12)}
              fill={pidColor(b.id)}
            />
            {width > 40 && (
              <Text x={x + width / 2} y={293} color="white" size={16}>
                {b.id}
              </Text>
            )}
            {b.start > total * 0.07 && total - b.start > total * 0.07 && width > 50 && i > 0 && (
              <Text x={x} y={332} size={14} color={soft}>
                {b.start}
              </Text>
            )}
          </g>
        )
      })}
      {!bar && (
        <Text x={360} y={293} size={17} color={soft}>
          每一段颜色代表一个任务占用 CPU 的时间
        </Text>
      )}
      <Move x={22 + (676 * now) / total} y={293}>
        <path d="M0 -25v50" fill="none" stroke={ink} strokeWidth="2.5" />
        <path d="M-7 -32h14l-7 9Z" fill={ink} />
      </Move>
      <Text x={25} y={332} size={15}>
        0
      </Text>
      <Text x={684} y={332} size={15}>
        {total}
      </Text>
    </g>
  )
}
