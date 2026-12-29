import { circleIntersectsRect } from "./physics.js";

export class MagneticOreManager {
  constructor(bounds) {
    this.bounds = bounds;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.tremorTimer = 7; // Seconds until next tremor
    this.tremorDuration = 0;
    this.tremorIntensity = 0;

    this.ores = [
      {
        x: 340,
        y: 255,
        baseX: 340,
        baseY: 255,
        radius: 18,
        fieldRadius: 72,
        ampX: 110,
        ampY: 18,
        freq: 0.9,
        phase: 0,
        hitGlow: 0,
      },
      {
        x: 620,
        y: 350,
        baseX: 620,
        baseY: 350,
        radius: 16,
        fieldRadius: 66,
        ampX: 95,
        ampY: 26,
        freq: 1.15,
        phase: Math.PI * 0.7,
        hitGlow: 0,
      },
    ];
  }

  update(dt, drops, playerRect, callbacks = {}) {
    this.time += dt;

    // Periodic tremor cycle
    if (this.tremorDuration > 0) {
      this.tremorDuration = Math.max(0, this.tremorDuration - dt);
      this.tremorIntensity = Math.min(1, this.tremorDuration / 0.8);
    } else {
      this.tremorIntensity = Math.max(0, this.tremorIntensity - dt * 2.5);
      this.tremorTimer -= dt;
      if (this.tremorTimer <= 0) {
        this.tremorDuration = 2.4;
        this.tremorTimer = 9 + Math.random() * 4;
        callbacks.onTremorStart?.();
      }
    }

    for (const ore of this.ores) {
      // Controlled patrol movement pattern
      ore.x = ore.baseX + Math.sin(this.time * ore.freq + ore.phase) * ore.ampX;
      ore.y = ore.baseY + Math.cos(this.time * ore.freq * 1.4 + ore.phase) * ore.ampY;
      ore.hitGlow = Math.max(0, ore.hitGlow - dt * 3);

      // Magnetic field pull & collision with water droplets
      for (const drop of drops) {
        if (drop.type !== "drop") continue;
        const dx = ore.x - drop.x;
        const dy = ore.y - drop.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.01 && dist < ore.fieldRadius) {
          const pull = (1 - dist / ore.fieldRadius) * (160 + this.tremorIntensity * 140);
          drop.vx = (drop.vx ?? 0) + (dx / dist) * pull * dt;
          drop.vy = (drop.vy ?? 0) + (dy / dist) * pull * dt;

          // Hard core collision deflects droplet
          const minDist = ore.radius + drop.radius;
          if (dist < minDist) {
            const nx = -dx / dist;
            const ny = -dy / dist;
            drop.x = ore.x + nx * (minDist + 1);
            drop.y = ore.y + ny * (minDist + 1);
            drop.vx = nx * 160;
            drop.vy = ny * 160;
            drop.bounces = (drop.bounces ?? 0) + 1;
            ore.hitGlow = 1;
            callbacks.onDropletDeflect?.(ore, drop);
          }
        }
      }

      // Collision with player miner
      if (circleIntersectsRect(ore, playerRect)) {
        if (ore.hitGlow <= 0.1) {
          ore.hitGlow = 1;
          callbacks.onPlayerHit?.(ore);
        }
      }
    }
  }

  getState() {
    return {
      ores: this.ores,
      tremorIntensity: this.tremorIntensity,
    };
  }
}

