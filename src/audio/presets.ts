export interface TonePreset {
  label: string
  drive: number
  level: number
  cutoff: number
  presence: number
  echo: number
  reverb: number
}

export const TONES = {
  clean: { label: 'Clean', drive: 1.2, level: 0.8, cutoff: 6500, presence: 3, echo: 0.12, reverb: 0.3 },
  crunch: { label: 'Crunch', drive: 8, level: 0.45, cutoff: 5000, presence: 5, echo: 0.14, reverb: 0.2 },
  lead: { label: 'Lead', drive: 28, level: 0.32, cutoff: 4200, presence: 6, echo: 0.3, reverb: 0.25 },
} satisfies Record<string, TonePreset>

export type ToneId = keyof typeof TONES
