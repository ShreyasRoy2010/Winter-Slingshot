import { CONFIG } from "./constants.js";
import { clamp, random } from "./utils.js";

/**
 * A visible, timing-based opponent. It only returns projectiles created by the
 * shared Slingshot class; scoring and collisions remain the game's job.
 */
export class BotController {
  constructor(slingshot, audio = null) {
    this.slingshot = slingshot;
    this.audio = audio;
    this.state = "IDLE";
    this.targetId = null;
    this.timer = 0;
    this.currentAim = null;
    this.shotsTaken = 0;
  }

  reset() {
    this.state = "IDLE";
    this.targetId = null;
    this.timer = 0;
    this.currentAim = null;
    this.shotsTaken = 0;
    this.slingshot.dragging = false;
    this.slingshot.pullPoint = { ...this.slingshot.anchor };
  }

  update(deltaTime, targets, elapsedSeconds) {
    const target = targets.find((item) => item.owner === "bot" && !item.destroyed);

    if (this.state === "IDLE") {
      if (target && this.slingshot.loaded) {
        this.targetId = target.id;
        this.timer = random(CONFIG.BOT_REACTION_MIN, CONFIG.BOT_REACTION_MAX);
        this.state = "REACTION";
      }
      return null;
    }

    if (!target || target.id !== this.targetId) {
      this.cancelCurrentShot();
      return null;
    }

    if (this.state === "REACTION") {
      this.timer -= deltaTime;
      if (this.timer <= 0) {
        this.currentAim = this.calculateAim(target, elapsedSeconds);
        if (this.currentAim) {
          this.slingshot.setProgrammaticAim(this.currentAim.pullPoint);
          this.audio?.playStretch(0.14);
          this.timer = CONFIG.BOT_AIM_DURATION;
          this.state = "AIMING";
        } else {
          // Wait for the falling target to enter a more reachable part of the arc.
          this.timer = 0.22;
        }
      }
      return null;
    }

    if (this.state === "AIMING") {
      this.timer -= deltaTime;
      if (this.timer <= 0) {
        const projectile = this.slingshot.release();
        this.state = "COOLDOWN";
        this.targetId = null;
        this.currentAim = null;
        if (projectile) this.shotsTaken += 1;
        return projectile;
      }
      return null;
    }

    if (this.state === "COOLDOWN" && this.slingshot.loaded) {
      this.state = "IDLE";
    }
    return null;
  }

  cancelCurrentShot() {
    this.slingshot.dragging = false;
    this.slingshot.pullPoint = { ...this.slingshot.anchor };
    this.state = "IDLE";
    this.targetId = null;
    this.currentAim = null;
    this.timer = 0;
  }

  calculateAim(target, elapsedSeconds) {
    const origin = this.slingshot.anchor;
    const horizontalDistance = origin.x - target.x;
    if (horizontalDistance < 35) return null;

    let best = null;
    const accuracyProgress = clamp(elapsedSeconds / CONFIG.BOT_ACCURACY_RAMP_SECONDS, 0, 1);
    const accuracy = CONFIG.BOT_ACCURACY_START + (CONFIG.BOT_ACCURACY_MAX - CONFIG.BOT_ACCURACY_START) * accuracyProgress;

    // Search a compact set of legal pull distances and launch angles. This uses
    // the exact gravity value used by live projectiles, not a separate shortcut.
    for (let pull = CONFIG.BOT_AIM_PULL_MIN; pull <= CONFIG.BOT_AIM_PULL_MAX; pull += CONFIG.BOT_PULL_STEP) {
      const speed = pull * this.slingshot.power;
      if (speed < CONFIG.BOT_MIN_SPEED || speed > CONFIG.BOT_MAX_SPEED) continue;

      for (let angle = 0.12; angle <= 1.28; angle += 0.022) {
        const velocityX = -Math.cos(angle) * speed;
        const velocityY = -Math.sin(angle) * speed;
        // The projectile starts at the pulled-back pouch, not at the fork.
        // Include that displacement so prediction and the live shot agree.
        const launchX = origin.x + Math.cos(angle) * pull;
        const launchY = origin.y + Math.sin(angle) * pull;
        const shotHorizontalDistance = launchX - target.x;
        const flightTime = shotHorizontalDistance / -velocityX;
        if (flightTime < 0.12 || flightTime > 2.35) continue;

        const predictedProjectileY = launchY + velocityY * flightTime + 0.5 * CONFIG.GRAVITY * flightTime * flightTime;
        const predictedTargetY = target.y + target.speed * flightTime;
        const verticalError = Math.abs(predictedProjectileY - predictedTargetY);
        const score = verticalError + flightTime * 2.5 + Math.abs(pull - 55) * 0.035;
        if (!best || score < best.score) {
          best = { score, pull, angle, speed, velocityX, velocityY, flightTime, verticalError };
        }
      }
    }

    if (!best) return null;

    // A less accurate bot deliberately introduces more aim error. As the match
    // goes on, this shrinks but never reaches perfect accuracy.
    const missChance = 1 - accuracy;
    const shouldMiss = Math.random() < missChance;
    const angularError = shouldMiss
      ? random(-CONFIG.BOT_MISS_ANGLE * 1.45, CONFIG.BOT_MISS_ANGLE * 1.45)
      : random(-0.014, 0.014);
    const adjustedAngle = best.angle + angularError;
    const vx = -Math.cos(adjustedAngle) * best.speed;
    const vy = -Math.sin(adjustedAngle) * best.speed;
    const pullDistance = best.pull;
    const pullPoint = {
      x: origin.x - (vx / best.speed) * pullDistance,
      y: origin.y - (vy / best.speed) * pullDistance
    };

    return {
      pullPoint: {
        x: clamp(pullPoint.x, origin.x + 5, origin.x + CONFIG.MAX_PULL_DISTANCE),
        y: pullPoint.y
      },
      expectedError: best.verticalError,
      accuracy
    };
  }
}
