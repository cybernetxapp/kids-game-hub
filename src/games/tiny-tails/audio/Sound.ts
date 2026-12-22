import { speciesById } from '../data/species';

/**
 * Tiny Tails sound: everything is synthesised with Web Audio (no files, works offline).
 *
 * - Every species has its own voice (pitch, waveform and call pattern) for calls, giggles,
 *   yawns and happy chirps.
 * - Care sounds: munching, splashy cleaning, a gentle medicine chime, boings, sparkles.
 * - Music: a cheerful daytime tune, and a soft music-box lullaby while the pet sleeps.
 *
 * Nothing plays unless both the hub setting and the in-game toggle are on, everything stops
 * while the game is paused, and the audio context closes when the game closes. Browsers only
 * allow audio after a tap, so `unlock()` is called from pointer events.
 */

type Ctor = typeof AudioContext;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type Sfx =
  | 'tap'
  | 'open'
  | 'close'
  | 'eat'
  | 'yum'
  | 'refuse'
  | 'clean'
  | 'medicine'
  | 'boing'
  | 'sparkle'
  | 'coin'
  | 'buy'
  | 'nope'
  | 'lights-off'
  | 'lights-on'
  | 'hatch'
  | 'crack'
  | 'evolve'
  | 'correct'
  | 'wrong'
  | 'pop'
  | 'drum'
  | 'pad0'
  | 'pad1'
  | 'pad2'
  | 'pad3'
  | 'win'
  | 'farewell'
  | 'learned'
  | 'sneeze';

export type Voice = 'call' | 'happy' | 'giggle' | 'yawn' | 'sad' | 'snore' | 'chirp' | 'love';

