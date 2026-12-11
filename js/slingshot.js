import { CONFIG } from "./constants.js";
import { clamp, drawSnowball, distance } from "./utils.js";

export function projectilePosition(origin, velocity, time) {
  return {
    x: origin.x + velocity.x * time,
    y: origin.y + velocity.y * time + 0.5 * CONFIG.physics.gravity * time * time,
  };
}

export class Slingshot {
  constructor() {
    this.x = 0;
    this.baseY = 0;
    this.anchor = { x: 0, y: 0 };
    this.leftFork = { x: 0, y: 0 };
    this.rightFork = { x: 0, y: 0 };
    this.pullPoint = { x: 0, y: 0 };
    this.loaded = true;
    this.dragging = false;
    this.reloadTimer = 0;
    this.reloadProgress = 0;
    this.pointerId = null;
  }

  layout(worldWidth, groundY) {
    this.x = Math.max(92, worldWidth * CONFIG.slingshot.xRatio);
    this.baseY = groundY;
    this.anchor = { x: this.x + 2, y: groundY - 94 };
    this.leftFork = { x: this.x - 34, y: groundY - 140 };
    this.rightFork = { x: this.x + 37, y: groundY - 146 };
    if (!this.dragging) this.pullPoint = { ...this.anchor };
  }

  pointerDown(point, pointerId = null) {
    if (!this.loaded || this.reloadTimer > 0 || this.dragging) return false;
    if (distance(point.x, point.y, this.anchor.x, this.anchor.y) > 52) return false;
    this.dragging = true;
    this.pointerId = pointerId;
    this.pullPoint = { ...point };
    this.updatePull(point);
    return true;
  }

  updatePull(point) {
    if (!this.dragging) return;
    const dx = point.x - this.anchor.x;
    const dy = point.y - this.anchor.y;
    const length = Math.hypot(dx, dy);
    const max = CONFIG.physics.maxDrawDistance;
    let nextPoint;
    if (length > max) {
      const ratio = max / length;
      nextPoint = { x: this.anchor.x + dx * ratio, y: this.anchor.y + dy * ratio };
    } else {
      nextPoint = { ...point };
    }
    // Keep the loaded ball just above the snow line, even when pulled down hard.
    nextPoint.y = Math.min(nextPoint.y, this.baseY - 14);
    this.pullPoint = nextPoint;
  }

  pointerUp() {
    if (!this.dragging) return null;
    this.dragging = false;
    this.pointerId = null;
    const dx = this.anchor.x - this.pullPoint.x;
    const dy = this.anchor.y - this.pullPoint.y;
    const pullDistance = Math.hypot(dx, dy);
    if (pullDistance < 8) {
      this.pullPoint = { ...this.anchor };
      return null;
    }
    const projectile = {
      x: this.pullPoint.x,
      y: this.pullPoint.y,
      origin: { ...this.pullPoint },
      vx: dx * CONFIG.physics.drawPower,
      vy: dy * CONFIG.physics.drawPower,
      elapsed: 0,
      radius: CONFIG.physics.projectileRadius,
      alpha: 1,
      grounded: false,
      bounced: false,
      fadeTimer: 0,
      alive: true,
      previousX: this.pullPoint.x,
      previousY: this.pullPoint.y,
    };
    this.loaded = false;
    this.reloadTimer = CONFIG.slingshot.reloadDuration;
    this.reloadProgress = 0;
    this.pullPoint = { ...this.anchor };
    return projectile;
  }

  cancelAim() {
    this.dragging = false;
    this.pointerId = null;
    this.pullPoint = { ...this.anchor };
  }

