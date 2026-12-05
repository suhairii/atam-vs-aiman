// audio.js — Zero-dependency Procedural Sci-Fi Cartoon SFX Engine (Web Audio API)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _noise(dur, gain = 0.25, filterFreq = 1200) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt).connect(g).connect(this.ctx.destination);
    src.start(now);
  }

  _tone(type, f0, f1, dur, gain = 0.22, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playWhoosh(pitch = 1) {
    this.unlock();
    this._noise(0.11, 0.16, 900 * pitch);
    this._tone('sine', 320 * pitch, 110 * pitch, 0.09, 0.10);
  }

  playHit(heavy = false) {
    this.unlock();
    if (heavy) {
      this._tone('sawtooth', 190, 38, 0.22, 0.34);
      this._tone('square', 440, 90, 0.12, 0.20);
      this._noise(0.18, 0.36, 700);
    } else {
      this._tone('triangle', 260, 68, 0.11, 0.26);
      this._noise(0.09, 0.24, 1400);
    }
  }

  playBlock(parry = false) {
    this.unlock();
    if (parry) {
      this._tone('sine', 880, 1760, 0.16, 0.26);
      this._tone('triangle', 1320, 2200, 0.22, 0.20, 0.04);
    } else {
      this._tone('square', 420, 210, 0.09, 0.18);
      this._noise(0.07, 0.14, 2400);
    }
  }

  playJump() {
    this.unlock();
    this._tone('sine', 210, 560, 0.13, 0.16);
  }

  playDash() {
    this.unlock();
    this._noise(0.14, 0.18, 1800);
    this._tone('triangle', 520, 180, 0.12, 0.14);
  }

  playBoomerang() {
    this.unlock();
    this._tone('sine', 420, 980, 0.10, 0.16, 0);
    this._tone('sine', 980, 380, 0.12, 0.14, 0.09);
    this._noise(0.16, 0.14, 2100);
  }

  playBlink() {
    this.unlock();
    this._tone('sawtooth', 1200, 260, 0.12, 0.20, 0);
    this._tone('triangle', 320, 1480, 0.14, 0.18, 0.08);
  }

  playBeam() {
    this.unlock();
    this._tone('sawtooth', 140, 620, 0.20, 0.24, 0);
    this._tone('square', 780, 95, 0.48, 0.32, 0.16);
    this._noise(0.45, 0.34, 1400);
  }

  playTaunt() {
    this.unlock();
    this._tone('triangle', 380, 520, 0.08, 0.16, 0);
    this._tone('triangle', 520, 740, 0.11, 0.18, 0.08);
  }

  playSpecial() {
    this.unlock();
    this._tone('sawtooth', 180, 880, 0.26, 0.24, 0);
    this._tone('square', 920, 120, 0.38, 0.30, 0.22);
    this._noise(0.35, 0.32, 1100);
  }

  playKO() {
    this.unlock();
    this._tone('sawtooth', 260, 42, 0.55, 0.36, 0);
    this._noise(0.45, 0.40, 500);
    this._tone('triangle', 523, 523, 0.14, 0.22, 0.28);
    this._tone('triangle', 659, 659, 0.14, 0.22, 0.42);
    this._tone('triangle', 784, 1046, 0.35, 0.26, 0.56);
  }

  playRoundStart() {
    this.unlock();
    this._tone('triangle', 440, 440, 0.1, 0.18, 0);
    this._tone('triangle', 660, 880, 0.22, 0.24, 0.14);
  }
}

export const SFX = new SoundEngine();
