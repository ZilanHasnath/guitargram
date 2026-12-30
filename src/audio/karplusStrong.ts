export interface Voice {
  buffer: Float32Array
  position: number
  delay: number
  feedback: number
  brightness: number
  last: number
  remaining: number
}

const SUSTAIN_SECONDS = 4
const FADE_SAMPLES = 384

export function createVoice(
  frequency: number,
  velocity: number,
  sampleRate: number,
  random: () => number = Math.random,
): Voice {
  const brightness = 0.55 + velocity * 0.35
  const delay = sampleRate / frequency - (1 - brightness)
  const size = Math.ceil(delay) + 2
  const buffer = new Float32Array(size)
  const pickOffset = Math.max(1, Math.round(delay * 0.18))
  const noise = Array.from({ length: size }, () => random() * 2 - 1)

  let smoothed = 0
  let mean = 0
  for (let i = 0; i < size; i++) {
    smoothed += (noise[i]! - smoothed) * brightness
    buffer[i] = (smoothed - noise[(i + size - pickOffset) % size]! * 0.5) * velocity
    mean += buffer[i]!
  }
  mean /= size
  for (let i = 0; i < size; i++) buffer[i]! -= mean

  return {
    buffer,
    position: 0,
    delay,
    feedback: 10 ** (-3 / (frequency * SUSTAIN_SECONDS)),
    brightness,
    last: 0,
    remaining: Math.round(sampleRate * SUSTAIN_SECONDS),
  }
}

export function releaseVoice(voice: Voice): void {
  voice.remaining = Math.min(voice.remaining, FADE_SAMPLES)
}

export function renderVoice(voice: Voice, output: Float32Array): boolean {
  const { buffer, delay, feedback, brightness } = voice
  const size = buffer.length
  const whole = Math.floor(delay)
  const fraction = delay - whole

  for (let i = 0; i < output.length && voice.remaining > 0; i++, voice.remaining--) {
    const near = (voice.position - whole + size) % size
    const far = (near - 1 + size) % size
    const delayed = buffer[near]! * (1 - fraction) + buffer[far]! * fraction
    const filtered = delayed * brightness + voice.last * (1 - brightness)
    voice.last = delayed
    buffer[voice.position] = filtered * feedback
    voice.position = (voice.position + 1) % size
    output[i]! += delayed * Math.min(1, voice.remaining / FADE_SAMPLES)
  }

  return voice.remaining > 0
}
