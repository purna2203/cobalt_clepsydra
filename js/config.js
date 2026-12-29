export const DEFAULT_CONFIG = {
  title: "Cobalt Clepsydra",
  canvas: {
    width: 960,
    height: 540,
  },
  gameplay: {
    initialTime: 60,
    playerSpeed: 460,
    playerWidth: 110,
    playerHeight: 20,
    spawnInterval: 0.75,
    baseDropSpeed: 190,
    dropRadius: 11,
    pointsPerDrop: 10,
    bonusTimePerCatch: 0.6,
  },
  audio: {
    enabled: true,
    masterVolume: 0.2,
  },
};

export async function loadGameConfig() {
  try {
    const response = await fetch("config/game.config.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const loaded = await response.json();
    return {
      ...DEFAULT_CONFIG,
      ...loaded,
      canvas: { ...DEFAULT_CONFIG.canvas, ...(loaded.canvas || {}) },
      gameplay: { ...DEFAULT_CONFIG.gameplay, ...(loaded.gameplay || {}) },
      audio: { ...DEFAULT_CONFIG.audio, ...(loaded.audio || {}) },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function loadLevels() {
  try {
    const response = await fetch("config/levels.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    return Array.isArray(data.levels) ? data.levels : [];
  } catch {
    return [
      { level: 1, name: "Shallow Basin", scoreThreshold: 0, speedMultiplier: 1.0, spawnInterval: 0.75 },
      { level: 2, name: "Tidal Lock", scoreThreshold: 100, speedMultiplier: 1.25, spawnInterval: 0.6 },
      { level: 3, name: "Abyssal Flow", scoreThreshold: 250, speedMultiplier: 1.55, spawnInterval: 0.45 },
    ];
  }
}

