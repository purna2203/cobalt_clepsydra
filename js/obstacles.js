import { integrateMotion, circleIntersectsRect } from "./physics.js";

export class ObstacleManager {
  constructor(config, bounds) {
    this.config = config;
    this.bounds = bounds;
    this.items = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 0;
  }

  spawn(levelDef) {
    const isHazard = Math.random() < (levelDef.hazardChance ?? 0.22);
    const radius = isHazard ? this.config.dropRadius + 2 : this.config.dropRadius;
    const speed = this.config.baseDropSpeed * levelDef.speedMultiplier * (isHazard ? 1.15 : 1);

    this.items.push({
      type: isHazard ? "hazard" : "drop",
      x: radius + Math.random() * (this.bounds.width - radius * 2),
      y: -radius,
      vx: 0,
      vy: speed,
      radius,
    });
  }

  update(dt, levelDef, playerRect, callbacks = {}) {
    this.spawnTimer += dt;
    if (this.spawnTimer >= levelDef.spawnInterval) {
      this.spawnTimer = 0;
      this.spawn(levelDef);
    }

    this.items = this.items.filter((item) => {
      integrateMotion(item, dt);

      if (circleIntersectsRect(item, playerRect)) {
        if (item.type === "hazard") {
          callbacks.onHazardHit?.(item);
        } else {
          callbacks.onDropCatch?.(item);
        }
        return false;
      }

      return item.y - item.radius < this.bounds.height;
    });
  }
}

