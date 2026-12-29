export class InputManager {
  constructor() {
    this.keys = new Set();
    this.jumpQueued = false;
    this.onPauseToggle = null;
    this.onFlowAdjust = null;
    this.onGateTrigger = null;

    this.handleKeyDown = (event) => {
      const target = event.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", " ", "a", "d", "w", "p", "q", "e", "g"].includes(key)) {
        event.preventDefault();
      }
      if (key === "p" && !this.keys.has(key) && this.onPauseToggle) {
        this.onPauseToggle();
      }
      if ((key === "q" || key === "-" || key === "[") && this.onFlowAdjust) {
        this.onFlowAdjust(-10);
      }
      if ((key === "e" || key === "=" || key === "]") && this.onFlowAdjust) {
        this.onFlowAdjust(10);
      }
      if (key === "g" && !this.keys.has(key) && this.onGateTrigger) {
        this.onGateTrigger();
      }
      if (
        (key === "arrowup" || key === "w" || key === " ") &&
        !this.keys.has(key)
      ) {
        this.jumpQueued = true;
      }
      this.keys.add(key);
    };

    this.handleKeyUp = (event) => {
      this.keys.delete(event.key.toLowerCase());
    };
  }

  attach() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
  }

  detach() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
  }

  getHorizontalAxis() {
    const left = this.keys.has("arrowleft") || this.keys.has("a");
    const right = this.keys.has("arrowright") || this.keys.has("d");
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  consumeJump() {
    const jumped = this.jumpQueued;
    this.jumpQueued = false;
    return jumped;
  }
}
