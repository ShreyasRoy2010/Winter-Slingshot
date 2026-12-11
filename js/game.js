import { CONFIG, GAME_STATES } from "./constants.js";
import { groundYAt, distancePointToSegment, random, drawStar } from "./utils.js";
import { Slingshot, projectilePosition, drawProjectile } from "./slingshot.js";
import { TreeField } from "./trees.js";
import { createSnowman } from "./snowman.js";
import { EffectsSystem } from "./effects.js";
import { updateHighScore, getScores } from "./storage.js";

export class Game {
  constructor({ onScoreChange = () => {}, onGameOver = () => {}, onStretchChange = () => {} } = {}) {
    this.onScoreChange = onScoreChange;
    this.onGameOver = onGameOver;
    this.onStretchChange = onStretchChange;
    this.state = GAME_STATES.HOME;
    this.score = 0;
    this.highScore = getScores().highScore;
    this.lives = CONFIG.gameplay.lives;
    this.worldWidth = CONFIG.canvas.baseWidth;
    this.worldHeight = CONFIG.canvas.baseHeight;
    this.groundY = this.worldHeight - 108;
    this.slingshot = new Slingshot();
    this.trees = new TreeField();
    this.effects = new EffectsSystem();
    this.snowmen = [];
    this.projectiles = [];
    this.spawnTimer = 0;
    this.gameOverNotified = false;
    this.elapsed = 0;
  }

  resize(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.trees.resize(worldWidth, worldHeight);
    const nextSlingshotX = Math.max(92, worldWidth * CONFIG.slingshot.xRatio);
    this.groundY = groundYAt(nextSlingshotX, worldHeight);
    this.slingshot.layout(worldWidth, this.groundY);
    for (const snowman of this.snowmen) {
      if (!this.trees.trees.some((tree) => tree.id === snowman.targetTreeId)) {
        const replacement = this.trees.getRandomTargetTree();
        if (replacement) {
          snowman.targetTreeId = replacement.id;
          snowman.x = replacement.x;
        }
      }
    }
  }

  start(worldWidth, worldHeight) {
    this.score = 0;
    this.highScore = getScores().highScore;
    this.lives = CONFIG.gameplay.lives;
    this.snowmen = [];
    this.projectiles = [];
    this.effects = new EffectsSystem();
    this.spawnTimer = 0;
    this.gameOverNotified = false;
    this.elapsed = 0;
    this.slingshot = new Slingshot();
    this.state = GAME_STATES.PLAYING;
    this.resize(worldWidth, worldHeight);
    this.onScoreChange({ score: this.score, highScore: this.highScore, lives: this.lives });
  }

  pointerDown(point, pointerId) {
    if (this.state !== GAME_STATES.PLAYING) return false;
    const started = this.slingshot.pointerDown(point, pointerId);
    if (started) this.onStretchChange(true);
    return started;
  }

  pointerMove(point) {
    if (this.state === GAME_STATES.PLAYING) this.slingshot.updatePull(point);
  }

  pointerUp() {
    if (this.state !== GAME_STATES.PLAYING) return null;
    const projectile = this.slingshot.pointerUp();
    this.onStretchChange(false);
    if (projectile) this.projectiles.push(projectile);
    return projectile;
  }

  cancelPointer() {
    this.slingshot.cancelAim();
    this.onStretchChange(false);
  }

  spawnSnowman() {
    if (this.snowmen.length >= CONFIG.snowman.maxActive) return;
    const tree = this.trees.getRandomTargetTree();
    if (!tree) return;
    const x = tree.x + random(-tree.hazardRadius * 0.14, tree.hazardRadius * 0.14);
    const snowman = createSnowman({ x, targetTreeId: tree.id, score: this.score });
    this.snowmen.push(snowman);
    this.spawnTimer = random(CONFIG.snowman.spawnIntervalMin, CONFIG.snowman.spawnIntervalMax);
  }

  addPoint() {
    this.score += 1;
    this.highScore = updateHighScore(this.score);
    this.onScoreChange({ score: this.score, highScore: this.highScore, lives: this.lives });
  }

