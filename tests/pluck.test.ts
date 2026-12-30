import { describe, expect, it } from 'vitest'
import { config } from '../src/app/config'
import { PluckDetector } from '../src/gestures/PluckDetector'
import type { AirString } from '../src/strings/AirString'
import type { Hand } from '../src/tracking/types'

const SPAN = 1280

const string: AirString = {
  id: 1,
  start: { x: 300, y: 300 },
  end: { x: 900, y: 300 },
  midi: 52,
  hue: 0,
  armedAt: 0,
  pluckedAt: -Infinity,
  pluckStrength: 0,
  pluckPosition: 0.5,
}

function hand(tips: number[]): Hand {
  const points = Array.from({ length: 21 }, () => ({ x: 50, y: 700 }))
  ;[4, 8, 12, 16, 20].forEach((tip, i) => {
    if (tips[i] !== undefined) points[tip] = { x: 600 + i * 20, y: tips[i] }
  })
  return { id: 1, points }
}

function play(frames: number[][], step = 33): number {
  const detector = new PluckDetector(config.pluck)
  return frames.reduce(
    (count, tips, i) => count + detector.update([hand(tips)], [string], new Set(), SPAN, 100 + i * step).length,
    0,
  )
}

const index = (...heights: number[]): number[][] => heights.map((y) => [700, y])

describe('playing a string', () => {
  it('sounds when a fingertip touches it without going through', () => {
    expect(play(index(250, 275, 290))).toBe(1)
  })

  it('sounds when a fingertip passes through gently', () => {
    expect(play(index(285, 292, 299, 306, 313), 66)).toBe(1)
  })

  it('stays quiet while a finger rests on it', () => {
    expect(play(index(250, 295, 298, 302, 297, 303, 299, 301))).toBe(1)
  })

  it('sounds again when the finger strums back', () => {
    expect(play(index(250, 360, 360, 360, 360, 360, 360, 250))).toBe(2)
  })

  it('does not stutter when an open hand sweeps through', () => {
    const sweep = Array.from({ length: 14 }, (_, frame) => [0, 1, 2, 3, 4].map((i) => 220 + frame * 20 - i * 22))
    expect(play(sweep)).toBe(1)
  })
})
