import { clamp } from '../math/geometry'

const NOTE_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
const LOWEST_MIDI = 40
const HIGHEST_MIDI = 76

export const SCALES = {
  chromatic: { label: 'Chromatic', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  pentatonic: { label: 'E minor pentatonic', steps: [0, 3, 5, 7, 10] },
  blues: { label: 'E blues', steps: [0, 3, 5, 6, 7, 10] },
  minor: { label: 'E minor', steps: [0, 2, 3, 5, 7, 8, 10] },
} as const

export type ScaleId = keyof typeof SCALES

export function scaleNotes(id: ScaleId): number[] {
  const steps: readonly number[] = SCALES[id].steps
  const notes: number[] = []
  for (let midi = LOWEST_MIDI; midi <= HIGHEST_MIDI; midi++) {
    if (steps.includes((midi - LOWEST_MIDI) % 12)) notes.push(midi)
  }
  return notes
}

export function noteForLength(ratio: number, id: ScaleId, min: number, max: number): number {
  const notes = scaleNotes(id)
  const shortness = 1 - clamp((ratio - min) / (max - min), 0, 1)
  return notes[Math.round(shortness * (notes.length - 1))]!
}

export const noteName = (midi: number): string => `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`

export const frequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)
