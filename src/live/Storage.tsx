import { Bot, Move, Text } from '../guide/Art'
import { Flag, ink, soft, blue, coral, mint, violet } from '../guide/Art'
import { numbers } from '../engine'
import { Panel, Token, mid, tint, type Scene } from './art'
import { diskState, slotState, stat } from './playback'

export function Disk({ lane, frame }: Scene) {
  const { step } = frame,
    v = diskState(step)
  const { points, served, limit } = v
  const requests = numbers(lane.params.refs, 20)
  const current = points.at(-1)!,
    previous = points.at(-2) ?? current
  const marked = new Set<number>()
  let newest = -1
  for (const n of served) {
    newest = requests.findIndex((x, i) => x === n && !marked.has(i))
    marked.add(newest)
  }
  const endpoint = frame.at > 0 && diskState(frame.before).served.length === served.length
  const radius = 102 - (current * 65) / limit
  const pos = (n: number) => 40 + (640 * n) / limit
  const steps = Math.min(5, limit)
  return (
    <g className="disk-world" data-head={current} data-served={served.join(',')} data-total={stat(step, 1)}>
      <g transform="translate(138 132)">
        <circle r={117} fill="#dfebff" stroke={ink} strokeWidth={3} />
        <circle r={107} fill="#4865a3" />
        <g className="disc-spin">
          {Array.from({ length: 10 }, (_, i) => (
            <circle
              key={i}
              r={31 + 8 * i}
              fill="none"
              stroke={i % 2 ? '#7999e8' : '#96bafc'}
              strokeWidth="2.1"
              strokeDasharray="38 5"
            />
          ))}
          <path d="M0 0L-59 -88A106 106 0 0 1 2 -106ZM0 0L59 88A106 106 0 0 1 -2 106Z" fill="#fff3" />
        </g>
        <circle r={radius} fill="none" stroke="#ffdc62" strokeWidth={4.5} className="ring-move" />
        <circle r="25" fill="#e0eeff" stroke={ink} strokeWidth={3} />
        <circle r="10" fill="#9db2dc" />
        <Move x={radius} y={0}>
          <g stroke={ink} strokeWidth="3">
            <rect x="0" y="-9" width="77" height="18" rx="7" fill="#ffcd88" />
            <path d="M-7 0L16 -14V14Z" fill={coral} />
          </g>
        </Move>
      </g>
      <Text x={508} y={25} size={18}>
        {'请求清单 · 已服务 ' + served.length + ' / ' + requests.length}
      </Text>
      {requests.map((n, i) => {
        const cols = Math.min(requests.length, 5),
          x = mid(i % cols, cols, 320, 381),
          y = 61 + 34 * Math.floor(i / cols)
        const done = marked.has(i),
          last = !endpoint && i === newest
        return (
          <g key={i} data-request={n} data-served={done}>
            <Token
              x={x}
              y={y}
              w={68}
              h={27}
              label={String(n) + (done ? ' ✓' : '')}
              size={15}
              color={done ? mint : blue}
              fill={last ? mint : done ? '#d4f7e8' : 'white'}
            />
          </g>
        )
      })}
      <Token
        x={507}
        y={208}
        w={320}
        h={37}
        color={endpoint ? violet : blue}
        fill={endpoint ? violet : blue}
        label={
          !frame.at
            ? '起点 ' + current
            : (endpoint ? '经过端点 ' : '服务请求 ') + previous + ' → ' + current
        }
        size={19}
      />
      <Text x={509} y={248} size={20} color={ink}>
        {'本段 ' + Math.abs(current - previous) + ' 格 · 累计 ' + stat(step, 1) + ' 格'}
      </Text>
      <path d="M40 302H680" stroke="#89a0cc" strokeLinecap="round" strokeWidth="6" />
      {frame.at > 0 && (
        <path
          d={`M${pos(previous)} 302H${pos(current)}`}
          stroke={endpoint ? violet : mint}
          key={frame.at}
          pathLength={1}
          strokeWidth={9}
          strokeLinecap="round"
          className="draw-track"
        />
      )}
      {requests.map((n, i) => (
        <circle key={i} cx={pos(n)} cy={302} r={5} fill={marked.has(i) ? mint : blue} />
      ))}
      {Array.from({ length: steps + 1 }, (_, i) => Math.round((i * limit) / steps)).map((x) => (
        <g key={x}>
          <path d={`M${pos(x)} 311v6`} stroke={soft} strokeWidth={2} />
          <Text x={pos(x)} y={334} size={17}>
            {x}
          </Text>
        </g>
      ))}
      <Move x={pos(current)} y={302}>
        <circle r={9} fill={coral} stroke={ink} strokeWidth={2} />
        <Flag x={0} y={-20} />
      </Move>
    </g>
  )
}

