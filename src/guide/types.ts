import type { Params } from '../engine'
// Coordinates are in the same 660 × 344 viewBox as the illustrated scene.
export type Target = [centerX: number, centerY: number, width: number, height: number]
export type Prediction = {
  prompt: string
  options: string[]
  answer: number
  why: string
  targets?: Target[]
}
export type Beat = { at: number; title: string; body: string; caption: string; ask?: Prediction }
export type Episode = { label: string; params: Params; beats: Beat[] }
export type Lesson = { question: string; terms: [string, string][]; episodes: Episode[] }
export const beat = (at: number, title: string, body: string, caption: string, ask?: Prediction): Beat => ({
  at,
  title,
  body,
  caption,
  ask,
})
export const ask = (
  prompt: string,
  options: string[],
  answer: number,
  why: string,
  targets?: Target[],
): Prediction => ({ prompt, options, answer, why, targets })
