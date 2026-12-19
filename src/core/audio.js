import { storage } from './storage.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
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

  _tone(freq, dur, type = 'sine', vol = 0.14, endFreq = null, delay = 0) {
    if (!storage.get().sound) return;
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur = 0.12, vol = 0.1, freq = 900) {
    if (!storage.get().sound) return;
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(flt);
    flt.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  play(name) {
    switch (name) {
      case 'click':
        this._tone(520, 0.055, 'triangle', 0.11, 680);
        break;
      case 'hit':
        this._tone(210, 0.08, 'triangle', 0.18, 90);
        break;
      case 'wall':
        this._tone(340, 0.05, 'sine', 0.1, 180);
        break;
      case 'drop':
        this._tone(420, 0.09, 'sine', 0.14, 150);
        break;
      case 'place':
        this._tone(380, 0.08, 'triangle', 0.13, 520);
        break;
      case 'dash':
        this._tone(220, 0.14, 'sawtooth', 0.09, 520);
        this._noise(0.08, 0.06, 1200);
        break;
      case 'shoot':
        this._tone(560, 0.11, 'square', 0.08, 140);
        this._noise(0.09, 0.08, 1500);
        break;
      case 'boom':
        this._tone(130, 0.34, 'sawtooth', 0.18, 36);
        this._noise(0.32, 0.18, 520);
        break;
      case 'score':
        this._tone(440, 0.11, 'triangle', 0.14, 554);
        this._tone(659, 0.18, 'triangle', 0.14, 880, 0.08);
        break;
      case 'foul':
        this._tone(180, 0.24, 'sawtooth', 0.12, 110);
        break;
      case 'countdown':
        this._tone(520, 0.12, 'triangle', 0.12, 500);
        break;
      case 'go':
        this._tone(784, 0.26, 'triangle', 0.16, 1046);
        break;
      case 'tap':
        this._tone(600 + Math.random() * 140, 0.04, 'sine', 0.08, 420);
        break;
      case 'signal':
        this._tone(880, 0.18, 'triangle', 0.18, 1175);
        break;
      case 'fake':
        this._tone(300, 0.09, 'sine', 0.09, 260);
        break;
      case 'card':
        // Crisp contactless debit-card tap beep
        this._tone(1046, 0.08, 'sine', 0.14, 1046, 0);
        this._tone(1568, 0.12, 'sine', 0.13, 1568, 0.085);
        break;
      case 'win':
        this._tone(523, 0.14, 'triangle', 0.15, 523, 0);
        this._tone(659, 0.14, 'triangle', 0.15, 659, 0.1);
        this._tone(784, 0.14, 'triangle', 0.15, 784, 0.2);
        this._tone(1047, 0.38, 'triangle', 0.17, 1047, 0.3);
        break;
    }
  }
}

export const audio = new SoundEngine();

export function haptic(ms = 14) {
  if (!storage.get().haptics) return;
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // unsupported
  }
}
