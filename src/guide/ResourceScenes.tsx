import { useStages } from './useStages'
import {
  Arrow,
  Battery,
  Bench,
  Bot,
  Chip,
  Flag,
  Move,
  Sign,
  Text,
  blue,
  coral,
  ink,
  mint,
  pigments,
  soft,
  violet,
} from './Art'
import type { SceneProps } from './lessons'

export function CpuScene(props: SceneProps) {
  const { frame, before } = props
  const stage = useStages(props, 1, 1500)
  if (frame.visual?.type !== 'timeline') return null
  const bars = frame.visual.bars,
    last = bars.at(-1),
    inFlight = stage === 0 && !!last
  const showing = inFlight ? before : frame,
    table = showing.table!.body
  const waiting = String(showing.stats![1][1]).split(' · ')
  const upcoming = table.filter((row) => Number(row[1]) > Number(showing.stats![0][1])).map((row) => row[0])
  const order = [...waiting, ...upcoming]
  return (
    <>
      <Sign x={133} y={39} width={197} solid color={blue}>
        排队等 CPU
      </Sign>
      <Sign x={376} y={39} width={151} solid color={violet}>
        唯一的 CPU
      </Sign>
      <Sign x={568} y={39} width={116} solid color={mint}>
        已完成
      </Sign>
      <rect x="29" y="70" width="214" height="185" rx="20" fill="#fff" opacity=".67" />
      <rect
        x="271"
        y="70"
        width="207"
        height="185"
        rx="20"
        fill="#e7e2ff"
        stroke="#bbabf0"
        strokeWidth={2}
      />
      <rect
        x="505"
        y="70"
        width="126"
        height="185"
        rx="20"
        fill="#ddf8ec"
        stroke="#96dcc5"
        strokeWidth={2}
      />
      <g transform="translate(316 141) scale(.74)">
        <Chip on={!!last} />
      </g>
      <Arrow d="M227 99H280" active={!!last} />
      <Arrow d="M470 99H514" color={mint} active={!!last} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={51} y={87 + 55 * i} width={171} height="44" rx="9" fill="#e6effe" />
          <Text x={136} y={109 + 55 * i} color="#92a3c1" size={16}>
            队列位置 {i + 1}
          </Text>
        </g>
      ))}
      {!inFlight && (
        <g transform="translate(410 143)">
          <rect
            x="-34"
            y="-34"
            width="68"
            height="68"
            rx="13"
            fill="#fff"
            stroke="#ad9bdd"
            strokeDasharray="5 6"
            strokeWidth="2"
          />
          <Text x={0} y={0} size={15} color={violet}>
            {last ? '已离台' : '空闲'}
          </Text>
        </g>
      )}
      {table.map(([id, arrival, , , left], i) => {
        const rank = order.indexOf(id),
          done = left === 0,
          running = inFlight && last.id === id,
          pending = upcoming.includes(id)
        const x = running ? 408 : done ? 544 : 80,
          y = running ? 139 : done ? 108 + 50 * i : 109 + rank * 55
        return (
          <Move x={x} y={y} key={String(id)}>
            {!running && !done && (
              <rect
                x={-30}
                y={-23}
                width={174}
                height={46}
                rx="10"
                fill={pending ? '#edf1fb' : '#f8fcff'}
                stroke={pigments[i]}
                strokeDasharray={pending ? '4 4' : undefined}
                strokeWidth={2}
              />
            )}
            <Bot
              scale={running ? 0.87 : 0.54}
              color={pigments[i]}
              active={running}
              face={pending ? 'sleep' : 'happy'}
            />
            {!running && (
              <Text x={done ? 39 : 73} y={0} size={done ? 18 : 16} color={pigments[i]}>
                {done ? id + ' ✓' : pending ? id + ' · ' + arrival + ' 秒到' : id + ' · 剩 ' + left + ' 秒'}
              </Text>
            )}
          </Move>
        )
      })}
      <Text x={374} y={212} size={17} color={violet}>
        {last ? `${last.id} 运行 ${last.end - last.start} 秒` : '选谁上台？'}
      </Text>
      <Text x={374} y={237} size={15}>
        {last ? `${last.start} → ${last.end} 秒` : '从 0 秒开始'}
      </Text>
      <rect x={37} y={279} width={588} height={35} rx="7" fill="#cfdbf5" />
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i}>
          <line x1={37 + 84 * i} y1="279" x2={37 + 84 * i} y2="314" stroke="#fff" strokeWidth="2" />
          <Text x={37 + 84 * i} y={328} size={14} color={soft}>
            {i}
          </Text>
        </g>
      ))}
      <Text x={625} y={328} size={14} color={soft}>
        7 秒
      </Text>
      {bars.map((bar, i) => (
        <g key={i} className="grow-work" style={{ transformOrigin: `${37 + bar.start * 84}px center` }}>
          <rect
            x={37 + 84 * bar.start}
            y={279}
            width={(bar.end - bar.start) * 84 - 2}
            height={35}
            rx="6"
            fill={pigments[Number(bar.id[1]) - 1]}
          />
          <Text x={37 + (bar.start + bar.end) * 42} y={296} color="white" size={17}>
            {bar.id}
          </Text>
        </g>
      ))}
      {!last && (
        <Text x={535} y={296} size={15} color={soft}>
          时间轴 →
        </Text>
      )}
    </>
  )
}
export function BankerScene(props: SceneProps) {
  const { episode, index, frame, before } = props
  const grant = episode.params.request === '2 1'
  const at = episode.beats[index].at
  // Keep the identity of each battery across frames. The two initial groups
  // have batteries 0 and 1/2, and battery 3 is on the counter.
  const borrowing = useStages(props, grant && at === 3 ? 1 : 0, 1450) === 0 && grant && at === 3
  const groups = (borrowing ? before : frame).table!.body
  const stock = borrowing ? 1 : Number(String(frame.stats![0][1]).slice(1, -1))
  const owners = [0, 1, 1, 2].map((owner, i) => {
    if (borrowing) return i < 3 ? 0 : 2
    if (i === 3 && at > 0 && (grant || at < 3)) owner = grant ? 1 : 0
    return owner < 2 && groups[owner][4] === '已完成' ? 2 : owner
  })
  return (
    <>
      <rect
        x="206"
        y="49"
        width="248"
        height="192"
        rx="22"
        fill="#fff"
        stroke="#becfec"
        strokeWidth="2.5"
      />
      <Sign x={330} y={52} width={170} color={violet} solid>
        {borrowing ? '蓝组再借两个' : at === 0 || at === (grant ? 5 : 3) ? '实际库存' : '假设这样借'}
      </Sign>
      <Text x={330} y={99} color={violet} size={22}>
        柜台剩 {stock} 个
      </Text>
      {[0, 1].map((i) => {
        const x = i === 0 ? 102 : 558,
          color = i === 0 ? blue : coral,
          n = owners.filter((o) => o === i).length
        const complete = groups[i][4] === '已完成'
        return (
          <g key={i}>
            <g transform={`translate(${x} 86)`}>
              <Bot
                scale={1.16}
                active={n === 3 || complete}
                color={color}
                face={at === 2 && !grant ? 'worried' : 'happy'}
              />
            </g>
            <Sign x={x} y={159} width={142} color={color} solid>
              {(i ? '橙组' : '蓝组') + ' · ' + n + ' / 3'}
            </Sign>
            {[-42, 0, 42].map((a) => (
              <rect
                key={a}
                x={x + a - 16}
                y="191"
                width="32"
                height="54"
                rx="6"
                fill="white"
                stroke={color}
                strokeDasharray="5 4"
                strokeWidth="1.6"
              />
            ))}
            <Text x={x} y={276} size={18} color={complete ? mint : color}>
              {complete ? '已完成，已归还' : n === 3 ? '凑齐了！' : `还缺 ${3 - n} 个`}
            </Text>
          </g>
        )
      })}
      <Bench x={224} y={188} w={212} />
      <Arrow d="M215 139L161 139" active={!grant && at === 1} />
      <Arrow d="M445 139L499 139" active={grant && (at === 1 || at === 5)} color={coral} />
      {owners.map((owner, i) => {
        const k = owners.slice(0, i).filter((o) => o === owner).length
        return (
          <Move
            key={i}
            x={owner === 2 ? 330 + (k - (stock - 1) / 2) * 46 : (owner ? 558 : 102) - 42 + k * 42}
            y={owner === 2 ? 155 : 216}
            delay={i * 60}
          >
            <Battery id={i} />
          </Move>
        )
      })}
      <Text x={330} y={312} size={18}>
        每组最多需要 3 个 · 用完全部归还
      </Text>
    </>
  )
}
export function FitScene({ frame, index }: SceneProps) {
  if (frame.visual?.type !== 'slots') return null
  const current = frame.visual.slots.map(Number)
  const initial = [5, 3, 6],
    starts = [20, 263, 425],
    requests = [3, 5, 6],
    colors = [blue, mint, coral]
  const failed = index === 3 && current.some((n) => n !== 0)
  return (
    <>
      <Text x={88} y={45} size={17}>
        排队入场
      </Text>
      {requests.map((size, i) => (
        <g key={size} opacity={(i < index && !failed) || (i < 2 && i < index) ? 0.65 : 1}>
          <Sign x={226 + i * 143} y={45} width={126} color={colors[i]} solid={i === index}>
            {size} 人{i < index ? (failed && i === 2 ? ' ×' : ' ✓') : ''}
          </Sign>
        </g>
      ))}
      <rect x={13} y={174} width={634} height={86} rx={15} fill="#d8e5fc" />
      {initial.map((n, j) => {
        const base = starts[j]
        const used = n - current[j]
        const group = requests.indexOf(used)
        return (
          <g key={j}>
            <Text x={base + 18 + ((n - 1) * 39) / 2} y={144} size={17} color={ink}>
              第 {j + 1} 段
            </Text>
            {Array.from({ length: n }, (_, k) => {
              const x = base + k * 39
              return (
                <g key={k}>
                  <rect
                    x={x}
                    y={187}
                    width="34"
                    height="54"
                    rx="8"
                    stroke={k < used ? colors[group] : '#8599c5'}
                    strokeWidth={2.4}
                    fill={k < used ? colors[group] : '#fff'}
                  />
                  <path d={`M${x + 4} 228h26`} stroke="#9bafcc" strokeWidth={4} />
                </g>
              )
            })}
            <Text x={base + 18 + ((n - 1) * 39) / 2} y={284} size={18} color={current[j] ? soft : mint}>
              还剩 {current[j]} 座
            </Text>
          </g>
        )
      })}
      {[236, 397].map((x) => (
        <g key={x}>
          <rect x={x - 15} y="180" width="30" height="72" fill="#8799b9" rx="4" />
          <path d={`M${x - 9} 208l18 18m0 -18l-18 18`} stroke="#fff" strokeWidth={4} />
        </g>
      ))}
      {requests.map((n, i) => {
        const part = initial.findIndex((v, j) => v - current[j] === n)
        return Array.from({ length: n }, (_, k) => (
          <Move
            key={i + '-' + k}
            x={part === -1 ? 226 + i * 143 + (k - (n - 1) / 2) * 22 : starts[part] + 17 + k * 39}
            y={part === -1 ? 94 : 204}
            delay={k * 90}
          >
            <Bot
              scale={part === -1 ? 0.28 : 0.43}
              color={colors[i]}
              face={failed && i === 2 ? 'worried' : 'happy'}
            />
          </Move>
        ))
      })}
      <Text x={330} y={316} size={16} color={failed ? coral : soft}>
        共剩 {current.reduce((a, b) => a + b)} 座 · 最长连座 {Math.max(...current)} 个 · × 不能跨过
      </Text>
    </>
  )
}

