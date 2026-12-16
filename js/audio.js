const AUDIO_PATHS = Object.freeze({
  music: "./assets/audio/background-music.mp3",
  wind: "./assets/audio/wind-gust.mp3",
  stretch: "./assets/audio/slingshot-stretch.mp3"
});

export class AudioManager {
  constructor() {
    this.music = this.createAudio(AUDIO_PATHS.music, true, 0.28);
    this.wind = this.createAudio(AUDIO_PATHS.wind, true, 0);
    this.stretch = this.createAudio(AUDIO_PATHS.stretch, false, 0.32);
    this.windActive = false;
    this.windTargetVolume = 0;
    this.musicStarted = false;
  }

  createAudio(source, loop, volume) {
    const audio = new Audio(source);
    audio.loop = loop;
    audio.preload = "none";
    audio.volume = volume;
    audio.addEventListener("error", () => {
      // Missing optional audio files must never interrupt the game.
      audio.dataset.unavailable = "true";
    });
    return audio;
  }

  async unlock() {
    if (!this.musicStarted) {
      this.musicStarted = true;
      try {
        await this.music.play();
      } catch (error) {
        // Browsers can still reject playback; a later user gesture may retry.
        this.musicStarted = false;
      }
    } else if (this.music.paused && this.music.dataset.unavailable !== "true") {
      try { await this.music.play(); } catch (_) { /* Optional sound. */ }
    }
  }

  setWindActive(active) {
    this.windActive = Boolean(active);
    this.windTargetVolume = this.windActive ? 0.24 : 0;
    if (this.windActive && this.wind.paused && this.wind.dataset.unavailable !== "true") {
      this.wind.play().catch(() => {});
    }
  }

  playStretch(volume = 0.32) {
    if (this.stretch.dataset.unavailable === "true") return;
    this.stretch.volume = Math.max(0, Math.min(1, volume));
    try {
      this.stretch.currentTime = 0;
      this.stretch.play().catch(() => {});
    } catch (_) {
      // Playback support is optional.
    }
  }

  update(deltaTime) {
    const fadeSpeed = 1.8;
    const difference = this.windTargetVolume - this.wind.volume;
    this.wind.volume += Math.sign(difference) * Math.min(Math.abs(difference), fadeSpeed * deltaTime);
    if (!this.windActive && this.wind.volume <= 0.005 && !this.wind.paused) {
      this.wind.pause();
      try { this.wind.currentTime = 0; } catch (_) { /* Ignore unsupported seeks. */ }
    }
  }
}
