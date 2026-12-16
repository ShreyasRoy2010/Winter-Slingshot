import { CONFIG, GAME_STATE, OWNER } from "./constants.js";
import { getArenaLayout, random, clamp, circleCollision, drawSky, drawSnowGround } from "./utils.js";
import { loadPlayerRecords, savePlayerMatch } from "./storage.js";
import { Slingshot, drawSnowball } from "./slingshot.js";
import { Snowman } from "./snowman.js";
import { WinterForest } from "./trees.js";
import { EffectsSystem } from "./effects.js";
import { BotController } from "./bot.js";

export class Game {
  constructor(ctx, audio, callbacks = {}) {
    this.ctx = ctx;
    this.audio = audio;
    this.callbacks = callbacks;
    this.width = 0;
    this.height = 0;
    this.layout = getArenaLayout(1024, 720);
    this.state = GAME_STATE.HOME;
    this.forest = new WinterForest();
    this.effects = new EffectsSystem();
    this.records = loadPlayerRecords();
    this.playerScore = 0;
    this.botScore = 0;
    this.playerLives = CONFIG.LIFELINES;
    this.botLives = CONFIG.LIFELINES;
    this.elapsed = 0;
    this.spawnTimers = { player: 0.5, bot: 1.1 };
    this.snowmen = [];
    this.projectiles = [];
    this.playerSlingshot = null;
    this.botSlingshot = null;
    this.bot = null;
    this.resultTimer = 0;
    this.result = null;
    this.returnTriggered = false;
    this.pointerActive = false;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.layout = getArenaLayout(width, height);
    this.forest.resize(width, height);

    if (this.playerSlingshot && this.botSlingshot) {
      this.playerSlingshot.setPosition(this.layout.playerSling.x, this.layout.groundY);
      this.botSlingshot.setPosition(this.layout.botSling.x, this.layout.groundY);
      for (const snowman of this.snowmen) {
        snowman.lane = this.layout.lanes[snowman.owner];
      }
    }
  }

  start() {
    this.state = GAME_STATE.PLAYING;
    this.playerScore = 0;
    this.botScore = 0;
    this.playerLives = CONFIG.LIFELINES;
    this.botLives = CONFIG.LIFELINES;
    this.elapsed = 0;
    this.spawnTimers = { player: 0.45, bot: 1.0 };
    this.snowmen = [];
    this.projectiles = [];
    this.effects = new EffectsSystem();
    this.resultTimer = 0;
    this.result = null;
    this.returnTriggered = false;
    this.pointerActive = false;

    this.playerSlingshot = new Slingshot({
      owner: OWNER.PLAYER,
      x: this.layout.playerSling.x,
      groundY: this.layout.groundY,
      direction: 1,
      audio: this.audio
    });
    this.botSlingshot = new Slingshot({
      owner: OWNER.BOT,
      x: this.layout.botSling.x,
      groundY: this.layout.groundY,
      direction: -1,
      audio: this.audio
    });
    this.bot = new BotController(this.botSlingshot, this.audio);
    this.emitStatus();
  }

  update(deltaTime) {
    if (this.state === GAME_STATE.GAME_OVER) {
      this.resultTimer -= deltaTime;
      this.effects.update(deltaTime);
      if (this.resultTimer <= 0 && !this.returnTriggered) {
        this.returnTriggered = true;
        this.callbacks.onReturnHome?.();
      }
      return;
    }
    if (this.state !== GAME_STATE.PLAYING) return;

    const dt = Math.min(deltaTime, CONFIG.MAX_DELTA_SECONDS);
    this.elapsed += dt;
    this.playerSlingshot.update(dt);
    this.botSlingshot.update(dt);
    this.spawnSnowmen(dt);

    const botProjectile = this.bot.update(dt, this.snowmen, this.elapsed);
    if (botProjectile) this.projectiles.push(botProjectile);

    for (const snowman of this.snowmen) snowman.update(dt, this.elapsed);
    this.updateProjectiles(dt);
    this.processEscapedSnowmen();
    this.effects.update(dt);

    this.snowmen = this.snowmen.filter((snowman) => !snowman.destroyed);
    this.projectiles = this.projectiles.filter((projectile) => !projectile.removed);
  }

