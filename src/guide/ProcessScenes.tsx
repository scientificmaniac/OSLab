import {
  Arrow,
  Bench,
  Bot,
  Chip,
  Envelope,
  Loaf,
  Move,
  Sign,
  Text,
  blue,
  coral,
  gold,
  ink,
  mint,
  soft,
  violet,
} from './Art'
import type { SceneProps } from './lessons'
import { useStages } from './useStages'

export function ProcessScene({ frame, index }: Pick<SceneProps, 'frame' | 'index'>) {
  if (frame.visual?.type !== 'states') return null
  const { state, previous } = frame.visual
  const x = [70, 233, 428, 590, 330]
  const positions = [0, 1, 2, 4, 3].map((i) => ({ x: x[i], y: i === 4 ? 263 : 97 }))
  const labels = ['新建', '就绪', '运行', '阻塞', '终止']
  const p = positions[state]
  const routes: [number, number, string, number, number, string][] = [
    [0, 1, 'M124 98h51', 150, 77, '接纳'],
    [1, 2, 'M287 74h82', 330, 52, '调度'],
    [2, 1, 'M374 128h-82', 332, 150, '抢占'],
    [2, 3, 'M428 167V260H391', 458, 218, '等待'],
    [3, 1, 'M269 260H233V167', 202, 218, '唤醒'],
    [2, 4, 'M481 98h51', 508, 77, '退出'],
  ]
  return (
    <>
      {routes.map(([a, b, path, c, d, label]) => {
        const now = state === b && previous === a
        return (
          <g key={label}>
            <Arrow d={path} active={now} />
            <Text x={c} y={d} color={now ? blue : soft} size={16}>
              {label}
            </Text>
            {a !== 3 && a !== 2 ? (
              <path
                d={a === 0 ? 'M166 91l10 7 -10 7' : 'M359 67l10 7 -10 7'}
                fill="none"
                stroke={now ? blue : soft}
                strokeWidth={3}
              />
            ) : null}
          </g>
        )
      })}
      {['M302 121l-10 7 10 7', 'M401 253l-10 7 10 7', 'M226 177l7 -10 7 10', 'M523 91l10 7 -10 7'].map(
        (d, i) => (
          <path key={i} d={d} fill="none" stroke={soft} strokeWidth="3" />
        ),
      )}
      {positions.map((pos, i) => {
        const on = state === i
        const color = i === 3 ? coral : i === 2 ? mint : blue
        return (
          <g key={i}>
            <rect
              x={pos.x - 53}
              y={pos.y - 67}
              width="106"
              height="126"
              rx="17"
              fill={on ? '#fff' : '#ffffffa8'}
              stroke={on ? color : '#c9d8f0'}
              strokeWidth={on ? 3 : 2}
            />
            <rect
              x={pos.x - 45}
              y={pos.y + 18}
              width={90}
              height="33"
              rx="10"
              fill={on ? color : '#e7effe'}
            />
            <Text x={pos.x} y={pos.y + 34} color={on ? 'white' : soft}>
              {labels[i]}
            </Text>
            {!on && (
              <g transform={`translate(${pos.x} ${pos.y - 22})`} opacity=".67">
                {i === 2 ? (
                  <g transform="scale(.72)">
                    <Chip />
                  </g>
                ) : i === 3 ? (
                  <path
                    d="M-21 -25H21C21 6 -21 -6 -21 25H21C21 -6 -21 6 -21 -25Z"
                    fill="#ffcd83"
                    stroke="#884630"
                    strokeWidth="3"
                  />
                ) : i === 4 ? (
                  <path d="M-21 1L-6 16L22 -15" fill="none" stroke={mint} strokeWidth="7" />
                ) : i === 1 ? (
                  [-22, 0, 22].map((x) => (
                    <rect key={x} x={x - 8} y="-12" width="16" height="25" rx="5" fill="#6c8de8" />
                  ))
                ) : (
                  <path
                    d="M-18 -24h23l14 13v36h-37z M-10 -4h19M-10 6h19M-10 16h13"
                    stroke={blue}
                    strokeWidth="3"
                    fill="#dceaff"
                  />
                )}
              </g>
            )}
          </g>
        )
      })}
      <Move x={p.x} y={p.y - 20}>
        <Bot active={state === 2} face={state === 3 ? 'sleep' : 'happy'} scale={0.91} />
      </Move>
      <g transform="translate(90 269)">
        <rect x="-53" y="-47" width="105" height="63" rx="9" fill="#fff" stroke={ink} strokeWidth="2.5" />
        <rect x="-46" y="-41" width="91" height="50" rx="4" fill="#8edcff" />
        <circle cx="18" cy="-25" r="8" fill="#fff49c" />
        <path d="M-46 9v-5l29 -28 20 19 10 -8 32 22" fill="#48b78d" />
        {index < 4 && (
          <rect x="-46" y="-41" width={index === 3 ? 45 : 91} height="50" rx="4" fill="#455d81" />
        )}
        <Text x={0} y={37} size={16}>
          {index < 3 ? '照片还在磁盘' : index === 3 ? '读取照片中…' : '照片已就绪'}
        </Text>
      </g>
      <g transform="translate(560 258) scale(.75)">
        <Chip on={state === 2} />
      </g>
      <Text x={560} y={306} color={state === 2 ? mint : soft} size={16}>
        {state === 2 ? '相册使用 CPU' : '相册未占 CPU'}
      </Text>
    </>
  )
}