  loseLife(snowman) {
    if (snowman.resolved) return;
    snowman.resolved = true;
    snowman.destroyed = true;
    this.lives = Math.max(0, this.lives - 1);
    const tree = this.trees.trees.find((item) => item.id === snowman.targetTreeId);
    this.effects.burst(snowman.x, tree ? tree.hazardY : snowman.y, 15);
    this.onScoreChange({ score: this.score, highScore: this.highScore, lives: this.lives });
    if (this.lives === 0) this.endGame();
  }

  endGame() {
    if (this.gameOverNotified) return;
    this.gameOverNotified = true;
    this.state = GAME_STATES.GAME_OVER;
    this.cancelPointer();
    this.snowmen.length = 0;
    this.projectiles.length = 0;
    this.onGameOver(this.score);
  }

  updateProjectile(projectile, deltaTime) {
    projectile.previousX = projectile.x;
    projectile.previousY = projectile.y;

    if (projectile.grounded) {
      projectile.x += projectile.vx * deltaTime;
      projectile.vx *= Math.exp(-CONFIG.physics.groundFriction * deltaTime);
      projectile.groundAge += deltaTime;
      projectile.alpha = Math.max(0, 1 - Math.max(0, projectile.groundAge - 0.65) / 1.05);
      if (Math.abs(projectile.vx) < 7 && projectile.groundAge > 0.85) {
        projectile.alpha = Math.min(projectile.alpha, Math.max(0, 1 - (projectile.groundAge - 0.85) / 0.7));
      }
      if (projectile.alpha <= 0.015 || projectile.x > this.worldWidth + 100) projectile.alive = false;
      return;
    }

    if (!projectile.bounced) {
      projectile.elapsed += deltaTime;
      const position = projectilePosition(projectile.origin, { x: projectile.vx, y: projectile.vy }, projectile.elapsed);
      projectile.x = position.x;
      projectile.y = position.y;
      const ground = groundYAt(projectile.x, this.worldHeight) - projectile.radius;
      if (projectile.y >= ground) {
        projectile.y = ground;
        const impactVy = projectile.vy + CONFIG.physics.gravity * projectile.elapsed;
        projectile.bounced = true;
        projectile.bounceElapsed = 0;
        projectile.bounceVy = -Math.min(82, Math.abs(impactVy) * 0.15);
      }
    } else {
      projectile.bounceElapsed += deltaTime;
      projectile.x += projectile.vx * deltaTime;
      projectile.y += projectile.bounceVy * deltaTime + 0.5 * CONFIG.physics.gravity * deltaTime * deltaTime;
      projectile.bounceVy += CONFIG.physics.gravity * deltaTime;
      const ground = groundYAt(projectile.x, this.worldHeight) - projectile.radius;
      if (projectile.y >= ground) {
        projectile.y = ground;
        projectile.grounded = true;
        projectile.groundAge = 0;
      }
    }

    if (projectile.x > this.worldWidth + 100 || projectile.y > this.worldHeight + 120 || projectile.elapsed > 8) {
      projectile.alive = false;
    }
  }

  resolveProjectileHits() {
    for (let p = this.projectiles.length - 1; p >= 0; p -= 1) {
      const projectile = this.projectiles[p];
      if (!projectile.alive) continue;
      let hit = false;
      for (let s = this.snowmen.length - 1; s >= 0; s -= 1) {
        const snowman = this.snowmen[s];
        if (snowman.destroyed || snowman.resolved) continue;
        const previousSnowY = snowman.previousY;
        const relativeStartX = projectile.previousX - snowman.x;
        const relativeStartY = projectile.previousY - previousSnowY;
        const relativeEndX = projectile.x - snowman.x;
        const relativeEndY = projectile.y - snowman.y;
        const separation = distancePointToSegment(0, 0, relativeStartX, relativeStartY, relativeEndX, relativeEndY);
        if (separation <= projectile.radius + snowman.hitRadius) {
          snowman.destroyed = true;
          snowman.resolved = true;
          projectile.alive = false;
          this.effects.burst((projectile.x + snowman.x) * 0.5, (projectile.y + snowman.y) * 0.5, CONFIG.effects.fragmentCount);
          this.addPoint();
          hit = true;
          break;
        }
      }
      if (hit) this.projectiles.splice(p, 1);
    }
    this.snowmen = this.snowmen.filter((snowman) => !snowman.destroyed);
  }

