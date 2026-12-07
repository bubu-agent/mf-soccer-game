// Particles for LANTERN LEAGUE: goal confetti, kick dust and the little
// grass flecks a hard tackle throws up. Pure canvas, no assets.
import { makeRng } from './random.js';

export class Particles {
  constructor() {
    this.list = [];
    this.rng = makeRng(99);
  }

  burst(x, y, count, colors, speed = 260, life = 1.4, gravity = 320, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = speed * (0.4 + this.rng() * 0.8);
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - speed * 0.35,
        life: life * (0.6 + this.rng() * 0.7),
        age: 0,
        color: colors[Math.floor(this.rng() * colors.length)],
        size: size * (0.6 + this.rng() * 0.8),
        gravity,
        spin: (this.rng() - 0.5) * 12,
        rot: this.rng() * Math.PI,
      });
    }
  }

  confetti(x, y) {
    this.burst(x, y, 90, ['#f59e0b', '#14b8a6', '#f8fafc', '#facc15', '#fb7185'], 320, 2.2, 260, 5);
  }

  dust(x, y) {
    this.burst(x, y, 6, ['#bbf7d0', '#86efac', '#ffffff'], 90, 0.5, 60, 2.5);
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
  }
}
