import { simulate, type LabId, type Step } from '../engine'
import { memoryStories } from './memoryStories'
import { resourceStories } from './resourceStories'
import { processStories } from './processStories'
import type { Episode, Lesson } from './types'

export const lessons: Record<LabId, Lesson> = { ...processStories, ...resourceStories, ...memoryStories }
export type SceneProps = {
  episode: Episode
  index: number
  frame: Step
  before: Step
  intermediate: Step[]
  preview?: boolean
  speed?: number
}
export const walkthrough = (id: LabId, episode: Episode) => {
  const trace = simulate({ lab: id, params: episode.params })
  return episode.beats.map((beat, index) => ({
    episode,
    index,
    frame: trace.steps[beat.at],
    intermediate: trace.steps.slice(episode.beats[Math.max(0, index - 1)].at + 1, beat.at),
    before: trace.steps[episode.beats[Math.max(0, index - 1)].at],
  }))
}
