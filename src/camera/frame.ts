import { clamp } from '../math/geometry'
import type { FrameSize } from '../tracking/types'

const TALLEST = 9 / 16
const WIDEST = 16 / 9

export interface Frame extends FrameSize {
  x: number
  y: number
}

const even = (value: number): number => Math.round(value / 2) * 2

export function cropFrame(video: FrameSize, screen: FrameSize): Frame {
  const aspect = clamp(screen.width / screen.height, TALLEST, WIDEST)
  const wider = video.width / video.height > aspect
  const width = wider ? even(video.height * aspect) : video.width
  const height = wider ? video.height : even(video.width / aspect)

  return { width, height, x: (video.width - width) / 2, y: (video.height - height) / 2 }
}
