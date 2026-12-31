import { useState } from 'react'
import { CornerUpLeft, Plus, Trash2, X } from 'lucide-react'
import { numbers, rows, type LabId } from '../engine'
import { pidColor } from './art'

type FieldProps = { id: LabId; name: string; value: string; write: (v: string) => void }
type TokenProps = {
  name: string
  value: string
  min?: number
  max?: number
  write: (v: string) => void
  missing?: boolean
}
export const tools: Record<string, string> = {
  jobs: '表格编辑',
  occupied: '点选磁盘块',
  events: '点选操作',
  refs: '逐项编辑',
  holes: '逐项编辑',
  asks: '逐项编辑',
  table: '编辑页表',
  max: '编辑矩阵',
  alloc: '编辑矩阵',
  free: '逐项编辑',
}
// The raw field is the single source of truth. An incomplete numeric entry
// stays local until it becomes valid, so deleting a digit won't shift columns.
function Cell({ name, value, write, min = 0, max = 9999, missing }: TokenProps) {
  const [draft, edit] = useState<string>()
  function apply(text: string) {
    if (missing && text.toLowerCase() === 'x') {
      edit(undefined)
      write('x')
      return
    }
    const n = Number(text)
    if (!/^\d+$/.test(text) || n < min || n > max) {
      edit(text)
      return
    }
    edit(undefined)
    write(String(n))
  }
  const hint = '请输入 ' + min + '～' + max + (missing ? ' 或 x' : '') + '，无效值会在离开后还原'
  return (
    <input
      aria-label={name}
      type="text"
      inputMode={missing ? 'text' : 'numeric'}
      aria-invalid={draft !== undefined}
      title={hint}
      maxLength={5}
      value={draft ?? value}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => apply(e.target.value.trim())}
      onBlur={() => edit(undefined)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.currentTarget.blur()
          return
        }
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
        e.preventDefault()
        const v = Number(value)
        apply(
          String(Math.min(max, Math.max(min, Number.isNaN(v) ? 0 : v + (e.key === 'ArrowUp' ? 1 : -1)))),
        )
      }}
    />
  )
}
const split = (s: string) => (s.trim() ? s.trim().split(/[，,、\s]+/) : [])
function Matrix({ name, value, write }: FieldProps) {
  const cpu = name === 'jobs'
  let cells: number[][]
  try {
    cells = value.trim() ? rows(value).map((line) => numbers(line, cpu ? 3 : 5, 0, cpu ? 99 : 9999)) : []
    if (cells.some((row) => (cpu ? row.length < 2 || !row[1] : row.length !== cells[0].length)))
      throw Error()
  } catch {
    return <small>先检查上面各行的数字和列数，再用表格编辑。</small>
  }
  const heads = cpu ? ['到达', '服务', '优先数'] : ['A', 'B', 'C', 'D', 'E'].slice(0, cells[0]?.length ?? 1)
  function commit(next: number[][]) {
    write(next.map((row) => row.join(' ')).join('; '))
  }
  function change(i: number, j: number, v: string) {
    const data = cells.map((row) => [...row])
    data[i][j] = Number(v)
    commit(data)
  }
  const cap = cpu ? 99 : 9999
  return (
    <>
      <div
        className="grid-edit"
        style={{
          gridTemplateColumns:
            '26px repeat(' + heads.length + ',minmax(' + (cpu ? 34 : 43) + 'px,1fr)) 23px',
        }}
      >
        <small />{' '}
        {heads.map((title) => (
          <small key={title}>{title}</small>
        ))}{' '}
        <small />
        {cells.map((row, i) => (
          <div className="matrix-edit-row" key={i}>
            <b style={{ color: pidColor('P' + (i + 1)) }}>P{i + 1}</b>
            {heads.map((title, j) => (
              <Cell
                key={j}
                name={
                  'P' +
                  (i + 1) +
                  ' ' +
                  (cpu ? title : name === 'alloc' ? '已分配 ' + title : '最大量 ' + title)
                }
                min={cpu && j === 1 ? 1 : 0}
                max={cap}
                value={String(row[j] ?? 1)}
                write={(v) => change(i, j, v)}
              />
            ))}
            <button
              className="tiny-remove"
              aria-label={(cpu ? '删除进程' : '删除矩阵行') + ' P' + (i + 1)}
              disabled={cells.length === 1}
              onClick={() => commit(cells.filter((_, k) => i !== k))}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <div className="builder-tools">
        <button
          disabled={cells.length >= 8}
          onClick={() => commit([...cells, cpu ? [0, 2, 1] : heads.map(() => 0)])}
        >
          <Plus size={14} />
          {cpu ? '添加进程' : '添加一行'}
        </button>
        <small>{cells.length} / 8</small>
      </div>
      <small>
        {cpu
          ? '到达和优先数可填 0～99，服务最少 1。省略优先数时按 1 计算。'
          : '每列是一种资源，请保持两个矩阵的行列一致。'}
      </small>
    </>
  )
}
function Blocks({ value, write }: FieldProps) {
  const list = split(value).map(Number)
  if (new Set(list).size !== list.length || list.some((n) => !Number.isInteger(n) || n < 0 || n > 23))
    return <small>请检查已占用的块号，不能重复，范围为 0～23。</small>
  return (
    <>
      <div className="edit-blocks">
        {Array.from({ length: 24 }, (_, n) => {
          const used = list.includes(n)
          return (
            <button
              key={n}
              aria-label={'磁盘块 ' + n}
              aria-pressed={used}
              onClick={() =>
                write((used ? list.filter((v) => v !== n) : [...list, n]).sort((a, b) => a - b).join(' '))
              }
            >
              {n}
            </button>
          )
        })}
      </div>
      <div className="builder-tools">
        <button disabled={!list.length} onClick={() => write('')}>
          全部设为空闲
        </button>
        <small>深色为已占用 · 空闲 {24 - list.length} 块</small>
      </div>
    </>
  )
}
function Events({ id, value, write }: FieldProps) {
  const entries =
    id === 'process'
      ? ['接纳', '调度', '抢占', '等待', '唤醒', '退出']
      : id === 'mail'
        ? ['S 发送', 'R 接收']
        : ['P 生产', 'C 消费']
  const sequence = split(value)
  const limit = id === 'buffer' ? 18 : 24
  return (
    <>
      <div className="builder-tools event-keys">
        {entries.map((s) => (
          <button
            disabled={sequence.length >= limit}
            key={s}
            onClick={() => write([...sequence, s.split(' ')[0]].join(' '))}
          >
            <Plus size={13} />
            {s}
          </button>
        ))}
      </div>
      <div className="builder-tools">
        <button disabled={!sequence.length} onClick={() => write(sequence.slice(0, -1).join(' '))}>
          <CornerUpLeft size={14} />
          撤回一步
        </button>
        <button disabled={!sequence.length} onClick={() => write('')}>
          清空
        </button>
        <small>
          {sequence.length} / {limit}
        </small>
      </div>
    </>
  )
}
const lengths: Record<string, number> = { table: 16, holes: 10, asks: 16, free: 5 }
const nouns: Record<string, string> = {
  table: '页表',
  holes: '分区',
  asks: '申请',
  free: '可用量',
  refs: '序列',
}
function List({ id, name, value, write, limit }: FieldProps & { limit?: string }) {
  const items = split(value)
  const cap = lengths[name] ?? (id === 'page' ? 30 : 20)
  const max = id === 'page' ? 99 : id === 'disk' ? Number(limit) : 9999,
    min = id === 'fit' ? 1 : 0
  const missing = name === 'table'
  if (!Number.isInteger(max) || max < 1 || max > 9999) return <small>请先设置正确的最大柱面号。</small>
  return (
    <>
      <div className="value-list">
        {items.map((n, i) => (
          <div key={i}>
            <Cell
              value={n}
              name={nouns[name] + '第 ' + (i + 1) + ' 项'}
              min={min}
              max={max}
              missing={missing}
              write={(v) => write(items.map((t, k) => (k === i ? v : t)).join(' '))}
            />
            <button
              className="tiny-remove"
              aria-label={'删除' + nouns[name] + '第 ' + (i + 1) + ' 项'}
              onClick={() => write(items.filter((_, k) => k !== i).join(' '))}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="builder-tools">
        <button disabled={items.length >= cap} onClick={() => write([...items, String(min)].join(' '))}>
          <Plus size={14} />
          追加一项
        </button>
        {missing && (
          <button disabled={items.length >= cap} onClick={() => write([...items, 'x'].join(' '))}>
            <Plus size={14} />
            未驻留
          </button>
        )}
        <small>
          {items.length} / {cap} · {min}～{max}
        </small>
      </div>
    </>
  )
}
export function Builder(props: FieldProps & { limit?: string }) {
  const { name } = props
  return (
    <div className="input-builder">
      {name === 'jobs' || name === 'alloc' || name === 'max' ? (
        <Matrix {...props} />
      ) : name === 'occupied' ? (
        <Blocks {...props} />
      ) : name === 'events' ? (
        <Events {...props} />
      ) : (
        <List {...props} />
      )}
      <small className="invalid-cell">请输入范围内的整数。离开输入框时，无效值会还原。</small>
    </div>
  )
}
