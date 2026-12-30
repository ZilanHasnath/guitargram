import { distance, type Point } from '../math/geometry'
import type { Pinch } from '../gestures/PinchDetector'
import { noteForLength, type ScaleId } from '../music/scale'
import { stringLength, type AirString } from './AirString'

const HUES = [262, 46, 312, 190, 140, 14]

export interface StringSettings {
  maxCount: number
  minLength: number
  maxLength: number
  startDistance: number
  armDelayMs: number
}

export type StringEvent =
  | { type: 'pulling' }
  | { type: 'created'; string: AirString; length: number }
  | { type: 'discarded' }

interface Pull {
  handIds: [number, number]
  string: AirString
}

export class StringManager {
  private saved: AirString[] = []
  private pull: Pull | null = null
  private nextId = 1
  private scale: ScaleId = 'pentatonic'
  private frameWidth = 1

  constructor(private readonly settings: StringSettings) {}

  get strings(): readonly AirString[] {
    return this.saved
  }

  get pending(): AirString | null {
    return this.pull?.string ?? null
  }

  get busyHands(): ReadonlySet<number> {
    return new Set(this.pull?.handIds)
  }

  setScale(scale: ScaleId): void {
    this.scale = scale
    for (const string of this.saved) string.midi = this.noteFor(string)
  }

  resize(frameWidth: number, shiftX = 0, shiftY = 0): void {
    this.frameWidth = frameWidth
    const move = ({ x, y }: Point): Point => ({ x: x + shiftX, y: y + shiftY })
    for (const string of this.pull ? [...this.saved, this.pull.string] : this.saved) {
      string.start = move(string.start)
      string.end = move(string.end)
    }
  }

  undo(): void {
    this.saved.pop()
  }

  clear(): void {
    this.saved = []
    this.pull = null
  }

  update(pinches: Pinch[], now: number): StringEvent | null {
    if (!this.pull) return this.begin(pinches, now)

    const [first, second] = this.pull.handIds.map((id) => pinches.find((pinch) => pinch.handId === id))
    if (!first || !second) return this.release(now)

    const { string } = this.pull
    string.start = first.point
    string.end = second.point
    string.midi = this.noteFor(string)
    return null
  }

  private begin(pinches: Pinch[], now: number): StringEvent | null {
    const [a, b] = pinches
    if (!a || !b) return null
    if (distance(a.point, b.point) > this.frameWidth * this.settings.startDistance) return null

    const [left, right] = a.point.x <= b.point.x ? [a, b] : [b, a]
    const id = this.nextId++
    const string: AirString = {
      id,
      start: left.point,
      end: right.point,
      midi: 0,
      hue: HUES[(id - 1) % HUES.length]!,
      armedAt: now,
      pluckedAt: -Infinity,
      pluckStrength: 0,
      pluckPosition: 0.5,
    }
    string.midi = this.noteFor(string)
    this.pull = { handIds: [left.handId, right.handId], string }
    return { type: 'pulling' }
  }

  private release(now: number): StringEvent {
    const { string } = this.pull!
    this.pull = null

    const length = stringLength(string)
    if (length < this.frameWidth * this.settings.minLength) return { type: 'discarded' }

    string.armedAt = now + this.settings.armDelayMs
    this.saved = [...this.saved, string].slice(-this.settings.maxCount)
    return { type: 'created', string, length }
  }

  private noteFor(string: AirString): number {
    const { minLength, maxLength } = this.settings
    return noteForLength(stringLength(string) / this.frameWidth, this.scale, minLength, maxLength)
  }
}
