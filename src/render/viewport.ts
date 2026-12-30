import { clamp } from '../math/geometry'
import type { FrameSize } from '../tracking/types'

export function uiScale(frame: FrameSize, screen: FrameSize): number {
  const shown = Math.max(screen.width / frame.width, screen.height / frame.height)
  return clamp(0.75 / shown, 1, 2.2)
}
