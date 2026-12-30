import { config } from '../app/config'
import { isCompactScreen } from '../app/device'
import type { Frame } from '../camera/frame'
import type { Point } from '../math/geometry'
import type { Delegate, TrackerRequest, TrackerResponse } from './messages'

interface Pending {
  resolve: (response: TrackerResponse) => void
  reject: (error: Error) => void
}

export class HandTracker {
  private pending: Pending | null = null
  delegate: Delegate = 'CPU'

  private constructor(private readonly worker: Worker) {
    worker.onmessage = ({ data }: MessageEvent<TrackerResponse>) => {
      if (data.type === 'error') this.pending?.reject(new Error(data.message))
      else this.pending?.resolve(data)
    }
    worker.onerror = () => this.pending?.reject(new Error('Hand tracking could not start in this browser.'))
  }

  static async create(): Promise<HandTracker> {
    const worker = new Worker(new URL('./tracker.worker.ts', import.meta.url), { type: 'module' })
    const tracker = new HandTracker(worker)
    const { wasmPath, modelUrl, maxHands, confidence } = config.tracking

    try {
      const response = await tracker.send({
        type: 'init',
        options: { wasmPath: new URL(wasmPath, location.href).href, modelUrl, maxHands, confidence },
      })
      if (response.type === 'ready') tracker.delegate = response.delegate
    } catch (error) {
      worker.terminate()
      throw error
    }
    return tracker
  }

  async detect(video: HTMLVideoElement, area: Frame, time: number): Promise<Point[][]> {
    const { x: left, y: top, width, height } = area
    const { inputSize, compactInputSize } = config.tracking
    const scale = Math.min(1, (isCompactScreen() ? compactInputSize : inputSize) / Math.max(width, height))
    const frame = await createImageBitmap(video, left, top, width, height, {
      resizeWidth: Math.round(width * scale),
      resizeHeight: Math.round(height * scale),
    })
    const response = await this.send({ type: 'frame', frame, time }, [frame])
    if (response.type !== 'hands') return []

    return response.hands.map((hand) => hand.map(({ x, y }) => ({ x: (1 - x) * width, y: y * height })))
  }

  private send(request: TrackerRequest, transfer: Transferable[] = []): Promise<TrackerResponse> {
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject }
      this.worker.postMessage(request, transfer)
    })
  }
}
