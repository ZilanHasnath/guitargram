import type { AirString } from '../strings/AirString'
import type { Hand } from '../tracking/types'
import { drawHands } from './drawHands'
import { drawString } from './drawString'
import { GumStrand } from './GumStrand'
import { HandMotion } from './HandMotion'
import type { Particles } from './Particles'

export class Renderer {
  private readonly context: CanvasRenderingContext2D
  private strands: GumStrand[] = []
  private uiScale = 1
  private readonly motion = new HandMotion()

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly particles: Particles,
    private readonly ringMs: number,
  ) {
    this.context = canvas.getContext('2d')!
  }

  setUiScale(scale: number): void {
    this.uiScale = scale
  }

  resize(width: number, height: number): void {
    this.canvas.width = width
    this.canvas.height = height
  }

  draw(
    strings: readonly AirString[],
    pending: AirString | null,
    hands: Hand[],
    now: number,
    seconds: number,
  ): void {
    const { context, canvas } = this
    context.clearRect(0, 0, canvas.width, canvas.height)
    this.syncStrands(strings, pending, now)
    drawHands(context, this.motion.follow(hands, seconds), this.uiScale)

    const stretching = new Set(this.strands.map((strand) => strand.id))
    for (const string of strings) {
      if (!stretching.has(string.id)) drawString(context, string, now, this.ringMs, this.uiScale)
    }
    for (const strand of this.strands) {
      strand.update(seconds, canvas.width)
      strand.draw(context, now, canvas.width, this.uiScale)
    }
    this.particles.draw(context, seconds)
  }

  private syncStrands(strings: readonly AirString[], pending: AirString | null, now: number): void {
    if (pending && !this.strands.some((strand) => strand.id === pending.id)) {
      this.strands.push(new GumStrand(pending))
    }
    for (const strand of this.strands) {
      if (strand.id === pending?.id) continue
      strand.release(now, strings.some((string) => string.id === strand.id))
    }
    this.strands = this.strands.filter((strand) => !strand.finished(now))
  }
}
