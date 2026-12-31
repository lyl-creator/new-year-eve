// Zero-dependency Web Audio API engine:
// - Stereo-panned multi-layer firework SFX with procedural lakeside open-sky reverb
// - Lookahead festive BGM sequencer featuring «霄灯映璃月» (Liyue Lantern Rite style),
//   dedicated BGM reverb routed into bgmBus, plus client-side custom audio file / ?bgm= URL support.

export type BuiltInBgmTrackId = 'liyue' | 'lantern' | 'golden';
export type BgmTrackId = BuiltInBgmTrackId | 'custom';

export const BGM_TRACKS: { id: BuiltInBgmTrackId; label: string; desc: string }[] = [
  { id: 'liyue', label: '霄灯映璃月', desc: '璃月海灯节民乐风' },
  { id: 'lantern', label: '灯火辞旧岁', desc: '欢快五声国风' },
  { id: 'golden', label: '星海黄金夜', desc: '温暖跨年圆舞' },
];

// Frequency helper (MIDI note number -> Hz)
function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Track 1: 霄灯映璃月 (16 bars in D major pentatonic: D E F# A B, 8th-note steps, 94 BPM)
// Bars 1-8: tender bamboo dizi over flowing guzheng arpeggios & silk pads
// Bars 9-16: soaring Lantern Rite chorus with expressive erhu lead & gentle festival drums
const LIYUE_MELODY: number[] = [
  // Bar 1 (Dmaj7): gentle rising lantern greeting
  74, 0,  76, 78, 81, 0,  78, 76,
  // Bar 2 (Bm7)
  74, 0,  71, 69, 71, 0,  0,  0,
  // Bar 3 (Gmaj7)
  71, 0,  74, 76, 78, 0,  76, 74,
  // Bar 4 (A6)
  76, 0,  81, 0,  76, 0,  74, 0,
  // Bar 5 (F#m7)
  78, 0,  81, 83, 81, 0,  78, 76,
  // Bar 6 (Bm7)
  74, 0,  76, 78, 74, 0,  71, 0,
  // Bar 7 (Em7)
  69, 0,  71, 74, 76, 0,  74, 71,
  // Bar 8 (A7sus4 -> breath before chorus)
  76, 0,  74, 76, 81, 0,  0,  0,
  // Bar 9 (Dmaj7 - Chorus): soaring Xiao Lantern ascent
  86, 0,  83, 81, 78, 0,  81, 83,
  // Bar 10 (Bm7)
  86, 0,  88, 86, 83, 0,  81, 0,
  // Bar 11 (Gmaj7)
  83, 0,  81, 78, 76, 0,  78, 81,
  // Bar 12 (A6)
  81, 0,  78, 76, 74, 0,  76, 0,
  // Bar 13 (F#m7)
  78, 0,  81, 83, 86, 0,  83, 81,
  // Bar 14 (Bm7)
  83, 0,  81, 78, 76, 0,  74, 0,
  // Bar 15 (Em7)
  71, 74, 76, 0,  78, 0,  81, 76,
  // Bar 16 (Dmaj7 cadence)
  74, 0,  78, 0,  74, 0,  0,  0,
];

const LIYUE_CHORDS: number[][] = [
  [50, 54, 57, 61], // Dmaj7
  [47, 50, 54, 57], // Bm7
  [43, 47, 50, 54], // Gmaj7
  [45, 49, 52, 54], // A6
  [42, 45, 49, 52], // F#m7
  [47, 50, 54, 57], // Bm7
  [40, 43, 47, 50], // Em7
  [45, 50, 52, 57], // A7sus4
];

// Flowing pentatonic guzheng pattern indexes into chord tones (octave lifted)
const LIYUE_ARP_ORDER = [0, 2, 1, 3, 2, 0, 3, 1];

// Track 2: 欢快国风五声旋律 (16 bars in C major pentatonic, 8th-note steps, 112 BPM)
const LANTERN_MELODY: number[] = [
  72, 74, 76, 79, 81, 79, 76, 74,
  72, 0,  76, 79, 84, 0,  81, 79,
  76, 79, 81, 84, 86, 84, 81, 79,
  74, 0,  76, 74, 72, 0,  79, 0,
  84, 81, 79, 76, 79, 81, 84, 0,
  86, 84, 81, 79, 76, 0,  74, 76,
  79, 76, 74, 72, 74, 76, 79, 81,
  76, 74, 72, 69, 72, 0,  72, 0,
  76, 76, 79, 81, 84, 84, 81, 79,
  81, 0,  84, 86, 88, 0,  86, 84,
  79, 81, 84, 81, 79, 76, 74, 72,
  74, 76, 79, 74, 76, 0,  79, 0,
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

// Track 3: 温暖 3/4 跨年圆舞曲 (8 bars x 3 beats, 100 BPM)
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
  private bgmReverbNode: ConvolverNode | null = null;
  private bgmReverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private lastBurstTime = 0;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private lastLiyueNoteHz = midiHz(74);

  private customAudio: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  public customTrackName = '';

  public sfxEnabled = true;
  public sfxVolume = 0.85;
  public bgmEnabled = false;
  public bgmVolume = 0.36;
  public bgmTrack: BgmTrackId = 'liyue';

  get enabled(): boolean {
    return this.sfxEnabled;
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmEnabled && this.bgmTrack !== 'custom') {
        this._ensureBgmScheduler();
      }
      this._syncCustomAudioState();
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

    // Dedicated SFX lakeside open-sky stereo reverb (1.75s)
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._createReverbImpulse(1.75);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.32;

    // Dedicated BGM hall reverb routed INTO bgmBus so muting/scaling BGM controls wet tails cleanly
    this.bgmReverbNode = ctx.createConvolver();
    this.bgmReverbNode.buffer = this._createReverbImpulse(2.15);
    this.bgmReverbSend = ctx.createGain();
    this.bgmReverbSend.gain.value = 0.42;

    this.sfxBus.connect(this.master);
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(this.master);

    this.bgmReverbSend.connect(this.bgmReverbNode);
    this.bgmReverbNode.connect(this.bgmBus);
    this.bgmBus.connect(this.master);

    this.master.connect(compressor);
    compressor.connect(ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.0);
    if (this.bgmEnabled && this.bgmTrack !== 'custom') {
      this._ensureBgmScheduler();
    }
    this._syncCustomAudioState();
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
    this._syncCustomAudioState();
    if (this.bgmEnabled && this.bgmTrack !== 'custom') {
      this._ensureBgmScheduler();
    } else if (!this.bgmEnabled && this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this._updateBusGains();
    if (this.customAudio) {
      this.customAudio.volume = this.bgmEnabled ? this.bgmVolume : 0;
    }
  }

  setBgmTrack(track: BgmTrackId): void {
    if (track === 'custom' && !this.customAudio) return;
    if (this.bgmTrack === track) {
      this._syncCustomAudioState();
      return;
    }
    this.bgmTrack = track;
    this.stepIndex = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.08;
    }
    this._syncCustomAudioState();
  }

  loadCustomTrack(file: File): string {
    this._teardownCustomAudio();
    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 36) || '本地音频';
    this.customTrackName = cleanName;

    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.bgmEnabled ? this.bgmVolume : 0;
    this.customAudio = audio;

    this.bgmTrack = 'custom';
    this.stepIndex = 0;
    if (this.bgmEnabled) {
      audio.play().catch(() => {});
    }
    return cleanName;
  }

  loadCustomUrl(url: string, label = '自定义海灯节 BGM', onError?: () => void): void {
    this._teardownCustomAudio();
    this.customTrackName = label;
    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audio.volume = this.bgmEnabled ? this.bgmVolume : 0;
    audio.addEventListener('error', () => {
      this.clearCustomTrack();
      onError?.();
    });
    this.customAudio = audio;
    this.bgmTrack = 'custom';
    this.stepIndex = 0;
    if (this.bgmEnabled) {
      audio.play().catch(() => {});
    }
  }

  clearCustomTrack(): void {
    this._teardownCustomAudio();
    this.customTrackName = '';
    if (this.bgmTrack === 'custom') {
      this.bgmTrack = 'liyue';
      this.stepIndex = 0;
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.08;
    }
  }

  private _teardownCustomAudio(): void {
    if (this.customAudio) {
      try {
        this.customAudio.pause();
        this.customAudio.src = '';
      } catch {
        // ignore
      }
      this.customAudio = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
  }

  private _syncCustomAudioState(): void {
    if (!this.customAudio) return;
    this.customAudio.volume = this.bgmEnabled ? this.bgmVolume : 0;
    if (this.bgmTrack === 'custom' && this.bgmEnabled) {
      this.customAudio.play().catch(() => {});
    } else {
      try {
        this.customAudio.pause();
      } catch {
        // ignore
      }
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
    sendWet?: AudioNode | boolean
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
    if (sendWet === true && this.reverbSend) g.connect(this.reverbSend);
    else if (sendWet && typeof sendWet !== 'boolean') g.connect(sendWet);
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
      if (!this.bgmEnabled || this.bgmTrack === 'custom') {
        this.nextNoteTime = this.ctx.currentTime + 0.15;
        return;
      }
      const lookahead = 0.28;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        if (this.bgmTrack === 'liyue') {
          this._scheduleLiyueStep(this.stepIndex, this.nextNoteTime);
          this.nextNoteTime += 60 / 94 / 2; // 8th note at 94 BPM
          this.stepIndex = (this.stepIndex + 1) % LIYUE_MELODY.length;
        } else if (this.bgmTrack === 'lantern') {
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

  // ---------- Liyue Lantern Rite Instruments (routed into bgmBus + bgmReverbSend) ----------
  private _playDiziFlute(freq: number, time: number, dur: number, peak = 0.11): void {
    const ctx = this.ctx!;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 2, time);

    // Delayed gentle bamboo vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, time);
    lfoGain.gain.setValueAtTime(0, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.008, time + Math.min(0.24, dur * 0.45));
    lfo.connect(lfoGain);
    lfoGain.connect(o1.frequency);

    const h2G = ctx.createGain();
    h2G.gain.value = 0.18;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0005, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.07);
    env.gain.setValueAtTime(peak * 0.88, time + Math.max(0.09, dur * 0.7));
    env.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    o1.connect(lp);
    o2.connect(h2G);
    h2G.connect(lp);
    lp.connect(env);
    env.connect(this.bgmBus!);
    if (this.bgmReverbSend) env.connect(this.bgmReverbSend);

    // Soft whisper breath attack (45ms)
    if (this.noiseBuffer) {
      const bSrc = ctx.createBufferSource();
      bSrc.buffer = this.noiseBuffer;
      const bBp = ctx.createBiquadFilter();
      bBp.type = 'bandpass';
      bBp.Q.value = 5.5;
      bBp.frequency.value = Math.min(3400, freq * 2.1);
      const bG = ctx.createGain();
      bG.gain.setValueAtTime(0.0005, time);
      bG.gain.linearRampToValueAtTime(peak * 0.22, time + 0.015);
      bG.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);
      bSrc.connect(bBp);
      bBp.connect(bG);
      bG.connect(this.bgmBus!);
      bSrc.start(time);
      bSrc.stop(time + 0.065);
    }

    o1.start(time);
    o2.start(time);
    lfo.start(time);
    o1.stop(time + dur + 0.04);
    o2.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);
  }

  private _playErhuLead(freq: number, fromFreq: number, time: number, dur: number, peak = 0.088): void {
    const ctx = this.ctx!;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    // Expressive subtle portamento slide from previous melody note
    const startF = Math.abs(fromFreq - freq) > 10 ? fromFreq * 0.94 + freq * 0.06 : freq;
    o1.frequency.setValueAtTime(startF, time);
    o1.frequency.exponentialRampToValueAtTime(freq, time + 0.065);
    o2.frequency.setValueAtTime(startF, time);
    o2.frequency.exponentialRampToValueAtTime(freq, time + 0.065);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.setValueAtTime(5.6, time);
    lfoG.gain.setValueAtTime(0, time);
    lfoG.gain.linearRampToValueAtTime(freq * 0.011, time + 0.16);
    lfo.connect(lfoG);
    lfoG.connect(o1.frequency);
    lfoG.connect(o2.frequency);

    // Warm nasal bowed formant filter
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(1750, time);
    bp.frequency.exponentialRampToValueAtTime(2250, time + Math.min(0.25, dur * 0.4));

    const o2G = ctx.createGain();
    o2G.gain.value = 0.55;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0005, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.09);
    env.gain.setValueAtTime(peak * 0.9, time + Math.max(0.11, dur * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    o1.connect(bp);
    o2.connect(o2G);
    o2G.connect(bp);
    bp.connect(env);
    env.connect(this.bgmBus!);
    if (this.bgmReverbSend) env.connect(this.bgmReverbSend);

    o1.start(time);
    o2.start(time);
    lfo.start(time);
    o1.stop(time + dur + 0.04);
    o2.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);
  }

  private _playGuzheng(freq: number, time: number, dur: number, peak = 0.095): void {
    const ctx = this.ctx!;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 2.003, time);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, time);
    lp.frequency.exponentialRampToValueAtTime(750, time + dur);

    const o2G = ctx.createGain();
    o2G.gain.setValueAtTime(0.32, time);
    o2G.gain.exponentialRampToValueAtTime(0.02, time + dur * 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0005, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    o1.connect(lp);
    o2.connect(o2G);
    o2G.connect(lp);
    lp.connect(env);
    env.connect(this.bgmBus!);
    if (this.bgmReverbSend) env.connect(this.bgmReverbSend);

    o1.start(time);
    o2.start(time);
    o1.stop(time + dur + 0.03);
    o2.stop(time + dur + 0.03);
  }

  private _playGuzhengGliss(time: number): void {
    // Classic ascending D-major pentatonic 刮奏 flourish
    const sweep = [62, 64, 66, 69, 71, 74];
    sweep.forEach((m, i) => {
      this._playGuzheng(midiHz(m + 12), time + i * 0.032, 0.9, 0.055);
    });
  }

  private _playSilkPad(notes: number[], time: number, dur: number, peak = 0.028): void {
    const ctx = this.ctx!;
    notes.forEach((m, i) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiHz(m), time);
      osc.detune.value = (i % 2 === 0 ? -5 : 5);
      lp.type = 'lowpass';
      lp.frequency.value = 1150;
      g.gain.setValueAtTime(0.0005, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.42);
      g.gain.setValueAtTime(peak * 0.8, time + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0005, time + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmBus!);
      if (this.bgmReverbSend) g.connect(this.bgmReverbSend);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  private _playTempleBell(freq: number, time: number, peak = 0.045): void {
    this._playTone(freq, time, 2.2, peak, 'sine', this.bgmBus!, this.bgmReverbSend || undefined);
    this._playTone(freq * 2.0, time, 1.1, peak * 0.35, 'triangle', this.bgmBus!, this.bgmReverbSend || undefined);
  }

  private _scheduleLiyueStep(step: number, time: number): void {
    const bar = Math.floor(step / 8);
    const beatStep = step % 8;
    const chord = LIYUE_CHORDS[bar % LIYUE_CHORDS.length];
    const inChorus = bar >= 8;

    // Warm silk string pad at start of each bar
    if (beatStep === 0) {
      this._playSilkPad(chord, time, 2.65, inChorus ? 0.032 : 0.022);
      // Resonant deep root note
      this._playTone(midiHz(chord[0] - 12), time, 1.6, 0.068, 'triangle', this.bgmBus!);
    }

    // Sparkling bronze lantern bell on key section openings
    if (step === 0 || step === 32 || step === 64 || step === 96) {
      this._playTempleBell(midiHz(chord[2] + 24), time, 0.042);
    }

    // Sweeping guzheng glissando at phrase entrances
    if (step === 60 || step === 120) {
      this._playGuzhengGliss(time);
    }

    // Flowing pentatonic guzheng accompaniment
    const arpIdx = LIYUE_ARP_ORDER[beatStep];
    const arpMidi = chord[arpIdx] + 12 + (inChorus && beatStep % 2 === 1 ? 12 : 0);
    this._playGuzheng(midiHz(arpMidi), time, 0.92, inChorus ? 0.064 : 0.052);

    // Lead melody: tender bamboo dizi in bars 1-8, soaring erhu + dizi shimmer in chorus (bars 9-16)
    const note = LIYUE_MELODY[step];
    if (note > 0) {
      const hz = midiHz(note);
      const dur = beatStep % 4 === 0 ? 0.95 : 0.56;
      if (inChorus) {
        this._playErhuLead(hz, this.lastLiyueNoteHz, time, dur * 1.08, 0.088);
        this._playDiziFlute(hz, time, dur, 0.056);
      } else {
        this._playDiziFlute(hz, time, dur, 0.105);
      }
      this.lastLiyueNoteHz = hz;
    }

    // Gentle festival drum & woodblock pulse entering during the Xiao Lantern chorus
    if (inChorus && bar < 15) {
      if (beatStep === 0 || beatStep === 4) {
        this._playFestiveKick(time, 0.082);
      }
      if (beatStep === 2 || beatStep === 6) {
        this._playWoodblock(time, beatStep === 6, 0.036);
      }
    }
  }

  private _playPluck(freq: number, time: number, dur: number, peak = 0.14): void {
    const ctx = this.ctx!;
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

  private _playWoodblock(time: number, accent = false, vol = 0.042): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 980 : 760, time);
    osc.frequency.exponentialRampToValueAtTime(accent ? 640 : 520, time + 0.045);
    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(accent ? vol * 1.5 : vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);
    osc.connect(g);
    g.connect(this.bgmBus!);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  private _playFestiveKick(time: number, vol = 0.11): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.14);
    g.gain.setValueAtTime(vol, time);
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
      if (step % 8 === 0) {
        this._playTone(midiHz(note + 12), time, 0.9, 0.032, 'sine', this.bgmBus!, this.bgmReverbSend || undefined);
      }
    }

    const bass = LANTERN_BASS[step % LANTERN_BASS.length];
    if (bass > 0) {
      this._playTone(midiHz(bass), time, 0.52, 0.085, 'triangle', this.bgmBus!);
    }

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

    if (beatInBar === 0) {
      this._playTone(midiHz(chord[0] - 12), time, 1.35, 0.095, 'triangle', this.bgmBus!);
    } else {
      chord.slice(1).forEach((m, i) => {
        this._playTone(midiHz(m), time + i * 0.012, 0.55, 0.042, 'sine', this.bgmBus!, this.bgmReverbSend || undefined);
      });
    }

    const mel = GOLDEN_MELODY[step];
    if (mel > 0) {
      this._playPluck(midiHz(mel), time, 1.05, 0.12);
      this._playTone(midiHz(mel + 12), time, 0.72, 0.025, 'sine', this.bgmBus!, this.bgmReverbSend || undefined);
    }
  }

  destroy(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this._teardownCustomAudio();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
