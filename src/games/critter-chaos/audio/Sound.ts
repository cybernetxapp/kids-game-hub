/**
 * Critter Chaos sound: everything is synthesized with Web Audio (no files, works offline).
 *
 * - Music: a generated tune per world. It gains layers (drums, arpeggio, harmony) as your critter
 *   gets more powerful, and switches to a driving version while a boss is about.
 * - Effects: plips, pops and boings. A busy run can ask for hundreds a second, so each one has a
 *   minimum gap and the whole lot goes through a compressor.
 *
 * Nothing plays unless the hub allows it, everything stops while the game is paused, and the audio
 * context closes with the game. Browsers only allow audio after a tap, so `unlock()` is called
 * from pointer and key events.
 */

type Ctor = typeof AudioContext;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const SCALES: Record<string, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};

type Riff = readonly (number | null)[];
const _ = null;
/** Two-bar melodies as scale degrees per 16th. */
const RIFFS: readonly Riff[] = [
  [4, _, _, 2, 4, _, 5, _, 7, _, 5, _, 4, _, 2, _, 0, _, _, 2, 4, _, 2, _, 1, _, _, _, _, _, _, _],
  [4, _, _, 2, 4, _, 5, _, 7, _, 8, _, 9, _, 7, _, 8, _, 7, _, 5, _, 4, _, 5, _, _, _, 4, _, _, _],
  [0, _, 2, _, 4, _, _, 4, 5, _, 4, _, 2, _, _, _, 1, _, 2, _, 4, _, _, 2, 1, _, 0, _, _, _, _, _],
  [7, _, _, 7, 5, _, 4, _, 5, _, _, 4, 2, _, _, _, 4, _, 2, _, 1, _, 2, _, 0, _, _, _, _, _, _, _],
];
const BOSS_RIFF: Riff = [0, _, 0, 2, _, 0, 3, _, 2, _, 0, _, -1, _, 0, _, 0, _, 0, 2, _, 0, 4, _, 3, _, 2, _, 3, 2, 1, _];
const MENU_RIFF: Riff = [4, _, _, _, 2, _, _, _, 4, _, 5, _, 7, _, _, _, 5, _, _, _, 4, _, 2, _, 1, _, _, _, 2, _, _, _];
const CHORDS = [0, 4, 5, 3, 0, 4, 3, 4];

export type Sfx =
  | 'tap' | 'back' | 'card' | 'shuffle' | 'buy' | 'wear' | 'nope' | 'unlock'
  | 'acorn' | 'leaf' | 'rainbow' | 'fairy' | 'bubble' | 'star' | 'berry' | 'firefly' | 'mushroom' | 'mine'
  | 'snowball' | 'banana' | 'puddle' | 'tide' | 'thunder' | 'drum' | 'beatBig' | 'sunflower' | 'seed'
  | 'hit' | 'crit' | 'pop' | 'elitePop' | 'bossPop' | 'boom' | 'bounce' | 'gem' | 'coin' | 'heart' | 'magnet' | 'snow' | 'bomb' | 'chest'
  | 'hurt' | 'block' | 'shieldUp' | 'levelup' | 'upgrade' | 'evoReady' | 'evoCharge' | 'evolve' | 'chestShake' | 'chestOpen'
  | 'bossWarn' | 'bossIn' | 'bossMove' | 'thud' | 'stampede' | 'eliteIn' | 'land' | 'foeShot' | 'feature' | 'revive' | 'victory' | 'defeat' | 'chirp'
  | 'tonk' | 'fluff' | 'hatch' | 'beep' | 'whizz' | 'squirt';

/** Smallest gap between two of the same sound, in seconds. */
const GAP: Partial<Record<Sfx, number>> = { hit: 0.06, pop: 0.045, gem: 0.04, leaf: 0.5, boom: 0.09, bounce: 0.12, acorn: 0.1, fairy: 0.1, berry: 0.1, bubble: 0.14, firefly: 0.15, mine: 0.18, foeShot: 0.12, crit: 0.09, land: 0.1, coin: 0.05, star: 0.14, thunder: 0.12, seed: 0.12, banana: 0.12, puddle: 0.2, tonk: 0.12, fluff: 0.12, beep: 0.35, whizz: 0.3, squirt: 0.25 };

