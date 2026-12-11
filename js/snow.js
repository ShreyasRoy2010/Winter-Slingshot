import { CONFIG } from "./constants.js";
import { random } from "./utils.js";

export class Snowfall {
  constructor() {
    this.width = 1;
    this.height = 1;
    this.time = 0;
    this.flakes = Array.from({ length: CONFIG.snow.count }, () => this.createFlake(true));
  }

  createFlake(randomY = false) {
    const size = random(CONFIG.snow.minSize, CONFIG.snow.maxSize);
    const sizeRatio = (size - CONFIG.snow.minSize) / (CONFIG.snow.maxSize - CONFIG.snow.minSize);
    return {
      baseX: random(0, this.width),
      x: 0,
      y: randomY ? random(-this.height, this.height) : -12,
      size,
      speed: random(CONFIG.snow.minSpeed, CONFIG.snow.maxSpeed) * (0.66 + sizeRatio * 0.68),
      alpha: random(0.34, 0.63) + sizeRatio * 0.28,
      phase: random(0, Math.PI * 2),
      amplitude: random(3, CONFIG.snow.waveAmplitude),
      rotation: random(0, Math.PI * 2),
      rotationSpeed: random(-0.24, 0.24),
    };
  }

  resize(width, height) {
    const nextWidth = Math.max(1, width);
    const nextHeight = Math.max(1, height);
    const firstLayout = this.width <= 1 || this.height <= 1;
    const widthRatio = firstLayout ? 1 : nextWidth / this.width;
    this.width = nextWidth;
    this.height = nextHeight;
    for (const flake of this.flakes) {
      flake.baseX = firstLayout ? random(0, this.width) : flake.baseX * widthRatio;
      flake.baseX = Math.min(this.width, Math.max(0, flake.baseX));
      if (firstLayout) flake.y = random(-this.height, this.height);
      else if (flake.y > this.height) flake.y = random(-this.height * 0.4, this.height);
    }
  }

  update(deltaTime) {
    this.time += deltaTime;
    const frequency = CONFIG.snow.waveFrequency;
    for (const flake of this.flakes) {
      flake.y += flake.speed * deltaTime;
      flake.rotation += flake.rotationSpeed * deltaTime;
      flake.x = flake.baseX + Math.sin(this.time * frequency + flake.phase) * flake.amplitude;
      if (flake.y > this.height + flake.size * 3) {
        const replacement = this.createFlake(false);
        Object.assign(flake, replacement, { y: random(-38, -8) });
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.lineCap = "round";
    for (const flake of this.flakes) {
      const r = flake.size;
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.rotation);
      ctx.globalAlpha = flake.alpha;
      ctx.strokeStyle = "#e9f7ff";
      ctx.lineWidth = Math.max(0.7, r * 0.18);
      ctx.shadowColor = "rgba(210,239,255,.42)";
      ctx.shadowBlur = r * 0.7;
      for (let arm = 0; arm < 6; arm += 1) {
        const angle = (arm * Math.PI) / 3;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x, y);
        ctx.stroke();
        const branchLength = r * 0.38;
        for (const side of [-1, 1]) {
          const branchAngle = angle + side * 0.82;
          ctx.beginPath();
          ctx.moveTo(x * 0.62, y * 0.62);
          ctx.lineTo(x * 0.62 - Math.cos(branchAngle) * branchLength, y * 0.62 - Math.sin(branchAngle) * branchLength);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
