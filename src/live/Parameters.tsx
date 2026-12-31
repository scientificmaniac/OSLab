import { useState } from 'react'
import { RotateCcw, SlidersHorizontal, ChevronDown, Plus, Minus } from 'lucide-react'
import { type Lab, type Params } from '../engine'
import { Builder, tools } from './Builder'
import { shortRule } from '../guide/rules'
type Props = {
  lab: Lab
  p: Params
  second?: string
  change: (p: Params, reset?: boolean) => void
  defaultParams: Params
  keeping: boolean
  pin: (b: boolean) => void
}
export function Parameters({ lab, p, second, change, defaultParams, keeping, pin }: Props) {
  const [expanded, open] = useState(false)
  const [opened, expand] = useState('')
  const paired = !!second
  const [rules, showRules] = useState<boolean>()
  const showRule = rules ?? !paired
  return (
    <aside
      className={
        'card settings stack' + (expanded ? ' fields-open' : '') + (paired ? ' common-settings' : '')
      }
    >
      <div className="between param-heading">
        <h2>
          <SlidersHorizontal />
          {paired ? '共用参数' : '实验参数'}
        </h2>
        <button className="edit-fields text-btn" aria-expanded={expanded} onClick={() => open(!expanded)}>
          {expanded ? '收起参数' : '修改参数'}
          <ChevronDown size={16} />
        </button>
        <button
          className="icon"
          aria-label="重置参数"
          title="重置参数"
          onClick={() => change(defaultParams, true)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      <div className="chips dense">
        {Object.entries(lab.presets).map(([name, preset]) => {
          const next = paired ? { ...preset, algo: p.algo } : preset
          return (
            <button
              key={name}
              onClick={() => change(next, true)}
              aria-pressed={Object.keys(next).every((key) => next[key] === p[key])}
            >
              {name}
            </button>
          )
        })}
      </div>
      <div className="param-grid">
        {lab.fields
          .filter(
            (f) => (f.key !== 'q' || p.algo === 'RR' || second === 'RR') && (!paired || f.key !== 'algo'),
          )
          .map((f) => {
            const update = (v: string) => change({ ...p, [f.key]: v })
            const more = ['jobs', 'alloc', 'max', 'events', 'refs', 'table', 'occupied'].includes(f.key)
            const name = 'param-' + f.key
            return (
              <div className={'lab-field field-' + f.key + (more ? ' field-wide' : '')} key={f.key}>
                <div className="param-name">
                  <label id={name + '-title'} htmlFor={name}>
                    {f.label}
                  </label>
                  {tools[f.key] && (
                    <button
                      className="build-button"
                      aria-expanded={opened === f.key}
                      onClick={() => expand(opened === f.key ? '' : f.key)}
                    >
                      {opened === f.key ? '收起' : tools[f.key]}
                      <ChevronDown size={13} />
                    </button>
                  )}
                </div>
                {f.options ? (
                  <select
                    id={name}
                    aria-label={f.label}
                    aria-describedby={f.key === 'algo' ? 'strategy-rule' : undefined}
                    value={p[f.key]}
                    onChange={(e) => update(e.target.value)}
                  >
                    {f.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : more ? (
                  <textarea
                    id={name}
                    aria-label={f.label}
                    rows={paired ? 1 : ['max', 'jobs', 'alloc'].includes(f.key) ? 3 : 2}
                    maxLength={600}
                    value={p[f.key]}
                    onChange={(e) => update(e.target.value)}
                  />
                ) : (
                  <div className="param-input">
                    <input
                      id={name}
                      aria-label={f.label}
                      inputMode={['request', 'free', 'asks', 'holes'].includes(f.key) ? 'text' : 'numeric'}
                      maxLength={600}
                      value={p[f.key]}
                      onChange={(e) => update(e.target.value)}
                    />
                    {['q', 'head', 'size', 'limit', 'logical'].includes(f.key) && (
                      <div className="stepper">
                        {[-1, 1].map((d) => {
                          const n = Number(p[f.key]) + d
                          const min = ['head', 'logical'].includes(f.key) ? 0 : 1
                          const max =
                            f.key === 'q'
                              ? 99
                              : f.key === 'size'
                                ? lab.id === 'file'
                                  ? 24
                                  : 8
                                : f.key === 'head'
                                  ? Number(p.limit)
                                  : f.key === 'limit'
                                    ? 9999
                                    : 999999
                          return (
                            <button
                              key={d}
                              aria-label={d > 0 ? '加一' : '减一'}
                              aria-describedby={name + '-title'}
                              title={(d > 0 ? '增加' : '减少') + f.label}
                              disabled={!Number.isInteger(n) || n < min || n > max}
                              onClick={() => update(String(n))}
                            >
                              {d > 0 ? <Plus size={14} /> : <Minus size={14} />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
                {opened === f.key && (
                  <Builder id={lab.id} name={f.key} value={p[f.key]} limit={p.limit} write={update} />
                )}
                {f.hint && opened !== f.key && <small className="param-hint">{f.hint}</small>}
                {f.key === 'algo' && (
                  <small id="strategy-rule" className="plain-rule" aria-live="polite">
                    {shortRule(lab.id, p.algo)}
                  </small>
                )}
              </div>
            )
          })}
      </div>
      <div className="param-options">
        <label
          className="keep-progress"
          title="修改数据后尽量停在同一时刻或同一个请求。到达结果时保留结果视图。"
        >
          <input type="checkbox" checked={keeping} onChange={(e) => pin(e.target.checked)} />
          改参数时保留进度
        </label>
        <div className="rules">
          <button className="rule-toggle" aria-expanded={showRule} onClick={() => showRules(!showRule)}>
            推演约定
            <ChevronDown size={15} />
          </button>
          {showRule && <p>{lab.rule}</p>}
        </div>
      </div>
    </aside>
  )
}
