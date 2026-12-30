import { describe, expect, it } from 'vitest'
import { createVoice, releaseVoice, renderVoice } from '../src/audio/karplusStrong'

const SAMPLE_RATE = 48000

function seeded(): () => number {
  let state = 1
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

function pitchOf(signal: Float32Array, expected: number): number {
  const centre = SAMPLE_RATE / expected
  const score = (lag: number): number => {
    let sum = 0
    for (let i = 0; i < 8192; i++) sum += signal[i]! * signal[i + lag]!
    return sum
  }
  let best = Math.floor(centre * 0.95)
  for (let lag = best; lag <= Math.ceil(centre * 1.05); lag++) if (score(lag) > score(best)) best = lag
  const [left, peak, right] = [score(best - 1), score(best), score(best + 1)]
  return SAMPLE_RATE / (best + (0.5 * (left - right)) / (left - 2 * peak + right))
}

describe('karplus strong voice', () => {
  it.each([82.41, 220, 659.26])('plays %s Hz in tune', (target) => {
    const output = new Float32Array(SAMPLE_RATE / 2)
    renderVoice(createVoice(target, 0.8, SAMPLE_RATE, seeded()), output)
    const cents = 1200 * Math.log2(pitchOf(output, target) / target)
    expect(Math.abs(cents)).toBeLessThan(10)
  })

  it('fades out instead of cutting off when released', () => {
    const voice = createVoice(110, 1, SAMPLE_RATE, seeded())
    releaseVoice(voice)
    const output = new Float32Array(1024)

    expect(renderVoice(voice, output)).toBe(false)
    expect(Math.abs(output[383]!)).toBeLessThan(0.01)
    expect(output.subarray(384).every((sample) => sample === 0)).toBe(true)
  })

  it('stays bounded and eventually ends', () => {
    const voice = createVoice(110, 1, SAMPLE_RATE, seeded())
    const output = new Float32Array(SAMPLE_RATE * 5)
    expect(renderVoice(voice, output)).toBe(false)
    expect(output.every((sample) => Number.isFinite(sample) && Math.abs(sample) < 2)).toBe(true)
  })
})
