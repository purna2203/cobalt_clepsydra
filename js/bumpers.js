import { clamp } from "./physics.js";

export class BumperManager {
  constructor() {
    this.bumpers = [
      // Left upper deflector guiding drops toward center
      { x1: 210, y1: 225, x2: 335, y2: 270, restitution: 0.88, hitGlow: 0 },
      // Right upper deflector guiding drops toward center-left
      { x1: 625, y1: 270, x2: 750, y2: 225, restitution: 0.88, hitGlow: 0 },
      // Center angled baffle (blocks direct straight drops into target vessel)
      { x1: 420, y1: 318, x2: 540, y2: 356, restitution: 0.9, hitGlow: 0 },
      // Lower left rebound wall
      { x1: 185, y1: 392, x2: 300, y2: 352, restitution: 0.9, hitGlow: 0 },
      // Lower right rebound wall angled toward target vessel
      { x1: 660, y1: 365, x2: 775, y2: 412, restitution: 0.9, hitGlow: 0 },
    ];
  }

  reset() {
    for (const b of this.bumpers) {
      b.hitGlow = 0;
    }
  }

  update(dt, drops, onRebound) {
    // Decay glow smoothly
    for (const b of this.bumpers) {
      b.hitGlow = Math.max(0, b.hitGlow - dt * 3.2);
    }

    for (const drop of drops) {
      if (drop.type !== "drop") continue;

      for (const b of this.bumpers) {
        const abx = b.x2 - b.x1;
        const aby = b.y2 - b.y1;
        const abLenSq = abx * abx + aby * aby;
        if (abLenSq === 0) continue;

        const t = clamp(
          ((drop.x - b.x1) * abx + (drop.y - b.y1) * aby) / abLenSq,
          0,
          1
        );
        const cx = b.x1 + t * abx;
        const cy = b.y1 + t * aby;

        const dx = drop.x - cx;
        const dy = drop.y - cy;
        const distSq = dx * dx + dy * dy;
        const hitDist = drop.radius + 5; // half-thickness of bumper = 5px

        if (distSq <= hitDist * hitDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          // Push droplet out of the bumper surface
          const overlap = hitDist - dist;
          drop.x += nx * (overlap + 0.5);
          drop.y += ny * (overlap + 0.5);

          // Reflect velocity vector off the bumper normal
          const vx = drop.vx ?? 0;
          const vy = drop.vy ?? 0;
          const dot = vx * nx + vy * ny;
          if (dot < 0) {
            drop.vx = (vx - 2 * dot * nx) * b.restitution;
            drop.vy = (vy - 2 * dot * ny) * b.restitution;
            drop.bounces = (drop.bounces ?? 0) + 1;
            b.hitGlow = 1;
            onRebound?.(drop, b);
          }
        }
      }
    }
  }
}