  resolveTreeHits() {
    for (const snowman of this.snowmen) {
      if (snowman.destroyed || snowman.resolved) continue;
      if (this.trees.collidesWithHazard(snowman)) this.loseLife(snowman);
      if (this.lives === 0) break;
    }
    this.snowmen = this.snowmen.filter((snowman) => !snowman.destroyed);
  }

  update(deltaTime, timestamp = performance.now()) {
    this.effects.update(deltaTime);
    if (this.state !== GAME_STATES.PLAYING) return;

    this.elapsed += deltaTime;
    this.slingshot.update(deltaTime);
    this.spawnTimer -= deltaTime;
    if (this.spawnTimer <= 0 && this.snowmen.length < CONFIG.snowman.maxActive) this.spawnSnowman();

    for (const snowman of this.snowmen) snowman.update(deltaTime, timestamp);
    for (const projectile of this.projectiles) this.updateProjectile(projectile, deltaTime);

    this.resolveProjectileHits();
    this.resolveTreeHits();
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
  }

  drawGround(ctx) {
    const points = [];
    const step = Math.max(18, this.worldWidth / 48);
    for (let x = 0; x <= this.worldWidth + step; x += step) {
      points.push({ x, y: groundYAt(x, this.worldHeight) });
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      const previous = points[i - 1];
      const current = points[i];
      const midX = (previous.x + current.x) * 0.5;
      const midY = (previous.y + current.y) * 0.5;
      ctx.quadraticCurveTo(previous.x, previous.y, midX, midY);
    }
    ctx.lineTo(this.worldWidth, points[points.length - 1].y);
    const topEdge = new Path2D();
    topEdge.moveTo(0, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      const previous = points[i - 1];
      const current = points[i];
      const midX = (previous.x + current.x) * 0.5;
      const midY = (previous.y + current.y) * 0.5;
      topEdge.quadraticCurveTo(previous.x, previous.y, midX, midY);
    }
    topEdge.lineTo(this.worldWidth, points[points.length - 1].y);
    ctx.lineTo(this.worldWidth, this.worldHeight + 20);
    ctx.lineTo(0, this.worldHeight + 20);
    ctx.closePath();
    const groundGradient = ctx.createLinearGradient(0, this.worldHeight - 125, 0, this.worldHeight);
    groundGradient.addColorStop(0, "#ffffff");
    groundGradient.addColorStop(1, "#dcecf6");
    ctx.fillStyle = groundGradient;
    ctx.fill();
    ctx.strokeStyle = "#05070b";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.stroke(topEdge);
    ctx.restore();
  }

  drawLifelines(ctx) {
    const startX = this.worldWidth - 46;
    const y = 42;
    for (let i = 0; i < CONFIG.gameplay.lives; i += 1) {
      const alive = i < this.lives;
      const x = startX - (CONFIG.gameplay.lives - 1 - i) * 62;
      ctx.save();
      ctx.shadowColor = alive ? "rgba(255,222,68,.42)" : "rgba(255,255,255,.2)";
      ctx.shadowBlur = alive ? 12 : 2;
      drawStar(ctx, x, y, 22, 10, alive ? "#ffdc4c" : "#f6fbff");
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = alive ? "rgba(255,244,173,.85)" : "rgba(98,133,165,.48)";
      ctx.stroke();
      ctx.restore();
    }
  }

  draw(ctx) {
    if (this.state !== GAME_STATES.PLAYING && this.state !== GAME_STATES.GAME_OVER) return;
    this.trees.draw(ctx);
    this.drawGround(ctx);
    this.slingshot.draw(ctx);
    for (const projectile of this.projectiles) drawProjectile(ctx, projectile);
    for (const snowman of this.snowmen) snowman.draw(ctx);
    this.effects.draw(ctx);
    this.drawLifelines(ctx);
  }
}
