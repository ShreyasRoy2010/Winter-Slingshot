import { GAME_STATE } from "./constants.js";
import { drawSky, pointerPosition } from "./utils.js";
import { AudioManager } from "./audio.js";
import { SnowSystem } from "./snow.js";
import { WindGust } from "./wind.js";
import { Game } from "./game.js";
import { loadPlayerRecords } from "./storage.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const homeScreen = document.getElementById("home-screen");
const gameHud = document.getElementById("game-hud");
const resultOverlay = document.getElementById("result-overlay");
const aimHint = document.getElementById("aim-hint");
const screenReaderStatus = document.getElementById("screen-reader-status");

const elements = {
  homeHigh: document.getElementById("home-high-score"),
  homeLast: document.getElementById("home-last-score"),
  playerScore: document.getElementById("player-score"),
  playerBest: document.getElementById("player-best"),
  botScore: document.getElementById("bot-score"),
  botMatchScore: document.getElementById("bot-match-score"),
  playerLives: document.getElementById("player-lives"),
  botLives: document.getElementById("bot-lives"),
  resultTitle: document.getElementById("result-title"),
  resultSubtitle: document.getElementById("result-subtitle"),
  resultPlayerScore: document.getElementById("result-player-score"),
  resultBotScore: document.getElementById("result-bot-score"),
  resultPlayerLives: document.getElementById("result-player-lives"),
  resultBotLives: document.getElementById("result-bot-lives")
};

const audio = new AudioManager();
const wind = new WindGust();
let appMode = GAME_STATE.HOME;
let width = window.innerWidth;
let height = window.innerHeight;
let previousFrameTime = 0;
let homeWindAudioActive = false;

const snow = new SnowSystem(width, height);

const game = new Game(ctx, audio, {
  onHud: updateHud,
  onGameOver: showResult,
  onReturnHome: returnHome,
  onAnnouncement: announce
});

function updateHomeRecords() {
  const records = loadPlayerRecords();
  elements.homeHigh.textContent = String(records.highScore);
  elements.homeLast.textContent = String(records.lastScore);
}

function renderLives(container, count) {
  const stars = container.querySelectorAll(".life-star");
  stars.forEach((star, index) => {
    const alive = index < count;
    star.classList.toggle("is-alive", alive);
    star.setAttribute("aria-label", alive ? "Lifeline available" : "Lifeline lost");
  });
}

function updateHud(status) {
  elements.playerScore.textContent = String(status.playerScore);
  elements.botScore.textContent = String(status.botScore);
  elements.botMatchScore.textContent = String(status.botScore);
  elements.playerBest.textContent = String(status.playerBest);
  renderLives(elements.playerLives, status.playerLives);
  renderLives(elements.botLives, status.botLives);
  updateHomeRecords();
}

function showResult(result) {
  elements.resultTitle.textContent = result.winner;
  elements.resultSubtitle.textContent = result.winner === "PLAYER WINS"
    ? "You outscored the bot. Nicely played."
    : result.winner === "BOT WINS"
      ? "The bot takes this round. Try again."
      : "A perfectly even match. It's a draw.";
  elements.resultPlayerScore.textContent = String(result.playerScore);
  elements.resultBotScore.textContent = String(result.botScore);
  elements.resultPlayerLives.textContent = `${result.playerLives} lifeline${result.playerLives === 1 ? "" : "s"} left`;
  elements.resultBotLives.textContent = `${result.botLives} lifeline${result.botLives === 1 ? "" : "s"} left`;
  resultOverlay.classList.remove("is-hidden");
  screenReaderStatus.textContent = `${result.winner}. Player score ${result.playerScore}. Bot score ${result.botScore}.`;
  updateHomeRecords();
}

function announce(message) {
  screenReaderStatus.textContent = message;
}

