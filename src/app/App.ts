import { AudioEngine } from '../audio/AudioEngine'
import { cameraErrorMessage, startCamera, stopCamera } from '../camera/camera'
import { cropFrame, type Frame } from '../camera/frame'
import { PinchDetector } from '../gestures/PinchDetector'
import { PluckDetector, type Pluck } from '../gestures/PluckDetector'
import type { Point } from '../math/geometry'
import { frequency, noteName } from '../music/scale'
import { Recorder } from '../recording/Recorder'
import { Particles } from '../render/Particles'
import { Renderer } from '../render/Renderer'
import { uiScale } from '../render/viewport'
import { StringManager, type StringEvent } from '../strings/StringManager'
import { HandRegistry } from '../tracking/HandRegistry'
import { HandTracker } from '../tracking/HandTracker'
import type { Hand } from '../tracking/types'
import { setupControls } from '../ui/Controls'
import { element } from '../ui/elements'
import { Hud } from '../ui/Hud'
import { RecordButton } from '../ui/RecordButton'
import { config } from './config'
import { isCompactScreen, keepScreenAwake, preferSpeakerPlayback } from './device'

export class App {
  private readonly video = element<HTMLVideoElement>('video')
  private readonly canvas = element<HTMLCanvasElement>('canvas')
  private readonly recorder = new Recorder()
  private readonly recordButton = new RecordButton()
  private readonly audio = new AudioEngine()
  private readonly hud = new Hud()
  private readonly particles = new Particles()
  private readonly renderer = new Renderer(this.canvas, this.particles, config.strings.ringMs)
  private readonly registry = new HandRegistry(config.tracking)
  private readonly pinches = new PinchDetector(config.pinch)
  private readonly plucks = new PluckDetector(config.pluck)
  private readonly strings = new StringManager({ ...config.strings, armDelayMs: config.pluck.armDelayMs })
  private tracker: HandTracker | null = null
  private hands: Hand[] = []
  private size: Frame = { x: 0, y: 0, width: 0, height: 0 }
  private videoTime = -1
  private lastFrame = 0
  private detecting = false

  mount(): void {
    const button = element<HTMLButtonElement>('start-button')
    button.addEventListener('click', () => void this.start(button))

    setupControls({
      onTone: (tone) => this.audio.setTone(tone),
      onScale: (scale) => this.strings.setScale(scale),
      onUndo: () => this.strings.undo(),
      onClear: () => this.strings.clear(),
      onToggleHud: () => this.hud.toggle(),
      onRecord: () => this.toggleRecording(),
    })
    this.recordButton.onClick(() => this.toggleRecording())
    this.recordButton.show(false)

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.recorder.stop()
      if (document.hidden || !this.tracker) return
      void this.audio.start()
      void keepScreenAwake()
    })
    window.addEventListener('pointerdown', () => {
      if (this.tracker) void this.audio.start()
    })
  }

  private async start(button: HTMLButtonElement): Promise<void> {
    const status = element('status')
    button.disabled = true
    status.textContent = 'Loading hand tracking…'

    try {
      preferSpeakerPlayback()
      await this.audio.start()
      await startCamera(this.video)
      this.tracker = await HandTracker.create()
    } catch (error) {
      stopCamera(this.video)
      status.textContent = cameraErrorMessage(error)
      button.disabled = false
      return
    }

    element('start').hidden = true
    element('controls').hidden = false
    this.hud.log('tracking engine', this.tracker.delegate)
    if (!isCompactScreen()) this.hud.show()
    void keepScreenAwake()
    requestAnimationFrame(this.loop)
  }

  private readonly loop = (now: number): void => {
    const seconds = Math.min(0.05, (now - this.lastFrame) / 1000)
    this.lastFrame = now

    this.syncSize()
    if (!this.detecting && this.video.currentTime !== this.videoTime && this.size.width > 0) {
      this.videoTime = this.video.currentTime
      void this.track()
    }

    this.renderer.draw(this.strings.strings, this.strings.pending, this.hands, now, seconds)
    if (this.recorder.active) this.recorder.compose(this.video, this.canvas)
    this.recordButton.show(this.recorder.active, this.recorder.elapsed(now))
    this.hud.frame(now)
    requestAnimationFrame(this.loop)
  }

  private toggleRecording(): void {
    if (this.recorder.active) {
      this.recorder.stop()
      this.hud.log('recording stopped', 'download video')
      return
    }

    const audio = this.audio.stream
    if (!audio || this.size.width === 0) return

    try {
      this.recorder.start(this.video, this.canvas, audio)
      this.hud.log('recording started', 'video and guitar')
    } catch (error) {
      window.alert(cameraErrorMessage(error))
    }
  }

  private syncSize(): void {
    const { videoWidth, videoHeight } = this.video
    if (videoWidth === 0) return

    const screen = { width: window.innerWidth, height: window.innerHeight }
    const next = cropFrame({ width: videoWidth, height: videoHeight }, screen)
    this.renderer.setUiScale(uiScale(next, screen))
    if (next.width === this.size.width && next.height === this.size.height) return

    const first = this.size.width === 0
    this.strings.resize(next.width, first ? 0 : (next.width - this.size.width) / 2, first ? 0 : (next.height - this.size.height) / 2)
    this.renderer.resize(next.width, next.height)
    this.size = next
  }

  private async track(): Promise<void> {
    this.detecting = true
    const capturedAt = performance.now()
    try {
      const detections = await this.tracker!.detect(this.video, this.size, capturedAt)
      this.apply(detections, capturedAt)
    } catch (error) {
      this.hud.log('tracking error', cameraErrorMessage(error))
    } finally {
      this.detecting = false
    }
  }

  private apply(detections: Point[][], now: number): void {
    const span = Math.max(this.size.width, this.size.height)
    const { hands, appeared, lost } = this.registry.update(detections, span, now)
    this.hands = hands
    appeared.forEach(() => this.hud.log('new hand, 21 points', 'follow it'))
    lost.forEach(() => this.hud.log('hand left the picture', 'let it go'))

    const event = this.strings.update(this.pinches.update(hands, now), now)
    if (event) this.report(event)

    this.plucks
      .update(hands, this.strings.strings, this.strings.busyHands, span, now)
      .forEach((pluck) => this.play(pluck))

    this.hud.detected(performance.now() - now, hands.length, this.strings.strings.length)
  }

  private play({ string, position, speed, velocity, point }: Pluck): void {
    string.pluckedAt = performance.now()
    string.pluckStrength = velocity
    string.pluckPosition = position
    this.audio.pluck({ stringId: string.id, frequency: frequency(string.midi), velocity })
    this.particles.burst(point, string.hue, velocity)
    this.hud.log(`flick ${Math.round(speed)} px/s`, `play ${noteName(string.midi)}`)
  }

  private report(event: StringEvent): void {
    switch (event.type) {
      case 'pulling':
        this.hud.log('both hands pinch', 'pull a string')
        break
      case 'created':
        event.string.pluckedAt = performance.now()
        event.string.pluckStrength = 0.5
        this.audio.pluck({ stringId: event.string.id, frequency: frequency(event.string.midi), velocity: 0.4 })
        this.hud.log(`let go, ${Math.round(event.length)} px`, `string is ${noteName(event.string.midi)}`)
        break
      case 'discarded':
        this.hud.log('string too short', 'drop it')
        break
    }
  }
}
