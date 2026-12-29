import { loadGameConfig, loadLevels } from "./config.js";
import { InputManager } from "./input.js";
import { AudioManager } from "./audio.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";
import { GAME_STATES } from "./states.js";

function createUI() {
  const scoreEl = document.getElementById("score-value");
  const timeEl = document.getElementById("time-value");
  const levelEl = document.getElementById("level-value");
  const flowEl = document.getElementById("flow-value");
  const finalScoreEl = document.getElementById("final-score");

  const overlays = {
    [GAME_STATES.MENU]: document.getElementById("overlay-menu"),
    [GAME_STATES.HOWTO]: document.getElementById("overlay-howto"),
    [GAME_STATES.SETTINGS]: document.getElementById("overlay-settings"),
    [GAME_STATES.PAUSED]: document.getElementById("overlay-pause"),
    [GAME_STATES.GAMEOVER]: document.getElementById("overlay-gameover"),
  };

  return {
    updateHud(state) {
      scoreEl.textContent = String(state.score);
      timeEl.textContent = String(Math.ceil(state.timeLeft));
      levelEl.textContent = String(state.level);
      if (flowEl && state.siphon) {
        flowEl.textContent = `${Math.round(state.siphon.flowRate)}%`;
      }
    },
    setMode(mode, finalScore = 0) {
      Object.values(overlays).forEach((el) => el?.classList.remove("is-visible"));
      if (overlays[mode]) {
        overlays[mode].classList.add("is-visible");
      }
      if (mode === GAME_STATES.GAMEOVER) {
        finalScoreEl.textContent = String(finalScore);
      }
    },
  };
}

async function bootstrap() {
  const [config, levels] = await Promise.all([loadGameConfig(), loadLevels()]);
  const canvas = document.getElementById("game-canvas");

  const input = new InputManager();
  input.attach();

  const audio = new AudioManager(config.audio);
  const renderer = new Renderer(canvas, config.canvas);
  const ui = createUI();

  const game = new Game({ config, levels, renderer, input, audio, ui });
  renderer.render(game.getRenderState());

  window.addEventListener("resize", () => {
    renderer.resize();
    renderer.render(game.getRenderState());
  });

  // Main menu navigation
  document.getElementById("start-btn").addEventListener("click", () => game.start());
  document.getElementById("howto-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.HOWTO);
  });
  document.getElementById("settings-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.SETTINGS);
  });
  document.getElementById("exit-btn").addEventListener("click", () => {
    window.close();
    game.states.set(GAME_STATES.MENU);
  });

  // Sub-screens back to menu
  document.getElementById("howto-back-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.MENU);
  });
  document.getElementById("settings-back-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.MENU);
  });

  // Pause & Game Over navigation
  document.getElementById("resume-btn").addEventListener("click", () => game.resume());
  document.getElementById("restart-btn").addEventListener("click", () => game.start());
  document.getElementById("pause-menu-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.MENU);
  });
  document.getElementById("play-again-btn").addEventListener("click", () => game.start());
  document.getElementById("gameover-menu-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.MENU);
  });

  // Audio controls
  const muteBtn = document.getElementById("mute-btn");
  const sfxToggle = document.getElementById("sfx-toggle");
  const volumeRange = document.getElementById("volume-range");

  // Siphon flow controls
  document.getElementById("flow-dec-btn").addEventListener("click", () => {
    game.siphon.adjustFlow(-10);
    ui.updateHud(game.getRenderState());
    renderer.render(game.getRenderState());
  });
  document.getElementById("flow-inc-btn").addEventListener("click", () => {
    game.siphon.adjustFlow(10);
    ui.updateHud(game.getRenderState());
    renderer.render(game.getRenderState());
  });

  const syncAudioUI = () => {
    muteBtn.textContent = audio.enabled ? "SFX: ON" : "SFX: OFF";
    sfxToggle.checked = audio.enabled;
  };
  syncAudioUI();

  muteBtn.addEventListener("click", () => {
    audio.toggle();
    syncAudioUI();
  });

  sfxToggle.addEventListener("change", () => {
    audio.enabled = sfxToggle.checked;
    syncAudioUI();
  });

  volumeRange.value = String(audio.masterVolume);
  volumeRange.addEventListener("input", () => {
    audio.masterVolume = Number(volumeRange.value);
  });
}

bootstrap();