function enterGame() {
  if (appMode !== GAME_STATE.HOME) return;
  appMode = GAME_STATE.PLAYING;
  audio.unlock();
  wind.resetPointer();
  audio.setWindActive(false);
  homeWindAudioActive = false;
  homeScreen.classList.add("is-leaving");
  gameHud.classList.remove("is-hidden");
  resultOverlay.classList.add("is-hidden");
  aimHint.textContent = "HOLD THE SNOWBALL · PULL BACK · RELEASE";
  game.start();
  window.setTimeout(() => homeScreen.classList.add("is-hidden"), 430);
}

function returnHome() {
  if (appMode === GAME_STATE.HOME) return;
  appMode = GAME_STATE.HOME;
  game.state = GAME_STATE.HOME;
  gameHud.classList.add("is-hidden");
  resultOverlay.classList.add("is-hidden");
  homeScreen.classList.remove("is-hidden", "is-leaving");
  wind.resetPointer();
  audio.setWindActive(false);
  homeWindAudioActive = false;
  updateHomeRecords();
}

function resizeCanvas() {
  width = Math.max(320, window.innerWidth);
  height = Math.max(420, window.innerHeight);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  snow.resize(width, height);
  game.resize(width, height);
}

function drawHomeBackground() {
  drawSky(ctx, width, height);
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.55, 8, width * 0.5, height * 0.55, width * 0.45);
  glow.addColorStop(0, "rgba(188, 235, 255, 0.12)");
  glow.addColorStop(1, "rgba(188, 235, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(160, 211, 233, 0.13)";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.76);
  ctx.quadraticCurveTo(width * 0.22, height * 0.58, width * 0.44, height * 0.78);
  ctx.quadraticCurveTo(width * 0.7, height * 0.59, width, height * 0.75);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
}

function frame(timestamp) {
  const rawDelta = previousFrameTime ? (timestamp - previousFrameTime) / 1000 : 1 / 60;
  const deltaTime = Math.min(Math.max(rawDelta, 0), 1 / 20);
  previousFrameTime = timestamp;

  ctx.clearRect(0, 0, width, height);
  if (appMode === GAME_STATE.HOME) {
    drawHomeBackground();
    const windActive = wind.update(deltaTime);
    if (windActive !== homeWindAudioActive) {
      homeWindAudioActive = windActive;
      audio.setWindActive(windActive);
    }
    wind.draw(ctx);
  } else {
    if (homeWindAudioActive) {
      homeWindAudioActive = false;
      audio.setWindActive(false);
    }
    game.update(deltaTime);
    game.draw(ctx);
  }

  snow.update(deltaTime);
  snow.draw(ctx);
  audio.update(deltaTime);
  window.requestAnimationFrame(frame);
}

homeScreen.addEventListener("click", enterGame);
homeScreen.addEventListener("pointermove", (event) => {
  if (appMode !== GAME_STATE.HOME) return;
  const bounds = homeScreen.getBoundingClientRect();
  wind.onPointerMove({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
});
homeScreen.addEventListener("pointerleave", () => {
  wind.resetPointer();
  audio.setWindActive(false);
  homeWindAudioActive = false;
});

canvas.addEventListener("pointerdown", (event) => {
  if (appMode !== GAME_STATE.PLAYING || event.button !== 0) return;
  const point = pointerPosition(event, canvas);
  if (game.handlePointerDown(point, event.button)) {
    canvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (appMode !== GAME_STATE.PLAYING || !game.pointerActive) return;
  game.handlePointerMove(pointerPosition(event, canvas));
  event.preventDefault();
});

function releasePlayerPointer(event) {
  if (appMode !== GAME_STATE.PLAYING || !game.pointerActive) return;
  game.handlePointerUp();
  if (event?.pointerId !== undefined && canvas.hasPointerCapture?.(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

window.addEventListener("pointerup", releasePlayerPointer);
window.addEventListener("pointercancel", () => game.cancelPointer());
window.addEventListener("blur", () => game.cancelPointer());
window.addEventListener("resize", resizeCanvas);
document.addEventListener("contextmenu", (event) => {
  if (event.target === canvas || event.target === homeScreen) event.preventDefault();
});

resizeCanvas();
updateHomeRecords();
window.requestAnimationFrame(frame);
