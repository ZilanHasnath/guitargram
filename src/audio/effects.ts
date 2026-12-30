export function distortionCurve(drive: number, samples = 2048): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(samples)
  const ceiling = Math.tanh(drive)
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1
    curve[i] = Math.tanh(drive * x) / ceiling
  }
  return curve
}

export function reverbImpulse(context: BaseAudioContext, seconds = 1.6): AudioBuffer {
  const length = Math.round(context.sampleRate * seconds)
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
  }
  return impulse
}

export function filter(
  context: BaseAudioContext,
  type: BiquadFilterType,
  frequency: number,
  gain = 0,
  q = 0.7,
): BiquadFilterNode {
  return new BiquadFilterNode(context, { type, frequency, gain, Q: q })
}
