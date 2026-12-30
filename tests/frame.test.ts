import { describe, expect, it } from 'vitest'
import { cropFrame } from '../src/camera/frame'

const phone = { width: 390, height: 844 }

describe('camera frame', () => {
  it('cuts a vertical picture out of a sideways camera on a phone', () => {
    expect(cropFrame({ width: 1280, height: 720 }, phone)).toEqual({ width: 406, height: 720, x: 437, y: 0 })
  })

  it('keeps a vertical camera vertical', () => {
    expect(cropFrame({ width: 720, height: 1280 }, phone)).toEqual({ width: 720, height: 1280, x: 0, y: 0 })
  })

  it('keeps the whole picture on a matching desktop screen', () => {
    const video = { width: 1280, height: 720 }
    expect(cropFrame(video, { width: 1920, height: 1080 })).toEqual({ ...video, x: 0, y: 0 })
  })
})
