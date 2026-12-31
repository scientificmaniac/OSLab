import { useLayoutEffect, useRef, useState } from 'react'
import type { SceneProps } from './lessons'

// A step may involve a few distinct actions. Scrubbing, backtracking, gallery
// thumbnails and reduced-motion users should see the settled state immediately.
export function useStages(
  { index, preview, speed = 1 }: Pick<SceneProps, 'index' | 'preview' | 'speed'>,
  count: number,
  ms: number,
  revision?: object,
) {
  const previous = useRef({ index, revision })
  const [phase, show] = useState(count)
  useLayoutEffect(() => {
    const next = revision === previous.current.revision && index === previous.current.index + 1
    previous.current = { index, revision }
    if (!next || preview || !count || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(count)
      return
    }
    show(0)
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => show(i + 1), ((i + 1) * ms) / speed),
    )
    return () => timers.forEach(clearTimeout)
  }, [index, preview, speed, count, ms, revision])
  return phase
}
