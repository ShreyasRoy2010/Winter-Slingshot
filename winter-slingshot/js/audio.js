import { CONFIG } from "./constants.js";

function createAudio(src, { loop = false, volume = 1 } = {}) {
  const audio = new Audio(src);
  audio.preload = "auto";
  audio.loop = loop;
  audio.volume = volume;
  audio.datasetUnavailable = "false";
  audio.addEventListener("error", () => {
    audio.datasetUnavailable = "true";
  }, { once: true });
  return audio;
}

export class AudioManager {
  constructor() {
    this.music = createAudio(CONFIG.audio.music, { loop: true, volume: 0 });
    this.wind = createAudio(CONFIG.audio.wind, { loop: true, volume: 0 });
    this.stretch = createAudio(CONFIG.audio.stretch, { loop: true, volume: 0 });
    this.musicTarget = 0;
    this.windTarget = 0;
    this.stretchTarget = 0;
    this.musicStarted = false;
    this.enabled = false;
  }

  unlock() {
    this.enabled = true;
    if (!this.musicStarted) {
      this.musicStarted = true;
      this.musicTarget = CONFIG.audio.musicVolume;
      this.safePlay(this.music);
    }
  }

  safePlay(audio) {
    if (!this.enabled || audio.datasetUnavailable === "true") return;
    try {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      // Missing or blocked audio is non-fatal; gameplay does not depend on sound.
    }
  }

  setWindActive(active) {
    this.windTarget = active ? CONFIG.audio.windVolume : 0;
    if (active && this.enabled && this.wind.paused) this.safePlay(this.wind);
  }

  setStretching(active) {
    this.stretchTarget = active ? CONFIG.audio.stretchVolume : 0;
    if (active && this.enabled && this.stretch.paused) this.safePlay(this.stretch);
  }

  update(deltaTime) {
    const amount = Math.min(1, deltaTime * CONFIG.audio.fadeSpeed);
    this.music.volume += (this.musicTarget - this.music.volume) * amount;
    this.wind.volume += (this.windTarget - this.wind.volume) * amount;
    this.stretch.volume += (this.stretchTarget - this.stretch.volume) * amount;

    if (this.windTarget === 0 && this.wind.volume < 0.015 && !this.wind.paused) {
      this.wind.pause();
      this.wind.currentTime = 0;
    }
    if (this.stretchTarget === 0 && this.stretch.volume < 0.015 && !this.stretch.paused) {
      this.stretch.pause();
      this.stretch.currentTime = 0;
    }
  }

  stopTransient() {
    this.windTarget = 0;
    this.stretchTarget = 0;
  }
}