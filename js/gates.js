export class GateManager {
  constructor() {
    this.gates = [
      {
        id: "A",
        label: "GATE A",
        vesselKey: "exactVesselA",
        minTarget: 45,
        maxTarget: 75,
        x: 148,
        y: 186,
        width: 58,
        height: 14,
        open: false,
        openProgress: 0,
        status: "locked", // "locked" | "ready" | "open" | "error"
        feedbackTimer: 0,
      },
      {
        id: "B",
        label: "GATE B",
        vesselKey: "exactVesselB",
        minTarget: 45,
        maxTarget: 75,
        x: 960 - 148 - 58,
        y: 186,
        width: 58,
        height: 14,
        open: false,
        openProgress: 0,
        status: "locked",
        feedbackTimer: 0,
      },
    ];
  }

  reset() {
    for (const g of this.gates) {
      g.open = false;
      g.openProgress = 0;
      g.status = "locked";
      g.feedbackTimer = 0;
      g.minTarget = 45;
      g.maxTarget = 75;
    }
  }

  setLevelDifficulty(level) {
    const isLevel2 = level >= 2;
    for (const g of this.gates) {
      g.minTarget = isLevel2 ? 52 : 45;
      g.maxTarget = isLevel2 ? 68 : 75;
    }
  }

  isConditionMet(gate, siphonState) {
    const level = siphonState?.[gate.vesselKey] ?? 0;
    return level >= gate.minTarget && level <= gate.maxTarget;
  }

  tryToggleGates(siphonState, callbacks = {}) {
    let anyOpened = false;
    let anyFailed = false;

    for (const g of this.gates) {
      if (this.isConditionMet(g, siphonState)) {
        if (!g.open) {
          g.open = true;
          g.status = "open";
          g.feedbackTimer = 0.6;
          anyOpened = true;
          callbacks.onOpen?.(g);
        }
      } else {
        g.open = false;
        g.status = "error";
        g.feedbackTimer = 0.7;
        anyFailed = true;
        callbacks.onFail?.(g);
      }
    }

    return { anyOpened, anyFailed };
  }

  update(dt, siphonState, callbacks = {}) {
    for (const g of this.gates) {
      const met = this.isConditionMet(g, siphonState);

      if (g.feedbackTimer > 0) {
        g.feedbackTimer = Math.max(0, g.feedbackTimer - dt);
      }

      // Automatically close when the timing/water-level condition is no longer satisfied
      if (g.open && !met) {
        g.open = false;
        g.status = "locked";
        g.feedbackTimer = 0.5;
        callbacks.onAutoClose?.(g);
      }

      // Update status indicator
      if (g.status === "error" && g.feedbackTimer <= 0) {
        g.status = met ? "ready" : "locked";
      } else if (!g.open && g.status !== "error") {
        g.status = met ? "ready" : "locked";
      }

      // Smooth slide animation (0 = closed, 1 = open)
      const target = g.open ? 1 : 0;
      g.openProgress += (target - g.openProgress) * Math.min(1, 10 * dt);
    }
  }
}

