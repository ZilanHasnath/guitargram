import type { Point } from '../math/geometry'

export interface Hand {
  id: number
  points: Point[]
}

export interface FrameSize {
  width: number
  height: number
}
