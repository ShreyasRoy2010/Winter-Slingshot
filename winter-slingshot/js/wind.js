import { CONFIG } from "./constants.js";
import { clamp, random } from "./utils.js";

export class WindGust {
  constructor() {
    this.particles = [];
    this.trails = [];
    this.lastPoint = null;
    this.lastMoveAt = -Infinity;
    this.active = false;
    this.intensity = 0;
    this.width = 1;
    this.height = 1;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  pointerMove(x, y, timestamp = performance.now()) {
    if (this.lastPoint) {
      const dx = x - this.lastPoint.x;
      const dy = y - this.lastPoint.y;
      const speed = Math.hypot(dx, dy) / Math.max(8, timestamp - this.lastMoveAt);
      const intensity = clamp(speed / 1.35, 0.12, CONFIG.wind.maxIntensity);
      this.intensity = Math.max(this.intensity, intensity);
      const direction = Math.atan2(dy, dx);
      const count = Math.round(2 + intensity * 6);
      for (let i = 0; i < count; i += 1) {
        if (this.particles.length >= CONFIG.wind.maxParticles) this.particles.shift();
        const spread = random(-0.72, 0.72);
        const angle = direction + Math.PI + spread;
        const speedOut = random(24, 90) * (0.55 + intensity);
        this.particles.push({
          x: x + random(-7, 7),
          y: y + random(-7, 7),
          vx: Math.cos(angle) * speedOut + dx * -0.13,
          vy: Math.sin(angle) * speedOut + dy * -0.13,
          radius: random(1.1, 3.7) * (0.65 + intensity),
          life: random(0.38, 0.82),
          maxLife: 0.82,
          alpha: random(0.22, 0.48),
          wobble: random(0, Math.PI * 2),
        });
      }
      this.trails.push({ x, y, life: 0.34, maxLife: 0.34, direction, intensity });
      if (this.trails.length > 24) this.trails.shift();
    }
    this.lastPoint = { x, y };
    this.lastMoveAt = timestamp;
  }

  update(deltaTime, timestamp = performance.now()) {
    this.active = timestamp - this.lastMoveAt < CONFIG.wind.idleSeconds;
    if (!this.active) this.lastPoint = null;
    this.intensity += ((this.active ? this.intensity : 0) - this.intensity) * Math.min(1, deltaTime * 2.4);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime + Math.sin(particle.wobble + timestamp * 0.002) * 5 * deltaTime;
      particle.vx *= Math.exp(-1.35 * deltaTime);
      particle.vy *= Math.exp(-1.35 * deltaTime);
      if (particle.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.trails.length - 1; i >= 0; i -= 1) {
      this.trails[i].life -= deltaTime;
      if (this.trails[i].life <= 0) this.trails.splice(i, 1);
    }
    return this.active;
  }

  draw(ctx) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const trail of this.trails) {
      const alpha = (trail.life / trail.maxLife) * (0.12 + trail.intensity * 0.17);
      const length = 34 + trail.intensity * 70;
      ctx.save();
      ctx.translate(trail.x, trail.y);
      ctx.rotate(trail.direction);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#dff5ff";
      ctx.lineWidth = 2 + trail.intensity * 3;
      ctx.shadowColor = "rgba(205,240,255,.65)";
      ctx.shadowBlur = 13;
      for (let strand = 0; strand < 3; strand += 1) {
        const offset = (strand - 1) * 7;
        ctx.beginPath();
        ctx.moveTo(-length * 0.8, offset + 4);
        ctx.bezierCurveTo(-length * 0.42, offset - 13, -length * 0.28, offset + 16, 0, offset);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const particle of this.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1) * particle.alpha;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#e8f8ff";
      ctx.shadowColor = "rgba(220,247,255,.75)";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.ellipse(particle.x, particle.y, particle.radius * 2.3, particle.radius * 0.8, Math.atan2(particle.vy, particle.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
