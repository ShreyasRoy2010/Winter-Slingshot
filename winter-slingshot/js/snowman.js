import { CONFIG } from "./constants.js";
import { random } from "./utils.js";

export class Snowman {
  constructor({ x, y = -55, speed, targetTreeId, size = 1 }) {
    this.x = x;
    this.y = y;
    this.previousY = y;
    this.speed = speed;
    this.targetTreeId = targetTreeId;
    this.size = size;
    this.hitRadius = CONFIG.snowman.hitRadius * size;
    this.destroyed = false;
    this.resolved = false;
    this.rotation = random(-0.045, 0.045);
    this.wobblePhase = random(0, Math.PI * 2);
  }

  update(deltaTime, time) {
    if (this.destroyed) return;
    this.previousY = this.y;
    this.y += this.speed * deltaTime;
    this.wobblePhase += deltaTime * 1.9;
    this.renderX = this.x + Math.sin(this.wobblePhase + time * 0.0002) * 1.5;
  }

  draw(ctx) {
    if (this.destroyed) return;
    const x = this.renderX ?? this.x;
    const y = this.y;
    const s = this.size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.rotation);

    // A soft shadow gives the snow figure a little depth.
    ctx.fillStyle = "rgba(15,39,85,.16)";
    ctx.beginPath();
    ctx.ellipse(3 * s, 30 * s, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    const snowGradient = (cy, radius) => {
      const gradient = ctx.createRadialGradient(-radius * 0.36, cy - radius * 0.42, radius * 0.08, 0, cy, radius * 1.15);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.72, "#f1f7f8");
      gradient.addColorStop(1, "#b7d0dc");
      return gradient;
    };

    // Body and head.
    ctx.fillStyle = snowGradient(15 * s, 22 * s);
    ctx.beginPath(); ctx.arc(0, 15 * s, 22 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(97,133,154,.48)"; ctx.lineWidth = 1.1 * s; ctx.stroke();
    ctx.fillStyle = snowGradient(-12 * s, 15 * s);
    ctx.beginPath(); ctx.arc(0, -12 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(97,133,154,.36)"; ctx.lineWidth = 0.9 * s; ctx.stroke();

    // Eyes and carrot nose.
    ctx.fillStyle = "#1b2732";
    ctx.beginPath(); ctx.arc(-5.2 * s, -15 * s, 1.75 * s, 0, Math.PI * 2); ctx.arc(5.2 * s, -15 * s, 1.75 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ed8a31";
    ctx.beginPath();
    ctx.moveTo(0, -11 * s); ctx.lineTo(13 * s, -8.5 * s); ctx.lineTo(0, -5.5 * s); ctx.closePath(); ctx.fill();

    // Coal buttons.
    ctx.fillStyle = "#28313b";
    for (const buttonY of [7, 17, 27]) {
      ctx.beginPath(); ctx.arc(-1 * s, buttonY * s, 2.15 * s, 0, Math.PI * 2); ctx.fill();
    }

    // Red scarf.
    ctx.fillStyle = "#c92e3c";
    ctx.beginPath(); ctx.moveTo(-13 * s, -2 * s); ctx.quadraticCurveTo(0, 4 * s, 13 * s, -2 * s); ctx.lineTo(12 * s, 4 * s); ctx.quadraticCurveTo(0, 10 * s, -12 * s, 4 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7 * s, 3 * s); ctx.lineTo(12 * s, 19 * s); ctx.lineTo(5 * s, 17 * s); ctx.lineTo(3 * s, 5 * s); ctx.closePath(); ctx.fill();

    // Stick arms.
    ctx.strokeStyle = "#684329"; ctx.lineWidth = 2.6 * s; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-18 * s, 6 * s); ctx.lineTo(-30 * s, -2 * s); ctx.lineTo(-35 * s, -8 * s);
    ctx.moveTo(-30 * s, -2 * s); ctx.lineTo(-37 * s, 1 * s);
    ctx.moveTo(18 * s, 6 * s); ctx.lineTo(30 * s, -2 * s); ctx.lineTo(35 * s, -9 * s);
    ctx.moveTo(30 * s, -2 * s); ctx.lineTo(38 * s, 1 * s);
    ctx.stroke();

    // Top hat.
    ctx.fillStyle = "#20232b";
    ctx.beginPath(); ctx.ellipse(0, -28 * s, 13 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-8.2 * s, -47 * s, 16.4 * s, 19 * s);
    ctx.fillStyle = "#a92732"; ctx.fillRect(-8.2 * s, -33 * s, 16.4 * s, 4.2 * s);
    ctx.strokeStyle = "rgba(255,255,255,.24)"; ctx.lineWidth = 1 * s; ctx.strokeRect(-8.2 * s, -47 * s, 16.4 * s, 19 * s);

    // Tiny glints.
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.beginPath(); ctx.arc(-9 * s, 8 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function createSnowman({ x, targetTreeId, score = 0 }) {
  const difficulty = Math.min(CONFIG.snowman.speedPerPoint * score, 48);
  const baseSpeed = random(CONFIG.snowman.baseSpeedMin, CONFIG.snowman.baseSpeedMax);
  return new Snowman({
    x,
    targetTreeId,
    speed: Math.min(CONFIG.snowman.maxSpeed, baseSpeed + difficulty),
    size: random(0.92, 1.08),
  });
}
