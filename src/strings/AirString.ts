import { distance, type Point } from '../math/geometry'

export interface AirString {
  id: number
  start: Point
  end: Point
  midi: number
  hue: number
  armedAt: number
  pluckedAt: number
  pluckStrength: number
  pluckPosition: number
}

export const stringLength = (string: Pick<AirString, 'start' | 'end'>): number =>
  distance(string.start, string.end)