  update(deltaTime) {
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - deltaTime);
      this.reloadProgress = 1 - this.reloadTimer / CONFIG.slingshot.reloadDuration;
      if (this.reloadTimer === 0) {
        this.loaded = true;
        this.reloadProgress = 1;
      }
    }
  }

  getTrajectory() {
    if (!this.dragging) return [];
    const dx = this.anchor.x - this.pullPoint.x;
    const dy = this.anchor.y - this.pullPoint.y;
    const velocity = { x: dx * CONFIG.physics.drawPower, y: dy * CONFIG.physics.drawPower };
    const points = [];
    for (let time = 0; time <= CONFIG.physics.maxPredictionTime; time += CONFIG.physics.predictionStep) {
      const point = projectilePosition(this.pullPoint, velocity, time);
      if (point.y > this.baseY + 28) break;
      points.push(point);
      if (point.x > this.x + 900) break;
    }
    return points;
  }

  draw(ctx) {
    const forkL = this.leftFork;
    const forkR = this.rightFork;
    const anchor = this.dragging ? this.pullPoint : this.anchor;

    // Elastic bands are behind the wood and the loaded snowball.
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#241d20";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(forkL.x, forkL.y);
    ctx.quadraticCurveTo(this.x - 24, this.baseY - 112, anchor.x, anchor.y);
    ctx.moveTo(forkR.x, forkR.y);
    ctx.quadraticCurveTo(this.x + 27, this.baseY - 112, anchor.x, anchor.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(228,235,241,.7)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(forkL.x, forkL.y + 1);
    ctx.lineTo(anchor.x, anchor.y + 1);
    ctx.moveTo(forkR.x, forkR.y + 1);
    ctx.lineTo(anchor.x, anchor.y + 1);
    ctx.stroke();
    ctx.restore();

    // Wooden fork and curved handle.
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#4b2d17";
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(this.x, this.baseY - 5);
    ctx.bezierCurveTo(this.x - 15, this.baseY - 49, this.x + 8, this.baseY - 67, this.x - 5, this.baseY - 91);
    ctx.bezierCurveTo(this.x - 18, this.baseY - 113, this.x - 33, this.baseY - 125, forkL.x, forkL.y);
    ctx.moveTo(this.x - 2, this.baseY - 91);
    ctx.bezierCurveTo(this.x + 13, this.baseY - 117, this.x + 29, this.baseY - 128, forkR.x, forkR.y);
    ctx.stroke();
    ctx.strokeStyle = "#805024";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(this.x - 3, this.baseY - 8);
    ctx.bezierCurveTo(this.x - 14, this.baseY - 49, this.x + 7, this.baseY - 67, this.x - 6, this.baseY - 91);
    ctx.bezierCurveTo(this.x - 18, this.baseY - 113, this.x - 32, this.baseY - 125, forkL.x, forkL.y);
    ctx.moveTo(this.x - 3, this.baseY - 91);
    ctx.bezierCurveTo(this.x + 14, this.baseY - 116, this.x + 28, this.baseY - 128, forkR.x, forkR.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(229,179,108,.48)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x - 3, this.baseY - 15);
    ctx.quadraticCurveTo(this.x + 2, this.baseY - 55, this.x - 3, this.baseY - 83);
    ctx.stroke();
    ctx.restore();

    // Ammunition reserve.
    const stackX = Math.max(35, this.x * 0.24);
    const stackY = this.baseY - 13;
    const stack = [
      [-15, -2, 11], [5, -2, 12], [24, -1, 10],
      [-6, -22, 12], [15, -22, 12], [5, -42, 11],
    ];
    for (const [offsetX, offsetY, radius] of stack) drawSnowball(ctx, stackX + offsetX, stackY + offsetY, radius, 0.98);

    if (this.loaded || this.dragging || this.reloadTimer > 0) {
      let ballX = this.anchor.x;
      let ballY = this.anchor.y;
      if (this.dragging) {
        ballX = this.pullPoint.x;
        ballY = this.pullPoint.y;
      } else if (this.reloadTimer > 0) {
        const hop = Math.sin(this.reloadProgress * Math.PI) * 17;
        ballX = this.anchor.x - 21 * (1 - this.reloadProgress);
        ballY = this.anchor.y - hop;
      }
      drawSnowball(ctx, ballX, ballY, 11.5, 1);
    }

    if (this.dragging) this.drawTrajectory(ctx);
  }

  drawTrajectory(ctx) {
    const points = this.getTrajectory();
    if (!points.length) return;
    ctx.save();
    for (let i = 0; i < points.length; i += 1) {
      const point = points[i];
      const alpha = Math.max(0.12, 0.82 - i * 0.018);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#f4fbff";
      ctx.beginPath();
      ctx.arc(point.x, point.y, Math.max(1.5, 3.2 - i * 0.025), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawProjectile(ctx, projectile) {
  drawSnowball(ctx, projectile.x, projectile.y, projectile.radius, projectile.alpha);
}
