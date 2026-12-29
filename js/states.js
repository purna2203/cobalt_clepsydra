export const GAME_STATES = Object.freeze({
  MENU: "menu",
  HOWTO: "howto",
  SETTINGS: "settings",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  GAMEOVER: "gameover",
});

export class GameStateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.state = initialState;
    this.listeners = new Set();
  }

  get() {
    return this.state;
  }

  is(state) {
    return this.state === state;
  }

  set(nextState, payload = null) {
    if (this.state === nextState) return;
    const prevState = this.state;
    this.state = nextState;
    for (const listener of this.listeners) {
      listener(nextState, prevState, payload);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
