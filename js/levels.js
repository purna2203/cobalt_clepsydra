export class LevelManager {
  constructor(levels = [], defaultInterval = 0.75) {
    this.levels = levels.length
      ? [...levels].sort((a, b) => a.scoreThreshold - b.scoreThreshold)
      : [
          {
            level: 1,
            name: "Shallow Basin",
            scoreThreshold: 0,
            speedMultiplier: 1.0,
            spawnInterval: defaultInterval,
            hazardChance: 0.2,
          },
        ];
    this.current = this.levels[0];
  }

  reset() {
    this.current = this.levels[0];
    return this.current;
  }

  getLevelForScore(score) {
    let active = this.levels[0];
    for (const lvl of this.levels) {
      if (score >= lvl.scoreThreshold) {
        active = lvl;
      }
    }
    const leveledUp = active.level !== this.current.level;
    this.current = active;
    return { levelDef: active, leveledUp };
  }
}

