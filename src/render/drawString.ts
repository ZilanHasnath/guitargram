import { noteName } from '../music/scale'
import { midpoint, type Point } from '../math/geometry'
import { stringLength, type AirString } from '../strings/AirString'

const SEGMENTS = 48

export function vibration(
  { pluckedAt, pluckStrength }: Pick<AirString, 'pluckedAt' | 'pluckStrength'>,
  now: number,
  ringMs: number,
): { energy: number; swing: number } {
  const age = now - pluckedAt
  if (age >= ringMs) return { energy: 0, swing: 0 }

  const energy = pluckStrength * (1 - age / ringMs) ** 2
  return { energy, swing: Math.sin(age * 0.09) * energy * 26 }
}

export function drawString(
  context: CanvasRenderingContext2D,
  string: AirString,
  now: number,
  ringMs: number,
  scale: number,
): void {
  const { start, end, hue } = string
  const length = stringLength(string)
  if (length < 1) return

  const { energy, swing } = vibration(string, now, ringMs)
  const normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length }

  const trace = (swing: number): void => {
    context.beginPath()
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS
      const peak = string.pluckPosition
      const shape = t < peak ? t / peak : (1 - t) / (1 - peak)
      const wave = (Math.sin(Math.PI * t) + shape) * 0.5 * swing
      const x = start.x + (end.x - start.x) * t + normal.x * wave
      const y = start.y + (end.y - start.y) * t + normal.y * wave
      if (i === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.stroke()
  }

  const stroke = (color: string, width: number, offset: number): void => {
    context.strokeStyle = color
    context.lineWidth = width * scale
    trace(offset)
  }

  context.save()
  context.lineCap = 'round'
  stroke(`hsla(${hue}, 100%, 65%, ${0.16 + energy * 0.2})`, 20 + energy * 22, swing)
  stroke(`hsla(${hue}, 100%, 70%, 0.35)`, 11 + energy * 10, swing)
  stroke(`hsla(${hue}, 100%, 76%, 0.9)`, 6 + energy * 4, swing)
  stroke('#fff', 2, swing)
  if (energy > 0.02) stroke(`hsla(${hue}, 100%, 85%, ${energy * 0.6})`, 2, -swing)

  context.strokeStyle = '#fff'
  drawPeg(context, start, normal)
  drawPeg(context, end, normal)
  drawLabel(context, midpoint(start, end), noteName(string.midi), scale)
  context.restore()
}

function drawPeg(context: CanvasRenderingContext2D, at: Point, normal: Point): void {
  context.beginPath()
  context.moveTo(at.x - normal.x * 9, at.y - normal.y * 9)
  context.lineTo(at.x + normal.x * 9, at.y + normal.y * 9)
  context.lineWidth = 3
  context.stroke()
}

export function drawLabel(context: CanvasRenderingContext2D, at: Point, text: string, scale: number): void {
  context.strokeStyle = 'rgba(0, 0, 0, 0.55)'
  context.lineWidth = 4 * scale
  context.lineJoin = 'round'
  context.fillStyle = '#fff'
  context.font = `700 ${Math.round(22 * scale)}px ui-monospace, Menlo, monospace`
  context.textAlign = 'center'
  context.strokeText(text, at.x, at.y - 18 * scale)
  context.fillText(text, at.x, at.y - 18 * scale)
}
