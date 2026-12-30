export interface Point {
  x: number
  y: number
}

export interface Intersection {
  alongFirst: number
  alongSecond: number
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export const lerpPoint = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
})

export const midpoint = (a: Point, b: Point): Point => lerpPoint(a, b, 0.5)

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

export function projectOnSegment(point: Point, start: Point, end: Point): { along: number; distance: number } {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const along = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)

  return { along, distance: distance(point, lerpPoint(start, end, along)) }
}

export function intersectSegments(a: Point, b: Point, c: Point, d: Point): Intersection | null {
  const rx = b.x - a.x
  const ry = b.y - a.y
  const sx = d.x - c.x
  const sy = d.y - c.y
  const denominator = rx * sy - ry * sx
  if (Math.abs(denominator) < 1e-9) return null

  const alongFirst = ((c.x - a.x) * sy - (c.y - a.y) * sx) / denominator
  const alongSecond = ((c.x - a.x) * ry - (c.y - a.y) * rx) / denominator
  if (alongFirst < 0 || alongFirst > 1 || alongSecond < 0 || alongSecond > 1) return null

  return { alongFirst, alongSecond }
}
