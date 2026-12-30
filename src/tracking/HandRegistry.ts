import { clamp, distance, lerpPoint, type Point } from '../math/geometry'
import { WRIST } from './landmarks'
import type { Hand } from './types'

interface TrackedHand extends Hand {
  seenAt: number
}

export interface RegistrySettings {
  matchRadius: number
  steadiness: number
  responsiveness: number
  lostAfterMs: number
}

export interface RegistryUpdate {
  hands: Hand[]
  appeared: number[]
  lost: number[]
}

export class HandRegistry {
  private tracked: TrackedHand[] = []
  private nextId = 1

  constructor(private readonly settings: RegistrySettings) {}

  update(detections: Point[][], frameSpan: number, now: number): RegistryUpdate {
    const matches = this.match(detections, frameSpan * this.settings.matchRadius)
    const appeared: number[] = []
    const updated = new Set<TrackedHand>()

    detections.forEach((points, index) => {
      let hand = matches.get(index)
      if (hand) {
        hand.points = this.smooth(hand.points, points, frameSpan)
        hand.seenAt = now
      } else {
        hand = { id: this.nextId++, points, seenAt: now }
        this.tracked.push(hand)
        appeared.push(hand.id)
      }
      updated.add(hand)
    })

    const lost = this.tracked.filter((hand) => now - hand.seenAt > this.settings.lostAfterMs).map((hand) => hand.id)
    this.tracked = this.tracked.filter((hand) => !lost.includes(hand.id))
    const hands = this.tracked.map(({ id, points }) => ({ id, points }))

    return { hands, appeared, lost }
  }

  private match(detections: Point[][], radius: number): Map<number, TrackedHand> {
    const pairs = detections
      .flatMap((points, index) =>
        this.tracked.map((hand) => ({ index, hand, gap: distance(hand.points[WRIST]!, points[WRIST]!) })),
      )
      .filter(({ gap }) => gap < radius)
      .sort((a, b) => a.gap - b.gap)

    const matches = new Map<number, TrackedHand>()
    const taken = new Set<TrackedHand>()
    for (const { index, hand } of pairs) {
      if (matches.has(index) || taken.has(hand)) continue
      matches.set(index, hand)
      taken.add(hand)
    }
    return matches
  }

  private smooth(previous: Point[], next: Point[], frameSpan: number): Point[] {
    const { steadiness, responsiveness } = this.settings
    return next.map((point, i) => {
      const travel = distance(previous[i]!, point) / frameSpan
      return lerpPoint(previous[i]!, point, clamp(steadiness + travel / responsiveness, steadiness, 1))
    })
  }
}