const diskCell = (n: number) => ({ x: 53 + 88 * (n % 8), y: 115 + Math.floor(n / 8) * 68 })
export function VideoFile({ lane, frame }: Scene) {
  const { step, at } = frame,
    { slots } = slotState(step),
    { algo, size } = lane.params
  const indexed = algo === '索引分配',
    chain = algo === '链接分配',
    failed = !!at && !lane.trace.metrics.success
  const index = slots.indexOf('索引')
  const blocks = Array.from({ length: +size }, (_, i) => slots.indexOf('D' + i))
  const written = blocks.filter((n) => n >= 0)
  const latest = written.at(-1)
  const next = written.length
  const info = failed
    ? '不能写入'
    : !at
      ? '从低编号查找'
      : !written.length
        ? '先写索引块 ' + index
        : 'D' + (next - 1) + ' → 块 ' + latest
  return (
    <g className="file-world" data-written={written.join(',')} data-index={index} data-failed={failed}>
      <g transform="translate(50 43)">
        <Bot color={violet} active={!!at && !failed} face={failed ? 'worried' : 'happy'} scale={0.76} />
      </g>
      <Text x={161} y={27} size={18}>
        {algo}
      </Text>
      <Text x={161} y={54} size={16} color={soft}>
        {'已存 ' + next + ' / ' + size + ' 块'}
      </Text>
      <rect
        x="265"
        y="17"
        width="159"
        height="48"
        rx="10"
        fill="#ffffffc9"
        stroke="#8aa2ca"
        strokeWidth="2"
        strokeDasharray="5 4"
      />
      {next === +size && (
        <Text x={345} y={42} color={mint} size={17}>
          已全部写入
        </Text>
      )}
      {next < +size && (
        <Text x={311} y={42} color={soft} size={16}>
          待写入
        </Text>
      )}
      <Token
        x={566}
        y={41}
        w={259}
        h={38}
        label={info}
        color={failed ? coral : blue}
        fill={failed ? coral : blue}
        size={19}
      />
      {slots.map((s, i) => {
        const { x, y } = diskCell(i)
        const taken = s === '占用',
          map = s === '索引',
          on = i === latest || (index === i && !next)
        return (
          <g key={i} data-block={i} data-data={s}>
            <rect
              x={x - 39}
              y={y - 30}
              width={78}
              height={60}
              rx="8"
              fill={taken ? '#b8c5dd' : map ? '#ffd876' : 'white'}
              stroke={on ? blue : taken ? '#92a3c6' : '#bac8e6'}
              strokeWidth={on ? 3 : 1.8}
            />
            <Text x={x} y={y - 17} size={15} color={ink}>
              {i}
            </Text>
            <Text x={x} y={y + 8} size={16} color={taken ? soft : map ? ink : '#91a5c6'}>
              {taken ? '占用' : map ? '索引表' : s === '空闲' ? '空' : ''}
            </Text>
          </g>
        )
      })}
      {blocks.map((n, i) => {
        const { x, y } = diskCell(n)
        const label = 'D' + i + (chain && n >= 0 && blocks[i + 1] >= 0 ? '→' + blocks[i + 1] : '')
        return (
          <Move x={n < 0 ? 383 : x} y={n < 0 ? 41 : y + 8} key={i}>
            <g opacity={n >= 0 || i === next ? 1 : 0}>
              <rect x={-33} y={-15} width={66} height={30} rx="6" fill={tint(i)} />
              <Text x={0} y={0} color="white" size={label.length > 5 ? 14 : 16}>
                {label}
              </Text>
            </g>
          </Move>
        )
      })}
      {index >= 0 && latest !== undefined && (
        <path
          key={next}
          d={`M${diskCell(index).x} ${diskCell(index).y + 28}Q360 304 ${diskCell(latest).x} ${diskCell(latest).y + 28}`}
          stroke={violet}
          strokeWidth={2.5}
          fill="none"
          pathLength={1}
          className="point-to-block"
        />
      )}
      <Panel x={17} y={298} h={48} w={686} fill="#ffffffcf" />
      <Text x={362} y={322} size={17} color={failed ? coral : ink}>
        {failed
          ? lane.trace.summary
          : !at
            ? '灰色已占用 · 白色可写入 · 每个格子是一个磁盘块'
            : (indexed ? '索引块 ' + index + ' 中的地址' : chain ? '沿后继指针读取' : '从首块连续读取') +
              '　' +
              (written.length > 7 ? '… → ' : '') +
              (written.slice(-7).join(' → ') || '待填入')}
      </Text>
    </g>
  )
}
