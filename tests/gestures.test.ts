import { describe, expect, it } from 'vitest'
import { config } from '../src/app/config'
import { PinchDetector } from '../src/gestures/PinchDetector'
import { PluckDetector } from '../src/gestures/PluckDetector'
import type { Point } from '../src/math/geometry'
import { StringManager } from '../src/strings/StringManager'
import type { Hand } from '../src/tracking/types'

function hand(id: number, tip: Point, pinching: boolean): Hand {
  const points = Array.from({ length: 21 }, () => ({ x: tip.x, y: tip.y + 100 }))
  points[9] = { x: tip.x, y: tip.y + 50 }
  points[4] = { ...tip }
  points[8] = pinching ? { ...tip } : { x: tip.x + 60, y: tip.y }
  return { id, points }
}

function pullString() {
  const pinches = new PinchDetector(config.pinch)
  const manager = new StringManager({ ...config.strings, armDelayMs: 0 })
  manager.resize(1280)
  const left = { x: 300, y: 300 }
  const right = { x: 900, y: 300 }
  const frame = (pinching: boolean, time: number, a = left, b = right) =>
    manager.update(pinches.update([hand(1, a, pinching), hand(2, b, pinching)], time), time)
  const near = { x: 560, y: 300 }
  const far = { x: 640, y: 300 }
  frame(true, 0, near, far)
  frame(true, 200, near, far)
  frame(true, 230)
  frame(false, 250)
  frame(false, 400)
  return manager
}

describe('gestures', () => {
  it('leaves a string behind when the pinch opens', () => {
    const manager = pullString()
    expect(manager.strings).toHaveLength(1)
    expect(manager.pending).toBeNull()
  })

  it('only starts a string when the hands are close together', () => {
    const manager = new StringManager({ ...config.strings, armDelayMs: 0 })
    manager.resize(1280)
    const pinch = (handId: number, x: number) => ({ handId, gap: 0, point: { x, y: 300 } })
    expect(manager.update([pinch(1, 200), pinch(2, 1000)], 0)).toBeNull()
    expect(manager.update([pinch(1, 560), pinch(2, 700)], 10)).toEqual({ type: 'pulling' })
  })

  it('ignores a momentary pinch', () => {
    const pinches = new PinchDetector(config.pinch)
    const hands = [hand(1, { x: 300, y: 300 }, true)]
    expect(pinches.update(hands, 0)).toHaveLength(0)
    expect(pinches.update(hands, 60)).toHaveLength(0)
    expect(pinches.update(hands, 160)).toHaveLength(1)
  })

  it('plays when a fingertip crosses quickly', () => {
    const manager = pullString()
    const detector = new PluckDetector(config.pluck)
    const move = (y: number, time: number) =>
      detector.update([hand(3, { x: 600, y }, false)], manager.strings, new Set(), 1280, time)

    move(260, 500)
    expect(move(340, 533)).toHaveLength(1)
  })

  it('ignores a finger that is barely moving', () => {
    const manager = pullString()
    const detector = new PluckDetector(config.pluck)
    const move = (y: number, time: number) =>
      detector.update([hand(3, { x: 600, y }, false)], manager.strings, new Set(), 1280, time)

    move(299, 500)
    expect(move(299.4, 533)).toHaveLength(0)
  })
})
