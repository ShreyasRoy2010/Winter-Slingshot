import { CONFIG, GAME_STATES } from "./constants.js";
import { Game } from "./game.js";
import { Snowfall } from "./snow.js";
import { WindGust } from "./wind.js";
import { AudioManager } from "./audio.js";
import { getScores, finishGame } from "./storage.js";
import { formatScore } from "./utils.js";

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d", { alpha: false });
const homeOverlay = document.querySelector("#homeOverlay");
const gameHud = document.querySelector("#gameHud");
const transitionVeil = document.querySelector("#transitionVeil");
const homeHighScore = document.querySelector("#homeHighScore");
const homeLastScore = document.querySelector("#homeLastScore");
const gameHighScore = document.querySelector("#gameHighScore");
const currentScore = document.querySelector("#currentScore");
const audioStatus = document.querySelector("#audioStatus");

let viewportWidth = window.innerWidth;
let viewportHeight = window.innerHeight;
let pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.canvas.maxDpr);
let worldScale = 1;
let worldWidth = viewportWidth;
let worldHeight = viewportHeight;
let screenState = GAME_STATES.HOME;
let transitionRemaining = 0;
let lastFrameTime = 0;
let ignorePointerUpId = null;
let lastWindAudioState = false;

const snowfall = new Snowfall();
const wind = new WindGust();
const audio = new AudioManager();

function updateHomeScores() {
  const scores = getScores();
  homeHighScore.textContent = formatScore(scores.highScore);
  homeLastScore.textContent = formatScore(scores.lastScore);
  gameHighScore.textContent = formatScore(scores.highScore);
}

const game = new Game({
  onScoreChange: ({ score, highScore }) => {
    currentScore.textContent = formatScore(score);
    gameHighScore.textContent = formatScore(highScore);
    homeHighScore.textContent = formatScore(highScore);
  },
  onGameOver: (score) => {
    const saved = finishGame(score);
    homeHighScore.textContent = formatScore(saved.highScore);
    homeLastScore.textContent = formatScore(saved.lastScore);
    audio.stopTransient();
    screenState = GAME_STATES.GAME_OVER;
    transitionRemaining = CONFIG.gameplay.gameOverTransition;
    transitionVeil.classList.add("is-active");
    audioStatus.textContent = `Game over. Final score ${score}. Returning to the home screen.`;
  },
  onStretchChange: (stretching) => audio.setStretching(stretching),
});

function resizeCanvas() {
  viewportWidth = Math.max(1, window.innerWidth);
  viewportHeight = Math.max(1, window.innerHeight);
  pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.canvas.maxDpr);
  canvas.width = Math.round(viewportWidth * pixelRatio);
  canvas.height = Math.round(viewportHeight * pixelRatio);
  canvas.style.width = `${viewportWidth}px`;
  canvas.style.height = `${viewportHeight}px`;

  worldScale = Math.min(viewportWidth / CONFIG.canvas.baseWidth, viewportHeight / CONFIG.canvas.baseHeight);
  if (!Number.isFinite(worldScale) || worldScale <= 0) worldScale = 1;
  worldWidth = viewportWidth / worldScale;
  worldHeight = viewportHeight / worldScale;

  snowfall.resize(viewportWidth, viewportHeight);
  wind.resize(viewportWidth, viewportHeight);
  if (screenState === GAME_STATES.PLAYING || screenState === GAME_STATES.GAME_OVER) game.resize(worldWidth, worldHeight);
}

function beginGame(pointerId) {
  if (screenState !== GAME_STATES.HOME) return;
  audio.unlock();
  game.start(worldWidth, worldHeight);
  screenState = GAME_STATES.PLAYING;
  homeOverlay.classList.add("is-leaving");
  gameHud.hidden = false;
  transitionVeil.classList.remove("is-active");
  ignorePointerUpId = pointerId;
  currentScore.textContent = formatScore(0);
  gameHighScore.textContent = formatScore(game.highScore);
}

