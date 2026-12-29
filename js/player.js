import { clamp } from "./physics.js";

export class Player {
  constructor(config, bounds) {
    this.bounds = bounds;
    this.width = config.playerWidth ?? 110;
    this.height = config.playerHeight ?? 20;
    this.speed = config.playerSpeed ?? 460;
    this.x = (bounds.width - this.width) / 2;
    this.y = bounds.height - 48;
    this.vx = 0;
  }

  reset() {
    this.x = (this.bounds.width - this.width) / 2;
    this.y = this.bounds.height - 48;
    this.vx = 0;
  }

  update(dt, axis) {
    this.vx = axis * this.speed;
    this.x = clamp(this.x + this.vx * dt, 0, this.bounds.width - this.width);
  }

  getRect() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }
}

