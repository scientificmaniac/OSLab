import { pigments, Arrow, Book, Bot, Move, Text, blue, mint, coral, violet, ink, soft } from '../guide/Art'
import { useStages } from '../guide/useStages'
import { Counter, Panel, Rail, Token, mid, tint, type Scene } from './art'
import { slotState, stat } from './playback'
import { numbers } from '../engine'

export function ReadingDesk({ frame, position, pace, lane }: Scene) {
  const { step, before } = frame
  const v = step.visual
  const clock = v?.type === 'pages' ? v.clock : undefined
  const checks = clock?.cleared ?? []
  const phase = useStages(
    { index: position, speed: pace },
    checks.length,
    Math.min(540, 1450 / Math.max(1, checks.length)),
    lane.params,
  )
  if (v?.type !== 'pages') return null
  const { columns, refs, size } = v,
    c = columns.at(-1),
    prev = columns.at(-2)
  const pending = phase < checks.length
  const slots = (pending ? prev : c)?.frames ?? []
  const prior = before.visual?.type === 'pages' ? before.visual.clock : undefined
  const hand = pending ? checks[phase] : clock?.hand
  const visited = (i: number) =>
    pending
      ? checks.indexOf(i) >= 0 && checks.indexOf(i) < phase
        ? '0'
        : String(prior?.bits[i] ?? '—')
      : String(clock?.bits[i] ?? '—')
  const all = [...new Set(refs)],
    at = columns.length
  const current = refs[at - 1]
  const removed = c?.fault ? prev?.frames[c.index] : undefined
  const shelf =
    all.length <= 8
      ? all
      : [
          ...new Set([
            ...(typeof removed === 'number' ? [removed] : []),
            ...refs.slice(pending ? at - 1 : at),
            ...refs,
          ]),
        ]
          .filter((n) => !slots.includes(n))
          .slice(0, 8)
  const status = !c
    ? '准备阅读'
    : pending
      ? '检查框 ' + hand
      : c.fault
        ? removed === undefined
          ? '装入空框'
          : '换出页 ' + removed
        : '直接命中'
  const color = !c ? blue : pending ? violet : c.fault ? coral : mint
  const deskWidth = Math.min(547, size * 138),
    start = 408 - deskWidth / 2,
    gap = deskWidth / size
  return (
    <g className="reading-world" data-frames={slots.join(',')} data-current={current} data-hand={hand}>
      <Rail
        items={refs}
        at={at}
        label="访问"
        paint={(i) => pigments[(refs[i] + pigments.length - 1) % pigments.length]}
      />
      <Panel x={15} y={62} w={690} h={100} fill="#fff2d9" stroke="#ddac79" />
      <Text x={82} y={92} color="#945a36" size={19}>
        书架
      </Text>
      <Text x={82} y={119} color="#945a36" size={15}>
        {all.length > 8 ? '外存节选' : '外存'}
      </Text>
      <rect x={140} y={144} width={544} height={9} rx={4} fill="#ba744d" />
      {shelf.map((n, i) => (
        <g key={n}>
          <rect
            x={mid(i, shelf.length, 144, 532) - 26}
            y={76}
            width={52}
            height={67}
            rx={6}
            fill="#ebd7bc"
            stroke="#c2926b"
            strokeDasharray="4 4"
          />
        </g>
      ))}
      <Panel x={15} y={178} w={690} h={112} fill="#e5f2ff" stroke="#92b8e5" />
      <Text x={81} y={207} size={19} color={blue}>
        书桌
      </Text>
      <Text x={81} y={233} size={15}>
        内存 · {size} 框
      </Text>
      <Token x={81} y={265} label={status} w={116} size={16} h={29} color={color} fill={color} />
      {Array.from({ length: size }, (_, i) => {
        const x = start + (i + 0.5) * gap,
          lit = pending ? hand === i : i === c?.index,
          w = Math.min(gap - 8, 115)
        return (
          <g key={i} data-slot={i} data-page={slots[i] ?? 'empty'}>
            <rect
              x={x - w / 2}
              y={187}
              width={w}
              height={72}
              rx={11}
              stroke={lit ? color : '#94a9cf'}
              fill={lit ? '#fff6d8' : '#fff'}
              strokeWidth={lit ? 3 : 1.8}
              strokeDasharray={slots[i] === undefined ? '5 4' : undefined}
            />
            {slots[i] === undefined && (
              <Text x={x} y={224} color={soft} size={15}>
                空位
              </Text>
            )}
            <Text x={x} y={274} color={hand === i ? violet : ink} size={clock && size > 6 ? 14 : 16}>
              {clock ? '框' + i + ' 位' + visited(i) : '框 ' + i}
            </Text>
          </g>
        )
      })}
      {hand !== undefined && (
        <Move x={start + (hand + 0.5) * gap} y={180}>
          <path d="M-9 -10H9L0 3Z" fill={violet} />
        </Move>
      )}
      {all.map((n) => {
        const k = slots.indexOf(n),
          s = shelf.indexOf(n),
          shown = k >= 0 || s >= 0
        const x = k >= 0 ? start + (k + 0.5) * gap : s >= 0 ? mid(s, shelf.length, 144, 532) : 647
        return (
          <Move
            key={n}
            x={x}
            y={k >= 0 ? 223 : 111}
            delay={!pending && c?.fault && k === c.index ? 180 / pace : 0}
          >
            <g
              transform="scale(.79)"
              opacity={shown ? 1 : 0}
              data-book={n}
              data-place={k >= 0 ? 'desk' : shown ? 'shelf' : 'offstage'}
            >
              <Book num={n} lit={k >= 0 && (pending ? k === hand : k === c?.index)} />
            </g>
          </Move>
        )
      })}
      <Counter
        left={'缺页 ' + stat(pending ? before : step, 0) + ' 次'}
        middle={'命中 ' + stat(step, 1) + ' 次'}
        right={pending ? '访问位 1 → 0' : '换走 ' + stat(step, 2) + ' 本'}
      />
    </g>
  )
}

