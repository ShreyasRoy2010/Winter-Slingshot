import { CONFIG } from "./constants.js";
import { random } from "./utils.js";

let snowmanSequence = 0;

export class Snowman {
  constructor({ owner, x, y, speed, lane }) {
    this.id = `snowman-${++snowmanSequence}`;
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.lane = lane;
    this.offsetX = x - lane.centerX;
    this.radius = CONFIG.SNOWMAN_RADIUS;
    this.phase = random(0, Math.PI * 2);
    this.wobble = random(2.5, 5.5);
    this.destroyed = false;
    this.collisionProcessed = false;
  }

  update(deltaTime, elapsed) {
    if (this.destroyed) return;
    this.y += this.speed * deltaTime;
    this.x = this.lane.centerX + this.offsetX + Math.sin(elapsed * 1.15 + this.phase) * this.wobble;
  }

  draw(ctx) {
    if (this.destroyed) return;
    const x = this.x;
    const y = this.y;
    const scale = this.radius / 25;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Soft shadow and stick arms.
    ctx.fillStyle = "rgba(22, 55, 77, 0.14)";
    ctx.beginPath();
    ctx.ellipse(0, 24, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#6a4a36";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-17, 1); ctx.lineTo(-29, -7); ctx.lineTo(-33, -13);
    ctx.moveTo(17, 1); ctx.lineTo(29, -7); ctx.lineTo(33, -13);
    ctx.stroke();

    const snowGradient = ctx.createLinearGradient(-20, -22, 20, 28);
    snowGradient.addColorStop(0, "#ffffff");
    snowGradient.addColorStop(0.72, "#edf9ff");
    snowGradient.addColorStop(1, "#bddde9");
    ctx.fillStyle = snowGradient;
    ctx.beginPath(); ctx.arc(0, 12, 17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -7, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -24, 10.5, 0, Math.PI * 2); ctx.fill();

    // Scarf.
    ctx.fillStyle = this.owner === "player" ? "#4ba7c7" : "#d47a55";
    ctx.beginPath();
    ctx.roundRect(-12, -13, 24, 5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -11); ctx.lineTo(10, 1); ctx.lineTo(5, 3); ctx.lineTo(1, -10);
    ctx.closePath(); ctx.fill();

    // Eyes and carrot nose.
    ctx.fillStyle = "#203646";
    ctx.beginPath(); ctx.arc(-3.8, -26, 1.35, 0, Math.PI * 2); ctx.arc(3.8, -26, 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ee9953";
    ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(10, -21); ctx.lineTo(0, -19); ctx.closePath(); ctx.fill();

    // Coal buttons.
    ctx.fillStyle = "#334956";
    for (const buttonY of [-5, 5, 14]) {
      ctx.beginPath(); ctx.arc(0, buttonY, 1.7, 0, Math.PI * 2); ctx.fill();
    }

    // A small winter cap.
    ctx.fillStyle = this.owner === "player" ? "#477a9b" : "#9b5d50";
    ctx.beginPath(); ctx.moveTo(-10, -32); ctx.quadraticCurveTo(-8, -45, 2, -43); ctx.quadraticCurveTo(10, -41, 10, -32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f7fcff";
    ctx.beginPath(); ctx.ellipse(0, -32, 11, 2.7, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }
}
