/**
 * Lost Dragon Island sound: everything is synthesized with Web Audio (no files, works offline).
 *
 * - Music: a gentle harp-and-flute tune whose key and feel change per island.
 * - Ambience: soft wind with birdsong (home), crackles (Emberfall) or chimes (Frostmoon).
 * - Effects: taps, collecting, building, magical restoration, egg taps and cracks, hatching
 *   fanfares, dragon chirps (pitched per species), eating, growing up, quests and more.
 *
 * Nothing plays unless both the hub setting and the in-game toggle are on, everything stops
 * while the game is paused, and the audio context is closed when the game closes.
 */

type Ctor = typeof AudioContext;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type Sfx =
  | 'tap'
  | 'open'
  | 'close'
  | 'coins'
  | 'wood'
  | 'stone'
  | 'crystal'
  | 'food'
  | 'build'
  | 'restore'
  | 'clear'
  | 'eggTap'
  | 'crack'
  | 'hatch'
  | 'legendary'
  | 'eat'
  | 'happy'
  | 'grow'
  | 'quest'
  | 'nope'
  | 'place'
  | 'remove'
  | 'unlock'
  | 'sail'
  | 'photo'
  | 'egg'
  | 'plant'
  | 'magic';

interface IslandMusic {
  root: number;
  scale: number[];
  tempo: number;
  bell: boolean;
}

const MUSIC: Record<string, IslandMusic> = {
  lost: { root: 67, scale: [0, 2, 4, 7, 9], tempo: 88, bell: false },
  emberfall: { root: 62, scale: [0, 2, 3, 5, 7, 9, 10], tempo: 96, bell: false },
  frostmoon: { root: 65, scale: [0, 2, 4, 6, 7, 9, 11], tempo: 76, bell: true },
  skyhaven: { root: 67, scale: [0, 2, 4, 7, 9, 12, 14], tempo: 82, bell: true },
};

