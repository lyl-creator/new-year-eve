// Zero-dependency Web Audio API engine for firework launches, bursts, chimes, and countdowns.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.lastBurstTime = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.18;

    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.52 : 0;

    this.master.connect(compressor);
    compressor.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(1.6);
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.enabled ? 0.52 : 0, now, 0.03);
    }
  }

  _createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running' && this.master;
  }

  playLaunch() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.24);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.3);
  }

  playBurst(style = 'chrysanthemum', intensity = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    // Rate-limit bursts slightly so massive salvos stay warm and clean
    if (now - this.lastBurstTime < 0.075) return;
    this.lastBurstTime = now;

    const vol = Math.min(1, Math.max(0.2, intensity));

    // 1. Sub thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(style === 'finale' ? 128 : 108, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    oscGain.gain.setValueAtTime(0.32 * vol, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.36);

    // 2. Filtered explosion bloom
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const startFreq = style === 'willow' ? 1400 : 2800;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.65);

    const nGain = this.ctx.createGain();
    const dur = style === 'willow' ? 0.92 : 0.62;
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.26 * vol, now + 0.018);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    src.start(now);
    src.stop(now + dur + 0.05);

    // 3. Sparkle crackle pops for crossette / finale / chrysanthemum
    if (style === 'crossette' || style === 'finale' || style === 'saturn') {
      const pops = style === 'finale' ? 7 : 4;
      for (let i = 0; i < pops; i++) {
        const t = now + 0.14 + Math.random() * 0.38;
        const popSrc = this.ctx.createBufferSource();
        popSrc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800 + Math.random() * 2400;
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.08 * vol, t);
        pg.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        popSrc.connect(hp);
        hp.connect(pg);
        pg.connect(this.master);
        popSrc.start(t);
        popSrc.stop(t + 0.06);
      }
    }
  }

  _playTone(freq, start, duration, gainPeak = 0.09, type = 'triangle') {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  playLanternChime() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 880.0, 1174.66]; // C5 E5 G5 A5 D6 pentatonic
    notes.forEach((freq, idx) => {
      this._playTone(freq, now + idx * 0.085, 1.35, 0.07, idx % 2 === 0 ? 'sine' : 'triangle');
    });
  }

  playCountdownTick(isFinal = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (!isFinal) {
      this._playTone(587.33, now, 0.42, 0.14, 'triangle');
      this._playTone(1174.66, now, 0.25, 0.06, 'sine');
      return;
    }
    // Midnight triumphant warm pentatonic chord fanfare
    const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98];
    chord.forEach((freq, i) => {
      this._playTone(freq, now + i * 0.065, 2.2, 0.11, i < 2 ? 'triangle' : 'sine');
    });
  }

  playFortuneShake() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.085;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 8;
      bp.frequency.value = 920 + Math.random() * 280;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + 0.06);
    }
    this._playTone(880, now + 0.42, 1.1, 0.085, 'sine');
    this._playTone(1318.5, now + 0.52, 1.2, 0.065, 'triangle');
  }
}
