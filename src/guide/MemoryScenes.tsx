import {
  Arrow,
  Bench,
  Book,
  Bot,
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
import { useStages } from './useStages'

export function PageScene(props: SceneProps) {
  const { index, frame, episode } = props
  const clock = episode.params.algo === 'CLOCK'
  const phase = useStages(props, clock && index === 4 ? 2 : 0, 920)
  const scanning = clock && index === 4 && phase < 2
  if (frame.visual?.type !== 'pages') return null
  const { refs, columns } = frame.visual
  const curr = columns.at(-1),
    faults = columns.filter((c) => c.fault).length
  const slots = scanning ? columns.at(-2)!.frames : (curr?.frames ?? [])
  const hand = scanning ? phase : clock ? Number(String(frame.stats![3][1]).split(' ')[1]) : -1
  const bits = scanning
    ? phase
      ? ['0', '1→0']
      : ['1→0', '1']
    : clock
      ? String(frame.stats![4][1]).split(' ')
      : []
  return (
    <>
      <Sign x={127} y={43} width={131} color={violet}>
        阅读顺序
      </Sign>
      {refs.map((n, i) => (
        <g key={i}>
          <rect
            x={230 + 57 * i}
            y={22}
            width={42}
            height={42}
            rx="10"
            stroke={index === i + 1 ? ink : '#b8c9e9'}
            strokeWidth={index === i + 1 ? 3 : 1.6}
            fill={index === i + 1 ? pigments[n - 1] : index > i ? '#e1eaff' : 'white'}
          />
          <Text x={251 + 57 * i} y={43} size={22} color={index === i + 1 ? 'white' : pigments[n - 1]}>
            {n}
          </Text>
        </g>
      ))}
      <Move x={251 + 57 * Math.max(0, index - 1)} y={78}>
        <Flag x={0} y={0} down={false} />
      </Move>
      <Sign x={583} y={43} width={103} color={curr ? (curr.fault ? coral : mint) : soft} solid>
        {scanning ? '检查框 ' + phase : curr ? (curr.fault ? '缺页' : '命中') : '准备读'}
      </Sign>
      <rect
        x="22"
        y="105"
        width="238"
        height="155"
        fill="#b4795b"
        stroke="#67485b"
        strokeWidth="3"
        rx="12"
      />
      <rect x="32" y="116" width="218" height="132" fill="#ffedca" rx="8" />
      <Sign x={141} y={125} width={139} color="#955537" solid>
        书架 · 外存
      </Sign>
      <Bench x={14} y={248} w={254} />
      <Arrow d="M283 202H349" active={!scanning && !!curr?.fault} />
      <path d="M338 192l12 10 -12 10" fill="none" stroke={blue} strokeWidth="3" />
      <Bench x={358} y={248} w={282} />
      <Sign x={500} y={125} width={143} color={blue} solid>
        书桌 · 内存
      </Sign>
      {[427, 568].map((x, i) => (
        <g key={i}>
          <rect
            x={x - 53}
            y={154}
            width={106}
            height="85"
            rx="14"
            fill={(scanning ? phase : curr?.index) === i ? '#fff4cf' : '#ffffffbc'}
            stroke={(scanning ? phase : curr?.index) === i ? '#e59b29' : '#a1b3d7'}
            strokeWidth={2.4}
            strokeDasharray={(scanning ? phase : curr?.index) === i ? '0' : '6 4'}
          />
          {!slots[i] && (
            <Text x={x} y={197} color={soft}>
              空位
            </Text>
          )}
          <Text x={x} y={280} size={16} color={hand === i ? violet : ink}>
            {clock ? (hand === i ? '▶ ' : '') + '框 ' + i + ' · 位 ' + (bits[i] ?? '—') : '页框 ' + i}
          </Text>
        </g>
      ))}
      {[1, 2, 3].map((n) => {
        const k = slots.indexOf(n)
        return (
          <Move
            key={n}
            x={k < 0 ? 72 + (n - 1) * 69 : 427 + k * 141}
            y={k < 0 ? 204 : 198}
            delay={!scanning && curr && curr.fault && k === curr.index ? 220 : 0}
          >
            <Book num={n} lit={k === (scanning ? phase : curr?.index)} />
          </Move>
        )
      })}
      <Text x={143} y={310} color={coral}>
        找不到 {faults} 次
      </Text>
      <Text x={335} y={310} color={mint}>
        直接读 {index - faults} 次
      </Text>
      <Text x={535} y={310} color={blue}>
        换走 {Math.max(0, faults - 2 - (scanning ? 1 : 0))} 本
      </Text>
    </>
  )
}
export function AddressScene({ index, episode, frame }: SceneProps) {
  const missing = episode.params.table.includes('x'),
    physical = frame.table?.body[2]?.[1]
  return (
    <>
      <Sign x={329} y={39} width={index === 0 ? 240 : 360} solid color={blue}>
        {index === 0 ? '要找的地址 · 2053' : '2053 = 2 × 1024 + 5'}
      </Sign>
      <Text x={110} y={90}>
        程序眼中的页
      </Text>
      <Text x={326} y={90}>
        页表
      </Text>
      <Text x={542} y={90}>
        实际内存
      </Text>
      {[0, 1, 2].map((n) => (
        <g key={n}>
          <rect
            x="27"
            y={114 + n * 55}
            width="166"
            height="49"
            rx="10"
            fill={n === 2 && index > 0 ? blue : 'white'}
            stroke="#9fb3dd"
            strokeWidth="2"
          />
          <Text x={110} y={138 + n * 55} size={16} color={n === 2 && index > 0 ? 'white' : ink}>
            {n} 页 · {n * 1024}–{n * 1024 + 1023}
          </Text>
          <rect
            x="249"
            y={114 + n * 55}
            width="154"
            height="49"
            rx="10"
            fill={n === 2 && index >= 2 ? '#d4f5e3' : 'white'}
            stroke={n === 2 && index >= 2 ? mint : '#a7bade'}
            strokeWidth="2"
          />
          <Text x={326} y={138 + n * 55} size={17}>
            {n} → {n === 2 && index < 2 ? '？' : n === 2 ? physical : n === 0 ? 3 : 0}
          </Text>
        </g>
      ))}
      {[0, 1, 2, 3].map((n) => (
        <g key={n}>
          <rect
            x="467"
            y={110 + 43 * n}
            width="154"
            height="38"
            rx="8"
            stroke={index === 3 && n === 1 && !missing ? mint : '#9fb3dd'}
            strokeWidth={2}
            fill={index === 3 && n === 1 && !missing ? '#b4f6dd' : 'white'}
          />
          <Text x={544} y={129 + 43 * n} size={16}>
            块 {n} · 起点 {n * 1024}
          </Text>
        </g>
      ))}
      <Arrow d="M201 248H241" active={index >= 2} />
      <Arrow d="M410 248Q442 248 442 205T462 171" active={index === 3 && !missing} color={mint} />
      <Move
        x={index < 2 ? 110 : index === 2 || missing ? 326 : 544}
        y={index === 3 && !missing ? 309 : 289}
      >
        <g opacity={index === 0 ? 0 : 1}>
          <Sign x={0} y={0} width={100} color={coral} solid>
            偏移 +5
          </Sign>
        </g>
      </Move>
      <Text x={330} y={323} size={17} color={index === 3 ? (missing ? coral : mint) : soft}>
        {
          [
            '一页 = 1024 字节 · 编号从 0 开始',
            '商是页号，余数是页内偏移',
            '只换页号，保留偏移',
            missing ? '数据还在外存 · 暂停访问' : '1024 + 5 = 1029',
          ][index]
        }
      </Text>
    </>
  )
}
const pos = (n: number) => ({ x: 52 + (n % 8) * 79, y: 142 + Math.floor(n / 8) * 60 })
export function FileScene({ frame, episode, index }: SceneProps) {
  if (frame.visual?.type !== 'slots') return null
  const { slots, selected } = frame.visual
  const linked = episode.params.algo === '链接分配',
    map = episode.params.algo === '索引分配'
  const blocks = Array.from({ length: 3 }, (_, i) => slots.indexOf('D' + i))
  const count = blocks.filter((n) => n >= 0).length
  const fail = !map && !linked && index > 0
  return (
    <>
      <g transform="translate(62 60) scale(.82)">
        <Bot active={!!index} color={violet} />
      </g>
      <Text x={157} y={59} size={17}>
        视频分成
      </Text>
      <path d="M210 58H474" fill="none" stroke="#b4c9f4" strokeWidth="4" strokeDasharray="8 6" />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={216 + i * 91}
          y={37}
          width="68"
          height="43"
          rx="8"
          fill="#fff"
          stroke="#97add2"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
      ))}
      <Sign x={558} y={58} width={143} color={fail ? coral : mint} solid>
        {fail ? '写入失败' : '已存 ' + count + ' / 3'}
      </Sign>
      {slots.map((s, n) => {
        const { x, y } = pos(n)
        const taken = s === '占用',
          on = selected?.includes(n)
        return (
          <g key={n}>
            <rect
              x={x - 35}
              y={y - 25}
              width="70"
              height="50"
              rx="7"
              fill={taken ? '#adbcd5' : s === '索引' ? '#f7c763' : '#ffffff'}
              stroke={on ? blue : taken ? '#95a6c9' : '#b4c9e5'}
              strokeWidth={on ? 3 : 1.5}
            />
            <Text x={x} y={y - 13} size={14} color={taken ? '#354e74' : soft}>
              {n}
            </Text>
            <Text x={x} y={y + 8} size={15} color={taken ? '#3b5376' : s === '索引' ? ink : '#798cad'}>
              {taken ? '占用' : s === '索引' ? '地图' : s === '空闲' ? '空' : ' '}
            </Text>
          </g>
        )
      })}
      {blocks.map((n, i) => {
        const { x, y } = pos(n)
        return (
          <Move key={i} x={n < 0 ? 250 + i * 91 : x} y={n < 0 ? 59 : y + 7}>
            <rect x="-31" y="-15" width="62" height="30" rx="6" fill={pigments[i]} />
            <Text x={0} y={0} color="white" size={17}>
              {'ABC'[i]}
              {linked && n >= 0 && blocks[i + 1] >= 0 ? ' → ' + blocks[i + 1] : ''}
            </Text>
          </Move>
        )
      })}
      <Text x={330} y={314} color={fail ? coral : ink} size={17}>
        {fail
          ? '最长仅两格 · 找不到连续的三个空格'
          : !index
            ? '灰色已占用 · 白色可以写入'
            : map
              ? '地图里的地址　' + blocks.map((n, i) => 'ABC'[i] + ' → ' + (n < 0 ? '？' : n)).join('　　')
              : '按指针依次读取　' + blocks.filter((n) => n >= 0).join(' → ')}
      </Text>
    </>
  )
}