/** Scale degrees per eighth note (null = rest). 4 bars, loops. */
const MELODY: (number | null)[] = [
  4, null, 5, null, 7, null, 5, 4, 2, null, null, null, 4, null, 2, 0, 1, null, 2, null, 4, null, 7, null, 5, null, 4, null, null, null, null, null,
  4, null, 5, 7, 9, null, 7, null, 5, null, 4, null, 2, null, 4, null, 5, null, 4, 2, 1, null, 2, null, 0, null, null, null, null, null, null, null,
];
const BASS = [0, 3, 4, 2, 0, 3, 1, 0];

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private reverb: DelayNode | null = null;
  private ambSrc: AudioBufferSourceNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private paused = false;
  private soundOn = false;
  private musicOn = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private step = 0;
  private island = 'lost';
  private musicLevel = 0.42;

  unlock(): void {
    if (!this.ctx) {
      const C: Ctor | undefined =
        typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext) : undefined;
      if (!C) return;
      try {
        this.ctx = new C({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      const ctx = this.ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(comp).connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.soundOn ? 1 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? this.musicLevel : 0;
      this.musicBus.connect(this.master);
      this.ambBus = ctx.createGain();
      this.ambBus.gain.value = this.soundOn ? 0.12 : 0;
      this.ambBus.connect(this.master);
      // soft echo for a dreamy, storybook feel
      this.reverb = ctx.createDelay(1);
      this.reverb.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      this.reverb.connect(lp).connect(fb).connect(this.reverb);
      lp.connect(this.musicBus);
      const len = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
      this.startAmbience();
    }
    this.wake();
    this.ensureMusic();
  }

  /** Runs the audio engine only while there is something to hear (also after a phone call, on iPhone). */
  private wake() {
    if (!this.ctx || this.paused || this.ctx.state === 'running' || this.ctx.state === 'closed' || (!this.soundOn && !this.musicOn)) return;
    void this.ctx.resume().catch(() => {});
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.soundOn = sound;
    this.musicOn = music;
    const ctx = this.ctx;
    if (ctx && this.sfxBus && this.musicBus && this.ambBus) {
      const now = ctx.currentTime;
      this.sfxBus.gain.setTargetAtTime(sound ? 1 : 0, now, 0.05);
      this.ambBus.gain.setTargetAtTime(sound ? 0.12 : 0, now, 0.3);
      this.musicBus.gain.setTargetAtTime(music ? this.musicLevel : 0, now, 0.3);
    }
    if (!sound && !music) {
      // everything is off: rest completely instead of quietly using battery
      this.stopTimer();
      void ctx?.suspend().catch(() => {});
      return;
    }
    this.wake();
    this.ensureMusic();
  }

  setIsland(id: string): void {
    this.island = MUSIC[id] ? id : 'lost';
    if (this.ambFilter && this.ctx) this.ambFilter.frequency.setTargetAtTime(id === 'frostmoon' ? 2400 : id === 'skyhaven' ? 1500 : id === 'emberfall' ? 500 : 900, this.ctx.currentTime, 1);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) {
      void this.ctx.suspend().catch(() => {});
      this.stopTimer();
    } else {
      this.wake();
      this.ensureMusic();
    }
  }

  dispose(): void {
    this.stopTimer();
    try {
      this.ambSrc?.stop();
    } catch {
      /* already stopped */
    }
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  private startAmbience() {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.ambBus) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const swell = ctx.createGain();
    swell.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.35;
    lfo.connect(lfoGain).connect(swell.gain);
    lfo.start();
    src.connect(f).connect(swell).connect(this.ambBus);
    src.start();
    this.ambSrc = src;
    this.ambFilter = f;
    // the island may have been chosen before the first tap woke the sound up
    this.setIsland(this.island);
  }

  private ensureMusic() {
    if (!this.ctx || this.paused || this.timer || (!this.musicOn && !this.soundOn)) return;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 100);
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || this.paused || ctx.state !== 'running') return;
    const m = MUSIC[this.island];
    const eighth = 60 / m.tempo / 2;
    if (this.nextNote < ctx.currentTime - 0.5) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.35) {
      if (this.musicOn) this.playStep(this.step, this.nextNote, m, eighth);
      // occasional birdsong / crackle / chime as ambience
      if (this.soundOn && this.step % 16 === 5 && Math.random() < 0.35) this.ambientCall(this.nextNote);
      this.nextNote += eighth;
      this.step = (this.step + 1) % MELODY.length;
    }
  }

  private note(m: IslandMusic, degree: number, octave = 0) {
    const n = m.scale.length;
    const o = Math.floor(degree / n);
    const d = ((degree % n) + n) % n;
    return m.root + (o + octave) * 12 + m.scale[d];
  }

  private playStep(step: number, time: number, m: IslandMusic, eighth: number) {
    const bus = this.musicBus!;
    const bar = Math.floor(step / 8) % BASS.length;
    if (step % 8 === 0) {
      const b = BASS[bar];
      this.tone(midiHz(this.note(m, b, -2)), time, eighth * 7.5, 'sine', 0.13, bus, 0.05);
      // soft harp arpeggio
      [0, 2, 4].forEach((d, i) => this.pluck(midiHz(this.note(m, b + d, -1)), time + i * eighth * 0.5, 0.05));
    }
    const deg = MELODY[step];
    if (deg !== null && deg !== undefined) {
      const f = midiHz(this.note(m, deg));
      if (m.bell) {
        const g = this.tone(f * 2, time, 1.1, 'sine', 0.05, bus, 0.003);
        if (g && this.reverb) g.connect(this.reverb);
      }
      // flute-ish: sine with a breathy attack
      const g = this.tone(f, time, eighth * 1.8, 'triangle', 0.07, bus, 0.03);
      if (g && this.reverb) g.connect(this.reverb);
    }
  }

  private ambientCall(time: number) {
    const bus = this.ambBus!;
    if (this.island === 'lost') {
      // a little bird: two quick chirps
      for (let i = 0; i < 2; i++) {
        const o = this.ctx!.createOscillator();
        o.type = 'sine';
        const t = time + i * 0.12;
        o.frequency.setValueAtTime(2600, t);
        o.frequency.exponentialRampToValueAtTime(3600, t + 0.06);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.5, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + 0.1);
      }
    } else if (this.island === 'emberfall') {
      for (let i = 0; i < 4; i++) this.noiseBurst(time + i * 0.05 + Math.random() * 0.1, 0.03, 0.4, 'highpass', 3000, 5000, bus);
    } else {
      this.tone(midiHz(96 + Math.floor(Math.random() * 5) * 2), time, 1.2, 'sine', 0.25, bus, 0.003);
    }
  }

  private pluck(freq: number, time: number, vol: number) {
    const g = this.tone(freq, time, 0.9, 'triangle', vol, this.musicBus!, 0.003);
    if (g && this.reverb) g.connect(this.reverb);
  }

  private tone(freq: number, time: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, attack = 0.01): GainNode | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + dur + 0.05);
    return g;
  }

  private sweep(from: number, to: number, time: number, dur: number, type: OscillatorType, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, time);
    o.frequency.exponentialRampToValueAtTime(to, time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.05);
    o.connect(g).connect(this.sfxBus!);
    o.start(time);
    o.stop(time + dur + 0.1);
  }

  private noiseBurst(time: number, dur: number, vol: number, filter: BiquadFilterType, from: number, to: number, dest?: AudioNode) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(from, time);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f).connect(g).connect(dest ?? this.sfxBus!);
    src.start(time, Math.random() * 1.5);
    src.stop(time + dur + 0.05);
  }

  private arp(notes: number[], time: number, gap: number, type: OscillatorType, vol: number, len = 0.35) {
    notes.forEach((m, i) => this.tone(midiHz(m), time + i * gap, len, type, vol, this.sfxBus!));
  }

  /** A dragon's little chirp; pitch depends on size and stage (babies squeak higher). */
  chirp(pitch = 1, happy = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.soundOn || this.paused || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005;
    const base = 520 * pitch;
    this.sweep(base, base * (happy ? 1.9 : 1.4), t, 0.12, 'triangle', 0.16);
    this.sweep(base * 1.3, base * (happy ? 2.4 : 1.1), t + 0.12, 0.14, 'sine', 0.12);
    if (happy) this.sweep(base * 1.6, base * 2.6, t + 0.28, 0.12, 'sine', 0.1);
  }

  /** One of three soft bell notes (singing to an egg, or to a dragon that wished for a song). */
  sing(i: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.soundOn || this.paused || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + 0.005;
    const hz = midiHz([72, 76, 79][i] ?? 72);
    this.tone(hz, t, 1.1, 'sine', 0.22, this.sfxBus, 0.03);
    this.tone(hz * 2, t, 0.7, 'triangle', 0.06, this.sfxBus, 0.02);
  }

  play(name: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.soundOn || this.paused || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + 0.005;
    const bus = this.sfxBus;
    switch (name) {
      case 'tap':
        this.tone(880, t, 0.08, 'triangle', 0.1, bus);
        break;
      case 'open':
        this.sweep(500, 900, t, 0.12, 'triangle', 0.12);
        break;
      case 'close':
        this.sweep(800, 450, t, 0.12, 'triangle', 0.1);
        break;
      case 'coins':
        for (let i = 0; i < 5; i++) {
          this.tone(midiHz(88 + (i % 2) * 4), t + i * 0.06, 0.14, 'square', 0.03, bus);
          this.tone(midiHz(100), t + i * 0.06 + 0.02, 0.1, 'sine', 0.05, bus);
        }
        break;
      case 'wood':
        for (let i = 0; i < 3; i++) this.tone(220 + i * 40, t + i * 0.07, 0.1, 'square', 0.05, bus);
        this.noiseBurst(t, 0.12, 0.2, 'bandpass', 800, 400);
        break;
      case 'stone':
        this.noiseBurst(t, 0.18, 0.35, 'lowpass', 900, 200);
        this.tone(140, t, 0.15, 'sine', 0.2, bus);
        break;
      case 'crystal':
        this.arp([96, 100, 103], t, 0.05, 'sine', 0.08, 0.5);
        break;
      case 'food':
        this.sweep(400, 800, t, 0.1, 'sine', 0.15);
        this.tone(1200, t + 0.1, 0.1, 'sine', 0.06, bus);
        break;
      case 'plant':
        this.noiseBurst(t, 0.15, 0.25, 'lowpass', 600, 200);
        this.sweep(300, 600, t + 0.08, 0.15, 'sine', 0.12);
        break;
      case 'build':
        for (let i = 0; i < 3; i++) {
          this.tone(330, t + i * 0.18, 0.08, 'square', 0.06, bus);
          this.noiseBurst(t + i * 0.18, 0.06, 0.25, 'highpass', 2000, 3000);
        }
        break;
      case 'restore':
        this.noiseBurst(t, 0.9, 0.12, 'bandpass', 400, 3000);
        this.arp([72, 76, 79, 84, 88, 91], t + 0.1, 0.08, 'triangle', 0.12, 0.5);
        this.arp([96, 100], t + 0.6, 0.1, 'sine', 0.06, 0.8);
        break;
      case 'clear':
        this.noiseBurst(t, 0.6, 0.3, 'bandpass', 2500, 300);
        this.arp([67, 72, 76, 79], t + 0.3, 0.08, 'triangle', 0.1);
        break;
      case 'eggTap':
        this.tone(midiHz(76 + Math.floor(Math.random() * 3) * 2), t, 0.15, 'sine', 0.18, bus, 0.002);
        this.noiseBurst(t, 0.04, 0.2, 'highpass', 3000, 4000);
        break;
      case 'crack':
        this.noiseBurst(t, 0.08, 0.5, 'highpass', 2500, 5000);
        this.noiseBurst(t + 0.06, 0.06, 0.3, 'highpass', 3000, 6000);
        break;
      case 'hatch':
        this.noiseBurst(t, 0.3, 0.4, 'highpass', 2000, 6000);
        this.arp([72, 76, 79, 84, 88], t + 0.15, 0.09, 'triangle', 0.14, 0.6);
        [0, 4, 7].forEach((d) => this.tone(midiHz(60 + d), t + 0.6, 1.2, 'triangle', 0.07, bus, 0.02));
        break;
      case 'legendary':
        [0, 0.35, 0.7].forEach((d, i) => [[60, 64, 67], [65, 69, 72], [67, 71, 74, 79]][i].forEach((m) => this.tone(midiHz(m), t + d, 1, 'triangle', 0.07, bus, 0.02)));
        this.arp([84, 88, 91, 96, 100, 103], t + 0.9, 0.06, 'sine', 0.08, 0.8);
        this.tone(midiHz(36), t, 1.6, 'sine', 0.22, bus, 0.05);
        break;
      case 'eat':
        for (let i = 0; i < 3; i++) this.noiseBurst(t + i * 0.12, 0.06, 0.3, 'bandpass', 1200, 600);
        break;
      case 'happy':
        this.arp([79, 84, 88], t, 0.07, 'sine', 0.1);
        break;
      case 'grow':
        this.arp([67, 71, 74, 79, 83, 86, 91], t, 0.07, 'triangle', 0.13, 0.5);
        this.tone(midiHz(55), t, 1.1, 'sine', 0.18, bus, 0.05);
        break;
      case 'quest':
        this.arp([72, 76, 79, 84], t, 0.1, 'square', 0.05, 0.3);
        this.arp([72, 76, 79, 84], t, 0.1, 'triangle', 0.12, 0.4);
        this.tone(midiHz(88), t + 0.45, 0.6, 'sine', 0.08, bus);
        break;
      case 'nope':
        this.tone(330, t, 0.14, 'triangle', 0.12, bus);
        this.tone(262, t + 0.12, 0.2, 'triangle', 0.12, bus);
        break;
      case 'place':
        this.sweep(300, 700, t, 0.1, 'sine', 0.16);
        this.noiseBurst(t, 0.08, 0.15, 'lowpass', 800, 300);
        break;
      case 'remove':
        this.sweep(700, 300, t, 0.14, 'sine', 0.14);
        break;
      case 'unlock':
        this.noiseBurst(t, 1.4, 0.15, 'bandpass', 300, 2400);
        this.tone(midiHz(48), t, 1.5, 'sine', 0.16, bus, 0.3);
        this.arp([72, 79, 84, 91], t + 0.4, 0.15, 'sine', 0.08, 0.9);
        break;
      case 'sail':
        this.noiseBurst(t, 1.2, 0.25, 'lowpass', 600, 200);
        this.tone(midiHz(50), t + 0.3, 0.8, 'sawtooth', 0.04, bus, 0.1);
        this.tone(midiHz(57), t + 0.3, 0.8, 'triangle', 0.08, bus, 0.1);
        break;
      case 'photo':
        this.noiseBurst(t, 0.05, 0.4, 'highpass', 4000, 6000);
        this.noiseBurst(t + 0.08, 0.06, 0.3, 'highpass', 3000, 5000);
        break;
      case 'egg':
        this.arp([79, 84, 88, 91, 96], t, 0.08, 'sine', 0.11, 0.6);
        break;
      case 'magic':
        this.arp([84, 91, 96], t, 0.06, 'sine', 0.08, 0.5);
        this.noiseBurst(t, 0.4, 0.06, 'highpass', 6000, 9000);
        break;
    }
  }
}
