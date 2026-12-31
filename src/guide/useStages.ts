import { useLayoutEffect, useRef, useState } from 'react'
import type { SceneProps } from './lessons'

// A step may involve a few distinct actions. Scrubbing, backtracking, gallery
// thumbnails and reduced-motion users should see the settled state immediately.
export function useStages({ index, preview, speed = 1 }: SceneProps, count: number, ms: number) {
  const previous = useRef(index)
  const [phase, show] = useState(count)
  useLayoutEffect(() => {
    const next = index === previous.current + 1
    previous.current = index
    if (!next || preview || !count || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(count)
      return
    }
    show(0)
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => show(i + 1), ((i + 1) * ms) / speed),
    )
    return () => timers.forEach(clearTimeout)
  }, [index, preview, speed, count, ms])
  return phase
}
