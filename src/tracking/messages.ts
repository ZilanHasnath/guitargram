import type { Point } from '../math/geometry'

export type Delegate = 'GPU' | 'CPU'

export interface TrackerOptions {
  wasmPath: string
  modelUrl: string
  maxHands: number
  confidence: number
}

export type TrackerRequest =
  | { type: 'init'; options: TrackerOptions }
  | { type: 'frame'; frame: ImageBitmap; time: number }

export type TrackerResponse =
  | { type: 'ready'; delegate: Delegate }
  | { type: 'hands'; hands: Point[][] }
  | { type: 'error'; message: string }