export function DiskScene({ frame, index }: SceneProps) {
  if (frame.visual?.type !== 'disk') return null
  const points = frame.visual.points
  const current = points.at(-1)!,
    previous = points.at(-2) ?? current
  const pos = (n: number) => 40 + n * 5.8
  const total = points.slice(1).reduce((a, v, i) => a + Math.abs(v - points[i]), 0)
  return (
    <>
      <g transform="translate(144 132)">
        <circle r="107" fill="#d8e7ff" stroke={ink} strokeWidth="3" />
        <circle r="96" fill="#4764a9" />
        <g className="disc-spin">
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              r={28 + i * 8}
              fill="none"
              stroke={i % 2 ? '#91baf7' : '#749ee3'}
              strokeWidth="2"
              strokeDasharray="32 3"
            />
          ))}
          <path d="M0 0L-43 -85A95 95 0 0 1 11 -95ZM0 0L43 85A95 95 0 0 1 -11 95Z" fill="#ffffff40" />
        </g>
        <circle
          r={92 - current * 0.66}
          fill="none"
          stroke="#ffe36a"
          strokeWidth="4"
          className="ring-move"
        />
        <circle r="24" fill="#eaf2ff" stroke={ink} strokeWidth="3" />
        <circle r="9" fill="#889ace" />
        <g
          className="travel"
          style={{ transform: `translate(${92 - current * 0.66}px,0px)` }}
          stroke={ink}
          strokeWidth="3"
        >
          <rect x="0" y="-9" width="77" height="18" rx="7" fill="#ffcd88" />
          <path d="M-9 0L16 -14V14Z" fill={coral} />
        </g>
      </g>
      <Text x={461} y={44}>
        请求清单 · ✓ 已处理
      </Text>
      {[75, 20, 55, 10].map((n, i) => (
        <g key={n}>
          <Sign
            x={344 + i * 76}
            y={89}
            width={64}
            solid={points.includes(n)}
            color={points.includes(n) ? mint : blue}
          >
            {n}
            {points.includes(n) ? ' ✓' : ''}
          </Sign>
        </g>
      ))}
      <Text x={460} y={146} size={28} color={ink}>
        {index === 0 ? '起点 ' + current : previous + ' → ' + current}
      </Text>
      <Text x={460} y={190} size={19} color={coral}>
        移动 {Math.abs(current - previous)} 格 · 共 {total} 格
      </Text>
      <Text x={456} y={225} size={16} color={soft}>
        金色圆环对应下方指针的位置
      </Text>
      <path d="M40 283H614" stroke="#8ea2c9" strokeWidth="6" strokeLinecap="round" />
      {index > 0 && (
        <path
          key={index}
          className="draw-track"
          pathLength={1}
          d={`M${pos(previous)} 283H${pos(current)}`}
          stroke={mint}
          strokeWidth={9}
          strokeLinecap="round"
        />
      )}
      {[0, 10, 20, 40, 55, 75, 99].map((n) => (
        <g key={n}>
          <circle cx={pos(n)} cy={283} r="6" fill={current === n ? coral : ink} />
          <Text x={pos(n)} y={311} size={17}>
            {n}
          </Text>
        </g>
      ))}
      <Move x={pos(current)} y={258}>
        <Flag x={0} y={6} />
        <path d="M0 -10V6" stroke={coral} strokeWidth="6" />
      </Move>
    </>
  )
}