function returnHome() {
  screenState = GAME_STATES.HOME;
  gameHud.hidden = true;
  homeOverlay.classList.remove("is-leaving");
  transitionVeil.classList.remove("is-active");
  transitionRemaining = 0;
  updateHomeScores();
  audio.setStretching(false);
  audio.setWindActive(false);
  lastWindAudioState = false;
  wind.lastPoint = null;
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    screenX: event.clientX - rect.left,
    screenY: event.clientY - rect.top,
    x: (event.clientX - rect.left) / worldScale,
    y: (event.clientY - rect.top) / worldScale,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  if (screenState === GAME_STATES.HOME) {
    const point = pointerPosition(event);
    wind.pointerMove(point.screenX, point.screenY);
    beginGame(event.pointerId);
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
    return;
  }
  if (screenState === GAME_STATES.PLAYING) {
    const point = pointerPosition(event);
    if (game.pointerDown(point, event.pointerId)) {
      try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
    }
  }
});

canvas.addEventListener("pointermove", (event) => {
  const point = pointerPosition(event);
  if (screenState === GAME_STATES.HOME && event.pointerType !== "touch") {
    wind.pointerMove(point.screenX, point.screenY);
  } else if (screenState === GAME_STATES.PLAYING) {
    game.pointerMove(point);
  }
});

function handlePointerUp(event) {
  if (ignorePointerUpId !== null && event.pointerId === ignorePointerUpId) {
    ignorePointerUpId = null;
    return;
  }
  if (screenState === GAME_STATES.PLAYING) game.pointerUp();
}

canvas.addEventListener("pointerup", handlePointerUp);
window.addEventListener("pointerup", handlePointerUp);
canvas.addEventListener("pointercancel", () => game.cancelPointer());
window.addEventListener("blur", () => {
  game.cancelPointer();
  audio.stopTransient();
});
canvas.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("dragstart", (event) => event.preventDefault());
window.addEventListener("resize", resizeCanvas, { passive: true });

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, 0, viewportHeight);
  gradient.addColorStop(0, "#092d70");
  gradient.addColorStop(0.42, "#1e4f9b");
  gradient.addColorStop(1, "#6598e6");
  context.fillStyle = gradient;
  context.fillRect(0, 0, viewportWidth, viewportHeight);

  const glow = context.createRadialGradient(viewportWidth * 0.5, viewportHeight * 0.68, 40, viewportWidth * 0.5, viewportHeight * 0.68, viewportWidth * 0.72);
  glow.addColorStop(0, "rgba(145,190,255,.18)");
  glow.addColorStop(1, "rgba(145,190,255,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, viewportWidth, viewportHeight);
}

function render() {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawBackground(ctx);

  if (screenState === GAME_STATES.PLAYING || screenState === GAME_STATES.GAME_OVER) {
    ctx.save();
    ctx.setTransform(pixelRatio * worldScale, 0, 0, pixelRatio * worldScale, 0, 0);
    game.draw(ctx);
    ctx.restore();
  }

  // Keep the snowfall in screen space so the same particles survive screen changes.
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  snowfall.draw(ctx);
  if (screenState === GAME_STATES.HOME) wind.draw(ctx);
}

function animate(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const deltaTime = Math.min(0.034, Math.max(0, (timestamp - lastFrameTime) / 1000));
  lastFrameTime = timestamp;

  snowfall.update(deltaTime);
  if (screenState === GAME_STATES.HOME) {
    const windActive = wind.update(deltaTime, timestamp);
    if (windActive !== lastWindAudioState) {
      audio.setWindActive(windActive);
      lastWindAudioState = windActive;
    }
  } else {
    wind.update(deltaTime, timestamp);
    if (lastWindAudioState) {
      audio.setWindActive(false);
      lastWindAudioState = false;
    }
  }

  if (screenState === GAME_STATES.PLAYING) game.update(deltaTime, timestamp);
  else if (screenState === GAME_STATES.GAME_OVER) {
    game.update(deltaTime, timestamp);
    transitionRemaining -= deltaTime;
    if (transitionRemaining <= 0) returnHome();
  }

  audio.update(deltaTime);
  render();
  requestAnimationFrame(animate);
}

resizeCanvas();
updateHomeScores();
requestAnimationFrame(animate);
