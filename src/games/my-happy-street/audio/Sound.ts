/**
 * My Happy Street sound: every effect and the music are synthesized with Web Audio,
 * so there are no files to download and it all works offline.
 *
 * Rules (same as the hub SDK): nothing plays unless both the hub setting and the in-game
 * toggle are on, everything goes silent while the game is paused, and the context is
 * closed when the game closes. Browsers only allow audio after a tap, so `unlock()` is
 * called from the first pointer event.
 */

type Ctor = typeof AudioContext;

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Pentatonic-ish gentle tune, one entry per eighth note (0 = rest), with chord roots per bar. */
const TUNE = [
  72, 0, 76, 79, 81, 79, 76, 0, 74, 0, 76, 74, 72, 0, 69, 0, 72, 0, 76, 79, 84, 81, 79, 0, 81, 79, 76, 74, 76, 0, 0, 0,
  77, 0, 76, 77, 79, 0, 72, 0, 74, 76, 77, 76, 74, 0, 67, 0, 72, 0, 74, 76, 79, 76, 74, 72, 74, 0, 72, 0, 72, 0, 0, 0,
];
const BASS = [48, 53, 45, 43, 48, 53, 43, 48];
const MELODIES: Record<string, number[]> = {
  piano: [72, 74, 76, 77, 79, 77, 76, 74, 72],
  musicbox: [84, 79, 76, 79, 84, 88, 86, 84],
  xylo: [72, 76, 79, 84, 79, 76, 72],
  radio: [67, 72, 76, 79, 76, 72, 74, 79],
};

