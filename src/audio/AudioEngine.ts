import { distortionCurve, filter, reverbImpulse } from './effects'
import { PROCESSOR_NAME, type PluckMessage } from './messages'
import { TONES, type ToneId } from './presets'
import workletUrl from './string.worklet.ts?worker&url'

interface Rig {
  voices: AudioWorkletNode
  shaper: WaveShaperNode
  presence: BiquadFilterNode
  cabinet: BiquadFilterNode[]
  level: GainNode
  echo: GainNode
  reverb: GainNode
  tap: MediaStreamAudioDestinationNode
}

export class AudioEngine {
  private context: AudioContext | null = null
  private rig: Rig | null = null
  private tone: ToneId = 'crunch'

  async start(): Promise<void> {
    if (this.context) {
      await this.context.resume()
      return
    }

    const context = new AudioContext({ latencyHint: 'interactive' })
    const resumed = context.resume()
    await context.audioWorklet.addModule(workletUrl)
    await resumed
    this.context = context
    this.rig = this.buildRig(context)
    this.setTone(this.tone)
  }

  setTone(id: ToneId): void {
    this.tone = id
    if (!this.rig) return

    const preset = TONES[id]
    this.rig.shaper.curve = distortionCurve(preset.drive)
    this.rig.presence.gain.value = preset.presence
    this.rig.cabinet.forEach((stage) => (stage.frequency.value = preset.cutoff))
    this.rig.level.gain.value = preset.level
    this.rig.echo.gain.value = preset.echo
    this.rig.reverb.gain.value = preset.reverb
  }

  get stream(): MediaStream | null {
    return this.rig?.tap.stream ?? null
  }

  pluck(message: PluckMessage): void {
    this.rig?.voices.port.postMessage(message)
  }

  private buildRig(context: AudioContext): Rig {
    const voices = new AudioWorkletNode(context, PROCESSOR_NAME, {
      numberOfInputs: 0,
      outputChannelCount: [1],
    })
    const tighten = filter(context, 'highpass', 90)
    const shaper = new WaveShaperNode(context, { oversample: '4x' })
    const body = filter(context, 'peaking', 450, -3, 1)
    const presence = filter(context, 'peaking', 2200, 4, 1)
    const cabinet = [filter(context, 'lowpass', 5000), filter(context, 'lowpass', 5000)]
    const level = new GainNode(context)
    const master = new DynamicsCompressorNode(context, { threshold: -10, ratio: 8, release: 0.2 })

    const chain: AudioNode[] = [voices, tighten, shaper, body, presence, ...cabinet, level, master]
    chain.reduce((previous, next) => previous.connect(next))
    const output = new GainNode(context, { gain: 0.6 })
    const tap = new MediaStreamAudioDestinationNode(context)
    master.connect(output)
    output.connect(context.destination)
    output.connect(tap)

    const delay = new DelayNode(context, { delayTime: 0.32 })
    const repeat = new GainNode(context, { gain: 0.35 })
    const echo = new GainNode(context)
    level.connect(delay).connect(echo).connect(master)
    delay.connect(repeat).connect(delay)

    const convolver = new ConvolverNode(context, { buffer: reverbImpulse(context) })
    const reverb = new GainNode(context)
    level.connect(convolver).connect(reverb).connect(master)

    return { voices, shaper, presence, cabinet, level, echo, reverb, tap }
  }
}
