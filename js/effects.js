import { CONFIG } from "./constants.js";
import { random } from "./utils.js";

export class EffectsSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
  }

  burst(x, y, count = 22, tint = "snow") {
    const available = Math.max(0, CONFIG.EFFECT_MAX_PARTICLES - this.particles.length);
    const total = Math.min(count, available);
    for (let index = 0; index < total; index += 1) {
      const angle = random(0, Math.PI * 2);
      const speed = random(55, 230);
      const size = random(2.2, 6.5);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - random(15, 80),
        size,
        life: random(0.45, 0.95),
        maxLife: 0,
        rotation: random(0, Math.PI),
        spin: random(-5, 5),
        tint
      });
      this.particles[this.particles.length - 1].maxLife = this.particles[this.particles.length - 1].life;
    }
    this.rings.push({ x, y, radius: 5, life: 0.28, maxLife: 0.28 });
  }

  update(deltaTime) {
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      particle.vy += 350 * deltaTime;
      particle.vx *= Math.max(0, 1 - deltaTime * 0.8);
      particle.rotation += particle.spin * deltaTime;
      particle.life -= deltaTime;
      if (particle.life <= 0) this.particles.splice(index, 1);
    }
    for (let index = this.rings.length - 1; index >= 0; index -= 1) {
      const ring = this.rings[index];
      ring.radius += 115 * deltaTime;
      ring.life -= deltaTime;
      if (ring.life <= 0) this.rings.splice(index, 1);
    }
  }

  draw(ctx) {
    ctx.save();
    for (const ring of this.rings) {
      ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife) * 0.5;
      ctx.strokeStyle = "#effbff";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); ctx.stroke();
    }
    for (const particle of this.particles) {
      const alpha = Math.max(0, particle.life / particle.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.tint === "warm" ? "#ffe0bd" : (particle.tint === "cool" ? "#c7f1ff" : "#f5fcff");
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.beginPath();
      ctx.ellipse(0, 0, particle.size, particle.size * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
