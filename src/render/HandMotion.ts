import { lerpPoint } from '../math/geometry'
import type { Hand } from '../tracking/types'

const FOLLOW_SECONDS = 0.035

export class HandMotion {
  private shown = new Map<number, Hand>()

  follow(targets: Hand[], seconds: number): Hand[] {
    const blend = 1 - Math.exp(-seconds / FOLLOW_SECONDS)
    const next = new Map<number, Hand>()

    for (const { id, points } of targets) {
      const previous = this.shown.get(id)?.points
      next.set(id, {
        id,
        points: previous ? points.map((point, i) => lerpPoint(previous[i]!, point, blend)) : points,
      })
    }

    this.shown = next
    return [...next.values()]
  }
}
