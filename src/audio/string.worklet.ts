import { createVoice, releaseVoice, renderVoice, type Voice } from './karplusStrong'
import { PROCESSOR_NAME, type PluckMessage } from './messages'

class GuitarStringProcessor extends AudioWorkletProcessor {
  private readonly voices = new Map<number, Voice>()
  private readonly fading = new Set<Voice>()

  constructor() {
    super()
    this.port.onmessage = ({ data }: MessageEvent<PluckMessage>) => {
      const previous = this.voices.get(data.stringId)
      if (previous) {
        releaseVoice(previous)
        this.fading.add(previous)
      }
      this.voices.set(data.stringId, createVoice(data.frequency, data.velocity, sampleRate))
    }
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const channel = outputs[0]?.[0]
    if (!channel) return true

    for (const [id, voice] of this.voices) {
      if (!renderVoice(voice, channel)) this.voices.delete(id)
    }
    for (const voice of this.fading) {
      if (!renderVoice(voice, channel)) this.fading.delete(voice)
    }
    return true
  }
}

registerProcessor(PROCESSOR_NAME, GuitarStringProcessor)
