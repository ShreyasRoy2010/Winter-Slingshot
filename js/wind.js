import { CONFIG } from "./constants.js";
import { random } from "./utils.js";

export class WindGust {
  constructor() {
    this.particles = [];
    this.previous = null;
    this.speed = 0;
    this.intensity = 0;
    this.idleSeconds = 99;
    this.active = false;
  }

  onPointerMove(point) {
    if (this.previous) {
      const dx = point.x - this.previous.x;
      const dy = point.y - this.previous.y;
      const movement = Math.hypot(dx, dy);
      this.speed = Math.min(1, movement / 40);
      if (movement > 1.5) {
        const direction = Math.atan2(dy, dx);
        const amount = Math.max(1, Math.round(1 + this.speed * 5));
        for (let index = 0; index < amount; index += 1) {
          if (this.particles.length >= CONFIG.WIND_MAX_PARTICLES) break;
          const angle = direction + random(-0.48, 0.48);
          const velocity = random(18, 65) * (0.45 + this.speed);
          this.particles.push({
            x: point.x + random(-4, 4),
            y: point.y + random(-4, 4),
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity,
            life: random(0.35, 0.8),
            maxLife: 0,
            size: random(7, 19) * (0.55 + this.speed),
            bend: random(-10, 10)
          });
          this.particles[this.particles.length - 1].maxLife = this.particles[this.particles.length - 1].life;
        }
      }
    }
    this.previous = { x: point.x, y: point.y };
    this.idleSeconds = 0;
  }

  update(deltaTime) {
    this.idleSeconds += deltaTime;
    this.intensity += ((this.idleSeconds < 0.16 ? this.speed : 0) - this.intensity) * Math.min(1, deltaTime * 5);
    this.active = this.idleSeconds < 0.22 && this.speed > 0.025;
    this.speed *= Math.max(0, 1 - deltaTime * 2.8);

    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime + Math.sin(particle.life * 10) * particle.bend * deltaTime;
      particle.vx *= Math.max(0, 1 - deltaTime * 1.9);
      particle.life -= deltaTime;
      if (particle.life <= 0) this.particles.splice(index, 1);
    }
    return this.active;
  }

  draw(ctx) {
    if (!this.particles.length) return;
    ctx.save();
    ctx.lineCap = "round";
    for (const particle of this.particles) {
      const alpha = Math.max(0, particle.life / particle.maxLife) * 0.22;
      ctx.strokeStyle = `rgba(222, 246, 255, ${alpha})`;
      ctx.lineWidth = Math.max(1, particle.size * 0.28);
      ctx.beginPath();
      ctx.moveTo(particle.x, particle.y);
      ctx.quadraticCurveTo(
        particle.x - particle.vx * 0.08,
        particle.y - particle.vy * 0.08 + particle.bend,
        particle.x - particle.vx * 0.19,
        particle.y - particle.vy * 0.19
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  resetPointer() {
    this.previous = null;
    this.idleSeconds = 99;
    this.active = false;
  }
}
