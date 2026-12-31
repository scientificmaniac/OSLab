import {
  Arrow,
  Battery,
  Bot,
  Envelope,
  Loaf,
  Move,
  Text,
  blue,
  mint,
  ink,
  coral,
  violet,
  soft,
} from '../guide/Art'
import { useStages } from '../guide/useStages'
import { ProcessScene } from '../guide/ProcessScenes'
import { tokens } from '../engine'
import { slotState, stat } from './playback'
import { Counter, Panel, Rail, Key, Token, mid, tint, type Scene } from './art'

export function Life({ lane, frame }: Scene) {
  const events = tokens(lane.params.events)
  const { step, at } = frame
  if (step.visual?.type !== 'states') return null
  const failed = at > 0 && step.visual.previous === undefined
  const loaded = lane.trace.steps
    .slice(0, at + 1)
    .some((s) => s.visual?.type === 'states' && s.visual.previous === 3)
  return (
    <g data-state={step.visual.state}>
      <Rail
        items={events}
        at={at}
        cap={8}
        label="事件"
        paint={(i) => (failed && i + 1 === at ? coral : blue)}
      />
      <g transform="translate(66 45) scale(.89)">
        <ProcessScene frame={step} index={step.visual.state === 3 ? 3 : loaded ? 4 : 0} />
      </g>
      {failed && (
        <Token
          x={360}
          y={349}
          h={20}
          size={14}
          w={180}
          color={coral}
          fill={coral}
          label="事件无效 · 原地停留"
        />
      )}
    </g>
  )
}

