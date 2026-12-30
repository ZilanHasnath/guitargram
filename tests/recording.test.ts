import { describe, expect, it } from 'vitest'
import { clock, fileName, pickMimeType } from '../src/recording/formats'

describe('recording formats', () => {
  it('prefers mp4 when the browser supports it', () => {
    expect(pickMimeType(() => true)).toContain('video/mp4')
  })

  it('falls back to webm', () => {
    expect(pickMimeType((type) => type.startsWith('video/webm'))).toContain('video/webm')
  })

  it('names the file after the time and format', () => {
    expect(fileName(new Date(2026, 11, 30, 14, 5, 9), 'video/mp4')).toBe('guitargram-2026-12-30-14-05-09.mp4')
  })

  it('formats the timer', () => {
    expect(clock(65_400)).toBe('1:05')
  })
})