function Storefront({
  left,
  right,
  busy,
  waiting,
}: {
  left: string
  right: string
  busy: number
  waiting: number
}) {
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i}>
          <g transform={`translate(${i ? 569 : 91} 170)`}>
            <Bot
              color={i ? mint : blue}
              face={waiting === i ? 'sleep' : 'happy'}
              active={busy === i}
              scale={1.28}
            />
          </g>
          <Sign x={i ? 569 : 91} y={249} width={136} color={i ? mint : blue}>
            {i ? right : left}
          </Sign>
        </g>
      ))}
      <Arrow d="M153 164H205" active={busy === 0} />
      <Arrow d="M456 164H504" active={busy === 1} color={mint} />
      <path d="M196 155l10 9 -10 9 M495 155l10 9 -10 9" stroke={soft} fill="none" strokeWidth={3} />
      <Bench x={205} y={205} w={250} />
      {[274, 386].map((x, i) => (
        <g key={x}>
          <rect
            x={x - 50}
            y={120}
            width={100}
            height={77}
            rx="12"
            fill="#ffffffcc"
            stroke="#8ca4d4"
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
          <Text x={x} y={158} color="#8297b8">
            {'空位 ' + (i + 1)}
          </Text>
        </g>
      ))}
    </>
  )
}
export function BufferScene(props: SceneProps) {
  const { intermediate, episode, index } = props
  const phase = useStages(props, intermediate.length, 730)
  const frame = intermediate[phase] ?? props.frame
  const at = episode.beats[index].at - intermediate.length + phase
  const queue = String(frame.stats![3][1])
  const waiting = queue.startsWith('C') ? 1 : queue.startsWith('P') ? 0 : -1
  const busy = at === 0 ? -1 : frame.title.startsWith('C') ? 1 : 0
  const holder = frame.stats![2][1] === 0 ? busy : -1
  const actor = busy === 1 ? '顾客' : '师傅'
  const action = frame.title.includes('P(mutex)')
    ? '拿到钥匙'
    : frame.title.includes('V(mutex)')
      ? '归还钥匙'
      : frame.title.includes('取出产品')
        ? '取走面包'
        : frame.title.includes('放入产品')
          ? '放入面包'
          : ''
  if (frame.visual?.type !== 'slots') return null
  const slots = frame.visual.slots
  return (
    <>
      <Storefront left="师傅 · 放入" right="顾客 · 取走" busy={busy} waiting={waiting} />
      <Sign x={330} y={45} width={195} color={waiting < 0 ? mint : coral} solid>
        {action
          ? actor + action
          : at === 2
            ? '师傅预订了 1 格'
            : waiting === 1
              ? '顾客在等面包'
              : waiting === 0
                ? '师傅在等空位'
                : '缓冲区 · 共 2 格'}
      </Sign>
      {at === 2 && (
        <rect
          x="224"
          y="120"
          width="100"
          height="77"
          rx="12"
          fill="#f9ca5c55"
          stroke="#e69433"
          strokeWidth="3"
        />
      )}
      {[1, 2, 3, 4].map((n, i) => {
        const position = slots.indexOf(n)
        const taken = at >= [8, 24, 31, 31][i]
        const ready = at >= [0, 10, 15, 20][i]
        const visible = position >= 0 || (taken && at <= [10, 26, 31, 31][i]) || (!taken && ready)
        return (
          <Move
            key={n}
            x={position >= 0 ? 274 + position * 112 : taken ? 571 : 91}
            y={position >= 0 ? 158 : taken ? 82 : 78}
          >
            <g style={{ opacity: visible ? 1 : 0, transition: 'opacity .35s' }}>
              <Loaf />
            </g>
          </Move>
        )
      })}
      <Move x={holder === 0 ? 164 : holder === 1 ? 471 : 315} y={holder >= 0 ? 80 : 93}>
        <g stroke={ink} strokeWidth="2.3">
          <circle r="10" fill={gold} />
          <path d="M6 -3h24v10h-6v-4H6Z" fill={gold} />
        </g>
      </Move>
      <Sign x={330} y={273} width={198} color={holder < 0 ? blue : coral}>
        钥匙 · {holder < 0 ? '可用' : actor + '持有'}
      </Sign>
      <Text x={330} y={312} size={17}>
        柜台里有 {slots.filter((s) => s !== '—').length} 个面包
      </Text>
    </>
  )
}
export function MailScene({ frame, index, episode }: SceneProps) {
  if (frame.visual?.type !== 'slots') return null
  const slots = frame.visual.slots,
    block = episode.params.algo === '阻塞'
  const delivered = Number(frame.stats?.[0][1])
  return (
    <>
      <Storefront
        left="发件程序"
        right="收件程序"
        busy={index === 0 ? -1 : index <= 3 ? 0 : 1}
        waiting={block && index === 3 ? 0 : -1}
      />
      <Sign x={330} y={64} width={188} solid color={violet}>
        信箱 · 最多 2 封
      </Sign>
      <Text x={330} y={257} color={soft} size={16}>
        先进入的先取走 →
      </Text>
      {[1, 2, 3].map((n) => {
        const slot = slots.indexOf('M' + n)
        const taken = delivered >= n
        const waiting = index >= 3 && n === 3 && !taken && slot < 0
        return (
          <Move
            key={n}
            x={taken ? 462 + n * 55 : slot >= 0 ? 274 + slot * 112 : waiting ? 159 : 1 + n * 57}
            y={taken ? 61 : slot >= 0 ? 159 : waiting ? 67 : 58}
          >
            <g transform={taken || (slot < 0 && !waiting) ? 'scale(.76)' : 'scale(.98)'}>
              <Envelope id={n} />
              {waiting && !block && (
                <path d="M-16 -17l32 32m0 -32l-32 32" stroke="#d83748" strokeWidth="7" />
              )}
            </g>
          </Move>
        )
      })}
      <Text x={330} y={305} size={18} color={mint}>
        已收到 {delivered} 封
      </Text>
      <Text x={102} y={305} color={coral} size={17}>
        {index === 3 && block ? '等空位' : index >= 3 && !block ? '第 3 封已退回' : ''}
      </Text>
      {index === 6 && !block && (
        <Text x={555} y={305} size={16} color={coral}>
          没信可取
        </Text>
      )}
    </>
  )
}
