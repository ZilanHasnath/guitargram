import { distance, midpoint, type Point } from '../math/geometry'
import { INDEX_TIP, MIDDLE_BASE, THUMB_TIP, WRIST } from '../tracking/landmarks'
import type { Hand } from '../tracking/types'

export interface Pinch {
  handId: number
  point: Point
  gap: number
}

export interface PinchSettings {
  closeBelow: number
  openAbove: number
  holdMs: number
  releaseMs: number
}

interface PinchState {
  closedAt: number
  openedAt: number | null
  active: boolean
  point: Point
  gap: number
}

export class PinchDetector {
  private readonly states = new Map<number, PinchState>()

  constructor(private readonly settings: PinchSettings) {}

  update(hands: Hand[], now: number): Pinch[] {
    const visible = new Set(hands.map((hand) => hand.id))
    for (const id of this.states.keys()) if (!visible.has(id)) this.states.delete(id)

    const pinches: Pinch[] = []
    for (const hand of hands) {
      const state = this.advance(hand, now)
      if (state?.active) pinches.push({ handId: hand.id, point: state.point, gap: state.gap })
    }
    return pinches
  }

  private advance({ id, points }: Hand, now: number): PinchState | undefined {
    const { closeBelow, openAbove, holdMs, releaseMs } = this.settings
    const thumb = points[THUMB_TIP]!
    const index = points[INDEX_TIP]!
    const palm = Math.max(1, distance(points[WRIST]!, points[MIDDLE_BASE]!))
    const gap = distance(thumb, index) / palm
    let state = this.states.get(id)

    if (!state) {
      if (gap >= closeBelow) return undefined
      state = { closedAt: now, openedAt: null, active: false, point: midpoint(thumb, index), gap }
      this.states.set(id, state)
    }

    if (gap > openAbove) {
      state.openedAt ??= now
      if (!state.active || now - state.openedAt >= releaseMs) {
        this.states.delete(id)
        return undefined
      }
    } else {
      state.openedAt = null
      state.point = midpoint(thumb, index)
      state.gap = gap
      state.active ||= now - state.closedAt >= holdMs
    }

    return state
  }
}
