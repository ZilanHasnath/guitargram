import { BONES } from '../tracking/landmarks'
import type { Hand } from '../tracking/types'

export function drawHands(context: CanvasRenderingContext2D, hands: Hand[], scale: number): void {
  context.lineWidth = 2.5 * scale
  context.strokeStyle = '#ff2b2b'
  context.fillStyle = '#7dff4a'

  for (const { points } of hands) {
    context.beginPath()
    for (const [from, to] of BONES) {
      context.moveTo(points[from]!.x, points[from]!.y)
      context.lineTo(points[to]!.x, points[to]!.y)
    }
    context.stroke()

    for (const { x, y } of points) {
      context.beginPath()
      context.arc(x, y, 5 * scale, 0, Math.PI * 2)
      context.fill()
    }
  }
}
