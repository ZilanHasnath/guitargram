import { describe, expect, it } from 'vitest'
import { frequency, noteForLength, noteName, scaleNotes } from '../src/music/scale'

describe('scale', () => {
  it('maps longer strings to lower notes', () => {
    expect(noteForLength(0.85, 'chromatic', 0.1, 0.85)).toBe(40)
    expect(noteForLength(0.1, 'chromatic', 0.1, 0.85)).toBe(76)
  })

  it('keeps pentatonic notes in E minor', () => {
    expect(scaleNotes('pentatonic').slice(0, 5).map(noteName)).toEqual(['E2', 'G2', 'A2', 'B2', 'D3'])
  })

  it('uses concert pitch', () => {
    expect(frequency(69)).toBe(440)
  })
})
