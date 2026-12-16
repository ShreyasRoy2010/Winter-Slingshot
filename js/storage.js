const STORAGE_KEY = "winter-slingshot.player-records.v1";

const EMPTY_RECORDS = Object.freeze({ highScore: 0, lastScore: 0 });

export function loadPlayerRecords() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_RECORDS };
    const parsed = JSON.parse(raw);
    return {
      highScore: Number.isFinite(parsed.highScore) ? Math.max(0, parsed.highScore) : 0,
      lastScore: Number.isFinite(parsed.lastScore) ? Math.max(0, parsed.lastScore) : 0
    };
  } catch (error) {
    console.warn("Could not read Winter Slingshot records:", error);
    return { ...EMPTY_RECORDS };
  }
}

export function savePlayerMatch(score) {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const current = loadPlayerRecords();
  const next = {
    highScore: Math.max(current.highScore, safeScore),
    lastScore: safeScore
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.warn("Could not save Winter Slingshot records:", error);
  }
  return next;
}
