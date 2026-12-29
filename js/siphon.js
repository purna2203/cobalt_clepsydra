import { clamp } from "./physics.js";

export class SiphonSystem {
  constructor() {
    this.capacity = 100; // Maximum capacity per vessel (%)
    this.maxTransferPerSec = 15; // Max transfer rate at 100% valve (%)
    this.reset();
  }

  reset() {
    this.vesselA = 100; // Source vessel (%)
    this.vesselB = 20;  // Target vessel (%)
    this.totalVolume = this.vesselA + this.vesselB;

    this.flowRate = 30;        // Target meter setting (0 - 100%)
    this.displayFlowRate = 30; // Smoothly interpolated meter value
    this.displayVesselA = this.vesselA;
    this.displayVesselB = this.vesselB;
    this.currentRate = 0;      // Actual instantaneous transfer rate (%/s)

    this.dripTimer = 0;
    this.drips = [];
  }

  adjustFlow(delta) {
    const safeDelta = Number.isFinite(delta) ? delta : 0;
    this.flowRate = clamp(Math.round(this.flowRate + safeDelta), 0, 100);
    return this.flowRate;
  }

  setFlow(value) {
    const safeVal = Number.isFinite(value) ? value : this.flowRate;
    this.flowRate = clamp(Math.round(safeVal), 0, 100);
    return this.flowRate;
  }

  update(dt) {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);

    // Smooth meter interpolation
    this.displayFlowRate += (this.flowRate - this.displayFlowRate) * Math.min(1, 10 * safeDt);

    // Hydrostatic pressure factor based on remaining water in source vessel
    const headFactor = clamp(this.vesselA / this.capacity, 0, 1);
    const effectiveValve = this.displayFlowRate / 100;
    const canFlow = this.vesselA > 0 && this.vesselB < this.capacity && effectiveValve > 0.005;

    if (canFlow) {
      const requestedRate = effectiveValve * this.maxTransferPerSec * (0.45 + 0.55 * headFactor);
      const maxAvailable = Math.min(this.vesselA, this.capacity - this.vesselB);
      const actualTransfer = clamp(requestedRate * safeDt, 0, maxAvailable);

      this.vesselA = clamp(this.vesselA - actualTransfer, 0, this.capacity);
      this.vesselB = clamp(this.totalVolume - this.vesselA, 0, this.capacity);
      this.currentRate = safeDt > 0 ? actualTransfer / safeDt : 0;

      // Spawn drips proportional to actual transfer speed
      const intensity = clamp(this.currentRate / this.maxTransferPerSec, 0.05, 1);
      const interval = Math.max(0.08, 0.55 - intensity * 0.45);
      this.dripTimer += safeDt;
      if (this.dripTimer >= interval) {
        this.dripTimer = 0;
        this.drips.push({
          t: 0,
          speed: 0.45 + intensity * 1.15,
          r: 2.5 + intensity * 2,
        });
      }
    } else {
      this.currentRate = 0;
    }

    // Smooth visual interpolation for water levels
    this.displayVesselA += (this.vesselA - this.displayVesselA) * Math.min(1, 12 * safeDt);
    this.displayVesselB += (this.vesselB - this.displayVesselB) * Math.min(1, 12 * safeDt);

    // Strict bounds safety guard
    this.vesselA = clamp(this.vesselA, 0, this.capacity);
    this.vesselB = clamp(this.vesselB, 0, this.capacity);

    // Advance drips
    this.drips = this.drips.filter((d) => {
      d.t += d.speed * safeDt;
      return d.t < 1;
    });
  }

  getState() {
    return {
      vesselA: this.displayVesselA,
      vesselB: this.displayVesselB,
      exactVesselA: this.vesselA,
      exactVesselB: this.vesselB,
      flowRate: this.displayFlowRate,
      targetFlowRate: this.flowRate,
      currentRate: this.currentRate,
      drips: this.drips,
    };
  }
}
