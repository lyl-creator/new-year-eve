// Zero-dependency Web Audio API engine:
// - Stereo-panned multi-layer firework SFX with procedural lakeside open-sky reverb
// - Lookahead festive New Year background music sequencer (2 original tracks, zero external audio)

export type BgmTrackId = 'lantern' | 'golden';

export const BGM_TRACKS: { id: BgmTrackId; label: string; desc: string }[] = [
  { id: 'lantern', label: '灯火辞旧岁', desc: '欢快五声国风' },
  { id: 'golden', label: '星海黄金夜', desc: '温暖跨年圆舞' },
];

// Frequency helper (MIDI note number -> Hz)
function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Track 1: 欢快国风五声旋律 (16 bars in C major pentatonic, 8th-note steps, 0 = rest)
const LANTERN_MELODY: number[] = [
  // Bar 1-4: joyful rising greeting
  72, 74, 76, 79, 81, 79, 76, 74,
  72, 0,  76, 79, 84, 0,  81, 79,
  76, 79, 81, 84, 86, 84, 81, 79,
  74, 0,  76, 74, 72, 0,  79, 0,
  // Bar 5-8: lantern dance call & response
  84, 81, 79, 76, 79, 81, 84, 0,
  86, 84, 81, 79, 76, 0,  74, 76,
  79, 76, 74, 72, 74, 76, 79, 81,
  76, 74, 72, 69, 72, 0,  72, 0,
  // Bar 9-12: bright celebratory leap
  76, 76, 79, 81, 84, 84, 81, 79,
  81, 0,  84, 86, 88, 0,  86, 84,
  79, 81, 84, 81, 79, 76, 74, 72,
  74, 76, 79, 74, 76, 0,  79, 0,
  // Bar 13-16: warm resolution cadence
  84, 0,  81, 79, 76, 79, 81, 0,
  79, 76, 74, 72, 69, 72, 74, 0,
  76, 79, 81, 84, 81, 79, 76, 74,
  72, 0,  76, 0,  72, 0,  0,  0,
];

const LANTERN_BASS: number[] = [
  48, 0, 55, 0, 48, 0, 55, 0,
  45, 0, 52, 0, 45, 0, 52, 0,
  41, 0, 48, 0, 43, 0, 50, 0,
  48, 0, 55, 0, 48, 0, 55, 0,
];

// Track 2: 温暖 3/4 跨年圆舞曲 (8 bars x 3 beats = 24 beats, subdivided in eighth-beats or quarter beats)
const GOLDEN_CHORDS: number[][] = [
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 64], // G6
  [52, 55, 59, 62], // Em7
  [57, 60, 64, 67], // Am7
  [50, 53, 57, 60], // Dm7
  [55, 59, 62, 65], // G7
  [48, 52, 55, 59], // Cmaj7
  [48, 52, 55, 60], // C
];

