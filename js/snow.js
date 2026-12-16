import { CONFIG } from "./constants.js";
import { random, randomInt } from "./utils.js";

export class SnowSystem {
  constructor(width, height, count = CONFIG.HOME_SNOW_COUNT) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.flakes = Array.from({ length: count }, () => this.createFlake(true));
  }

  createFlake(randomY = false) {
    const size = random(1.5, 7.2);
    const isLarge = size > 4.5;
    return {
      baseX: random(0, this.width),
      y: randomY ? random(0, this.height) : random(-30, -5),
      size,
      speed: isLarge ? random(34, 66) : random(15, 39),
      alpha: isLarge ? random(0.55, 0.88) : random(0.18, 0.54),
      phase: random(0, Math.PI * 2),
      drift: random(8, 25)
    };
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    for (const flake of this.flakes) flake.baseX = Math.max(0, Math.min(width, flake.baseX));
  }

  update(deltaTime) {
    this.time += deltaTime;
    for (let index = 0; index < this.flakes.length; index += 1) {
      const flake = this.flakes[index];
      flake.y += flake.speed * deltaTime;
      if (flake.y > this.height + 12) this.flakes[index] = this.createFlake(false);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = "#f4fbff";
    for (const flake of this.flakes) {
      const x = flake.baseX + Math.sin(this.time * 0.82 + flake.phase) * flake.drift;
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(x, flake.y, flake.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
