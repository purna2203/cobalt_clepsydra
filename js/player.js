import { clamp } from "./physics.js";

export class Player {
  constructor(config, bounds) {
    this.bounds = bounds;
    this.width = 40;
    this.height = 58;
    this.speed = config.playerSpeed ?? 340;
    this.gravity = 1400;
    this.jumpForce = 560;

    // Playable mine interior bounds (inside rocky walls & above floor grate)
    this.minX = 52;
    this.maxX = bounds.width - 52 - this.width;
    this.floorY = bounds.height - 18 - this.height;

    this.reset();
  }

  reset() {
    this.x = (this.bounds.width - this.width) / 2;
    this.y = this.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.state = "idle";
    this.animTime = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.particles = [];
  }

  spawnDust(count = 5) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.x + this.width / 2 + (Math.random() - 0.5) * 20,
        y: this.y + this.height - 2,
        vx: (Math.random() - 0.5) * 110,
        vy: -20 - Math.random() * 55,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        r: 2.5 + Math.random() * 2.5,
      });
    }
  }

  update(dt, axis, jumpPressed = false) {
    let didJump = false;

    // Horizontal acceleration & friction
    const targetVx = axis * this.speed;
    const accel = this.grounded ? 14 : 8;
    this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
    if (Math.abs(this.vx) < 2 && axis === 0) this.vx = 0;

    if (axis !== 0) {
      this.facing = axis > 0 ? 1 : -1;
    }

    // Jump
    if (jumpPressed && this.grounded) {
      this.vy = -this.jumpForce;
      this.grounded = false;
      this.squashX = 0.82;
      this.squashY = 1.22;
      this.spawnDust(6);
      didJump = true;
    }

    // Gravity
    this.vy += this.gravity * dt;

    // Integrate & clamp within mine boundaries
    this.x = clamp(this.x + this.vx * dt, this.minX, this.maxX);
    this.y += this.vy * dt;

    // Floor collision
    if (this.y >= this.floorY) {
      if (!this.grounded && this.vy > 180) {
        this.squashX = 1.24;
        this.squashY = 0.78;
        this.spawnDust(7);
      }
      this.y = this.floorY;
      this.vy = 0;
      this.grounded = true;
    }

    // Relax squash & stretch smoothly
    this.squashX += (1 - this.squashX) * Math.min(1, 14 * dt);
    this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);

    // Animation state
    if (!this.grounded) {
      this.state = this.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(this.vx) > 25) {
      this.state = "run";
      this.animTime += dt * 11;
    } else {
      this.state = "idle";
      this.animTime += dt * 3;
    }

    // Update movement dust particles
    this.particles = this.particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });

    return didJump;
  }

  getRect() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      facing: this.facing,
      state: this.state,
      animTime: this.animTime,
      squashX: this.squashX,
      squashY: this.squashY,
      particles: this.particles,
    };
  }
}