const GOLDEN_MELODY: number[] = [
  // 8 bars * 3 beats (each value plays per beat, 0 = hold/rest)
  76, 79, 81,
  83, 79, 74,
  76, 74, 71,
  72, 76, 79,
  77, 74, 72,
  74, 79, 76,
  72, 0,  76,
  72, 0,  0,
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private lastBurstTime = 0;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  public sfxEnabled = true;
  public sfxVolume = 0.85;
  public bgmEnabled = true;
  public bgmVolume = 0.36;
  public bgmTrack: BgmTrackId = 'lantern';

  // Compatibility getter used by simple toggles
  get enabled(): boolean {
    return this.sfxEnabled;
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._ensureBgmScheduler();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 18;
    compressor.ratio.value = 5.5;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.22;

    this.master = ctx.createGain();
    this.master.gain.value = 0.85;

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxEnabled ? this.sfxVolume : 0;

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.bgmEnabled ? this.bgmVolume : 0;

    // Procedural lakeside night-sky stereo reverb impulse (1.75s warm open-air tail)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._createReverbImpulse(1.75);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.32;

    this.sfxBus.connect(this.master);
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(this.master);
    this.bgmBus.connect(this.master);

    this.master.connect(compressor);
    compressor.connect(ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.0);
    this._ensureBgmScheduler();
  }

  setSfxEnabled(val: boolean): void {
    this.sfxEnabled = Boolean(val);
    this._updateBusGains();
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this._updateBusGains();
  }

  setBgmEnabled(val: boolean): void {
    this.bgmEnabled = Boolean(val);
    this._updateBusGains();
    if (this.bgmEnabled) this._ensureBgmScheduler();
  }

  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this._updateBusGains();
  }

  setBgmTrack(track: BgmTrackId): void {
    if (this.bgmTrack === track) return;
    this.bgmTrack = track;
    this.stepIndex = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.08;
    }
  }

  private _updateBusGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxBus) {
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, now, 0.03);
    }
    if (this.bgmBus) {
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(this.bgmEnabled ? this.bgmVolume : 0, now, 0.06);
    }
  }

  private _createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buffer;
  }

  private _createReverbImpulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.7);
        // Slightly darkened open-air tail so highs stay silky
        const white = Math.random() * 2 - 1;
        prev = prev * 0.62 + white * 0.38;
        d[i] = prev * env * 0.72;
      }
    }
    return impulse;
  }

  private _createPanner(pan = 0): AudioNode {
    const ctx = this.ctx!;
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      return p;
    }
    return ctx.createGain();
  }

  private _sfxReady(): boolean {
    return Boolean(this.sfxEnabled && this.ctx && this.ctx.state === 'running' && this.sfxBus && this.noiseBuffer);
  }

  // ---------- Upgraded Multi-Layer Stereo Firework SFX ----------
  playLaunch(pan = 0, style = 'chrysanthemum'): void {
    if (!this._sfxReady()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const panner = this._createPanner(pan);
    panner.connect(this.sfxBus!);

    // 1. Subtle mortar tube thump
    const thump = ctx.createOscillator();
    const thumpG = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(92, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.085);
    thumpG.gain.setValueAtTime(0.001, now);
    thumpG.gain.linearRampToValueAtTime(0.16, now + 0.008);
    thumpG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpG);
    thumpG.connect(panner);
    thump.start(now);
    thump.stop(now + 0.12);

    // 2. Rising rocket hiss
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.8;
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2700, now + 0.28);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 0.36);

    // 3. Soft breathy whistle for willow / saturn / finale
    if (style === 'willow' || style === 'finale' || style === 'saturn') {
      const wOsc = ctx.createOscillator();
      const wG = ctx.createGain();
      wOsc.type = 'sine';
      wOsc.frequency.setValueAtTime(1080 + Math.random() * 140, now + 0.03);
      wOsc.frequency.exponentialRampToValueAtTime(1920 + Math.random() * 240, now + 0.42);
      wG.gain.setValueAtTime(0.0005, now + 0.03);
      wG.gain.linearRampToValueAtTime(0.022, now + 0.12);
      wG.gain.exponentialRampToValueAtTime(0.0005, now + 0.46);
      wOsc.connect(wG);
      wG.connect(panner);
      wOsc.start(now + 0.03);
      wOsc.stop(now + 0.48);
    }
  }

  playBurst(style = 'chrysanthemum', intensity = 1, pan = 0): void {
    if (!this._sfxReady()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    if (now - this.lastBurstTime < 0.068) return;
    this.lastBurstTime = now;

    const vol = Math.min(1, Math.max(0.25, intensity));
    const dryPan = this._createPanner(pan);
    dryPan.connect(this.sfxBus!);
    const wetPan = this._createPanner(pan * 0.7);
    wetPan.connect(this.reverbSend!);

    // Layer 1: Punchy acoustic burst crack transient
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackBp = ctx.createBiquadFilter();
    crackBp.type = 'bandpass';
    crackBp.Q.value = 1.1;
    crackBp.frequency.value = 1280 + Math.random() * 260;
    const crackG = ctx.createGain();
    crackG.gain.setValueAtTime(0.001, now);
    crackG.gain.linearRampToValueAtTime(0.26 * vol, now + 0.004);
    crackG.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    crack.connect(crackBp);
    crackBp.connect(crackG);
    crackG.connect(dryPan);
    crack.start(now);
    crack.stop(now + 0.06);

    // Layer 2: Chest-resonant sky boom + deep distant rumble
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(style === 'finale' ? 136 : 118, now);
    sub.frequency.exponentialRampToValueAtTime(29, now + 0.36);
    subG.gain.setValueAtTime(0.32 * vol, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    sub.connect(subG);
    subG.connect(dryPan);
    sub.start(now);
    sub.stop(now + 0.46);

    const boom = ctx.createBufferSource();
    boom.buffer = this.noiseBuffer;
    const boomLp = ctx.createBiquadFilter();
    boomLp.type = 'lowpass';
    boomLp.frequency.setValueAtTime(style === 'finale' ? 760 : 560, now);
    boomLp.frequency.exponentialRampToValueAtTime(75, now + 0.85);
    const boomG = ctx.createGain();
    boomG.gain.setValueAtTime(0.001, now);
    boomG.gain.linearRampToValueAtTime(0.34 * vol, now + 0.015);
    boomG.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    boom.connect(boomLp);
    boomLp.connect(boomG);
    boomG.connect(dryPan);
    boomG.connect(wetPan);
    boom.start(now);
    boom.stop(now + 0.96);

    // Layer 3: Airy high-frequency sizzle shimmer tail
    const sizzleDur = style === 'willow' || style === 'finale' ? 1.35 : 0.78;
    const siz = ctx.createBufferSource();
    siz.buffer = this.noiseBuffer;
    const sizHp = ctx.createBiquadFilter();
    sizHp.type = 'highpass';
    sizHp.frequency.setValueAtTime(3200, now);
    const sizG = ctx.createGain();
    sizG.gain.setValueAtTime(0.001, now);
    sizG.gain.linearRampToValueAtTime(0.08 * vol, now + 0.03);
    sizG.gain.exponentialRampToValueAtTime(0.0008, now + sizzleDur);
    siz.connect(sizHp);
    sizHp.connect(sizG);
    sizG.connect(dryPan);
    sizG.connect(wetPan);
    siz.start(now);
    siz.stop(now + sizzleDur + 0.04);

    // Layer 4: Stereo-spread randomized crackle micro-pops
    const popCount = style === 'finale' ? 12 : style === 'crossette' ? 9 : style === 'willow' ? 6 : 4;
    for (let i = 0; i < popCount; i++) {
      const t = now + 0.14 + Math.random() * (style === 'willow' ? 0.68 : 0.42);
      const popPan = this._createPanner(pan + (Math.random() - 0.5) * 0.75);
      popPan.connect(this.sfxBus!);
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = this.noiseBuffer;
      const pHp = ctx.createBiquadFilter();
      pHp.type = 'bandpass';
      pHp.Q.value = 2.4;
      pHp.frequency.value = 2200 + Math.random() * 2800;
      const pG = ctx.createGain();
      pG.gain.setValueAtTime(0.09 * vol * (0.6 + Math.random() * 0.5), t);
      pG.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      pSrc.connect(pHp);
      pHp.connect(pG);
      pG.connect(popPan);
      pSrc.start(t);
      pSrc.stop(t + 0.055);
    }
  }

  private _playTone(
    freq: number,
    start: number,
    duration: number,
    gainPeak = 0.085,
    type: OscillatorType = 'triangle',
    dest?: AudioNode,
    sendWet = false
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0005, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0005, start + duration);
    osc.connect(g);
    g.connect(dest || this.sfxBus!);
    if (sendWet && this.reverbSend) g.connect(this.reverbSend);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  playLanternChime(): void {
    if (!this._sfxReady()) return;
    const now = this.ctx!.currentTime;
    const notes = [523.25, 659.25, 783.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      this._playTone(freq, now + idx * 0.085, 1.4, 0.068, idx % 2 === 0 ? 'sine' : 'triangle', this.sfxBus!, true);
    });
  }

  playCountdownTick(isFinal = false): void {
    if (!this._sfxReady()) return;
    const now = this.ctx!.currentTime;
    if (!isFinal) {
      this._playTone(587.33, now, 0.45, 0.14, 'triangle', this.sfxBus!, true);
      this._playTone(1174.66, now, 0.28, 0.055, 'sine', this.sfxBus!, true);
      return;
    }
    const chord = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98];
    chord.forEach((freq, i) => {
      this._playTone(freq, now + i * 0.065, 2.3, 0.11, i < 2 ? 'triangle' : 'sine', this.sfxBus!, true);
    });
  }

  playFortuneShake(): void {
    if (!this._sfxReady()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.085;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 8;
      bp.frequency.value = 920 + Math.random() * 280;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus!);
      src.start(t);
      src.stop(t + 0.06);
    }
    this._playTone(880, now + 0.42, 1.1, 0.08, 'sine', this.sfxBus!, true);
    this._playTone(1318.5, now + 0.52, 1.2, 0.06, 'triangle', this.sfxBus!, true);
  }

  // ---------- Festive Background Music Lookahead Sequencer ----------
  private _ensureBgmScheduler(): void {
    if (this.bgmTimer || !this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.bgmTimer = setInterval(() => {
      if (!this.ctx || !this.bgmBus || this.ctx.state !== 'running') return;
      if (!this.bgmEnabled) {
        this.nextNoteTime = this.ctx.currentTime + 0.15;
        return;
      }
      const lookahead = 0.28;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        if (this.bgmTrack === 'lantern') {
          this._scheduleLanternStep(this.stepIndex, this.nextNoteTime);
          this.nextNoteTime += 60 / 112 / 2; // 8th note at 112 BPM
          this.stepIndex = (this.stepIndex + 1) % LANTERN_MELODY.length;
        } else {
          this._scheduleGoldenStep(this.stepIndex, this.nextNoteTime);
          this.nextNoteTime += 60 / 100; // quarter note beat in 3/4 waltz at 100 BPM
          this.stepIndex = (this.stepIndex + 1) % GOLDEN_MELODY.length;
        }
      }
    }, 100);
  }

  private _playPluck(freq: number, time: number, dur: number, peak = 0.14): void {
    const ctx = this.ctx!;
    // Warm guzheng/pipa plucked string: triangle fundamental + bright sine octave harmonic
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 2, time);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.28, time);
    g2.gain.exponentialRampToValueAtTime(0.01, time + dur * 0.45);

    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(this.bgmBus!);
    o1.start(time);
    o2.start(time);
    o1.stop(time + dur + 0.03);
    o2.stop(time + dur + 0.03);
  }

  private _playWoodblock(time: number, accent = false): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 980 : 760, time);
    osc.frequency.exponentialRampToValueAtTime(accent ? 640 : 520, time + 0.045);
    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(accent ? 0.075 : 0.042, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);
    osc.connect(g);
    g.connect(this.bgmBus!);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  private _playFestiveKick(time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.14);
    g.gain.setValueAtTime(0.11, time);
    g.gain.exponentialRampToValueAtTime(0.0006, time + 0.18);
    osc.connect(g);
    g.connect(this.bgmBus!);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private _scheduleLanternStep(step: number, time: number): void {
    const note = LANTERN_MELODY[step];
    if (note > 0) {
      const strong = step % 4 === 0;
      this._playPluck(midiHz(note), time, strong ? 0.56 : 0.36, strong ? 0.15 : 0.115);
      // Light sparkling celesta harmony on bar openings
      if (step % 8 === 0) {
        this._playTone(midiHz(note + 12), time, 0.9, 0.032, 'sine', this.bgmBus!);
      }
    }

    const bass = LANTERN_BASS[step % LANTERN_BASS.length];
    if (bass > 0) {
      this._playTone(midiHz(bass), time, 0.52, 0.085, 'triangle', this.bgmBus!);
    }

    // Gentle festive drum & woodblock groove
    if (step % 8 === 0 || step % 8 === 4) {
      this._playFestiveKick(time);
    }
    if (step % 8 === 2 || step % 8 === 6) {
      this._playWoodblock(time, step % 8 === 2);
    }
  }

  private _scheduleGoldenStep(step: number, time: number): void {
    const bar = Math.floor(step / 3) % GOLDEN_CHORDS.length;
    const beatInBar = step % 3;
    const chord = GOLDEN_CHORDS[bar];

    // Classic warm 3/4 waltz accompaniment
    if (beatInBar === 0) {
      this._playTone(midiHz(chord[0] - 12), time, 1.35, 0.095, 'triangle', this.bgmBus!);
    } else {
      chord.slice(1).forEach((m, i) => {
        this._playTone(midiHz(m), time + i * 0.012, 0.55, 0.042, 'sine', this.bgmBus!);
      });
    }

    const mel = GOLDEN_MELODY[step];
    if (mel > 0) {
      this._playPluck(midiHz(mel), time, 1.05, 0.12);
      this._playTone(midiHz(mel + 12), time, 0.72, 0.025, 'sine', this.bgmBus!);
    }
  }

  destroy(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