export type Sfx =
  | 'tap'
  | 'pop'
  | 'click'
  | 'sparkle'
  | 'whoosh'
  | 'door'
  | 'drawer'
  | 'fridge'
  | 'ding'
  | 'water'
  | 'splash'
  | 'squeak'
  | 'meow'
  | 'tweet'
  | 'boing'
  | 'whee'
  | 'camera'
  | 'cheer'
  | 'giggle'
  | 'hello'
  | 'yay'
  | 'swap'
  | 'place'
  | 'trash'
  | 'tv'
  | 'whistle'
  | 'sizzle'
  | 'rustle'
  | 'flush'
  | 'bubble'
  | 'woof'
  | 'purr'
  | 'chirp'
  | 'munch'
  | 'jingle'
  | 'doorbell'
  | 'build'
  | 'piano'
  | 'musicbox'
  | 'xylo'
  | 'radio';

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private paused = false;
  private sfxOn = false;
  private musicOn = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private disposed = false;
  private lastPlayed = new Map<string, number>();

  unlock(): void {
    if (this.disposed) return;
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
      this.master.gain.value = 0.6;
      this.master.connect(comp).connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(this.master);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
      this.syncMusic();
    }
    // iOS uses a non-standard 'interrupted' state after a call or Siri.
    if (this.ctx.state !== 'running' && !this.paused) void this.ctx.resume().catch(() => {});
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.sfxOn = sound;
    this.musicOn = music;
    this.syncMusic();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.ctx) {
      if (paused) void this.ctx.suspend().catch(() => {});
      else void this.ctx.resume().catch(() => {});
    }
    this.syncMusic();
  }

  dispose(): void {
    this.disposed = true;
    this.stopMusic();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  // ---- Music ---------------------------------------------------------------------------

  private syncMusic() {
    const want = this.musicOn && !this.paused && !!this.ctx;
    if (want && !this.musicTimer) this.startMusic();
    else if (!want && this.musicTimer) this.stopMusic();
  }

  private startMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    this.nextTime = ctx.currentTime + 0.1;
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setValueAtTime(0, ctx.currentTime);
    this.musicBus.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.5);
    const eighth = 60 / 96 / 2;
    this.musicTimer = setInterval(() => {
      const c = this.ctx;
      if (!c || !this.musicBus) return;
      // After a stall, carry on from now instead of playing every missed note at once.
      if (this.nextTime < c.currentTime) this.nextTime = c.currentTime + 0.05;
      while (this.nextTime < c.currentTime + 0.25) {
        const i = this.step % TUNE.length;
        const n = TUNE[i];
        if (n) this.bell(n, this.nextTime, 0.9, 0.12, this.musicBus);
        if (i % 8 === 0) {
          const root = BASS[Math.floor(i / 8) % BASS.length];
          this.pad(root, this.nextTime, eighth * 8, this.musicBus);
        }
        this.step++;
        this.nextTime += eighth;
      }
    }, 80);
  }

  private stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    const ctx = this.ctx;
    if (ctx && this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
      this.musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
    }
  }

  // ---- Instruments ------------------------------------------------------------------------

  private bell(note: number, t: number, dur: number, vol: number, out: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    g.connect(out);
    for (const [mult, type, v] of [
      [1, 'sine', 1],
      [2, 'triangle', 0.25],
      [3.01, 'sine', 0.12],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = midi(note) * mult;
      const og = ctx.createGain();
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  private pad(note: number, t: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(out);
    for (const m of [0, 7, 16]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = midi(note + m);
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  private tone(freq: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', slideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private hiss(t: number, dur: number, vol: number, freq = 2000, q = 0.8, sweepTo?: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  /** Plays a sound effect (no-op when muted, paused or not yet unlocked). */
  play(name: Sfx | string): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.sfxOn || this.paused || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005;
    // The same sound twice in a blink (a whole party cheering) is just loud, not better.
    if (t - (this.lastPlayed.get(name) ?? -1) < 0.06) return;
    this.lastPlayed.set(name, t);
    switch (name) {
      case 'tap':
        this.tone(880, t, 0.08, 0.18, 'triangle');
        break;
      case 'pop':
      case 'place':
        this.tone(520, t, 0.12, 0.3, 'sine', 980);
        break;
      case 'click':
        this.tone(1400, t, 0.04, 0.2, 'square');
        this.tone(900, t + 0.04, 0.04, 0.12, 'square');
        break;
      case 'sparkle':
        [88, 91, 96, 100].forEach((n, i) => this.bell(n, t + i * 0.06, 0.4, 0.08, this.master!));
        break;
      case 'swap':
        this.tone(660, t, 0.1, 0.18, 'triangle', 990);
        this.bell(91, t + 0.05, 0.3, 0.05, this.master);
        break;
      case 'whoosh':
        this.hiss(t, 0.35, 0.25, 600, 1.2, 3000);
        break;
      case 'door':
        this.tone(140, t, 0.25, 0.25, 'triangle', 90);
        this.hiss(t, 0.15, 0.08, 1500);
        break;
      case 'drawer':
        this.hiss(t, 0.22, 0.2, 900, 2, 500);
        this.tone(200, t + 0.2, 0.08, 0.2, 'triangle');
        break;
      case 'fridge':
        this.tone(110, t, 0.5, 0.12, 'sine');
        this.hiss(t, 0.3, 0.12, 3000);
        break;
      case 'ding':
        this.bell(88, t, 1.2, 0.25, this.master);
        this.bell(84, t + 0.2, 1.2, 0.2, this.master);
        break;
      case 'water':
      case 'flush':
        for (let i = 0; i < 6; i++) this.tone(600 + Math.random() * 900, t + i * 0.06, 0.08, 0.08, 'sine', 300);
        this.hiss(t, name === 'flush' ? 0.9 : 0.5, 0.12, 1200, 0.6);
        break;
      case 'splash':
        this.hiss(t, 0.5, 0.3, 1600, 0.5, 400);
        this.tone(400, t, 0.2, 0.12, 'sine', 200);
        break;
      case 'bubble':
        [700, 900, 1200].forEach((f, i) => this.tone(f, t + i * 0.08, 0.1, 0.12, 'sine', f * 1.6));
        break;
      case 'squeak':
        this.tone(1300, t, 0.08, 0.2, 'square', 1800);
        this.tone(1700, t + 0.09, 0.1, 0.2, 'square', 1200);
        break;
      case 'meow':
        this.tone(700, t, 0.4, 0.18, 'sawtooth', 500);
        break;
      case 'woof':
        [0, 0.2].forEach((d) => {
          this.tone(320, t + d, 0.12, 0.26, 'triangle', 190);
          this.hiss(t + d, 0.08, 0.12, 900, 0.7, 400);
        });
        break;
      case 'purr':
        for (let i = 0; i < 9; i++) this.tone(86 + (i % 2) * 8, t + i * 0.085, 0.07, 0.2, 'triangle', 70);
        this.tone(640, t + 0.1, 0.26, 0.08, 'triangle', 820);
        break;
      case 'chirp':
        [900, 1250, 1050].forEach((f, i) => this.tone(f, t + i * 0.1, 0.11, 0.14, 'triangle', f * 1.35));
        break;
      case 'munch':
        [0, 0.16, 0.32].forEach((d) => this.hiss(t + d, 0.09, 0.24, 1500, 0.8, 700));
        this.bell(84, t + 0.5, 0.5, 0.1, this.master);
        break;
      case 'jingle':
        [79, 84, 83, 79, 76, 79, 84].forEach((n, i) => this.bell(n, t + i * 0.16, 0.5, 0.12, this.master!));
        break;
      case 'tweet':
        [2400, 2800, 2400].forEach((f, i) => this.tone(f, t + i * 0.09, 0.07, 0.12, 'sine', f * 1.3));
        break;
      case 'boing':
        this.tone(180, t, 0.4, 0.3, 'sine', 520);
        break;
      case 'whee':
        this.tone(500, t, 0.6, 0.18, 'sine', 1300);
        this.hiss(t, 0.6, 0.12, 900, 1, 3000);
        break;
      case 'camera':
        this.hiss(t, 0.06, 0.35, 4000, 0.5);
        this.tone(1800, t + 0.06, 0.05, 0.15, 'square');
        this.hiss(t + 0.1, 0.12, 0.25, 2500, 0.5);
        break;
      case 'cheer':
      case 'yay':
        [72, 76, 79, 84].forEach((n, i) => this.bell(n, t + i * 0.08, 0.6, 0.16, this.master!));
        break;
      case 'giggle':
        [0, 1, 2, 3].forEach((i) => this.tone(700 + i * 60, t + i * 0.1, 0.08, 0.14, 'triangle', 900 + i * 60));
        break;
      case 'hello':
        this.tone(520, t, 0.15, 0.18, 'triangle', 700);
        this.tone(700, t + 0.16, 0.2, 0.18, 'triangle', 620);
        break;
      case 'trash':
        this.tone(300, t, 0.25, 0.25, 'triangle', 90);
        break;
      case 'tv':
        this.hiss(t, 0.2, 0.15, 3000);
        this.tone(1000, t + 0.2, 0.15, 0.08, 'square');
        break;
      case 'whistle':
        this.tone(1800, t, 0.6, 0.1, 'sine', 2000);
        break;
      case 'sizzle':
        this.hiss(t, 0.8, 0.18, 5000, 0.4);
        break;
      case 'rustle':
        this.hiss(t, 0.5, 0.2, 2500, 0.3, 1200);
        break;
      case 'doorbell':
        this.bell(79, t, 0.9, 0.25, this.master);
        this.bell(76, t + 0.35, 1.2, 0.25, this.master);
        break;
      case 'build':
        [60, 64, 67, 72, 76].forEach((n, i) => this.bell(n, t + i * 0.09, 0.5, 0.14, this.master!));
        this.hiss(t, 0.4, 0.1, 800);
        break;
      default:
        if (MELODIES[name]) MELODIES[name].forEach((n, i) => this.bell(n, t + i * 0.16, 0.7, name === 'radio' ? 0.1 : 0.16, this.master!));
        else this.tone(660, t, 0.1, 0.15, 'triangle');
    }
  }
}
