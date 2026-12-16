import { CONFIG, COLORS } from "./constants.js";
import { clamp, distance, normalize, projectilePosition } from "./utils.js";

export class Slingshot {
  constructor({ owner, x, groundY, direction, audio = null }) {
    this.owner = owner;
    this.x = x;
    this.groundY = groundY;
    this.direction = direction;
    this.audio = audio;
    this.anchor = { x, y: groundY - 67 };
    this.pullPoint = { ...this.anchor };
    this.dragging = false;
    this.loaded = true;
    this.reloadTimer = 0;
    this.reloadDuration = CONFIG.RELOAD_SECONDS;
    this.loadAnimation = 1;
    this.minimumPull = CONFIG.MIN_PULL_DISTANCE;
    this.maximumPull = CONFIG.MAX_PULL_DISTANCE;
    this.power = CONFIG.PROJECTILE_POWER;
  }

  setPosition(x, groundY) {
    this.x = x;
    this.groundY = groundY;
    this.anchor = { x, y: groundY - 67 };
    if (!this.dragging) this.pullPoint = { ...this.anchor };
  }

  canStartAt(point) {
    return this.loaded && !this.dragging && distance(point, this.anchor) <= 72;
  }

  beginAim(point) {
    if (!this.canStartAt(point)) return false;
    this.dragging = true;
    this.setAimPoint(point);
    this.audio?.playStretch(this.owner === "bot" ? 0.15 : 0.28);
    return true;
  }

  setAimPoint(point) {
    if (!this.dragging) return;
    let dx = point.x - this.anchor.x;
    let dy = point.y - this.anchor.y;
    const along = dx * this.direction;
    if (along > -5) dx = -this.direction * 5;
    const vector = normalize(dx, dy);
    const length = clamp(vector.length, 5, this.maximumPull);
    this.pullPoint = {
      x: this.anchor.x + vector.x * length,
      y: this.anchor.y + vector.y * length
    };
  }

  setProgrammaticAim(point) {
    if (!this.loaded) return false;
    if (!this.dragging) this.dragging = true;
    this.setAimPoint(point);
    return true;
  }

  getPullDistance() {
    return distance(this.anchor, this.pullPoint);
  }

  getLaunchVelocity() {
    const vector = normalize(this.anchor.x - this.pullPoint.x, this.anchor.y - this.pullPoint.y);
    const speed = this.getPullDistance() * this.power;
    return { x: vector.x * speed, y: vector.y * speed, speed };
  }

  getBallPosition() {
    if (this.dragging) return { ...this.pullPoint };
    return { x: this.anchor.x, y: this.anchor.y };
  }

  release() {
    if (!this.dragging) return null;
    const pullDistance = this.getPullDistance();
    this.dragging = false;
    if (pullDistance < this.minimumPull) {
      this.pullPoint = { ...this.anchor };
      return null;
    }

    const velocity = this.getLaunchVelocityFromPull(pullDistance);
    const start = { ...this.pullPoint };
    const projectile = {
      owner: this.owner,
      x: start.x,
      y: start.y,
      vx: velocity.x,
      vy: velocity.y,
      radius: CONFIG.PROJECTILE_RADIUS,
      age: 0,
      grounded: false,
      groundTime: 0,
      alpha: 1,
      removed: false
    };

    this.loaded = false;
    this.reloadTimer = 0;
    this.loadAnimation = 0;
    this.pullPoint = { ...this.anchor };
    return projectile;
  }

  getLaunchVelocityFromPull(pullDistance) {
    const vector = normalize(this.anchor.x - this.pullPoint.x, this.anchor.y - this.pullPoint.y);
    const speed = pullDistance * this.power;
    return { x: vector.x * speed, y: vector.y * speed, speed };
  }

  update(deltaTime) {
    if (!this.loaded) {
      this.reloadTimer += deltaTime;
      this.loadAnimation = clamp(this.reloadTimer / this.reloadDuration, 0, 1);
      if (this.reloadTimer >= this.reloadDuration) {
        this.loaded = true;
        this.reloadTimer = this.reloadDuration;
      }
    }
  }

