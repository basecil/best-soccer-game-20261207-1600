// Synthesized match audio: whistle, kick thump, post clang and a crowd swell.
// No audio files — everything is WebAudio so the game plays fully offline.
export class MatchAudio {
  constructor() { this.ctx = null; this.muted = false; }
  wake() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }
  tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = filterFreq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(this.ctx.destination); src.start();
  }
  kick(power = 1) { this.tone(95, 0.12, "sine", 0.16 * power, -55); this.noise(0.05, 0.05 * power, 900); }
  whistle(long = false) { for (let i = 0; i < (long ? 3 : 1); i++) setTimeout(() => this.tone(2350, long ? 0.32 : 0.16, "square", 0.035), i * 210); }
  post() { this.tone(1240, 0.35, "triangle", 0.09, -300); }
  tackle() { this.noise(0.09, 0.09, 500); }
  crowdGoal() { this.noise(1.8, 0.24, 1100); this.noise(1.2, 0.16, 1800); this.tone(523, 0.5, "triangle", 0.05); setTimeout(() => this.tone(784, 0.7, "triangle", 0.05), 160); }
  crowdOoh() { this.noise(0.7, 0.1, 800); }
}
