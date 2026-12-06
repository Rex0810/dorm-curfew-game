/**
 * 輕量 Web Audio API 合成音效（無需任何外部音檔，支援靜音開關）
 */
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _beep({ freq = 440, type = 'sine', duration = 0.12, gain = 0.08, delay = 0 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    this._beep({ freq: 290, type: 'triangle', duration: 0.07, gain: 0.06 });
  }

  door() {
    this._beep({ freq: 210, type: 'sawtooth', duration: 0.09, gain: 0.05 });
    this._beep({ freq: 160, type: 'sawtooth', duration: 0.08, gain: 0.04, delay: 0.06 });
  }

  noise() {
    this._beep({ freq: 620, type: 'sine', duration: 0.14, gain: 0.07 });
    this._beep({ freq: 480, type: 'sine', duration: 0.18, gain: 0.05, delay: 0.1 });
  }

  alert() {
    this._beep({ freq: 760, type: 'square', duration: 0.12, gain: 0.06 });
    this._beep({ freq: 980, type: 'square', duration: 0.18, gain: 0.06, delay: 0.13 });
  }

  win() {
    this._beep({ freq: 523.25, type: 'triangle', duration: 0.14, gain: 0.08, delay: 0 });
    this._beep({ freq: 659.25, type: 'triangle', duration: 0.14, gain: 0.08, delay: 0.12 });
    this._beep({ freq: 783.99, type: 'triangle', duration: 0.26, gain: 0.09, delay: 0.24 });
  }
}

export const sfx = new SoundFX();
