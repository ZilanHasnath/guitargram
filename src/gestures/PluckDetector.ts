import { clamp, distance, intersectSegments, lerpPoint, projectOnSegment, type Point } from '../math/geometry'
import type { AirString } from '../strings/AirString'
import { FINGERTIPS } from '../tracking/landmarks'
import type { Hand } from '../tracking/types'

export interface PluckSettings {
  touchRadius: number
  releaseFactor: number
  minSpeed: number
  maxSpeed: number
  glitchSpeed: number
  cooldownMs: number
  edgeMargin: number
}

export interface Pluck {
  string: AirString
  position: number
  speed: number
  velocity: number
  point: Point
}

interface Sample {
  point: Point
  time: number
  touching: Set<number>
}

export class PluckDetector {
  private readonly fingers = new Map<string, Sample>()
  private readonly lastHit = new Map<string, number>()

  constructor(private readonly settings: PluckSettings) {}

  update(
    hands: Hand[],
    strings: readonly AirString[],
    ignored: ReadonlySet<number>,
    frameSpan: number,
    now: number,
  ): Pluck[] {
    const plucks: Pluck[] = []
    const seen = new Set<string>()

    for (const hand of hands) {
      for (const tip of FINGERTIPS) {
        const key = `${hand.id}:${tip}`
        const point = hand.points[tip]!
        const before = this.fingers.get(key)
        const touching = before?.touching ?? new Set<number>()
        this.fingers.set(key, { point, time: now, touching })
        seen.add(key)

        if (!before || ignored.has(hand.id) || now <= before.time) continue

        const speed = distance(before.point, point) / ((now - before.time) / 1000)
        if (speed > frameSpan * this.settings.glitchSpeed) continue

        for (const string of strings) {
          const contact = this.contact(before.point, point, string, frameSpan)
          const engaged = touching.has(string.id)

          if (this.isNear(point, string, frameSpan * this.settings.touchRadius * this.settings.releaseFactor)) {
            if (contact !== null) touching.add(string.id)
          } else {
            touching.delete(string.id)
          }

          if (contact === null || engaged || speed < frameSpan * this.settings.minSpeed) continue
          if (!this.ready(string, hand.id, now)) continue

          this.lastHit.set(`${string.id}:${hand.id}`, now)
          plucks.push({
            string,
            position: contact,
            speed,
            velocity: this.velocity(speed / frameSpan),
            point: lerpPoint(string.start, string.end, contact),
          })
        }
      }
    }

    for (const key of this.fingers.keys()) if (!seen.has(key)) this.fingers.delete(key)
    return plucks
  }

  private contact(from: Point, to: Point, string: AirString, frameSpan: number): number | null {
    const crossing = intersectSegments(from, to, string.start, string.end)
    const nearest = projectOnSegment(to, string.start, string.end)
    const touched = nearest.distance <= frameSpan * this.settings.touchRadius
    const position = crossing ? crossing.alongSecond : touched ? nearest.along : null
    if (position === null) return null

    const { edgeMargin } = this.settings
    return position < edgeMargin || position > 1 - edgeMargin ? null : position
  }

  private isNear(point: Point, string: AirString, radius: number): boolean {
    return projectOnSegment(point, string.start, string.end).distance <= radius
  }

  private ready(string: AirString, handId: number, now: number): boolean {
    const last = this.lastHit.get(`${string.id}:${handId}`) ?? -Infinity
    return now >= string.armedAt && now - last >= this.settings.cooldownMs
  }

  private velocity(speed: number): number {
    const { minSpeed, maxSpeed } = this.settings
    const force = (speed - minSpeed) / (maxSpeed - minSpeed)
    return clamp(0.3 + force * 0.7, 0.3, 1)
  }
}