export function Cinema({ lane, frame }: Scene) {
  const { at, step } = frame
  const holes = slotState(step).slots.map(Number),
    base = step.table!.body.map((r) => Number(r[1]))
  const asks = numbers(lane.params.asks, 16, 1),
    n = holes.length
  const cols = n <= 5 ? n : Math.ceil(n / 2),
    w = Math.min(334, 680 / cols),
    two = n > 5
  const left = (720 - w * cols) / 2
  const results = lane.trace.steps.slice(1, at + 1).map((s) => slotState(s).selected![0])
  const curr = results.at(-1)
  const cell = (i: number) => ({
    x: left + ((i % cols) + 0.5) * w,
    y: two ? 115 + 117 * Math.floor(i / cols) : 174,
  })
  return (
    <g className="cinema-world" data-free={holes.join(',')} data-chosen={curr}>
      <Rail items={asks} at={at} label="申请" cap={8} paint={tint} />
      {base.map((initial, i) => {
        const { x, y } = cell(i),
          h = two ? 108 : 208
        const line = results.flatMap((slot, j) => (slot === i ? [j] : []))
        const barWidth = w - 30
        const seats = Math.min(7, initial)
        const remaining = holes[i],
          used = initial - remaining
        const lit = curr === i
        return (
          <g key={i} data-section={i} data-rest={remaining}>
            <Panel
              x={x - w / 2 + 4}
              y={y - h / 2}
              w={w - 8}
              h={h}
              r={14}
              fill={lit ? '#effff9' : '#ffffffcf'}
              stroke={lit ? mint : '#deb894'}
            />
            <Text x={x} y={y - (two ? 34 : 76)} size={two ? 16 : 18}>
              区 {i + 1} · {initial}
            </Text>
            {!two &&
              Array.from({ length: seats }, (_, k) => {
                const unit = Math.min(34, barWidth / seats),
                  cx = mid(k, seats, x - (unit * seats) / 2, unit * seats)
                return (
                  <g key={k}>
                    <rect
                      x={cx - unit * 0.42}
                      y={y - 8}
                      width={unit * 0.84}
                      height={32}
                      rx={4}
                      fill={initial <= 7 && k < used ? '#94aee2' : '#e7effe'}
                      stroke="#7f97be"
                      strokeWidth={1.5}
                    />
                    <rect
                      x={cx - unit * 0.45}
                      y={y + 16}
                      width={unit * 0.9}
                      height={10}
                      rx={3}
                      fill="#97afdb"
                    />
                  </g>
                )
              })}
            <rect
              x={x - barWidth / 2}
              y={y + (two ? 2 : 44)}
              width={barWidth}
              height={13}
              rx={5}
              fill="#d8e4f8"
            />
            {line.map((j, k) => {
              const offset = line.slice(0, k).reduce((a, t) => a + asks[t], 0)
              const bx = x - barWidth / 2 + (offset * barWidth) / initial
              return (
                <rect
                  key={j}
                  className="seat-taken"
                  x={bx}
                  y={y + (two ? 2 : 44)}
                  height={13}
                  rx={2}
                  fill={tint(j)}
                  width={(barWidth * asks[j]) / initial}
                  style={{ transformOrigin: bx + 'px 0' }}
                />
              )
            })}
            <Text x={x} y={y + (two ? 34 : 78)} size={two ? 16 : 17} color={remaining ? blue : mint}>
              {remaining ? '空 ' + remaining : '已满'}
            </Text>
            {line.length === 0 && (
              <Text x={x} y={y - (two ? 10 : 35)} size={14} color={soft}>
                可入座
              </Text>
            )}
            {line.length > 4 && (
              <Text x={x + w / 2 - 23} y={y - (two ? 9 : 44)} size={14}>
                +{line.length - 4}
              </Text>
            )}
          </g>
        )
      })}
      {asks.map((request, i) => {
        const part = results[i] ?? -1
        const members = results.flatMap((slot, j) => (slot === part ? [j] : [])).slice(-4)
        const index = members.indexOf(i)
        const { x, y } = cell(Math.max(0, part)),
          unit = Math.min(37, (w - 43) / 4)
        const targetX = x + (index - (members.length - 1) / 2) * unit
        return (
          <Move key={i} x={part < 0 ? 360 : targetX} y={part < 0 ? 17 : y - (two ? 9 : 18)}>
            <g opacity={part >= 0 && index >= 0 ? 1 : 0}>
              <title>{'请求 ' + (i + 1) + ' · ' + request + ' KiB'}</title>
              <Bot scale={two ? 0.26 : Math.min(0.8, unit / 54)} active={at === i + 1} color={tint(i)} />
            </g>
          </Move>
        )
      })}
      <Counter
        left={'总空闲 ' + stat(step, 0)}
        middle={'最大 ' + stat(step, 1)}
        right={curr === -1 ? '本次坐不下' : '失败 ' + stat(step, 2) + ' 次'}
      />
    </g>
  )
}

