import { CONFIG } from "./constants.js";
import { clamp, random } from "./utils.js";

export class EffectsSystem {
  constructor() {
    this.particles = [];
  }

  burst(x, y, count = CONFIG.effects.fragmentCount) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= CONFIG.effects.maxParticles) this.particles.shift();
      const angle = random(0, Math.PI * 2);
      const speed = random(45, 205);
      const radius = random(3.2, 8.8);
      this.particles.push({
        x: x + random(-5, 5),
        y: y + random(-6, 6),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - random(18, 65),
        radius,
        heightRatio: random(0.72, 1.08),
        alpha: 1,
        life: random(0.72, 1.28),
        maxLife: 1.28,
        rotation: random(0, Math.PI * 2),
        spin: random(-4, 4),
        wobble: random(0, Math.PI * 2),
      });
    }
  }

  update(deltaTime) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= deltaTime;
      particle.vy += 370 * deltaTime;
      particle.vx *= Math.exp(-0.25 * deltaTime);
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      particle.rotation += particle.spin * deltaTime;
      particle.alpha = clamp(particle.life / particle.maxLife, 0, 1);
      if (particle.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw(ctx) {
    for (const particle of this.particles) {
      ctx.save();
      ctx.globalAlpha = particle.alpha;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      const gradient = ctx.createRadialGradient(-particle.radius * .3, -particle.radius * .4, 1, 0, 0, particle.radius * 1.25);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(1, "#b8d7e9");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(0, 0, particle.radius, particle.radius * particle.heightRatio, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