const DAY_TUNE: (number | null)[] = [0, null, 2, null, 4, null, 2, 4, 5, null, 4, null, 2, null, null, null, 4, null, 5, null, 7, null, 5, 4, 2, null, 0, null, 1, null, null, null];
/** The answering tune, so the music isn't the same two bars all day. */
const DAY_TUNE_B: (number | null)[] = [
  7, null, null, 5, null, 4, 5, null, 4, null, 2, null, 4, null, null, null, 5, null, null, 4, null, 2, 4, null, 2, null, 0, null, 2, null, null, null,
  7, null, null, 5, null, 4, 5, null, 7, null, 9, null, 7, null, null, null, 6, null, null, 5, null, 4, 2, null, 1, null, null, 1, 4, null, null, null,
];
const DAY_BASS = [0, 3, 4, 0, 5, 3, 0, 4];
/** Steps in the whole piece: two verses of 8 bars, the second played softly on bells. */
const PIECE = 256;
const LULLABY: (number | null)[] = [4, null, null, 2, null, null, 0, null, null, 2, null, null, 4, null, 4, null, null, null, 5, null, null, 4, null, null, 2, null, null, null, null, null, null, null];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private paused = false;
  private soundOn = false;
  private musicOn = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private step = 0;
  private mode: 'day' | 'night' | 'quiet' = 'day';
  private species = 'pip';
  private last = new Map<string, number>();

  unlock(): void {
    if (!this.ctx) {
      const C: Ctor | undefined = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext) : undefined;
      if (!C) return;
      try {
        this.ctx = new C({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      const ctx = this.ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      this.master = ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(comp).connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.soundOn ? 1 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.32 : 0;
      this.musicBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // iOS: play a silent buffer from inside the tap to really unlock audio
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
    }
    // anything but 'running': iPhones also have an 'interrupted' state after a phone call or alarm
    if (this.ctx.state !== 'running' && !this.paused) void this.ctx.resume().catch(() => {});
    this.ensureMusic();
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.soundOn = sound;
    this.musicOn = music;
    const ctx = this.ctx;
    if (ctx && this.sfxBus && this.musicBus) {
      this.sfxBus.gain.setTargetAtTime(sound ? 1 : 0, ctx.currentTime, 0.05);
      this.musicBus.gain.setTargetAtTime(music ? 0.32 : 0, ctx.currentTime, 0.2);
    }
    this.ensureMusic();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) {
      void this.ctx.suspend().catch(() => {});
      this.stopTimer();
    } else {
      void this.ctx.resume().catch(() => {});
      this.ensureMusic();
    }
  }

  /** Day tune, night lullaby, or quiet (memorial and other calm screens). */
  setMusic(mode: 'day' | 'night' | 'quiet') {
    if (mode === this.mode) return;
    this.mode = mode;
    this.step = 0;
    if (mode === 'quiet') this.stopTimer();
    else this.ensureMusic();
  }

  setSpecies(id: string) {
    this.species = id;
  }

  dispose(): void {
    this.stopTimer();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  private ensureMusic() {
    if (!this.ctx || this.paused || !this.musicOn || this.timer || this.mode === 'quiet') return;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 90);
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || this.paused || ctx.state !== 'running') return;
    if (!this.musicOn || this.mode === 'quiet') {
      this.stopTimer();
      return;
    }
    const tempo = this.mode === 'night' ? 66 : 108;
    const six = 60 / tempo / 4;
    if (this.nextNote < ctx.currentTime - 0.5) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.3) {
      this.playStep(this.step, this.nextNote, six);
      this.nextNote += six;
      this.step = (this.step + 1) % PIECE;
    }
  }

  private note(root: number, deg: number) {
    const o = Math.floor(deg / 7);
    const d = ((deg % 7) + 7) % 7;
    return root + o * 12 + MAJOR[d];
  }

  private playStep(step: number, time: number, six: number) {
    const bus = this.musicBus!;
    if (this.mode === 'night') {
      const root = 72;
      // the melody rests every other time round, so the night stays calm
      const deg = step % 64 < 32 ? LULLABY[step % 32] : null;
      if (deg !== null) this.tone(midiHz(this.note(root, deg)), time, six * 5, 'sine', 0.16, bus, 0.005, 'bell');
      if (step % 16 === 0) this.tone(midiHz(this.note(48, [0, 3, 4, 0][(step / 16) % 4])), time, six * 15, 'sine', 0.12, bus, 0.4);
      return;
    }
    const root = 67;
    const bar = Math.floor(step / 16) % 8;
    const deg = bar < 4 ? DAY_TUNE[step % 32] : DAY_TUNE_B[step % 64];
    if (deg !== null) {
      const f = midiHz(this.note(root, deg + (bar === 3 ? 2 : 0)));
      if (step < PIECE / 2) this.tone(f, time, six * 1.6, 'triangle', 0.13, bus, 0.005, 'pluck');
      else this.tone(f, time, six * 3, 'sine', 0.09, bus, 0.005, 'bell');
    }
    if (step % 4 === 0) this.tone(midiHz(this.note(43, DAY_BASS[bar])), time, six * 3, 'sine', 0.18, bus, 0.01);
    if (step % 8 === 4) this.noiseHit(time, 0.04, 6000, 0.04, bus);
    if (step % 16 === 8) this.tone(midiHz(this.note(root + 12, 4)), time, six * 2, 'sine', 0.05, bus, 0.01, 'bell');
  }

  // ---- Building blocks -----------------------------------------------------------------------

  private tone(freq: number, time: number, dur: number, type: OscillatorType, vol: number, bus: AudioNode, attack = 0.01, shape: 'pluck' | 'bell' | 'flat' = 'flat', glideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, glideTo), time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + attack);
    if (shape === 'pluck') g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    else if (shape === 'bell') g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 1.4);
    else {
      g.gain.setValueAtTime(vol, time + Math.max(attack, dur * 0.7));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    }
    o.connect(g).connect(bus);
    o.start(time);
    o.stop(time + dur * 1.5 + 0.05);
  }

  private noiseHit(time: number, dur: number, freq: number, vol: number, bus: AudioNode, type: BiquadFilterType = 'highpass') {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(time, Math.random() * 0.5);
    src.stop(time + dur + 0.02);
  }

  private ready(key: string, gapMs: number): boolean {
    if (!this.ctx || !this.soundOn || this.paused || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (now - (this.last.get(key) ?? 0) < gapMs) return false;
    this.last.set(key, now);
    return true;
  }

  /** The pet's own voice. */
  voice(kind: Voice): void {
    if (!this.ready(`v-${kind}`, kind === 'snore' ? 1500 : 220)) return;
    const ctx = this.ctx!;
    const bus = this.sfxBus!;
    const v = speciesById(this.species).voice;
    const t = ctx.currentTime + 0.01;
    const base = midiHz(v.base);
    const wave = v.wave;
    const vol = wave === 'square' ? 0.06 : 0.14;
    const chirp = (at: number, f: number, to: number, d: number, vv = vol) => this.tone(f, at, d, wave, vv, bus, 0.01, 'flat', to);
    switch (kind) {
      case 'call':
        if (v.style === 'bubble') {
          for (let i = 0; i < 3; i++) chirp(t + i * 0.12, base * 0.9, base * 1.4, 0.1);
        } else if (v.style === 'buzz') {
          chirp(t, base, base * 1.2, 0.12);
          chirp(t + 0.16, base, base * 1.35, 0.14);
        } else if (v.style === 'hum') {
          chirp(t, base * 0.9, base, 0.3);
          chirp(t + 0.32, base, base * 0.9, 0.25);
        } else if (v.style === 'trill') {
          for (let i = 0; i < 5; i++) chirp(t + i * 0.06, base * (i % 2 ? 1.12 : 1), base * (i % 2 ? 1.12 : 1), 0.06);
        } else {
          chirp(t, base, base * 1.25, 0.14);
          chirp(t + 0.2, base * 1.05, base * 1.4, 0.16);
        }
        break;
      case 'happy':
      case 'chirp':
        chirp(t, base, base * 1.5, 0.12);
        if (kind === 'happy') chirp(t + 0.13, base * 1.26, base * 1.9, 0.14);
        break;
      case 'love':
        chirp(t, base * 1.2, base * 1.5, 0.12);
        chirp(t + 0.14, base * 1.5, base * 2, 0.2);
        break;
      case 'giggle':
        for (let i = 0; i < 5; i++) chirp(t + i * 0.085, base * (1.3 - i * 0.04), base * (1.5 - i * 0.04), 0.07);
        break;
      case 'yawn':
        this.tone(base * 0.9, t, 0.7, 'sine', 0.12, bus, 0.08, 'flat', base * 0.55);
        break;
      case 'sad':
        chirp(t, base * 1.1, base * 0.8, 0.3, vol * 0.8);
        break;
      case 'snore':
        this.noiseHit(t, 0.6, 500, 0.035, bus, 'lowpass');
        this.tone(base * 0.35, t, 0.6, 'sine', 0.05, bus, 0.2);
        break;
    }
  }

  play(s: Sfx): void {
    if (!this.ready(s, s === 'coin' || s === 'pop' || s.startsWith('pad') ? 40 : 90)) return;
    const ctx = this.ctx!;
    const bus = this.sfxBus!;
    const t = ctx.currentTime + 0.01;
    const tone = (f: number, at: number, d: number, type: OscillatorType = 'sine', vol = 0.16, glide?: number, shape: 'pluck' | 'bell' | 'flat' = 'pluck') => this.tone(f, t + at, d, type, vol, bus, 0.005, shape, glide);
    switch (s) {
      case 'tap':
        tone(880, 0, 0.06, 'triangle', 0.09);
        break;
      case 'open':
        tone(660, 0, 0.08, 'triangle', 0.1);
        tone(990, 0.05, 0.1, 'triangle', 0.1);
        break;
      case 'close':
        tone(990, 0, 0.08, 'triangle', 0.08);
        tone(660, 0.05, 0.1, 'triangle', 0.08);
        break;
      case 'eat':
        for (let i = 0; i < 4; i++) this.noiseHit(t + i * 0.16, 0.06, 1400, 0.12, bus, 'bandpass');
        break;
      case 'yum':
        tone(784, 0, 0.12, 'sine', 0.14);
        tone(1047, 0.1, 0.18, 'sine', 0.14);
        break;
      case 'refuse':
        tone(330, 0, 0.12, 'triangle', 0.12, 280);
        tone(300, 0.14, 0.16, 'triangle', 0.12, 240);
        break;
      case 'clean':
        this.noiseHit(t, 0.5, 3000, 0.08, bus, 'bandpass');
        for (let i = 0; i < 6; i++) tone(900 + Math.random() * 900, 0.05 + i * 0.08, 0.06, 'sine', 0.07, 1800);
        break;
      case 'medicine':
        tone(1047, 0, 0.3, 'sine', 0.12, undefined, 'bell');
        tone(1319, 0.12, 0.3, 'sine', 0.12, undefined, 'bell');
        tone(1568, 0.24, 0.4, 'sine', 0.12, undefined, 'bell');
        break;
      case 'boing':
        tone(220, 0, 0.25, 'sine', 0.16, 520);
        break;
      case 'sparkle':
        for (let i = 0; i < 4; i++) tone(1568 + i * 220, i * 0.05, 0.12, 'sine', 0.07, undefined, 'bell');
        break;
      case 'coin':
        tone(1319, 0, 0.07, 'square', 0.05);
        tone(1760, 0.07, 0.16, 'square', 0.05);
        break;
      case 'buy':
        tone(784, 0, 0.1, 'triangle', 0.12);
        tone(1047, 0.08, 0.1, 'triangle', 0.12);
        tone(1319, 0.16, 0.18, 'triangle', 0.12);
        break;
      case 'nope':
        tone(392, 0, 0.12, 'triangle', 0.1);
        tone(349, 0.12, 0.16, 'triangle', 0.1);
        break;
      case 'lights-off':
        tone(660, 0, 0.05, 'square', 0.05);
        tone(440, 0.06, 0.25, 'sine', 0.08, 330);
        break;
      case 'lights-on':
        tone(440, 0, 0.05, 'square', 0.05);
        tone(660, 0.06, 0.2, 'sine', 0.08, 880);
        break;
      case 'crack':
        this.noiseHit(t, 0.08, 2000, 0.12, bus);
        break;
      case 'hatch':
        this.noiseHit(t, 0.12, 1800, 0.14, bus);
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12 + i * 0.1, 0.3, 'triangle', 0.12, undefined, 'bell'));
        break;
      case 'evolve':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.5, 'triangle', 0.11, undefined, 'bell'));
        this.noiseHit(t + 0.7, 0.6, 5000, 0.05, bus);
        break;
      case 'correct':
        tone(880, 0, 0.1, 'triangle', 0.12);
        tone(1175, 0.08, 0.16, 'triangle', 0.12);
        break;
      case 'wrong':
        tone(330, 0, 0.18, 'sine', 0.1, 294);
        break;
      case 'pop':
        tone(600, 0, 0.08, 'sine', 0.14, 1200);
        break;
      case 'drum':
        tone(150, 0, 0.18, 'sine', 0.25, 60);
        this.noiseHit(t, 0.05, 1200, 0.06, bus);
        break;
      case 'pad0':
      case 'pad1':
      case 'pad2':
      case 'pad3':
        tone([523, 659, 784, 1047][Number(s.slice(3))], 0, 0.35, 'triangle', 0.14, undefined, 'bell');
        break;
      case 'win':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2, 'triangle', 0.12));
        break;
      case 'farewell':
        [784, 659, 523, 659, 784].forEach((f, i) => tone(f, i * 0.35, 0.9, 'sine', 0.08, undefined, 'bell'));
        break;
      case 'learned':
        tone(659, 0, 0.12, 'triangle', 0.12);
        tone(988, 0.12, 0.25, 'triangle', 0.12, undefined, 'bell');
        break;
      case 'sneeze':
        tone(900, 0, 0.1, 'sine', 0.06, 1400);
        this.noiseHit(t + 0.1, 0.18, 2500, 0.1, bus);
        break;
    }
  }
}
