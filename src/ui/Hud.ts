import { element } from './elements'

const MAX_LINES = 10

export class Hud {
  private readonly panel = element('hud')
  private readonly perf = element('hud-perf')
  private readonly stats = element('hud-stats')
  private readonly list = element('hud-log')
  private frames = 0
  private detections = 0
  private latency = 0
  private windowStart = 0

  show(): void {
    this.panel.hidden = false
  }

  toggle(): void {
    this.panel.hidden = !this.panel.hidden
  }

  log(event: string, action: string): void {
    const item = document.createElement('li')
    for (const text of [`> ${event}`, `→ ${action}`]) {
      const span = document.createElement('span')
      span.textContent = text
      item.append(span)
    }
    this.list.append(item)
    while (this.list.childElementCount > MAX_LINES) this.list.firstElementChild!.remove()
    this.list.scrollTop = this.list.scrollHeight
  }

  detected(latencyMs: number, hands: number, strings: number): void {
    this.detections++
    this.latency = latencyMs
    this.stats.textContent = `hands ${hands}   points ${hands * 21}   strings ${strings}`
  }

  frame(now: number): void {
    this.frames++
    const elapsed = now - this.windowStart
    if (elapsed < 500) return

    const rate = (count: number): number => Math.round((count * 1000) / elapsed)
    this.perf.textContent = `${rate(this.frames)} fps  track ${rate(this.detections)}  ${Math.round(this.latency)} ms`
    this.frames = 0
    this.detections = 0
    this.windowStart = now
  }
}
