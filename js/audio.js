export class AudioManager {
  constructor(options = {}) {
    this.enabled = options.enabled ?? true;
    this.musicEnabled = options.musicEnabled ?? true;
    this.masterVolume = options.masterVolume ?? 0.2;
    this.ctx = null;
    this.ambientNodes = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
    return this.musicEnabled;
  }

  startAmbient() {
    if (!this.musicEnabled || this.ambientNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Deep underground industrial cobalt drone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(55, ctx.currentTime); // A1 deep drone
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(82.41, ctx.currentTime); // E2 fifth

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(180, ctx.currentTime);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.18, ctx.currentTime);
    lfoGain.gain.setValueAtTime(55, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    masterGain.gain.setValueAtTime(Math.max(0.02, this.masterVolume * 0.28), ctx.currentTime);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    lfo.start();

    this.ambientNodes = { osc1, osc2, lfo, masterGain };
  }

  stopAmbient() {
    if (!this.ambientNodes) return;
    const { osc1, osc2, lfo } = this.ambientNodes;
    try {
      osc1.stop();
      osc2.stop();
      lfo.stop();
    } catch {
      // Already stopped
    }
    this.ambientNodes = null;
  }

  setVolume(value) {
    this.masterVolume = value;
    if (this.ambientNodes && this.ctx) {
      this.ambientNodes.masterGain.gain.setValueAtTime(
        Math.max(0.01, this.masterVolume * 0.28),
        this.ctx.currentTime
      );
    }
  }

  playTone(frequency, duration = 0.08, type = "sine", volumeScale = 1) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(Math.max(0.001, this.masterVolume * volumeScale), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDrip() {
    this.playTone(980, 0.045, "sine", 0.35);
  }

  playBumperRebound() {
    this.playTone(480, 0.06, "triangle", 0.55);
  }

  playGateOpen() {
    this.playTone(523.25, 0.1, "triangle", 0.8);
    setTimeout(() => this.playTone(659.25, 0.14, "sine", 0.8), 75);
  }

  playGateFail() {
    this.playTone(160, 0.16, "sawtooth", 0.65);
  }

  playGateClose() {
    this.playTone(240, 0.1, "square", 0.4);
  }

  playTremor() {
    this.playTone(72, 0.35, "sawtooth", 0.7);
  }

  playCatch() {
    this.playTone(587.33, 0.09, "triangle", 0.75);
  }

  playLevelUp() {
    this.playTone(659.25, 0.12, "sine", 0.85);
    setTimeout(() => this.playTone(880, 0.16, "sine", 0.85), 90);
  }

  playGameOver() {
    this.playTone(220, 0.28, "sawtooth", 0.8);
  }
}
