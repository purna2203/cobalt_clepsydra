export class Game {
  constructor({ config, levels, renderer, input, audio, ui }) {
    this.config = config;
    this.renderer = renderer;
    this.input = input;
    this.audio = audio;
    this.ui = ui;

    this.bounds = {
      width: config.canvas.width,
      height: config.canvas.height,
    };

    this.player = new Player(config.gameplay, this.bounds);
    this.obstacles = new ObstacleManager(config.gameplay, this.bounds);
    this.bumpers = new BumperManager();
    this.gates = new GateManager();
    this.magneticOres = new MagneticOreManager(this.bounds);
    this.levels = new LevelManager(levels, config.gameplay.spawnInterval);
    this.siphon = new SiphonSystem();
    this.states = new GameStateManager(GAME_STATES.MENU);

    this.score = 0;
    this.timeLeft = config.gameplay.initialTime;
    this.currentLevelNumber = 1;
    this.unlockedLevel = 1;
    this.reboundCatches = 0;
    this.reboundGoal = 3;
    this.rafId = null;
    this.lastTime = 0;

    this.states.subscribe((nextState, _prevState, payload) => {
      this.ui.setMode(nextState, payload?.finalScore ?? this.score);
    });

    this.input.onPauseToggle = () => {
      if (this.states.is(GAME_STATES.PLAYING)) {
        this.pause();
      } else if (this.states.is(GAME_STATES.PAUSED)) {
        this.resume();
      }
    };

    this.input.onFlowAdjust = (delta) => {
      this.siphon.adjustFlow(delta);
      this.ui.updateHud(this.getRenderState());
    };

    this.input.onGateTrigger = () => {
      if (!this.states.is(GAME_STATES.PLAYING)) return;
      this.gates.tryToggleGates(this.siphon.getState(), {
        onOpen: () => {
          this.score += 25;
          this.audio.playLevelUp();

          // Unlock & show Level Complete when Level 1 rebound + gate objective is met
          if (this.currentLevelNumber === 1 && this.reboundCatches >= this.reboundGoal) {
            this.unlockedLevel = 2;
            this.score += 50;
            if (this.rafId !== null) {
              cancelAnimationFrame(this.rafId);
              this.rafId = null;
            }
            this.states.set(GAME_STATES.LEVEL_COMPLETE, { finalScore: this.score });
          } else if (this.currentLevelNumber === 2 && this.reboundCatches >= this.reboundGoal) {
            // Level 2 completion celebration
            this.score += 100;
            if (this.rafId !== null) {
              cancelAnimationFrame(this.rafId);
              this.rafId = null;
            }
            this.states.set(GAME_STATES.LEVEL_COMPLETE, { finalScore: this.score });
          }
        },
        onFail: () => {
          this.audio.playGateFail();
          this.timeLeft = Math.max(0, this.timeLeft - 5);
          if (this.timeLeft <= 0) {
            this.gameOver();
          }
        },
      });
    };
  }

  getRenderState() {
    return {
      score: this.score,
      timeLeft: this.timeLeft,
      level: this.currentLevelNumber,
      unlockedLevel: this.unlockedLevel,
      reboundCatches: this.reboundCatches,
      reboundGoal: this.reboundGoal,
      player: this.player.getRect(),
      obstacles: this.obstacles.items,
      bumpers: this.bumpers.bumpers,
      gates: this.gates.gates,
      magnetic: this.magneticOres.getState(),
      siphon: this.siphon.getState(),
    };
  }

  start() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.score = 0;
    this.timeLeft = this.config.gameplay.initialTime;
    this.currentLevelNumber = 1;
    this.reboundCatches = 0;
    this.reboundGoal = 3;
    this.player.reset();
    this.obstacles.reset();
    this.bumpers.reset();
    this.gates.reset();
    this.magneticOres.reset();
    this.levels.reset();
    this.siphon.reset();

    this.states.set(GAME_STATES.PLAYING);
    this.ui.updateHud(this.getRenderState());
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  pause() {
    if (!this.states.is(GAME_STATES.PLAYING)) return;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.states.set(GAME_STATES.PAUSED);
  }

  restartLevel() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.timeLeft = this.config.gameplay.initialTime;
    this.reboundCatches = 0;
    this.reboundGoal = this.currentLevelNumber === 1 ? 3 : 5;
    this.player.reset();
    this.obstacles.reset();
    this.bumpers.reset();
    this.gates.reset();
    this.gates.setLevelDifficulty(this.currentLevelNumber);
    this.magneticOres.reset();
    this.siphon.reset();

    this.states.set(GAME_STATES.PLAYING);
    this.ui.updateHud(this.getRenderState());
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  nextLevel() {
    this.currentLevelNumber = Math.min(2, this.unlockedLevel);
    this.restartLevel();
  }

  resume() {
    if (!this.states.is(GAME_STATES.PAUSED)) return;
    this.states.set(GAME_STATES.PLAYING);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  gameOver() {
    this.audio.playGameOver();
    this.states.set(GAME_STATES.GAMEOVER, { finalScore: this.score });
  }

  loop(now) {
    if (!this.states.is(GAME_STATES.PLAYING)) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.update(dt);
    const renderState = this.getRenderState();
    this.renderer.render(renderState);
    this.ui.updateHud(renderState);

    if (this.states.is(GAME_STATES.PLAYING)) {
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  update(dt) {
    const g = this.config.gameplay;
    const levelDef =
      this.levels.levels.find((l) => l.level === this.currentLevelNumber) ||
      this.levels.current;

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.gameOver();
      return;
    }

    const axis = this.input.getHorizontalAxis();
    const jumpPressed = this.input.consumeJump();
    const didJump = this.player.update(dt, axis, jumpPressed);
    if (didJump) {
      this.audio.playTone(340, 0.09, "triangle");
    }

    // Level 1 is a calm single-screen intro; magnetic tremors activate from Level 2+
    if (levelDef.enableTremors) {
      this.magneticOres.update(dt, this.obstacles.items, this.player.getRect(), {
        onTremorStart: () => {
          this.audio.playTone(95, 0.25, "sawtooth");
        },
        onDropletDeflect: () => {
          this.audio.playTone(540, 0.04, "sine");
        },
        onPlayerHit: () => {
          this.timeLeft = Math.max(0, this.timeLeft - 3);
          this.audio.playTone(140, 0.14, "square");
        },
      });
    } else {
      this.magneticOres.tremorIntensity = 0;
    }

    // Tremors disturb siphon timing briefly
    const tremor = levelDef.enableTremors ? this.magneticOres.tremorIntensity : 0;
    const siphonDt = tremor > 0.1 ? dt * (1 + Math.sin(performance.now() * 0.03) * 0.45 * tremor) : dt;
    this.siphon.update(siphonDt);

    // Update interactive vessel gates & auto-close when target window passes
    this.gates.update(dt, this.siphon.getState(), {
      onAutoClose: () => {
        this.audio.playTone(260, 0.1, "square");
      },
    });

    // Check droplet rebounds against angled bumper walls
    this.bumpers.update(dt, this.obstacles.items, () => {
      this.audio.playTone(480, 0.05, "sine");
    });

    this.obstacles.update(dt, levelDef, this.player.getRect(), {
      onDropCatch: (drop) => {
        // Rebound requirement: only rebounded drops grant full points & count toward level goal
        const rebounded = (drop.bounces ?? 0) >= 1;
        if (rebounded) {
          this.reboundCatches += 1;
        }
        this.score += rebounded ? g.pointsPerDrop : Math.floor(g.pointsPerDrop * 0.2);
        this.timeLeft = Math.min(
          g.initialTime,
          this.timeLeft + (rebounded ? g.bonusTimePerCatch : 0.15)
        );
        this.audio.playCatch();
      },
      onHazardHit: () => {
        this.timeLeft = Math.max(0, this.timeLeft - 4);
        this.audio.playGameOver();
      },
    });
  }
}

import { Player } from "./player.js";
import { ObstacleManager } from "./obstacles.js";
import { BumperManager } from "./bumpers.js";
import { GateManager } from "./gates.js";
import { MagneticOreManager } from "./magneticOre.js";
import { LevelManager } from "./levels.js";
import { SiphonSystem } from "./siphon.js";
import { GameStateManager, GAME_STATES } from "./states.js";