  spawnSnowmen(deltaTime) {
    const difficultyProgress = clamp(this.elapsed / CONFIG.DIFFICULTY_RAMP_SECONDS, 0, 1);
    const speedMultiplier = 1 + (CONFIG.DIFFICULTY_MAX_MULTIPLIER - 1) * difficultyProgress;

    for (const owner of [OWNER.PLAYER, OWNER.BOT]) {
      const exists = this.snowmen.some((snowman) => snowman.owner === owner && !snowman.destroyed);
      if (exists) continue;
      this.spawnTimers[owner] -= deltaTime;
      if (this.spawnTimers[owner] <= 0 && this.snowmen.length < CONFIG.MAX_ACTIVE_SNOWMEN) {
        const lane = this.layout.lanes[owner];
        const x = lane.centerX + random(-lane.maxX + lane.centerX + 8, lane.maxX - lane.centerX - 8);
        const speed = (CONFIG.SNOWMAN_FALL_SPEED + random(-CONFIG.SNOWMAN_SPEED_VARIATION, CONFIG.SNOWMAN_SPEED_VARIATION)) * speedMultiplier;
        this.snowmen.push(new Snowman({ owner, x, y: this.layout.spawnY, speed, lane }));
        this.spawnTimers[owner] = random(0.1, 0.35);
      }
    }
  }

  updateProjectiles(deltaTime) {
    for (const projectile of this.projectiles) {
      projectile.age += deltaTime;
      if (!projectile.grounded) {
        projectile.vy += CONFIG.GRAVITY * deltaTime;
        projectile.vx *= Math.pow(CONFIG.PROJECTILE_AIR_DRAG, deltaTime * 60);
        projectile.x += projectile.vx * deltaTime;
        projectile.y += projectile.vy * deltaTime;
      } else {
        projectile.groundTime += deltaTime;
        projectile.x += projectile.vx * deltaTime;
        projectile.vx *= Math.pow(CONFIG.PROJECTILE_GROUND_FRICTION, deltaTime * 60);
        projectile.y = this.layout.groundY - projectile.radius;
        if (Math.abs(projectile.vx) < 13 || projectile.groundTime > 0.85) {
          projectile.vx *= Math.pow(0.18, deltaTime);
          projectile.vy = 0;
        }
      }

      if (!projectile.grounded && projectile.y + projectile.radius >= this.layout.groundY) {
        projectile.y = this.layout.groundY - projectile.radius;
        const reboundSpeed = Math.abs(projectile.vy) * CONFIG.PROJECTILE_GROUND_BOUNCE;
        if (reboundSpeed < 62) {
          projectile.grounded = true;
          projectile.vy = 0;
        } else {
          projectile.vy = -reboundSpeed;
        }
      }

      // Only the owner may hit a target in that owner's lane.
      if (!projectile.removed) {
        for (const snowman of this.snowmen) {
          if (snowman.destroyed || snowman.owner !== projectile.owner) continue;
          if (circleCollision(projectile, snowman)) {
            this.destroySnowman(snowman, "hit", projectile.owner);
            projectile.removed = true;
            break;
          }
        }
      }

      if (projectile.grounded) {
        projectile.alpha = clamp(1 - Math.max(0, projectile.groundTime - 0.25) / CONFIG.PROJECTILE_FADE_TIME, 0, 1);
      }
      if (
        projectile.age > CONFIG.PROJECTILE_MAX_AGE ||
        projectile.alpha <= 0 ||
        projectile.x < -80 || projectile.x > this.layout.width + 80 ||
        projectile.y > this.layout.height + 100
      ) {
        projectile.removed = true;
      }
    }
  }

  processEscapedSnowmen() {
    for (const snowman of this.snowmen) {
      if (snowman.destroyed || snowman.collisionProcessed) continue;
      if (snowman.y + snowman.radius >= this.layout.hazardY) {
        this.destroySnowman(snowman, "escaped", snowman.owner);
        if (this.state !== GAME_STATE.PLAYING) break;
      }
    }
  }

  destroySnowman(snowman, reason, scorer) {
    if (snowman.destroyed || snowman.collisionProcessed) return;
    snowman.destroyed = true;
    snowman.collisionProcessed = true;
    const tint = scorer === OWNER.BOT ? "warm" : "cool";
    this.effects.burst(snowman.x, snowman.y, reason === "hit" ? 28 : 20, tint);

    if (reason === "hit") {
      if (scorer === OWNER.PLAYER) this.playerScore += 1;
      else this.botScore += 1;
      this.callbacks.onAnnouncement?.(`${scorer === OWNER.PLAYER ? "Player" : "Bot"} scored.`, "score");
    } else {
      if (snowman.owner === OWNER.PLAYER) this.playerLives = Math.max(0, this.playerLives - 1);
      else this.botLives = Math.max(0, this.botLives - 1);
      this.callbacks.onAnnouncement?.(`${snowman.owner === OWNER.PLAYER ? "Player" : "Bot"} lost a lifeline.`, "life");
    }

    this.spawnTimers[snowman.owner] = random(CONFIG.SNOWMAN_SPAWN_DELAY_MIN, CONFIG.SNOWMAN_SPAWN_DELAY_MAX);
    this.emitStatus();

    if (reason === "escaped" && (this.playerLives <= 0 || this.botLives <= 0)) {
      this.finishMatch();
    }
  }

