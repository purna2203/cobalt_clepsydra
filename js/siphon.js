import { clamp } from "./physics.js";

export class SiphonSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.vesselA = 100; // Source vessel (%)
    this.vesselB = 20;  // Receiving vessel (%)
    this.flowRate = 30; // Controlled siphon flow rate (0 - 100%)
    this.maxTransferPerSec = 14; // % per second at 100% flow
    this.dripTimer = 0;
    this.drips = [];
  }

  adjustFlow(delta) {
    this.flowRate = clamp(this.flowRate + delta, 0, 100);
    return this.flowRate;
  }

  setFlow(value) {
    this.flowRate = clamp(value, 0, 100);
    return this.flowRate;
  }

  update(dt) {
    const canFlow = this.vesselA > 0 && this.vesselB < 100 && this.flowRate > 0;
    if (canFlow) {
      const amount = (this.flowRate / 100) * this.maxTransferPerSec * dt;
      const actual = Math.min(amount, this.vesselA, 100 - this.vesselB);
      this.vesselA -= actual;
      this.vesselB += actual;

      // Spawn visual siphon drips along the connecting pipe
      const interval = Math.max(0.08, 0.55 - (this.flowRate / 100) * 0.45);
      this.dripTimer += dt;
      if (this.dripTimer >= interval) {
        this.dripTimer = 0;
        this.drips.push({
          t: 0, // progress along pipe 0 -> 1
          speed: 0.45 + (this.flowRate / 100) * 1.1,
          r: 2.5 + (this.flowRate / 100) * 2,
        });
      }
    }

    // Advance drips
    this.drips = this.drips.filter((d) => {
      d.t += d.speed * dt;
      return d.t < 1;
    });
  }

  getState() {
    return {
      vesselA: this.vesselA,
      vesselB: this.vesselB,
      flowRate: this.flowRate,
      drips: this.drips,
    };
  }
}

