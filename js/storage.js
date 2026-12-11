import { STORAGE_KEYS } from "./constants.js";

function readNumber(key, fallback = 0) {
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.floor(Number(value) || 0))));
    return true;
  } catch {
    return false;
  }
}

export function getScores() {
  return {
    highScore: readNumber(STORAGE_KEYS.highScore),
    lastScore: readNumber(STORAGE_KEYS.lastScore),
  };
}

export function updateHighScore(score) {
  const current = readNumber(STORAGE_KEYS.highScore);
  const next = Math.max(current, Math.floor(Number(score) || 0));
  if (next !== current) writeNumber(STORAGE_KEYS.highScore, next);
  return next;
}

export function finishGame(score) {
  const finalScore = Math.max(0, Math.floor(Number(score) || 0));
  writeNumber(STORAGE_KEYS.lastScore, finalScore);
  const highScore = updateHighScore(finalScore);
  return { highScore, lastScore: finalScore };
}