  drawTrajectory(ctx) {
    if (!this.dragging || this.getPullDistance() < this.minimumPull) return;
    const velocity = this.getLaunchVelocity();
    const origin = this.getBallPosition();
    ctx.save();
    ctx.fillStyle = this.owner === "player" ? "rgba(206, 245, 255, 0.86)" : "rgba(255, 226, 197, 0.76)";
    for (let index = 1; index <= 22; index += 1) {
      const time = index * 0.075;
      const point = projectilePosition(origin, velocity, time, CONFIG.GRAVITY);
      if (point.y >= this.groundY - 4 || point.x < 0 || point.x > ctx.canvas.clientWidth) break;
      const radius = Math.max(1.5, 3.2 - index * 0.075);
      ctx.globalAlpha = Math.max(0.15, 0.9 - index * 0.032);
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    const baseX = this.x;
    const groundY = this.groundY;
    const leftTip = { x: baseX - 14, y: groundY - 68 };
    const rightTip = { x: baseX + 14, y: groundY - 68 };
    const ball = this.getBallPosition();

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Soft ground shadow.
    ctx.fillStyle = "rgba(18, 48, 65, 0.16)";
    ctx.beginPath();
    ctx.ellipse(baseX, groundY - 1, 27, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Elastic band behind the wooden frame.
    ctx.strokeStyle = "rgba(23, 43, 58, 0.95)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftTip.x, leftTip.y);
    ctx.lineTo(ball.x, ball.y);
    ctx.lineTo(rightTip.x, rightTip.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(146, 183, 198, 0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(leftTip.x, leftTip.y - 1);
    ctx.lineTo(ball.x, ball.y - 1);
    ctx.lineTo(rightTip.x, rightTip.y - 1);
    ctx.stroke();

    const woodGradient = ctx.createLinearGradient(baseX - 15, 0, baseX + 16, 0);
    woodGradient.addColorStop(0, COLORS.woodDark);
    woodGradient.addColorStop(0.35, COLORS.woodLight);
    woodGradient.addColorStop(0.68, COLORS.wood);
    woodGradient.addColorStop(1, COLORS.woodDark);
    ctx.strokeStyle = woodGradient;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(baseX, groundY - 3);
    ctx.quadraticCurveTo(baseX - 3, groundY - 31, baseX - 15, groundY - 68);
    ctx.moveTo(baseX, groundY - 3);
    ctx.quadraticCurveTo(baseX + 3, groundY - 31, baseX + 15, groundY - 68);
    ctx.stroke();

    ctx.strokeStyle = "rgba(246, 197, 139, 0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(baseX - 2, groundY - 15);
    ctx.quadraticCurveTo(baseX - 4, groundY - 36, baseX - 14, groundY - 62);
    ctx.moveTo(baseX + 2, groundY - 15);
    ctx.quadraticCurveTo(baseX + 4, groundY - 36, baseX + 14, groundY - 62);
    ctx.stroke();

    // Small wrapped grips at the tips.
    ctx.fillStyle = "#4c6472";
    for (const tip of [leftTip, rightTip]) {
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // The loaded snowball subtly scales as it reloads.
    if (this.loaded || this.dragging) {
      const scale = this.dragging ? 1 : 0.82 + this.loadAnimation * 0.18;
      drawSnowball(ctx, ball.x, ball.y, 9.5 * scale);
    } else {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.25 - this.reloadTimer * 0.2);
      drawSnowball(ctx, this.anchor.x, this.anchor.y, 8);
      ctx.restore();
    }

    // Three small reserve snowballs, outside each competitor's firing side.
    const stackX = baseX - this.direction * 37;
    for (let index = 0; index < 3; index += 1) {
      const stackY = groundY - 11 - index * 10;
      drawSnowball(ctx, stackX, stackY, 5.1);
    }

    ctx.restore();
    this.drawTrajectory(ctx);
  }
}

export function drawSnowball(ctx, x, y, radius) {
  const gradient = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.38, 1, x, y, radius * 1.25);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.68, "#edfaff");
  gradient.addColorStop(1, "#b9d7e5");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(116, 157, 177, 0.42)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(x - radius * 0.28, y - radius * 0.32, Math.max(1, radius * 0.18), 0, Math.PI * 2);
  ctx.fill();
}
