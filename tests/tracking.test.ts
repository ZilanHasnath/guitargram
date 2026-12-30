import { describe, expect, it } from 'vitest'
import { config } from '../src/app/config'
import type { Point } from '../src/math/geometry'
import { HandRegistry } from '../src/tracking/HandRegistry'

const FRAME = 720

const hand = (x: number, y: number): Point[] => Array.from({ length: 21 }, () => ({ x, y }))
const registry = () => new HandRegistry(config.tracking)

describe('hand registry', () => {
  it('keeps the same hand through a fast move at a low tracking rate', () => {
    const hands = registry()
    hands.update([hand(100, 600)], FRAME, 0)
    const { hands: seen, appeared } = hands.update([hand(300, 600)], FRAME, 100)

    expect(appeared).toHaveLength(0)
    expect(seen.map(({ id }) => id)).toEqual([1])
  })

  it('does not swap two hands when they are detected in another order', () => {
    const hands = registry()
    hands.update([hand(100, 300), hand(400, 300)], FRAME, 0)
    const { hands: seen } = hands.update([hand(390, 300), hand(120, 300)], FRAME, 33)

    expect(seen.find(({ id }) => id === 1)!.points[0]!.x).toBeLessThan(200)
  })

  it('holds a hand through a missed frame and then drops it', () => {
    const hands = registry()
    hands.update([hand(100, 300)], FRAME, 0)

    expect(hands.update([], FRAME, 100).hands).toHaveLength(1)
    expect(hands.update([], FRAME, 600).lost).toEqual([1])
  })

  it('steadies jitter without lagging behind real movement', () => {
    const hands = registry()
    hands.update([hand(100, 300)], FRAME, 0)

    expect(hands.update([hand(102, 300)], FRAME, 33).hands[0]!.points[0]!.x).toBeLessThan(101)
    expect(hands.update([hand(200, 300)], FRAME, 66).hands[0]!.points[0]!.x).toBe(200)
  })
})
