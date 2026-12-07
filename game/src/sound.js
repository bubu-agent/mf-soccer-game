// Synthesised sound for LANTERN LEAGUE: no audio files, everything is
// Web Audio oscillators and filtered noise, built on first user gesture
// so headless screenshot runs stay silent and error-free.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      /* audio is decoration; never break the game */
    }
  }

  _noise(dur, gain, freq) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch {
      /* audio is decoration; never break the game */
    }
  }

  kick() {
    this._noise(0.08, 0.5, 300);
    this._tone(140, 0.09, 'sine', 0.5, 60);
  }

  pass() {
    this._noise(0.05, 0.25, 900);
  }

  whistle(long = false) {
    this._tone(2350, long ? 0.7 : 0.18, 'square', 0.12);
    if (long) setTimeout(() => this._tone(2350, 0.5, 'square', 0.12), 750);
  }

  cheer() {
    this._noise(1.6, 0.5, 1200);
    this._tone(523, 0.5, 'triangle', 0.08, 784);
  }

  click() {
    this._tone(660, 0.05, 'square', 0.08);
  }
}