  finishMatch() {
    if (this.state !== GAME_STATE.PLAYING) return;
    this.state = GAME_STATE.GAME_OVER;
    this.pointerActive = false;
    this.playerSlingshot.dragging = false;
    this.bot.cancelCurrentShot();
    this.records = savePlayerMatch(this.playerScore);

    let winner = "DRAW";
    if (this.playerScore > this.botScore) winner = "PLAYER WINS";
    if (this.botScore > this.playerScore) winner = "BOT WINS";
    this.result = {
      winner,
      playerScore: this.playerScore,
      botScore: this.botScore,
      playerLives: this.playerLives,
      botLives: this.botLives,
      records: this.records
    };
    this.resultTimer = CONFIG.MATCH_RESULT_SECONDS;
    this.emitStatus();
    this.callbacks.onGameOver?.(this.result);
  }

  emitStatus() {
    this.callbacks.onHud?.({
      playerScore: this.playerScore,
      botScore: this.botScore,
      playerLives: this.playerLives,
      botLives: this.botLives,
      playerBest: this.records.highScore,
      playerLast: this.records.lastScore
    });
  }

  handlePointerDown(point, button = 0) {
    if (this.state !== GAME_STATE.PLAYING || button !== 0 || !this.playerSlingshot) return false;
    const started = this.playerSlingshot.beginAim(point);
    this.pointerActive = started;
    return started;
  }

  handlePointerMove(point) {
    if (!this.pointerActive || this.state !== GAME_STATE.PLAYING) return;
    this.playerSlingshot.setAimPoint(point);
  }

  handlePointerUp() {
    if (!this.pointerActive || this.state !== GAME_STATE.PLAYING) return null;
    this.pointerActive = false;
    const projectile = this.playerSlingshot.release();
    if (projectile) this.projectiles.push(projectile);
    return projectile;
  }

  cancelPointer() {
    if (!this.playerSlingshot) return;
    this.pointerActive = false;
    if (this.playerSlingshot.dragging) {
      this.playerSlingshot.dragging = false;
      this.playerSlingshot.pullPoint = { ...this.playerSlingshot.anchor };
    }
  }

  drawProjectile(ctx, projectile) {
    ctx.save();
    ctx.globalAlpha = projectile.alpha ?? 1;
    ctx.shadowColor = "rgba(225, 249, 255, 0.7)";
    ctx.shadowBlur = 9;
    drawSnowball(ctx, projectile.x, projectile.y, projectile.radius);
    ctx.restore();
  }

  drawLaneGuides(ctx) {
    const lanes = this.layout.lanes;
    ctx.save();
    ctx.setLineDash([3, 10]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(238, 250, 255, 0.15)";
    for (const lane of [lanes.player, lanes.bot]) {
      ctx.beginPath();
      ctx.moveTo(lane.minX, this.layout.spawnY - 25);
      ctx.lineTo(lane.minX, this.layout.hazardY + 12);
      ctx.moveTo(lane.maxX, this.layout.spawnY - 25);
      ctx.lineTo(lane.maxX, this.layout.hazardY + 12);
      ctx.stroke();
    }
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = "rgba(246, 252, 255, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, this.layout.hazardY);
    ctx.lineTo(this.layout.width, this.layout.hazardY);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx) {
    if (!this.width || !this.height) return;
    drawSky(ctx, this.layout.width, this.layout.height);

    // Low, distant snow banks create depth without obstructing either lane.
    ctx.fillStyle = "rgba(196, 231, 245, 0.18)";
    ctx.beginPath();
    ctx.moveTo(0, this.layout.groundY - 42);
    ctx.quadraticCurveTo(this.layout.width * 0.22, this.layout.groundY - 105, this.layout.width * 0.4, this.layout.groundY - 51);
    ctx.quadraticCurveTo(this.layout.width * 0.68, this.layout.groundY - 92, this.layout.width, this.layout.groundY - 43);
    ctx.lineTo(this.layout.width, this.layout.groundY);
    ctx.lineTo(0, this.layout.groundY);
    ctx.closePath();
    ctx.fill();

    this.forest.draw(ctx);
    this.drawLaneGuides(ctx);
    drawSnowGround(ctx, this.layout.width, this.layout.groundY);

    for (const snowman of this.snowmen) snowman.draw(ctx);
    for (const projectile of this.projectiles) this.drawProjectile(ctx, projectile);

    if (this.playerSlingshot) this.playerSlingshot.draw(ctx);
    if (this.botSlingshot) this.botSlingshot.draw(ctx);
    this.effects.draw(ctx);

    if (this.state === GAME_STATE.GAME_OVER) {
      ctx.save();
      ctx.fillStyle = "rgba(5, 23, 45, 0.12)";
      ctx.fillRect(0, 0, this.layout.width, this.layout.height);
      ctx.restore();
    }
  }
}
