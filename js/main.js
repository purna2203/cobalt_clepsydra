import { loadGameConfig, loadLevels } from "./config.js";
import { InputManager } from "./input.js";
import { AudioManager } from "./audio.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";

function createUI() {
  const scoreEl = document.getElementById("score-value");
  const timeEl = document.getElementById("time-value");
  const levelEl = document.getElementById("level-value");
  const finalScoreEl = document.getElementById("final-score");

  const overlays = {
    menu: document.getElementById("overlay-menu"),
    paused: document.getElementById("overlay-pause"),
    gameover: document.getElementById("overlay-gameover"),
  };

  return {
    updateHud(state) {
      scoreEl.textContent = String(state.score);
      timeEl.textContent = String(Math.ceil(state.timeLeft));
      levelEl.textContent = String(state.level);
    },
    setMode(mode, finalScore = 0) {
      Object.values(overlays).forEach((el) => el.classList.remove("is-visible"));
      if (overlays[mode]) {
        overlays[mode].classList.add("is-visible");
      }
      if (mode === "gameover") {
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

  document.getElementById("start-btn").addEventListener("click", () => game.start());
  document.getElementById("resume-btn").addEventListener("click", () => game.resume());
  document.getElementById("restart-btn").addEventListener("click", () => game.start());
  document.getElementById("play-again-btn").addEventListener("click", () => game.start());

  const muteBtn = document.getElementById("mute-btn");
  muteBtn.addEventListener("click", () => {
    const enabled = audio.toggle();
    muteBtn.textContent = enabled ? "SFX: ON" : "SFX: OFF";
  });
}

bootstrap();