export function Countertop({ lane, frame, pace }: Scene) {
  const { step, at, before } = frame
  const mail = lane.params.algo !== undefined
  const events = tokens(lane.params.events.toUpperCase())
  const op = step.operation
  const post = op?.type === 'mail' ? op : undefined
  const bakery = op?.type === 'buffer' ? op : undefined
  const { slots } = slotState(step)
  const actor = post?.actor ?? bakery?.actor ?? ''
  const placing = actor.startsWith('P') || actor.startsWith('M')
  const holding = !!bakery && stat(step, 2) === 0
  const waiting = post?.waiting ?? bakery?.waiting ?? []
  const leftWait = waiting.filter((id) => id[0] === (mail ? 'M' : 'P')).length
  const rightWait = waiting.length - leftWait
  const size = slots.length,
    columns = Math.min(4, size),
    rows = Math.ceil(size / columns)
  const shelf = (i: number) => ({
    x: mid(i % columns, columns, 192, 336),
    y: rows === 1 ? 188 : 146 + 78 * Math.floor(i / columns),
  })
  const stored = slots.filter((n) => n !== '—')
  const opIndex = mail
    ? at
    : lane.trace.steps
        .slice(0, at + 1)
        .filter((s) => s.operation?.type === 'buffer' && s.operation.active === 'reserve').length
  const counts = events.filter((e) => e === (mail ? 'S' : 'P')).length
  const action = post
    ? post.refused
      ? '立即失败'
      : waiting.includes(actor)
        ? '等待条件'
        : post.delivered
          ? '送达 ' + post.delivered
          : '投进信箱'
    : bakery
      ? {
          reserve: waiting.includes(actor) ? '等待名额' : '预订成功',
          lock: '拿钥匙',
          insert: '放面包',
          remove: '取面包',
          release: '还钥匙',
          signal: bakery.woke ? '唤醒 ' + bakery.woke : '发出通知',
        }[bakery.active]
      : ''
  const current = playingName(placing, mail)
  const blocked = waiting.includes(actor)
  const color = post?.refused || blocked ? coral : placing ? blue : mint
  const pendingProduct =
    1 +
    lane.trace.steps
      .slice(0, at)
      .filter((s) => s.operation?.type === 'buffer' && s.operation.active === 'insert').length
  const upcoming = events.slice(0, opIndex).filter((e) => e === 'S').length + 1
  return (
    <g
      className="counter-world"
      data-actor={actor}
      data-slots={slots.join(',')}
      data-waiting={waiting.join(',')}
      data-delivered={post?.delivered}
      data-key={holding ? actor : 'free'}
    >
      <Rail
        items={events}
        label={mail ? '收发' : '请求'}
        at={opIndex}
        paint={(i) => ('SP'.includes(events[i]) ? blue : mint)}
      />
      <Panel
        x={182}
        y={96}
        w={356}
        h={178}
        fill={mail ? '#e9fffb' : '#fff4dd'}
        stroke={mail ? '#87cabe' : '#e5af7e'}
      />
      <rect x="178" y="265" width="364" height="14" rx={6} fill={mail ? '#72aebe' : '#cd8c51'} />
      <Token
        x={360}
        y={79}
        label={(mail ? '信箱' : '面包柜') + ' · ' + stored.length + ' / ' + size}
        color={violet}
        fill={violet}
        w={173}
      />
      {slots.map((s, i) => {
        const { x, y } = shelf(i)
        return (
          <g key={i}>
            <rect
              x={x - 37}
              y={y - 33}
              width={74}
              height={66}
              rx={11}
              fill="#ffffffec"
              stroke="#9eb1cc"
              strokeWidth={2}
              strokeDasharray={s === '—' ? '4 4' : undefined}
            />
            {s === '—' && (
              <Text x={x} y={y} color={soft} size={15}>
                空位 {i + 1}
              </Text>
            )}
          </g>
        )
      })}
      <Arrow d="M137 182H186" active={!!at && placing && !blocked} color={blue} />
      <Arrow d="M534 182H590" active={!!at && (!placing || !!post?.delivered) && !blocked} color={mint} />
      {[0, 1].map((i) => {
        const x = i ? 636 : 84,
          wait = i ? rightWait : leftWait,
          active = !!actor && (i === 0) === placing
        return (
          <g key={i}>
            <g transform={`translate(${x} 178)`}>
              <Bot
                color={i ? mint : blue}
                scale={1.15}
                active={active && !blocked}
                face={
                  active && post?.refused
                    ? 'worried'
                    : active && !blocked
                      ? 'happy'
                      : wait
                        ? 'sleep'
                        : 'happy'
                }
              />
            </g>
            <Token x={x} y={245} label={playingName(!i, mail)} color={i ? mint : blue} size={17} w={135} />
            <Text x={x} y={280} size={16} color={wait ? coral : soft}>
              {wait ? '等待 ' + wait + ' 人' : '无人等待'}
            </Text>
          </g>
        )
      })}
      {Array.from({ length: counts }, (_, i) => {
        const n = i + 1,
          id = 'M' + n
        const k = slots.indexOf(mail ? id : n)
        const received = mail ? post?.delivered === id : bakery?.active === 'remove' && bakery.item === n
        const returned = post?.refused && actor === id
        const queued = waiting.includes(id)
        const onHand = mail
          ? (n === upcoming && !leftWait && !post?.refused) || waiting[0] === id || returned
          : pendingProduct === n && (!bakery || (placing && bakery.active !== 'insert'))
        const { x, y } = k >= 0 ? shelf(k) : received ? { x: 636, y: 86 } : { x: 81, y: 84 }
        const justMoved = stored.length && k >= 0 && !slotState(before).slots.includes(slots[k])
        return (
          <Move x={x} y={y} key={n} delay={justMoved && post?.delivered ? 195 / pace : 0}>
            <g opacity={received || onHand || k >= 0 ? 1 : 0} className="cargo">
              {mail ? (
                <Envelope id={n} />
              ) : (
                <>
                  <Loaf />
                  <Text x={0} y={7} size={14} color="#88522d">
                    {n}
                  </Text>
                </>
              )}
              {returned && <path d="M-24 -22L24 22M24 -22L-24 22" stroke="#df3041" strokeWidth={6} />}
              {queued && onHand && (
                <Text x={49} y={0} size={18} color={coral}>
                  等
                </Text>
              )}
            </g>
          </Move>
        )
      })}
      {!mail && (
        <Move x={holding ? (placing ? 146 : 571) : 484} y={holding ? 127 : 78}>
          <Key x={0} y={0} />
        </Move>
      )}
      <Counter
        left={actor ? current + ' ' + actor : '等待第一条指令'}
        middle={action || '从左侧读起'}
        right={
          mail
            ? '已交付 ' + stat(step, 0) + ' · 失败 ' + stat(step, 1)
            : holding
              ? '钥匙在' + current + '手中'
              : '钥匙可用'
        }
      />
      {post?.refused && (
        <g>
          <rect x={placing ? 27 : 577} y="220" width="116" height="3" rx="2" fill={color} />
        </g>
      )}
    </g>
  )
}
function playingName(left: boolean, mail: boolean) {
  return mail ? (left ? '发送方' : '接收方') : left ? '师傅' : '顾客'
}

