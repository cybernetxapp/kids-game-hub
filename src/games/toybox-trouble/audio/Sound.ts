/**
 * Toybox Trouble sound: everything is synthesized with Web Audio, so there are no files to
 * download and it works offline.
 *
 * - Music: a gentle music-box waltz on the menus and a bouncier toy-band loop in matches.
 * - Effects: dice rattles, tip-toe steps, boings, slide whistles, chest sparkles, a little
 *   train whistle and a victory fanfare. All soft and cartoony.
 *
 * Volume: the hub's Sound/Music switches decide whether anything plays at all; the in-game
 * sliders and Mute set how loud. Each effect has a minimum gap and only a few voices can play
 * at once, so rapid moves never pile up into noise. Browsers only allow audio after a tap, so
 * `unlock()` is called from pointer and key events. Everything stops while the game is paused
 * and the audio context closes when the game closes.
 */

type Ctor = typeof AudioContext;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type Sfx =
  | 'tap'
  | 'roll'
  | 'land'
  | 'step'
  | 'ramp'
  | 'slide'
  | 'boing'
  | 'pop'
  | 'chest'
  | 'star'
  | 'key'
  | 'bubble'
  | 'train'
  | 'rocket'
  | 'tumble'
  | 'shield'
  | 'win'
  | 'buy'
  | 'nope'
  | 'cheer'
  | 'turn'
  | 'award';

// Menu: music-box waltz (3/4), scale degrees of C major, null = rest. 8 bars of 3 beats x 2.
const MENU: (number | null)[] = [7, null, 9, null, 11, null, 12, null, 11, 9, 7, null, 4, null, 7, null, 9, null, 7, null, null, null, null, null, 5, null, 7, null, 9, null, 11, null, 9, 7, 5, null, 4, null, 2, null, 4, null, 0, null, null, null, null, null];
const MENU_BASS = [0, 5, 3, 4, 0, 5, 3, 4];
// Match: bouncy 4/4 toy-band loop in 16ths.
const PLAY: (number | null)[] = [0, null, 4, null, 7, null, 4, null, 9, null, 7, null, 4, 5, 4, null, 2, null, 5, null, 9, null, 5, null, 7, null, 5, null, 4, 2, 0, null];
const PLAY_BASS = [0, 3, 4, 0];
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const deg = (d: number) => Math.floor(d / 7) * 12 + SCALE[((d % 7) + 7) % 7];