export function Addresses({ lane, frame }: Scene) {
  const { at } = frame,
    { page, offset, physical } = lane.trace.metrics
  const table = lane.trace.steps[1].table!.body,
    block = table[page]?.[1]
  const size = Number(lane.params.size) * 1024
  const inside = page < table.length,
    found = physical !== undefined
  const result = at === 2 && found
  const shown = at > 0 && inside
  const row = inside ? page % 8 : 0
  const col = page >= 8 ? 1 : 0
  const tableX = table.length <= 8 ? 360 : col ? 424 : 296
  const targetY = 79 + row * 28
  const landing =
    at === 2 && !found ? '触发缺页' : !inside && at ? '页号越界' : result ? '已找到' : '等待查表'
  return (
    <g
      className="address-world"
      data-page={page}
      data-offset={offset}
      data-block={block ?? 'invalid'}
      data-physical={result ? physical : undefined}
    >
      <Token x={108} y={29} label="程序给出地址" w={172} color={blue} fill={blue} />
      <Token x={360} y={29} label={'页表 · ' + table.length + ' 项'} w={176} color={violet} fill={violet} />
      <Token x={611} y={29} label="实际内存" w={159} color={mint} fill={mint} />
      <Panel x={17} y={56} w={186} h={232} />
      <Text x={110} y={87} size={22} color={blue}>
        {Number(lane.params.logical)} B
      </Text>
      <Text x={110} y={122} size={16}>
        ÷ {size} 字节
      </Text>
      <Token x={110} y={171} label={'页号 ' + page} w={145} color={blue} />
      <Token x={110} y={241} label={'偏移 ' + offset} w={145} color={coral} />
      <Panel x={234} y={56} w={252} h={233} stroke="#c5adee" />
      {table.map(([p, b], i) => {
        const x = table.length <= 8 ? 360 : i >= 8 ? 421 : 299,
          y = 79 + (i % 8) * 28
        const lit = i === page && at > 0
        return (
          <g key={i}>
            <rect
              x={x - 58}
              y={y - 12}
              width={116}
              height={24}
              rx={6}
              fill={lit ? (found ? '#a5f0d2' : '#ffd3b1') : '#f4f6ff'}
            />
            <Text x={x} y={y} size={15} color={lit ? ink : soft}>
              {p + ' → ' + (b === '未驻留' ? '缺页' : b)}
            </Text>
          </g>
        )
      })}
      <Panel x={518} y={56} w={186} h={232} fill={result ? '#defff0' : '#ffffffc9'} />
      <Text x={611} y={92} size={19} color={result ? mint : at === 2 || (at && !inside) ? coral : soft}>
        {landing}
      </Text>
      {result ? (
        <>
          <Text x={611} y={140} size={18}>
            {'块 ' + block}
          </Text>
          <Text x={611} y={175} size={17}>
            {'× ' + size + ' + ' + offset}
          </Text>
          <Text x={611} y={239} size={23} color={mint}>
            {physical} B
          </Text>
        </>
      ) : (
        <g transform="translate(611 182)">
          <Bot
            scale={1.25}
            color={found ? mint : coral}
            face={at === 2 || (at && !inside) ? 'worried' : 'sleep'}
          />
        </g>
      )}
      <Arrow d="M204 172h28" active={!!at} />
      <Arrow d="M488 172h29" color={mint} active={result} />
      <Move x={result ? 611 : shown ? tableX : 110} y={result ? 239 : shown ? targetY : 171}>
        <rect
          x={result ? -86 : shown ? -59 : -79}
          y={shown && !result ? -13 : -21}
          width={result ? 172 : shown ? 118 : 158}
          height={shown && !result ? 26 : 42}
          rx={8}
          fill="none"
          stroke={result ? mint : blue}
          strokeWidth={3}
        />
      </Move>
      <Text x={360} y={325} color={ink} size={20}>
        {!at
          ? '商决定页号 · 余数是偏移'
          : !inside
            ? '找不到这个页号，转换停止'
            : !result
              ? at === 2
                ? '缺页后要先调入，再重试'
                : '先核对驻留情况，再取物理块号'
              : '只改变页号部分 · 偏移仍为 ' + offset}
      </Text>
    </g>
  )
}
