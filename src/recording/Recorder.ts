import { fileName, pickMimeType } from './formats'

const FRAME_RATE = 30
const VIDEO_BITS_PER_SECOND = 6_000_000

interface Session {
  media: MediaRecorder
  stream: MediaStream
  startedAt: number
}

export class Recorder {
  private readonly canvas = document.createElement('canvas')
  private session: Session | null = null

  get active(): boolean {
    return this.session !== null
  }

  elapsed(now: number): number {
    return this.session ? now - this.session.startedAt : 0
  }

  start(video: HTMLVideoElement, overlay: HTMLCanvasElement, audio: MediaStream): void {
    if (this.session) return
    if (typeof MediaRecorder === 'undefined' || !this.canvas.captureStream) {
      throw new Error('This browser cannot record video.')
    }

    this.canvas.width = overlay.width
    this.canvas.height = overlay.height
    this.compose(video, overlay)

    const stream = new MediaStream([
      ...this.canvas.captureStream(FRAME_RATE).getVideoTracks(),
      ...audio.getAudioTracks().map((track) => track.clone()),
    ])
    const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type))
    const media = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: VIDEO_BITS_PER_SECOND })
    const chunks: Blob[] = []

    media.ondataavailable = ({ data }) => {
      if (data.size > 0) chunks.push(data)
    }
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      this.download(new Blob(chunks, { type: media.mimeType }))
    }
    media.start(1000)
    this.session = { media, stream, startedAt: performance.now() }
  }

  stop(): void {
    if (!this.session) return
    const { media } = this.session
    this.session = null
    if (media.state !== 'inactive') media.stop()
  }

  compose(video: HTMLVideoElement, overlay: HTMLCanvasElement): void {
    const context = this.canvas.getContext('2d')!
    const { width, height } = this.canvas
    const scale = Math.min(width / overlay.width, height / overlay.height)
    const drawnWidth = overlay.width * scale
    const drawnHeight = overlay.height * scale
    const x = (width - drawnWidth) / 2
    const y = (height - drawnHeight) / 2
    const sourceX = (video.videoWidth - overlay.width) / 2
    const sourceY = (video.videoHeight - overlay.height) / 2

    context.fillStyle = '#000'
    context.fillRect(0, 0, width, height)
    context.save()
    context.translate(width, 0)
    context.scale(-1, 1)
    context.drawImage(video, sourceX, sourceY, overlay.width, overlay.height, x, y, drawnWidth, drawnHeight)
    context.restore()
    context.drawImage(overlay, x, y, drawnWidth, drawnHeight)
  }

  private download(blob: Blob): void {
    if (blob.size === 0) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName(new Date(), blob.type)
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
}
