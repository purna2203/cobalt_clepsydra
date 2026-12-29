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
  const lcScoreEl = document.getElementById("level-complete-score");

  const teleVesselA = document.getElementById("tele-vessel-a");
  const teleVesselB = document.getElementById("tele-vessel-b");
  const teleTarget = document.getElementById("tele-target-range");
  const teleFlowRate = document.getElementById("tele-flow-rate");
  const teleFlowFill = document.getElementById("tele-flow-fill");
  const teleGate = document.getElementById("tele-gate-status");
  const teleObj = document.getElementById("tele-objective-text");

  const overlays = {
    [GAME_STATES.MENU]: document.getElementById("overlay-menu"),
    [GAME_STATES.HOWTO]: document.getElementById("overlay-howto"),
    [GAME_STATES.SETTINGS]: document.getElementById("overlay-settings"),
    [GAME_STATES.PAUSED]: document.getElementById("overlay-pause"),
    [GAME_STATES.LEVEL_COMPLETE]: document.getElementById("overlay-level-complete"),
    [GAME_STATES.GAMEOVER]: document.getElementById("overlay-gameover"),
  };

  return {
    updateHud(state) {
      scoreEl.textContent = String(state.score);
      timeEl.textContent = String(Math.ceil(state.timeLeft));
      levelEl.textContent = String(state.level);

      if (state.siphon) {
        const flowPct = Math.round(state.siphon.flowRate);
        if (flowEl) flowEl.textContent = `${flowPct}%`;
        if (teleVesselA) teleVesselA.textContent = `${Math.round(state.siphon.vesselA)}%`;
        if (teleVesselB) teleVesselB.textContent = `${Math.round(state.siphon.vesselB)}%`;
        if (teleFlowRate) teleFlowRate.textContent = `${(state.siphon.currentRate ?? 0).toFixed(1)} L/s`;
        if (teleFlowFill) teleFlowFill.style.width = `${flowPct}%`;
      }

      if (Array.isArray(state.gates) && state.gates.length > 0) {
        const g0 = state.gates[0];
        if (teleTarget) teleTarget.textContent = `Target: ${g0.minTarget}–${g0.maxTarget}%`;
        if (teleGate) {
          const anyOpen = state.gates.some((g) => g.status === "open");
          const anyReady = state.gates.some((g) => g.status === "ready");
          teleGate.classList.remove("is-locked", "is-ready", "is-open");
          if (anyOpen) {
            teleGate.classList.add("is-open");
            teleGate.textContent = "OPEN";
          } else if (anyReady) {
            teleGate.classList.add("is-ready");
            teleGate.textContent = "READY [G]";
          } else {
            teleGate.classList.add("is-locked");
            teleGate.textContent = "LOCKED";
          }
        }
      }

      if (teleObj) {
        const catches = state.reboundCatches ?? 0;
        const goal = state.reboundGoal ?? 3;
        teleObj.textContent = `Rebounds: ${catches}/${goal} • Match target & press [G]`;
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
      if (mode === GAME_STATES.LEVEL_COMPLETE && lcScoreEl) {
        lcScoreEl.textContent = String(finalScore);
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

  // Pause, Level Complete & Game Over navigation
  document.getElementById("resume-btn").addEventListener("click", () => game.resume());
  document.getElementById("restart-btn").addEventListener("click", () => game.restartLevel());
  document.getElementById("pause-menu-btn").addEventListener("click", () => {
    game.states.set(GAME_STATES.MENU);
  });
  document.getElementById("next-level-btn").addEventListener("click", () => game.nextLevel());
  document.getElementById("lc-restart-btn").addEventListener("click", () => game.restartLevel());
  document.getElementById("lc-menu-btn").addEventListener("click", () => {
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