const MIN_GAP: Partial<Record<Sfx, number>> = { step: 70, tap: 60, roll: 120, star: 50 };
const MAX_VOICES = 10;

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private paused = false;
  private hubSound = false;
  private hubMusic = false;
  private sfxVol = 0.8;
  private musicVol = 0.6;
  private muted = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private step = 0;
  private mode: 'menu' | 'play' | 'none' = 'menu';
  private last = new Map<Sfx, number>();
  private voices = 0;
  private closed = false;

  /** Ready for use again (React StrictMode closes and reopens the game once in development). */
  open(): void {
    this.closed = false;
  }

  unlock(): void {
    if (this.closed) return;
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
      this.musicBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.applyLevels(true);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // iOS needs a sound started inside the tap to wake audio up.
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
    }
    // 'interrupted' is what iPhones report after a call or Siri.
    if (this.ctx.state !== 'running' && !this.paused) void this.ctx.resume().catch(() => {});
    this.ensureMusic();
  }

  /** Hub switches (a grown-up's choice). */
  setHub(sound: boolean, music: boolean): void {
    this.hubSound = sound;
    this.hubMusic = music;
    this.applyLevels();
    this.ensureMusic();
  }

  /** In-game volume sliders (0-1) and Mute. */
  setLevels(music: number, sfx: number, muted: boolean): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    this.applyLevels();
    this.ensureMusic();
  }

  get sfxAudible(): boolean {
    return this.hubSound && !this.muted && this.sfxVol > 0;
  }

  get musicAudible(): boolean {
    return this.hubMusic && !this.muted && this.musicVol > 0;
  }

  private applyLevels(now = false) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.musicBus) return;
    const sfx = this.sfxAudible ? this.sfxVol : 0;
    const music = this.musicAudible ? this.musicVol * 0.45 : 0;
    if (now) {
      this.sfxBus.gain.value = sfx;
      this.musicBus.gain.value = music;
    } else {
      this.sfxBus.gain.setTargetAtTime(sfx, ctx.currentTime, 0.05);
      this.musicBus.gain.setTargetAtTime(music, ctx.currentTime, 0.15);
    }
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

  setMusic(mode: 'menu' | 'play' | 'none'): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.step = 0;
    this.ensureMusic();
  }

  close(): void {
    this.closed = true;
    this.stopTimer();
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = null;
  }

  // ---- music ----

  private ensureMusic() {
    const want = !!this.ctx && !this.paused && this.musicAudible && this.mode !== 'none';
    if (want && !this.timer) {
      this.nextNote = this.ctx!.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 100);
    } else if (!want) this.stopTimer();
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const menu = this.mode === 'menu';
    const stepDur = menu ? 60 / 104 / 2 : 60 / 120 / 4;
    // After a hiccup, carry on from now instead of playing all the missed notes at once.
    if (this.nextNote < ctx.currentTime) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.25) {
      const t = this.nextNote;
      if (menu) {
        const i = this.step % MENU.length;
        const n = MENU[i];
        if (n !== null) this.bell(72 + deg(n), t, 0.9, 0.16);
        if (i % 6 === 0) this.pluck(48 + deg(MENU_BASS[Math.floor(i / 6) % MENU_BASS.length]), t, 0.5, 0.18);
        if (i % 6 === 2 || i % 6 === 4) this.pluck(60 + deg(MENU_BASS[Math.floor(i / 6) % MENU_BASS.length] + 2), t, 0.25, 0.07);
      } else {
        const i = this.step % PLAY.length;
        const n = PLAY[i];
        if (n !== null) this.bell(76 + deg(n), t, 0.35, 0.1);
        if (i % 8 === 0) this.pluck(43 + deg(PLAY_BASS[Math.floor(i / 8) % PLAY_BASS.length]), t, 0.3, 0.2);
        if (i % 8 === 4) this.pluck(50 + deg(PLAY_BASS[Math.floor(i / 8) % PLAY_BASS.length]), t, 0.2, 0.12);
        if (i % 4 === 2) this.tick(t, 0.03);
      }
      this.step++;
      this.nextNote += stepDur;
    }
  }

  /** Music-box bell: sine with a bright overtone. */
  private bell(midi: number, t: number, dur: number, vol: number, bus = this.musicBus) {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);
    for (const [mult, v] of [
      [1, 1],
      [3.01, 0.25],
    ]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = midiHz(midi) * mult;
      const og = ctx.createGain();
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  private pluck(midi: number, t: number, dur: number, vol: number, bus = this.musicBus) {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midiHz(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private tick(t: number, vol: number, bus = this.musicBus) {
    const ctx = this.ctx;
    if (!ctx || !bus || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.05);
  }

  // ---- effects ----

  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus!);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  private hiss(t: number, dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'bandpass', freqEnd?: number) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  }

  play(name: Sfx, opts: { pitch?: number } = {}): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || this.paused || !this.sfxAudible || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const gap = (MIN_GAP[name] ?? 30) / 1000;
    const prev = this.last.get(name) ?? -1;
    if (now - prev < gap) return;
    if (this.voices >= MAX_VOICES && name !== 'win') return;
    this.last.set(name, now);
    this.voices++;
    setTimeout(() => (this.voices = Math.max(0, this.voices - 1)), 400);
    const t = now + 0.005;
    const p = opts.pitch ?? 1;
    switch (name) {
      case 'tap':
        this.tone('sine', 880, 660, t, 0.08, 0.2);
        break;
      case 'turn':
        this.bellFx([79, 84], t, 0.09, 0.18);
        break;
      case 'roll':
        for (let i = 0; i < 6; i++) this.hiss(t + i * 0.07 + Math.random() * 0.02, 0.05, 0.28, 2400 + Math.random() * 1600, 4);
        break;
      case 'land':
        this.tone('triangle', 300, 140, t, 0.12, 0.35);
        this.hiss(t, 0.06, 0.2, 1800, 2);
        break;
      case 'step':
        this.tone('sine', 520 * p, 420 * p, t, 0.07, 0.18);
        break;
      case 'ramp':
        this.tone('triangle', 300, 1100, t, 0.55, 0.22);
        this.hiss(t, 0.5, 0.08, 800, 1, 'bandpass', 3200);
        break;
      case 'slide':
        this.tone('sine', 1300, 260, t, 0.75, 0.22);
        break;
      case 'boing':
        this.tone('sine', 180, 520, t, 0.12, 0.3);
        this.tone('sine', 520, 200, t + 0.12, 0.22, 0.24);
        break;
      case 'pop':
        this.tone('square', 260, 900, t, 0.08, 0.12);
        this.hiss(t, 0.08, 0.25, 2200, 3);
        this.bellFx([84, 88, 91], t + 0.08, 0.07, 0.14);
        break;
      case 'chest':
        this.tone('triangle', 200, 160, t, 0.12, 0.25);
        this.bellFx([84, 88, 91, 96, 100], t + 0.1, 0.06, 0.14);
        break;
      case 'star':
        this.bellFx([88 + Math.round((p - 1) * 12), 95 + Math.round((p - 1) * 12)], t, 0.05, 0.13);
        break;
      case 'key':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.06, 0.03, 0.25, 4200, 6);
        this.bellFx([79, 86], t + 0.32, 0.08, 0.16);
        break;
      case 'bubble':
        for (let i = 0; i < 4; i++) this.tone('sine', 400 + i * 180, 900 + i * 200, t + i * 0.07, 0.09, 0.14);
        break;
      case 'shield':
        this.tone('sine', 700, 1400, t, 0.25, 0.18);
        this.bellFx([91, 96], t + 0.1, 0.1, 0.12);
        break;
      case 'train':
        this.tone('sawtooth', 587, 560, t, 0.35, 0.05);
        this.tone('sawtooth', 740, 700, t, 0.35, 0.05);
        this.tone('sawtooth', 587, 560, t + 0.42, 0.45, 0.05);
        this.tone('sawtooth', 740, 700, t + 0.42, 0.45, 0.05);
        break;
      case 'rocket':
        this.hiss(t, 0.7, 0.3, 300, 0.8, 'bandpass', 2600);
        this.tone('triangle', 200, 900, t, 0.6, 0.12);
        break;
      case 'tumble':
        for (let i = 0; i < 4; i++) this.tone('triangle', 420 - i * 60, 200 - i * 20, t + i * 0.09, 0.1, 0.22);
        break;
      case 'win':
        this.bellFx([72, 76, 79, 84], t, 0.13, 0.2);
        this.bellFx([76, 79, 84, 88], t + 0.62, 0.11, 0.18);
        this.bellFx([84, 88, 91, 96], t + 1.1, 0.18, 0.2);
        break;
      case 'cheer':
        this.hiss(t, 0.9, 0.12, 1400, 0.6);
        this.bellFx([84, 91], t + 0.1, 0.1, 0.1);
        break;
      case 'award':
        this.bellFx([79, 83, 86, 91], t, 0.09, 0.18);
        break;
      case 'buy':
        this.bellFx([84, 91], t, 0.08, 0.2);
        this.hiss(t + 0.15, 0.2, 0.12, 5000, 2);
        break;
      case 'nope':
        this.tone('triangle', 320, 240, t, 0.14, 0.2);
        this.tone('triangle', 260, 200, t + 0.15, 0.18, 0.2);
        break;
    }
  }

  private bellFx(notes: number[], t: number, gap: number, vol: number) {
    notes.forEach((n, i) => this.bell(n, t + i * gap, 0.5, vol, this.sfxBus));
  }
}