export function Lending({ frame, position, pace, lane }: Scene) {
  const { step, before } = frame,
    op = step.operation,
    prev = before.operation
  const borrower = step.table?.active?.[0] ?? -1
  const changed =
    op?.type === 'bank' &&
    prev?.type === 'bank' &&
    op.completed.length > prev.completed.length &&
    borrower >= 0
  const borrow = changed && prev.remaining[borrower].some((x) => x > 0)
  const opening =
    useStages({ index: position, speed: pace }, borrow ? 1 : 0, 1010, lane.params) === 0 && borrow
  if (op?.type !== 'bank' || prev?.type !== 'bank') return null
  const requesting =
    !op.actual &&
    borrower >= 0 &&
    !changed &&
    op.alloc[borrower].some((n, j) => n !== prev.alloc[borrower][j])
  const count = op.stock.length,
    tasks = op.remaining.length
  const dist = Math.min(53, 219 / tasks)
  const y = (i: number) => 66 + dist * (i + 0.5)
  const supply = (j: number) => mid(j, count, 65, 219)
  const x = (j: number) => mid(j, count, 323, 279)
  const stock = opening ? prev.stock.map((n, j) => n - prev.remaining[borrower][j]) : op.stock
  const done = opening ? prev.completed : op.completed
  return (
    <g className="bank-world" data-stock={stock.join(',')} data-finished={done.map((n) => n + 1).join(',')}>
      <Panel x={14} y={15} w={200} h={276} stroke="#acbcf5" fill="#f5f6ff" />
      <Panel x={229} y={15} w={477} h={276} stroke="#91cbbf" fill="#ffffffc9" />
      <Text x={114} y={40} color={violet} size={17}>
        {op.actual ? '实际可用库存' : '模拟可用库存'}
      </Text>
      <Text x={277} y={44} size={16}>
        任务
      </Text>
      <Text x={651} y={44} size={16}>
        状态
      </Text>
      {stock.map((left, j) => {
        const color = tint(j),
          resource = String.fromCharCode(65 + j),
          row = supply(j)
        return (
          <g key={j}>
            <Token x={58} y={row} label={resource} color={color} fill={color} w={32} h={29} />
            <g transform={`translate(96 ${row}) scale(.6)`}>
              <Battery id={j} />
            </g>
            <Text x={150} y={row} color={color} size={left > 9999 ? 17 : 19}>
              × {left}
            </Text>
            <Text x={x(j)} y={44} size={16} color={color}>
              缺 {resource}
            </Text>
          </g>
        )
      })}
      {op.remaining.map((need, i) => {
        const complete = done.includes(i),
          active = i === borrower,
          can = need.every((v, j) => v <= stock[j])
        const ok = complete || (opening && active) || can
        return (
          <g key={i} data-job={i + 1} data-need={need.join(',')}>
            <rect
              x={237}
              y={y(i) - dist * 0.45}
              width={460}
              height={dist * 0.9}
              rx={8}
              fill={active ? '#ffefcb' : complete ? '#d3f6ea' : '#eaf0ff'}
            />
            <g transform={`translate(259 ${y(i)})`}>
              <Bot
                color={tint(i)}
                active={active}
                face={ok ? 'happy' : 'sleep'}
                scale={Math.min(0.43, dist / 95)}
              />
            </g>
            <Text x={298} y={y(i)} size={16} color={tint(i)}>
              P{i + 1}
            </Text>
            {need.map((v, j) => (
              <Text
                key={j}
                x={x(j)}
                y={y(i)}
                size={16}
                color={complete ? soft : (opening && active) || v <= stock[j] ? mint : coral}
              >
                {complete ? '—' : opening && active ? 0 : v}
              </Text>
            ))}
            <Text x={651} y={y(i)} size={16} color={ok ? mint : coral}>
              {complete ? '已归还' : opening && active ? '用完归还' : can ? '可完成' : '还不够'}
            </Text>
          </g>
        )
      })}
      {stock.map((_, j) => {
        const travel =
          borrower >= 0 &&
          (changed || requesting) &&
          (opening || requesting
            ? prev.stock[j] > stock[j]
            : op.stock[j] + op.remaining[borrower][j] > prev.stock[j])
        const toTask = opening || requesting
        return (
          <Move
            key={j}
            x={toTask && travel ? x(j) : 96}
            y={toTask && travel ? y(borrower) : supply(j)}
            delay={(j * 25) / pace}
          >
            <g
              className={'flying-battery' + (travel && !toTask ? ' home' : '')}
              opacity={travel ? 1 : 0}
              transform="translate(0 -9) scale(.48)"
            >
              <Battery id={j} />
            </g>
          </Move>
        )
      })}
      <Text x={360} y={325} color={ink} size={18}>
        {opening
          ? '先把缺的借给 P' + (borrower + 1) + ' · 用完连同原来持有的全部归还'
          : op.actual
            ? frame.at
              ? '实际库存 · ' + step.title
              : '每一类都够用，才有把握先完成'
            : done.length
              ? '模拟完成顺序　' + done.map((n) => 'P' + (n + 1)).join(' → ')
              : '逐项比较需求和库存 · 橙色数字表示库存不够'}
      </Text>
    </g>
  )
}
