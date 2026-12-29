export class InputManager {
  constructor() {
    this.keys = new Set();
    this.onPauseToggle = null;

    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", " ", "a", "d", "p"].includes(key)) {
        event.preventDefault();
      }
      if ((key === "p" || key === " ") && !this.keys.has(key) && this.onPauseToggle) {
        this.onPauseToggle();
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
}

