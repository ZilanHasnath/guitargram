import { clamp, distance, lerp, lerpPoint, midpoint, type Point } from '../math/geometry'
import { noteName } from '../music/scale'
import type { AirString } from '../strings/AirString'
import { drawLabel } from './drawString'

const FOLLOW_SECONDS = 0.04
const STIFFNESS = 320
const DAMPING = 11
const STEP = 1 / 120
const SEGMENTS = 32
const SETTLE_MS = 320
const RETRACT_MS = 220
const BLOB_RADIUS = 17

export class GumStrand {
  private start: Point
  private end: Point
  private mid: Point
  private velocity: Point = { x: 0, y: 0 }
  private releasedAt: number | null = null
  private kept = true

  constructor(private readonly string: AirString) {
    const centre = midpoint(string.start, string.end)
    this.start = centre
    this.end = centre
    this.mid = centre
  }

  get id(): number {
    return this.string.id
  }

  release(now: number, kept: boolean): void {
    if (this.releasedAt !== null) return
    this.releasedAt = now
    this.kept = kept
  }

  finished(now: number): boolean {
    if (this.releasedAt === null) return false
    return now - this.releasedAt >= (this.kept ? SETTLE_MS : RETRACT_MS)
  }

  update(seconds: number, frameWidth: number): void {
    const centre = midpoint(this.string.start, this.string.end)
    const retracting = !this.kept
    const blend = 1 - Math.exp(-seconds / FOLLOW_SECONDS)
    this.start = lerpPoint(this.start, retracting ? centre : this.string.start, blend)
    this.end = lerpPoint(this.end, retracting ? centre : this.string.end, blend)

    const rest = midpoint(this.start, this.end)
    const slack = clamp(1 - distance(this.start, this.end) / (frameWidth * 0.5), 0, 1)
    const sag = this.releasedAt === null ? slack * frameWidth * 0.06 : 0

    for (let left = seconds; left > 0; left -= STEP) {
      const dt = Math.min(STEP, left)
      const decay = Math.exp(-DAMPING * dt)
      this.velocity = {
        x: (this.velocity.x + (rest.x - this.mid.x) * STIFFNESS * dt) * decay,
        y: (this.velocity.y + (rest.y + sag - this.mid.y) * STIFFNESS * dt) * decay,
      }
      this.mid = { x: this.mid.x + this.velocity.x * dt, y: this.mid.y + this.velocity.y * dt }
    }
  }

  draw(context: CanvasRenderingContext2D, now: number, frameWidth: number, scale: number): void {
    const progress = this.releasedAt === null ? 0 : clamp((now - this.releasedAt) / SETTLE_MS, 0, 1)
    const softness = 1 - progress
    const length = distance(this.start, this.end)
    const neck = clamp(1 - length / (frameWidth * 0.45), 0.1, 0.8)
    const { hue } = this.string
    const control = {
      x: this.mid.x * 2 - (this.start.x + this.end.x) / 2,
      y: this.mid.y * 2 - (this.start.y + this.end.y) / 2,
    }

    const spine = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const t = i / SEGMENTS
      return lerpPoint(lerpPoint(this.start, control, t), lerpPoint(control, this.end, t), t)
    })

    const edge = (side: number): Point[] =>
      spine.map((point, i) => {
        const before = spine[Math.max(0, i - 1)]!
        const after = spine[Math.min(SEGMENTS, i + 1)]!
        const span = distance(before, after) || 1
        const flare = Math.abs((i / SEGMENTS) * 2 - 1) ** 3
        const width = lerp(3, BLOB_RADIUS * (neck + (1 - neck) * flare), softness) * side * scale
        return {
          x: point.x - ((after.y - before.y) / span) * width,
          y: point.y + ((after.x - before.x) / span) * width,
        }
      })

    const path = (points: Point[]): void => {
      context.beginPath()
      points.forEach(({ x, y }, i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
    }

    context.save()
    context.lineCap = 'round'
    context.lineJoin = 'round'

    path([...edge(1), ...edge(-1).reverse()])
    context.closePath()
    context.strokeStyle = `hsla(${hue}, 100%, 65%, 0.25)`
    context.lineWidth = 14 * scale
    context.stroke()
    context.fillStyle = `hsla(${hue}, 100%, 74%, 0.85)`
    context.fill()

    for (const { x, y } of [this.start, this.end]) {
      context.beginPath()
      context.arc(x, y, lerp(4, BLOB_RADIUS, softness) * scale, 0, Math.PI * 2)
      context.fill()
    }

    path(spine)
    context.strokeStyle = '#fff'
    context.lineWidth = 2 * scale
    context.stroke()

    drawLabel(context, this.mid, noteName(this.string.midi), scale)
    context.restore()
  }
}
