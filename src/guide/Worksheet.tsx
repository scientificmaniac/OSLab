import { ArrowRight, ChevronDown, NotebookPen } from 'lucide-react'
import { handwork } from './handwork'
import type { LabId, Params, Step } from '../engine'

export function Worksheet({
  id,
  params,
  at,
  step,
  before,
}: {
  id: LabId
  params: Params
  at: number
  step: Step
  before: Step
}) {
  const { first, second, line } = handwork(id, params, at, step, before)
  return (
    <details className="worksheet">
      <summary>
        <NotebookPen size={16} />
        考卷上怎么写
        <ChevronDown size={16} />
      </summary>
      <div key={at} className="reveal">
        <div className="working">
          <span>{first}</span>
          <ArrowRight size={16} />
          <span>{second}</span>
        </div>
        <p>{line}</p>
      </div>
    </details>
  )
}
