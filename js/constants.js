export const GAME_STATES = Object.freeze({
  HOME: "HOME",
  PLAYING: "PLAYING",
  GAME_OVER: "GAME_OVER",
});

export const CONFIG = Object.freeze({
  canvas: {
    baseWidth: 1280,
    baseHeight: 720,
    maxDpr: 1.5,
  },
  snow: {
    count: 68,
    minSize: 2.1,
    maxSize: 7.6,
    minSpeed: 17,
    maxSpeed: 74,
    waveAmplitude: 10,
    waveFrequency: 0.75,
  },
  wind: {
    maxParticles: 190,
    idleSeconds: 0.24,
    maxIntensity: 1.0,
  },
  physics: {
    gravity: 650,
    drawPower: 10,
    maxDrawDistance: 200,
    groundFriction: 2.35,
    projectileRadius: 10,
    maxPredictionTime: 2.25,
    predictionStep: 0.075,
  },
  slingshot: {
    xRatio: 0.16,
    height: 142,
    reloadDuration: 0.34,
  },
  snowman: {
    maxActive: 2,
    spawnIntervalMin: 0.9,
    spawnIntervalMax: 1.55,
    baseSpeedMin: 82,
    baseSpeedMax: 112,
    speedPerPoint: 1.6,
    maxSpeed: 190,
    hitRadius: 23,
  },
  effects: {
    maxParticles: 420,
    fragmentCount: 19,
  },
  gameplay: {
    lives: 3,
    gameOverTransition: 0.85,
  },
  audio: {
    music: "./assets/audio/background-music.mp3",
    wind: "./assets/audio/wind-gust.mp3",
    stretch: "./assets/audio/slingshot-stretch.mp3",
    musicVolume: 0.36,
    windVolume: 0.37,
    stretchVolume: 0.32,
    fadeSpeed: 2.6,
  },
});

export const STORAGE_KEYS = Object.freeze({
  highScore: "winterSlingshot.highScore.v1",
    lastScore: "winterSlingshot.lastScore.v1",
  });

