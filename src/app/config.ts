export const config = {
  camera: { width: 1280, height: 720, frameRate: 30 },
  tracking: {
    wasmPath: '/wasm',
    modelUrl:
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    maxHands: 2,
    inputSize: 640,
    compactInputSize: 480,
    confidence: 0.5,
    steadiness: 0.35,
    responsiveness: 0.04,
    matchRadius: 0.35,
    lostAfterMs: 260,
  },
  pinch: { closeBelow: 0.25, openAbove: 0.55, holdMs: 100, releaseMs: 140 },
  pluck: {
    touchRadius: 0.012,
    releaseFactor: 1.8,
    minSpeed: 0.03,
    maxSpeed: 1.8,
    glitchSpeed: 10,
    cooldownMs: 180,
    edgeMargin: 0.02,
    armDelayMs: 350,
  },
  strings: {
    maxCount: 6,
    minLength: 0.18,
    maxLength: 0.85,
    startDistance: 0.3,
    ringMs: 1800,
  },
} as const