const MUSIC = 0.4;

export class Sound {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private paused = false;
  private sfxVol = 0;
  private musicVol = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private step = 0;
  private mode: 'menu' | 'run' | 'boss' = 'menu';
  private key = { root: 67, scale: 'major', tempo: 120 };
  private power = 0;
  private duckUntil = 0;
  private last = new Map<Sfx, number>();
  private gemRun = 0;
  private gemAt = 0;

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
      comp.ratio.value = 5;
      const master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(comp).connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxVol;
      this.sfxBus.connect(master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicVol * MUSIC;
      this.musicBus.connect(master);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // iOS wakes up with a silent blip inside the tap
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
    }
    // 'interrupted' is what an iPhone calls it after a phone call
    if (this.ctx.state !== 'running' && !this.paused) void this.ctx.resume().catch(() => {});
    this.ensureMusic();
  }

  /** Volumes 0..1; 0 means off. */
  setVolumes(sfx: number, music: number): void {
    this.sfxVol = sfx;
    this.musicVol = music;
    const ctx = this.ctx;
    if (ctx && this.sfxBus && this.musicBus) {
      this.sfxBus.gain.setTargetAtTime(sfx, ctx.currentTime, 0.05);
      this.musicBus.gain.setTargetAtTime(music * MUSIC, ctx.currentTime, 0.15);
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

  setMusic(mode: 'menu' | 'run' | 'boss', key?: { root: number; scale: string; tempo: number }): void {
    if (key) this.key = key;
    if (mode === this.mode && !key) return;
    this.mode = mode;
    this.step = 0;
  }

  /** 0..1: how powerful the critter has become. More power, more band. */
  setPower(v: number): void {
    this.power = v;
  }

  dispose(): void {
    this.stopTimer();
    const ctx = this.ctx;
    this.ctx = null;
    this.sfxBus = this.musicBus = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  // ---- Music --------------------------------------------------------------------------------------

  private ensureMusic() {
    if (!this.ctx || this.paused || this.musicVol <= 0 || this.timer) return;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 80);
  }
  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || this.paused || ctx.state !== 'running') return;
    if (this.musicVol <= 0) {
      this.stopTimer();
      return;
    }
    const tempo = this.mode === 'menu' ? 100 : this.key.tempo + (this.mode === 'boss' ? 14 : this.power * 6);
    const six = 60 / tempo / 4;
    if (this.nextNote < ctx.currentTime - 0.5) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.25) {
      if (this.nextNote > this.duckUntil) this.playStep(this.step, this.nextNote, six);
      this.nextNote += six;
      this.step = (this.step + 1) % 128;
    }
  }

  private playStep(step: number, t: number, six: number) {
    const bus = this.musicBus!;
    const bar = Math.floor(step / 16) % 8;
    const s16 = step % 16;
    const chord = CHORDS[bar];
    if (this.mode === 'menu') {
      const sc = SCALES.major;
      if (s16 === 0) {
        this.tone(midiHz(deg(sc, 43, chord)), t, six * 15, 'sine', 0.16, bus, 0.04);
        for (const k of [0, 2, 4]) this.tone(midiHz(deg(sc, 55, chord + k)), t, six * 15, 'triangle', 0.026, bus, 0.25);
      }
      if (s16 % 4 === 2) this.tone(midiHz(deg(sc, 67, chord + [0, 2, 4, 2][(s16 - 2) / 4])), t, 0.25, 'sine', 0.035, bus, 0.004);
      const d = MENU_RIFF[step % 32];
      if (d !== null) this.tone(midiHz(deg(sc, 67, d)), t, 0.45, 'triangle', 0.07, bus, 0.004);
      return;
    }
    const { root } = this.key;
    const sc = SCALES[this.key.scale] ?? SCALES.major;
    const boss = this.mode === 'boss';
    const pw = boss ? 1 : this.power;
    // drums build up with your power
    if (s16 % 4 === 0 && (pw > 0.12 || s16 % 8 === 0)) this.sweep(150, 46, t, 0.17, 'sine', boss ? 0.34 : 0.2 + pw * 0.1, bus);
    if (s16 % 8 === 4 && pw > 0.1) this.hiss(t, 0.09, 0.1 + pw * 0.06, 'bandpass', 1900, 1300, bus, 3);
    if (pw > 0.3 && step % 2 === 1) this.hiss(t, 0.035, 0.02 + pw * 0.02, 'highpass', 7500, 9000, bus);
    if (boss && s16 === 14) this.hiss(t, 0.07, 0.12, 'bandpass', 1900, 1300, bus, 3);
    // bass
    if (s16 % 4 === 0 || (s16 === 10 && pw > 0.2) || (boss && s16 % 2 === 0)) {
      const b = chord + (s16 === 12 ? 4 : 0);
      this.tone(midiHz(deg(sc, root - 24, boss ? Math.floor(chord / 2) : b)), t, six * (boss ? 1.6 : 2.6), boss ? 'sawtooth' : 'square', 0.06, bus, 0.005, boss ? 620 : 820);
    }
    // sparkle arpeggio
    if (pw > 0.45 && !boss) this.tone(midiHz(deg(sc, root + 12, chord + [0, 2, 4, 7][s16 % 4])), t, six * 1.2, 'square', 0.008 + pw * 0.006, bus, 0.003, 3200);
    const riff = boss ? BOSS_RIFF : RIFFS[[0, 1, 2, 3][Math.floor(step / 32) % 4]];
    const d = riff[step % 32];
    if (d !== null) {
      this.tone(midiHz(deg(sc, root, d)), t, six * 2, 'triangle', boss ? 0.085 : 0.072, bus, 0.004);
      if (boss || pw > 0.7) this.tone(midiHz(deg(sc, root, d + 2)), t, six * 1.6, 'triangle', 0.03, bus, 0.004);
    }
  }

  // ---- Building blocks ------------------------------------------------------------------------------

  private tone(freq: number, time: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, attack = 0.008, lowpass?: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(dur, attack + 0.02));
    if (lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      o.connect(f).connect(g).connect(dest);
    } else o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + dur + 0.06);
  }

  private sweep(from: number, to: number, time: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode) {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + dur + 0.05);
  }

  private hiss(time: number, dur: number, vol: number, type: BiquadFilterType, from: number, to: number, dest: AudioNode, q = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(from, time);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), time + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(time, Math.random() * 0.4);
    src.stop(time + dur + 0.05);
  }

  private arp(notes: readonly number[], time: number, gap: number, type: OscillatorType, vol: number, len = 0.3) {
    notes.forEach((m, i) => this.tone(midiHz(m), time + i * gap, len, type, vol, this.sfxBus!));
  }

  // ---- Effects --------------------------------------------------------------------------------------

  play(name: Sfx, pitch = 1): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || this.sfxVol <= 0 || this.paused || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if ((this.last.get(name) ?? -1) > now - (GAP[name] ?? 0.035)) return;
    this.last.set(name, now);
    const t = now + 0.004;
    const p = pitch;
    const { root } = this.key;
    switch (name) {
      case 'tap':
        this.sweep(620, 880, t, 0.09, 'sine', 0.16, bus);
        break;
      case 'back':
        this.sweep(700, 460, t, 0.1, 'sine', 0.14, bus);
        break;
      case 'card':
        this.arp([76, 83, 88], t, 0.05, 'triangle', 0.13, 0.28);
        break;
      case 'shuffle':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.045, 0.05, 0.12, 'bandpass', 1800 + i * 300, 2600, bus, 2);
        break;
      case 'buy':
        this.arp([76, 81, 88, 93], t, 0.06, 'triangle', 0.12, 0.3);
        break;
      case 'wear':
        this.hiss(t, 0.12, 0.1, 'bandpass', 1200, 3400, bus, 2);
        this.tone(midiHz(84), t + 0.06, 0.2, 'sine', 0.1, bus);
        break;
      case 'nope':
        this.tone(320, t, 0.12, 'triangle', 0.12, bus);
        this.tone(250, t + 0.1, 0.18, 'triangle', 0.12, bus);
        break;
      case 'unlock':
        this.arp([72, 76, 79, 84, 88, 91, 96], t, 0.07, 'sine', 0.1, 0.6);
        this.arp([60, 64, 67], t, 0, 'triangle', 0.05, 0.9);
        this.hiss(t, 0.9, 0.05, 'highpass', 5000, 9500, bus);
        break;
      case 'acorn':
        this.sweep(380 * p, 720 * p, t, 0.07, 'triangle', 0.07, bus);
        break;
      case 'leaf':
        this.hiss(t, 0.3, 0.045, 'bandpass', 700, 1700, bus, 1.4);
        break;
      case 'rainbow':
        this.arp([0, 4, 7, 12, 16, 19].map((x) => root + x), t, 0.028, 'triangle', 0.07, 0.32);
        this.sweep(160, 60, t, 0.26, 'sine', 0.2, bus);
        break;
      case 'fairy':
        this.tone(midiHz(93 + ((p * 10) | 0) % 5), t, 0.09, 'sine', 0.045, bus);
        this.tone(midiHz(100), t + 0.03, 0.08, 'sine', 0.025, bus);
        break;
      case 'bubble':
        this.sweep(320, 900, t, 0.09, 'sine', 0.07, bus);
        break;
      case 'star':
        this.sweep(1900, 600, t, 0.22, 'sine', 0.05, bus);
        break;
      case 'berry':
        this.sweep(520 * p, 240 * p, t, 0.08, 'square', 0.03, bus);
        break;
      case 'firefly':
        this.sweep(1100, 1900, t, 0.06, 'triangle', 0.035, bus);
        break;
      case 'mushroom':
        this.sweep(150, 420, t, 0.16, 'triangle', 0.12, bus);
        break;
      case 'mine':
        this.tone(290, t, 0.06, 'triangle', 0.08, bus);
        break;
      case 'snowball':
        this.hiss(t, 0.32, 0.07, 'lowpass', 500, 1400, bus);
        this.sweep(190, 120, t, 0.28, 'triangle', 0.07, bus);
        break;
      case 'banana':
        for (let i = 0; i < 3; i++) this.hiss(t + i * 0.085, 0.07, 0.06, 'bandpass', 900 + i * 260, 1700 + i * 260, bus, 2);
        break;
      case 'puddle':
        this.sweep(980, 340, t, 0.12, 'sine', 0.07, bus);
        this.hiss(t + 0.1, 0.14, 0.07, 'bandpass', 2200, 900, bus, 1.2);
        break;
      case 'tide':
        this.hiss(t, 1.3, 0.16, 'lowpass', 400, 2400, bus);
        this.hiss(t + 0.4, 0.9, 0.06, 'highpass', 3000, 6000, bus);
        break;
      case 'thunder':
        this.hiss(t, 0.1, 0.1, 'highpass', 5200, 1500, bus);
        this.sweep(1500 * p, 260, t, 0.1, 'sawtooth', 0.028, bus);
        break;
      case 'drum':
        this.sweep(210, 92, t, 0.14, 'sine', 0.2, bus);
        this.hiss(t, 0.04, 0.05, 'bandpass', 1400, 700, bus, 1.5);
        break;
      case 'beatBig':
        this.sweep(170, 48, t, 0.3, 'sine', 0.32, bus);
        this.hiss(t, 0.12, 0.09, 'bandpass', 1900, 600, bus, 1.2);
        this.tone(midiHz(root + 12), t, 0.16, 'triangle', 0.07, bus);
        this.tone(midiHz(root + 19), t + 0.03, 0.16, 'triangle', 0.05, bus);
        break;
      case 'sunflower':
        this.sweep(240, 760, t, 0.2, 'triangle', 0.09, bus);
        this.tone(midiHz(88), t + 0.14, 0.12, 'sine', 0.05, bus);
        break;
      case 'seed':
        this.sweep(720 * p, 420 * p, t, 0.05, 'triangle', 0.045, bus);
        break;
      case 'hit':
        this.sweep(430 * p, 190 * p, t, 0.055, 'triangle', 0.075, bus);
        break;
      case 'crit':
        this.tone(midiHz(96), t, 0.1, 'square', 0.02, bus);
        this.tone(midiHz(103), t + 0.03, 0.12, 'sine', 0.05, bus);
        break;
      case 'pop':
        this.sweep(300 * p, 950 * p, t, 0.065, 'sine', 0.13, bus);
        this.hiss(t + 0.02, 0.04, 0.05, 'highpass', 2500, 5000, bus);
        break;
      case 'elitePop':
        this.sweep(200, 1100, t, 0.16, 'sine', 0.22, bus);
        this.arp([76, 83, 88, 95], t + 0.06, 0.05, 'triangle', 0.09, 0.3);
        this.hiss(t, 0.2, 0.12, 'bandpass', 900, 4000, bus);
        break;
      case 'bossPop':
        this.sweep(120, 34, t, 0.7, 'sine', 0.5, bus);
        this.hiss(t, 0.6, 0.22, 'lowpass', 3000, 200, bus);
        this.arp([60, 64, 67, 72, 76, 79, 84, 88, 91], t + 0.12, 0.06, 'triangle', 0.1, 0.5);
        break;
      case 'tonk':
        this.sweep(520 * p, 380 * p, t, 0.07, 'triangle', 0.11, bus);
        this.tone(1180 * p, t, 0.05, 'sine', 0.04, bus, 0.002);
        break;
      case 'fluff':
        this.hiss(t, 0.16, 0.06, 'bandpass', 1500, 700, bus, 0.8);
        this.sweep(540, 760, t, 0.1, 'sine', 0.05, bus);
        break;
      case 'hatch':
        for (let i = 0; i < 3; i++) this.hiss(t + i * 0.05, 0.04, 0.1, 'bandpass', 2600, 1200, bus, 2);
        for (let i = 0; i < 3; i++) this.sweep(1500 + i * 160, 2300 + i * 160, t + 0.16 + i * 0.09, 0.07, 'sine', 0.06, bus);
        break;
      case 'beep':
        this.tone(midiHz(84), t, 0.07, 'square', 0.02, bus);
        this.tone(midiHz(91), t + 0.1, 0.08, 'square', 0.02, bus);
        break;
      case 'whizz':
        this.sweep(380, 1500, t, 0.5, 'triangle', 0.06, bus);
        this.hiss(t, 0.7, 0.06, 'highpass', 3000, 6500, bus);
        break;
      case 'squirt':
        this.sweep(300, 720, t, 0.11, 'sine', 0.08, bus);
        this.hiss(t + 0.02, 0.1, 0.04, 'bandpass', 1400, 800, bus, 1.5);
        break;
      case 'boom':
        this.sweep(190 * p, 55, t, 0.2, 'sine', 0.2, bus);
        this.hiss(t, 0.13, 0.085, 'lowpass', 1700, 300, bus);
        break;
      case 'bounce':
        this.sweep(170, 380, t, 0.12, 'triangle', 0.09, bus);
        break;
      case 'gem': {
        // a run of stars climbs a scale
        this.gemRun = now - this.gemAt < 0.6 ? Math.min(14, this.gemRun + 1) : 0;
        this.gemAt = now;
        const m = deg(SCALES.major, 79, this.gemRun);
        this.tone(midiHz(m), t, 0.1, 'sine', 0.065, bus, 0.003);
        this.tone(midiHz(m + 12), t, 0.06, 'sine', 0.02, bus, 0.003);
        break;
      }
      case 'coin':
        this.tone(midiHz(88), t, 0.07, 'square', 0.028, bus);
        this.tone(midiHz(95), t + 0.05, 0.18, 'square', 0.028, bus);
        break;
      case 'heart':
        this.arp([72, 76, 79, 84], t, 0.06, 'sine', 0.12, 0.4);
        break;
      case 'magnet':
        this.sweep(200, 1300, t, 0.5, 'sawtooth', 0.04, bus);
        this.sweep(300, 1500, t, 0.5, 'sine', 0.12, bus);
        break;
      case 'snow':
        this.arp([96, 91, 95, 88, 100], t, 0.06, 'sine', 0.07, 0.5);
        this.hiss(t, 0.7, 0.08, 'highpass', 8000, 3500, bus);
        break;
      case 'bomb':
        this.sweep(140, 32, t, 0.6, 'sine', 0.45, bus);
        this.hiss(t, 0.5, 0.22, 'lowpass', 2600, 160, bus);
        this.arp([72, 79, 84, 91], t + 0.08, 0.04, 'triangle', 0.08, 0.4);
        break;
      case 'chest':
        this.arp([67, 71, 74, 79], t, 0.06, 'square', 0.035, 0.22);
        break;
      case 'hurt':
        this.sweep(520, 170, t, 0.2, 'triangle', 0.22, bus);
        this.tone(196, t, 0.12, 'square', 0.05, bus, 0.004, 900);
        break;
      case 'block':
        this.sweep(900, 300, t, 0.16, 'sine', 0.16, bus);
        this.hiss(t, 0.14, 0.1, 'highpass', 3500, 1500, bus);
        break;
      case 'shieldUp':
        this.sweep(380, 980, t, 0.24, 'sine', 0.1, bus);
        this.tone(midiHz(91), t + 0.18, 0.2, 'sine', 0.05, bus);
        break;
      case 'levelup':
        this.arp([67, 71, 74, 79, 83, 86, 91], t, 0.05, 'square', 0.035, 0.26);
        this.arp([67, 71, 74, 79, 83, 86, 91], t, 0.05, 'triangle', 0.1, 0.4);
        this.tone(midiHz(43), t, 0.7, 'sine', 0.18, bus, 0.02);
        break;
      case 'upgrade':
        this.arp([79, 86], t, 0.06, 'triangle', 0.1, 0.25);
        break;
      case 'evoReady':
        this.arp([81, 85, 88, 93, 97, 100], t, 0.05, 'sine', 0.09, 0.5);
        this.hiss(t, 0.5, 0.05, 'highpass', 5000, 9000, bus);
        break;
      case 'evoCharge':
        this.duck(now + 3.4);
        this.sweep(70, 560, t, 1.5, 'sawtooth', 0.045, bus);
        this.sweep(140, 1120, t, 1.5, 'sine', 0.12, bus);
        this.hiss(t, 1.5, 0.11, 'bandpass', 300, 6000, bus, 1.5);
        for (let i = 0; i < 14; i++) this.tone(midiHz(64 + i * 2), t + (1 - Math.pow(1 - i / 14, 1.7)) * 1.4, 0.12, 'triangle', 0.05, bus);
        break;
      case 'evolve':
        this.sweep(130, 30, t, 0.9, 'sine', 0.5, bus);
        this.hiss(t, 0.8, 0.22, 'lowpass', 5000, 200, bus);
        for (const m of [60, 67, 72, 76, 79, 84]) {
          this.tone(midiHz(m), t, 1.5, 'triangle', 0.06, bus, 0.01);
          this.tone(midiHz(m), t, 1.1, 'sawtooth', 0.014, bus, 0.02, 2600);
        }
        this.arp([84, 88, 91, 96, 100, 103, 108], t + 0.16, 0.07, 'sine', 0.08, 0.7);
        break;
      case 'chestShake':
        for (let i = 0; i < 6; i++) this.hiss(t + i * 0.09, 0.05, 0.1 + i * 0.015, 'bandpass', 900 + (i % 2) * 500, 700, bus, 3);
        break;
      case 'chestOpen':
        this.arp([60, 64, 67, 72, 76, 79, 84], t, 0.045, 'triangle', 0.1, 0.5);
        this.hiss(t, 0.5, 0.08, 'highpass', 4000, 9000, bus);
        this.sweep(200, 700, t, 0.2, 'sine', 0.15, bus);
        break;
      case 'bossWarn':
        for (let i = 0; i < 3; i++) {
          this.tone(midiHz(57), t + i * 0.36, 0.26, 'sawtooth', 0.06, bus, 0.02, 1300);
          this.tone(midiHz(63), t + i * 0.36, 0.26, 'triangle', 0.1, bus, 0.02);
        }
        break;
      case 'bossIn':
        this.sweep(90, 36, t, 0.8, 'sine', 0.5, bus);
        this.hiss(t, 0.5, 0.2, 'lowpass', 900, 100, bus);
        this.arp([45, 52, 57], t + 0.1, 0.12, 'sawtooth', 0.05, 0.5);
        break;
      case 'bossMove':
        this.sweep(240, 420, t, 0.2, 'triangle', 0.12, bus);
        break;
      case 'thud':
        this.sweep(110, 36, t, 0.4, 'sine', 0.42, bus);
        this.hiss(t, 0.25, 0.15, 'lowpass', 900, 120, bus);
        break;
      case 'stampede':
        for (let i = 0; i < 8; i++) this.sweep(110, 60, t + i * 0.08, 0.07, 'triangle', 0.16, bus);
        this.tone(midiHz(76), t, 0.14, 'square', 0.04, bus);
        this.tone(midiHz(76), t + 0.2, 0.14, 'square', 0.04, bus);
        break;
      case 'eliteIn':
        this.arp([72, 76, 79, 76, 84], t, 0.07, 'square', 0.035, 0.18);
        break;
      case 'land':
        this.sweep(170, 60, t, 0.16, 'sine', 0.16, bus);
        break;
      case 'foeShot':
        this.sweep(820, 420, t, 0.12, 'sine', 0.05, bus);
        break;
      case 'feature':
        this.sweep(220, 900, t, 0.2, 'triangle', 0.14, bus);
        this.tone(midiHz(88), t + 0.14, 0.2, 'sine', 0.08, bus);
        break;
      case 'revive':
        this.arp([60, 64, 67, 72, 76, 79, 84], t, 0.07, 'triangle', 0.12, 0.5);
        this.sweep(80, 500, t, 0.5, 'sine', 0.2, bus);
        break;
      case 'victory':
        this.duck(now + 2.4);
        [[72, 76, 79], [72, 76, 79], [74, 77, 81], [76, 79, 84]].forEach((ch, i) => ch.forEach((m) => this.tone(midiHz(m), t + [0, 0.16, 0.32, 0.56][i], i === 3 ? 1.2 : 0.2, 'triangle', 0.1, bus, 0.01)));
        this.arp([84, 88, 91, 96, 100, 103], t + 0.62, 0.08, 'square', 0.03, 0.4);
        this.tone(midiHz(48), t + 0.56, 1.2, 'sine', 0.24, bus, 0.02);
        break;
      case 'defeat':
        this.duck(now + 2);
        this.arp([72, 71, 69, 67], t, 0.2, 'triangle', 0.11, 0.35);
        this.tone(midiHz(60), t + 0.85, 0.9, 'triangle', 0.1, bus, 0.02);
        this.tone(midiHz(64), t + 0.85, 0.9, 'sine', 0.08, bus, 0.02);
        break;
      case 'chirp':
        this.sweep(900 * p, 1500 * p, t, 0.07, 'sine', 0.1, bus);
        this.sweep(1100 * p, 1900 * p, t + 0.09, 0.08, 'sine', 0.1, bus);
        break;
    }
  }

  /** Let a big moment ring out on its own. */
  private duck(until: number) {
    this.duckUntil = Math.max(this.duckUntil, until);
  }
}

function deg(scale: readonly number[], root: number, d: number): number {
  const n = scale.length;
  return root + Math.floor(d / n) * 12 + scale[((d % n) + n) % n];
}
