import type { Point } from '../math/geometry'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  hue: number
}

const MAX_PARTICLES = 400
const GRAVITY = 320

export class Particles {
  private items: Particle[] = []

  burst(origin: Point, hue: number, strength: number): void {
    const count = Math.round(12 + strength * 30)
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const force = (40 + Math.random() * 200) * strength
      this.items.push({
        ...origin,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        life: 0.4 + Math.random() * 0.6,
        hue,
      })
    }
    this.items = this.items.slice(-MAX_PARTICLES)
  }

  draw(context: CanvasRenderingContext2D, seconds: number): void {
    this.items = this.items.filter((particle) => (particle.life -= seconds) > 0)
    for (const particle of this.items) {
      particle.vy += GRAVITY * seconds
      particle.x += particle.vx * seconds
      particle.y += particle.vy * seconds
      context.fillStyle = `hsla(${particle.hue}, 100%, 82%, ${Math.min(1, particle.life * 2)})`
      context.fillRect(particle.x, particle.y, 3, 3)
    }
  }
}
