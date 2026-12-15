// Procedural music and chimes: a slow plucked-string pentatonic loop under
// everything, a bright chime for a find, a soft thud for a wrong mark, and
// a stamp thump for a finished page. WebAudio only, no assets, and nothing
// sounds until the player's first interaction (browser autoplay rules).

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.step = 0;
    this.nextNoteAt = 0;
    this.timer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    // A gentle feedback echo so plucks feel like a lamplit room.
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = 0.28;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.24;
    this.master.connect(this.ctx.destination);
    this.master.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.ctx.destination);
    this.nextNoteAt = this.ctx.currentTime + 0.15;
    this.timer = setInterval(() => this.schedule(), 240);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.5 : 0;
    return this.enabled;
  }

  // One plucked string: triangle partials with a fast decay.
  pluck(freq, at, vol = 0.16, decay = 1.6) {
    if (!this.ctx || !this.enabled) return;
    const t = at;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    [[1, 1], [2, 0.42], [3, 0.16]].forEach(([mult, amp]) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq * mult;
      const og = this.ctx.createGain();
      og.gain.value = amp;
      osc.connect(og); og.connect(filter);
      osc.start(t); osc.stop(t + decay + 0.1);
    });
    filter.connect(gain);
    gain.connect(this.master);
  }

  schedule() {
    if (!this.ctx || !this.enabled) return;
    // D major pentatonic, wandering slowly; a low root every bar.
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 6, 5, 4, 2];
    while (this.nextNoteAt < this.ctx.currentTime + 0.7) {
      const idx = pattern[this.step % pattern.length];
      this.pluck(scale[idx], this.nextNoteAt, 0.11, 1.9);
      if (this.step % 8 === 0) this.pluck(146.83, this.nextNoteAt, 0.13, 2.8);
      if (this.step % 8 === 4) this.pluck(220, this.nextNoteAt, 0.07, 2.2);
      this.step += 1;
      this.nextNoteAt += 0.62;
    }
  }

  chime() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.pluck(880, t, 0.18, 1.1);
    this.pluck(1318.5, t + 0.07, 0.14, 1.2);
    this.pluck(1760, t + 0.14, 0.09, 1.3);
  }

  thud() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + 0.3);
  }

  stamp() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.thud();
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.pluck(f, t + 0.1 + i * 0.11, 0.15, 1.8));
  }

  hintBell() {
    if (!this.ctx) return;
    this.pluck(1046.5, this.ctx.currentTime, 0.13, 1.4);
  }
}
