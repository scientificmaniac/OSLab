import type { ReactNode } from 'react'
import { blue, ink, mint, coral, soft, violet, Text } from '../guide/Art'
import type { Lane, Sample } from './playback'
export type Scene = { lane: Lane; frame: Sample; position: number; pace: number }
export const paints = [
  '#416cec',
  '#068e77',
  '#dc5d31',
  '#8854d2',
  '#bd3c69',
  '#1282a5',
  '#6b8824',
  '#a05b38',
]
export const tint = (n: number) => paints[(n + paints.length) % paints.length]
export const pidColor = (pid: string) => (pid === '空闲' ? soft : tint(Number(pid.slice(1)) - 1))
export const mid = (i: number, count: number, start: number, range: number) =>
  start + ((i + 0.5) * range) / count
export function Panel({
  x,
  y,
  w,
  h,
  fill = '#ffffffae',
  stroke = '#c4d5ec',
  children,
  r = 16,
}: {
  x: number
  y: number
  w: number
  h: number
  fill?: string
  stroke?: string
  children?: ReactNode
  r?: number
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth={1.8} />
      {children}
    </g>
  )
}
export function Token({
  x,
  y,
  label,
  color = blue,
  fill = 'white',
  w = 124,
  h = 34,
  size = 17,
}: {
  x: number
  y: number
  label: string
  color?: string
  fill?: string
  w?: number
  h?: number
  size?: number
}) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={Math.min(h / 2, 10)}
        fill={fill}
        stroke={color}
        strokeWidth={1.8}
      />
      <Text x={x} y={y - 1} color={fill === color ? 'white' : color} size={size}>
        {label}
      </Text>
    </g>
  )
}
export function Rail({
  items,
  at,
  unit = '次',
  label = '请求',
  cap = 10,
  paint,
}: {
  items: (string | number)[]
  at: number
  label?: string
  unit?: string
  cap?: number
  paint?: (n: number) => string
}) {
  const count = Math.min(cap, items.length),
    start = Math.max(0, Math.min(items.length - count, at - 1 - Math.floor(count / 2)))
  const w = Math.min(59, 510 / count)
  return (
    <g className="input-rail" aria-label={label + '顺序 ' + items.join(' ')}>
      <Text x={88} y={29} size={18}>
        {label} {at}/{items.length}
        {unit}
      </Text>
      {start > 0 && (
        <Text x={171} y={28} size={20} color={soft}>
          …
        </Text>
      )}
      {items.slice(start, start + count).map((s, i) => {
        const k = i + start,
          on = k === at - 1,
          c = paint?.(k) ?? blue
        return (
          <g key={k} className={on ? 'now' : ''}>
            <Token
              x={184 + w * (i + 0.5)}
              y={29}
              label={String(s)}
              color={on ? c : k < at ? mint : soft}
              fill={on ? c : k < at ? '#d9f6ec' : '#ffffff'}
              w={w - 7}
              h={34}
              size={17}
            />
          </g>
        )
      })}
      {start + count < items.length && (
        <Text x={706} y={28} color={soft}>
          …
        </Text>
      )}
    </g>
  )
}
export function Counter({ left, middle, right }: { left: string; middle: string; right: string }) {
  return (
    <g>
      <rect x={16} y={302} width={688} height={46} rx={14} fill="#ffffffd9" />
      {[left, middle, right].map((s, i) => (
        <Text key={i} x={mid(i, 3, 18, 684)} y={325} size={18} color={[blue, ink, violet][i]}>
          {s}
        </Text>
      ))}
    </g>
  )
}
export function Key({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth="2.6">
      <circle cx={-12} r={11} fill="#ffbe49" />
      <path d="M-6 -3h31v12h-6v-5H-6Z" fill="#ffbe49" />
      <circle cx={-13} r={3} fill={coral} />
    </g>
  )
}
