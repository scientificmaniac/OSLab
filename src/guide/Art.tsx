import type { ReactNode } from 'react'

export const ink = '#213762',
  soft = '#596d91',
  blue = '#416cec',
  mint = '#08987f',
  coral = '#ea6844',
  gold = '#fcaf3c',
  violet = '#9666e3'
export const pigments = [blue, mint, coral, violet]
export function Move({
  x,
  y,
  children,
  delay = 0,
}: {
  x: number
  y: number
  children: ReactNode
  delay?: number
}) {
  return (
    <g className="travel" style={{ transform: `translate(${x}px,${y}px)`, transitionDelay: delay + 'ms' }}>
      {children}
    </g>
  )
}
export function Text({
  x,
  y,
  children,
  color = ink,
  size = 18,
  weight = 650,
}: {
  x: number
  y: number
  children: ReactNode
  color?: string
  size?: number
  weight?: number
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fill={color}
      fontWeight={weight}
      fontSize={size}
    >
      {children}
    </text>
  )
}
export function Sign({
  x,
  y,
  width,
  children,
  color = blue,
  solid = false,
}: {
  x: number
  y: number
  width: number
  children: ReactNode
  color?: string
  solid?: boolean
}) {
  return (
    <g>
      <rect
        x={x - width / 2}
        y={y - 17}
        width={width}
        height={34}
        rx="10"
        fill={solid ? color : '#ffffff'}
        stroke={color}
        strokeWidth="1.6"
      />
      <Text x={x} y={y - 1} size={17} color={solid ? 'white' : color}>
        {children}
      </Text>
    </g>
  )
}
export function Arrow({ d, color = blue, active = true }: { d: string; color?: string; active?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      className={active ? 'flow-dash' : ''}
      stroke={active ? color : '#a5b7d6'}
      strokeWidth={active ? 4 : 2.5}
      strokeDasharray={active ? '9 6' : '6 6'}
      strokeLinecap="round"
    />
  )
}
export function Bot({
  color = blue,
  scale = 1,
  face = 'happy',
  label,
  active = false,
}: {
  color?: string
  scale?: number
  face?: 'happy' | 'sleep' | 'worried'
  label?: string
  active?: boolean
}) {
  return (
    <g transform={`scale(${scale})`}>
      <ellipse cx="0" cy="34" rx="35" ry="6" fill="#325093" opacity=".15" />
      <g
        className={active ? 'bot-busy' : face === 'sleep' ? 'bot-sleep' : 'bot-idle'}
        stroke={ink}
        strokeWidth="2.8"
        strokeLinejoin="round"
      >
        <path d="M0 -23V-38" />
        <rect x="-5" y="-43" width="10" height="10" rx="3" fill={gold} />
        <rect x="-23" y="20" width="16" height="13" fill={color} rx="4" />
        <rect x="7" y="20" width="16" height="13" fill={color} rx="4" />
        <rect x="-34" y="3" width="68" height="17" rx="8" fill="white" />
        <rect x="-25" y="4" width="50" height="23" rx="8" fill={color} />
        <path d="M-10 18H10" stroke="#fff" strokeWidth="4" />
        <rect x="-36" y="-17" width="72" height="23" rx="6" fill={color} />
        <rect x="-31" y="-30" width="62" height="44" rx="12" fill="white" />
        <path
          d="M-25 -19q0 -5 8 -5h24"
          stroke="#d0e7ff"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="-24" y="-21" width="48" height="29" rx="9" fill="#183558" stroke={color} strokeWidth="2" />
        {face === 'sleep' ? (
          <path d="M-15 -6h9M6 -6h9" stroke="#8de5ed" />
        ) : (
          <g className="bot-eyes" fill="#c3fffe" stroke="none">
            <rect x="-14" y="-15" width="6" height="12" rx="3" />
            <rect x="8" y="-15" width="6" height="12" rx="3" />
          </g>
        )}
        <path
          d={face === 'worried' ? 'M-5 3q5 -7 10 0' : 'M-5 -2q5 7 10 0'}
          stroke="#baffff"
          strokeWidth="2"
          fill="none"
        />
        <path d="M-19 0h6M13 0h6" stroke="#ff9f92" strokeWidth="3" />
      </g>
      {face === 'sleep' && (
        <g className="sleep-z">
          <Text x={28} y={-38} size={19} color={soft}>
            z
          </Text>
          <Text x={42} y={-53} size={22} color={soft}>
            Z
          </Text>
        </g>
      )}
      {label && (
        <Text x={0} y={56} color={ink} size={19}>
          {label}
        </Text>
      )}
    </g>
  )
}
export function Bench({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#664567" strokeWidth="2.6" strokeLinejoin="round">
      <rect x="12" y="4" width="15" height="34" rx="3" fill="#bd7865" />
      <rect x={w - 27} y="4" width="15" height="34" rx="3" fill="#bd7865" />
      <rect x="0" y="-6" width={w} height="21" rx="6" fill="#ec9b65" />
      <rect x="0" y="-6" width={w} height="13" rx="5" fill="#ffd78d" />
      <path d={`M8 0h${w - 16}`} stroke="#fff0c4" strokeWidth="3" />
    </g>
  )
}
export function Book({ num, lit = false }: { num: number; lit?: boolean }) {
  const color = pigments[(num - 1 + pigments.length) % pigments.length]
  return (
    <g className={lit ? 'lift-book' : ''}>
      <g stroke={ink} strokeLinejoin="round" strokeWidth="2.7">
        <rect x="-28" y="-38" width="56" height="72" fill={color} rx="6" />
        <rect x="-25" y="21" width="52" height="11" fill="#fff6e0" rx="3" />
        <rect x="-28" y="-38" width="56" height="60" fill={color} rx="5" />
        <path d="M-18 -36v55" stroke="#fff" opacity=".52" />
        <path d="M-15 -31h36" stroke="#fff" opacity=".38" />
        <path d="M8 25v16l6 -4l6 4V25" fill="#ffca40" strokeWidth="1.8" />
      </g>
      <Text x={4} y={-7} color="white" size={num > 9 ? 23 : 31} weight={800}>
        {num}
      </Text>
      {lit && (
        <path
          className="glint"
          d="M39 -42v18m-9 -9h18M-34 -25v16m-8 -8h16"
          stroke="#f19d22"
          strokeWidth="4"
        />
      )}
    </g>
  )
}
export function Battery({ id }: { id: number }) {
  return (
    <g stroke={ink} strokeWidth="2.3" strokeLinejoin="round">
      <rect x="-7" y="-24" width="14" height="7" rx="2" fill="#8493c9" />
      <rect x="-14" y="-18" width="28" height="41" rx="5" fill="white" />
      <rect x="-11" y="-10" width="22" height="30" fill="#3fce94" rx="3" stroke="none" />
      <path d="M0 -9L-7 6H0L-1 15L8 0H1L4 -9Z" fill="#fff49b" strokeWidth="1.5" />
      <title>电池 {id}</title>
    </g>
  )
}
export function Envelope({ id }: { id: number }) {
  return (
    <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
      <rect x="-34" y="-24" width="68" height="48" rx="5" fill="white" />
      <path d="M-32 21L-6 -3H6L32 21" fill="#e3eeff" />
      <path d="M-33 -20L0 6L33 -20" fill={pigments[(id - 1) % pigments.length]} />
      <circle
        cx="0"
        cy="4"
        r="13"
        fill={pigments[(id - 1) % pigments.length]}
        stroke="white"
        strokeWidth="1.7"
      />
      <g stroke="none">
        <Text x={0} y={4} color="white" size={id > 9 ? 14 : 18}>
          {id}
        </Text>
      </g>
    </g>
  )
}
export function Loaf() {
  return (
    <g stroke="#894229" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M-28 17v-16C-48 -28 48 -28 28 1v16Q28 23 22 23H-22Q-28 23 -28 17Z" fill="#daa052" />
      <path d="M-25 12V-1C-39 -24 39 -24 25 -1V12Q25 17 20 17H-20Q-25 17 -25 12Z" fill="#ffcf72" />
      <path
        d="M-16 -11l-4 8M-2 -14l-4 8M12 -12l-4 8"
        stroke="#fff1b8"
        strokeLinecap="round"
        strokeWidth="5"
      />
    </g>
  )
}
export function Flag({
  x,
  y,
  down = true,
  color = coral,
}: {
  x: number
  y: number
  down?: boolean
  color?: string
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${down ? 0 : 180})`}>
      <path d="M-10 -6h20L0 6Z" fill={color} className="point-pulse" />
    </g>
  )
}
export function Chip({ on = false }: { on?: boolean }) {
  return (
    <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
      {[0, 90, 180, 270].map((n) => (
        <g key={n} transform={`rotate(${n})`}>
          {[-20, -7, 6, 19].map((x) => (
            <rect key={x} x={x - 3} y="-42" width="7" height="14" fill="#acceff" />
          ))}
        </g>
      ))}
      <rect x="-33" y="-33" width="66" height="66" rx="7" fill={on ? '#69deb7' : '#80adff'} />
      <rect x="-23" y="-23" width="46" height="46" rx="5" fill="#284979" />
      <path d="M-13 -10L-4 0L-13 10M0 10H14" fill="none" stroke="white" strokeWidth="5" />
      {on && <circle cx="24" cy="-24" r="6" fill="#fff36a" className="glint" />}
    </g>
  )
}
