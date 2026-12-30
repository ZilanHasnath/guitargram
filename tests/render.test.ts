import { describe, expect, it } from 'vitest'
import { vibration } from '../src/render/drawString'

describe('string vibration', () => {
  it('rests at zero before the first pluck', () => {
    expect(vibration({ pluckedAt: -Infinity, pluckStrength: 0 }, 1000, 1800)).toEqual({ energy: 0, swing: 0 })
  })
})
