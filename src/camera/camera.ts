import { config } from '../app/config'

export async function startCamera(video: HTMLVideoElement): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser cannot open the camera. Use HTTPS and a current browser.')
  }

  const { width, height, frameRate } = config.camera

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: 'user',
      width: { ideal: width },
      height: { ideal: height },
      frameRate: { ideal: frameRate },
    },
  })

  video.srcObject = stream
  await video.play()
  await preferVertical(stream, video)
}

async function preferVertical(stream: MediaStream, video: HTMLVideoElement): Promise<void> {
  const portraitScreen = window.matchMedia('(orientation: portrait) and (pointer: coarse)').matches
  if (!portraitScreen || video.videoWidth <= video.videoHeight) return

  const { width, height } = config.camera
  try {
    await stream.getVideoTracks()[0]?.applyConstraints({ width: { ideal: height }, height: { ideal: width } })
  } catch {
    return
  }
}

export function stopCamera(video: HTMLVideoElement): void {
  const stream = video.srcObject
  if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop())
  video.srcObject = null
}

export function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') return 'Camera access was blocked. Allow it in the address bar and retry.'
    if (error.name === 'NotFoundError') return 'No camera was found on this device.'
    if (error.name === 'NotReadableError') return 'The camera is in use by another app.'
  }
  return error instanceof Error ? error.message : 'Something went wrong while starting.'
}
