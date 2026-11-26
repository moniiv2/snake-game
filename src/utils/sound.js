class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({
    freq = 440,
    endFreq = freq,
    duration = 0.1,
    type = 'sine',
    volume = 0.12,
    delay = 0,
  }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTurn() {
    this.playTone({
      freq: 220,
      endFreq: 280,
      duration: 0.04,
      type: 'triangle',
      volume: 0.035,
    });
  }

  playEat(combo = 1) {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const base = pentatonic[Math.min(combo - 1, pentatonic.length - 1)];
    this.playTone({
      freq: base,
      endFreq: base * 1.28,
      duration: 0.11,
      type: 'sine',
      volume: 0.12,
    });
    this.playTone({
      freq: base * 1.5,
      endFreq: base * 1.5,
      duration: 0.09,
      type: 'triangle',
      volume: 0.05,
      delay: 0.03,
    });
  }

  playBonusEat() {
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 1.05,
        duration: 0.14,
        type: 'triangle',
        volume: 0.11,
        delay: idx * 0.045,
      });
    });
  }

  playStart() {
    const notes = [392.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        duration: 0.1,
        type: 'sine',
        volume: 0.09,
        delay: idx * 0.05,
      });
    });
  }

  playNewRecord() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        duration: 0.18,
        type: 'triangle',
        volume: 0.11,
        delay: idx * 0.07,
      });
    });
  }

  playCrash() {
    this.playTone({
      freq: 190,
      endFreq: 48,
      duration: 0.34,
      type: 'sawtooth',
      volume: 0.14,
    });
    this.playTone({
      freq: 120,
      endFreq: 38,
      duration: 0.38,
      type: 'sine',
      volume: 0.16,
      delay: 0.02,
    });
  }
}

export const soundEngine = new SoundEngine();
