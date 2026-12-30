import { FilesetResolver, HandLandmarker, type HandLandmarkerOptions } from '@mediapipe/tasks-vision'
import type { Delegate, TrackerOptions, TrackerRequest, TrackerResponse } from './messages'

let landmarker: HandLandmarker | null = null
let activeDelegate: Delegate = 'GPU'

const reply = (response: TrackerResponse): void => self.postMessage(response)

async function createLandmarker({ wasmPath, modelUrl, maxHands, confidence }: TrackerOptions): Promise<HandLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks(wasmPath, true)
  const options = (delegate: Delegate): HandLandmarkerOptions => ({
    baseOptions: { modelAssetPath: modelUrl, delegate },
    runningMode: 'VIDEO',
    numHands: maxHands,
    minHandDetectionConfidence: confidence,
    minHandPresenceConfidence: confidence,
    minTrackingConfidence: confidence,
  })

  try {
    return await HandLandmarker.createFromOptions(fileset, options('GPU'))
  } catch {
    activeDelegate = 'CPU'
    return await HandLandmarker.createFromOptions(fileset, options('CPU'))
  }
}

self.onmessage = async ({ data }: MessageEvent<TrackerRequest>) => {
  try {
    if (data.type === 'init') {
      landmarker = await createLandmarker(data.options)
      reply({ type: 'ready', delegate: activeDelegate })
      return
    }

    const result = landmarker!.detectForVideo(data.frame, data.time)
    reply({ type: 'hands', hands: result.landmarks.map((hand) => hand.map(({ x, y }) => ({ x, y }))) })
  } catch (error) {
    reply({ type: 'error', message: error instanceof Error ? error.message : String(error) })
  } finally {
    if (data.type === 'frame') data.frame.close()
  }
}
