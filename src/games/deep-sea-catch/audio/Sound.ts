import { ZONES, type ZoneDef } from '../data/zones';

/**
 * Deep Sea Catch sound: everything is synthesized with Web Audio (no files, works offline).
 *
 * - Ocean ambience: filtered noise that gets deeper and darker with the zone.
 * - Music: a gentle generated tune whose key, scale and tempo follow the zone.
 * - Effects: splash, bubbles, reel, hook, catches, rare discoveries, coins, zone whooshes.
 *
 * Nothing plays unless both the hub setting and the in-game toggle are on, everything
 * stops while the game is paused, and the audio context is closed when the game closes.
 * Browsers only allow audio after a tap, so `unlock()` is called from pointer events.
 */

type Ctor = typeof AudioContext;

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  pentatonic: [0, 2, 4, 7, 9],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
};

/** A wandering melody: scale degrees per eighth note (null = rest). Loops every 4 bars. */
const MELODY: (number | null)[] = [
  4, null, 2, 4, 5, null, 4, null, 2, null, 0, 2, 1, null, null, null, 2, null, 4, 5, 7, null, 5, 4, 5, null, 4, 2, 4, null, null, null,
];
const BASS_DEG = [0, 5, 3, 4];

export type Sfx =
  | 'tap'
  | 'drop'
  | 'splash'
  | 'bubble'
  | 'bump'
  | 'shield'
  | 'rustle'
  | 'notice'
  | 'hook'
  | 'reelTick'
  | 'catch'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'discover'
  | 'coins'
  | 'buy'
  | 'nope'
  | 'zone'
  | 'sonar'
  | 'bottom'
  | 'record'
  | 'treasure'
  | 'pearl'
  | 'mapPiece'
  | 'ice'
  | 'trick';

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private ambSrc: AudioBufferSourceNode | null = null;
  private noise: AudioBuffer | null = null;
  private echo: DelayNode | null = null;
  private paused = false;
  private soundOn = false;
  private musicOn = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private step = 0;
  /** 0 (bright) to 6 (deepest): how muffled the sea sounds. */
  private zone = 0;
  private zoneDef: ZoneDef = ZONES[0];
  private musicLevel = 0.5;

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
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      this.master = ctx.createGain();
      this.master.gain.value = 0.75;
      this.master.connect(comp).connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.soundOn ? 1 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? this.musicLevel : 0;
      this.musicBus.connect(this.master);
      this.ambBus = ctx.createGain();
      this.ambBus.gain.value = this.soundOn ? 0.22 : 0;
      this.ambBus.connect(this.master);
      // a soft echo for the music (underwater feel)
      this.echo = ctx.createDelay(1);
      this.echo.delayTime.value = 0.36;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      this.echo.connect(lp).connect(fb).connect(this.echo);
      lp.connect(this.musicBus);
      const len = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        // brown-ish noise: soft and rumbly like the sea
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.5;
      }
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
      this.startAmbience();
    }
    if (this.ctx.state === 'suspended' && !this.paused) void this.ctx.resume().catch(() => {});
    this.ensureMusic();
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.soundOn = sound;
    this.musicOn = music;
    const ctx = this.ctx;
    if (ctx && this.sfxBus && this.musicBus && this.ambBus) {
      const now = ctx.currentTime;
      this.sfxBus.gain.setTargetAtTime(sound ? 1 : 0, now, 0.05);
      this.ambBus.gain.setTargetAtTime(sound ? 0.22 : 0, now, 0.2);
      this.musicBus.gain.setTargetAtTime(music ? this.musicLevel : 0, now, 0.2);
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

  /** Follow the zone the hook is in: deeper = lower, slower, darker. */
  setZone(zone: ZoneDef, depth: number): void {
    if (zone === this.zoneDef) return;
    this.zoneDef = zone;
    this.zone = Math.max(0, ZONES.filter((z) => z.top <= depth).length - 1);
    const ctx = this.ctx;
    if (ctx && this.ambFilter) this.ambFilter.frequency.setTargetAtTime(Math.max(120, 700 - this.zone * 85), ctx.currentTime, 1.5);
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
    f.frequency.value = 700;
    f.Q.value = 0.7;
    // slow swell, like waves
    const swell = ctx.createGain();
    swell.gain.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.3;
    lfo.connect(lfoGain).connect(swell.gain);
    lfo.start();
    src.connect(f).connect(swell).connect(this.ambBus);
    src.start();
    this.ambSrc = src;
    this.ambFilter = f;
  }

  // ---- Music -------------------------------------------------------------------------------

  private ensureMusic() {
    if (!this.ctx || this.paused || !this.musicOn || this.timer) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 90);
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || this.paused || ctx.state !== 'running') return;
    if (!this.musicOn) {
      this.stopTimer();
      return;
    }
    const z = this.zoneDef.music;
    const eighth = 60 / z.tempo / 2;
    if (this.nextNoteTime < ctx.currentTime - 0.5) this.nextNoteTime = ctx.currentTime + 0.05;
    while (this.nextNoteTime < ctx.currentTime + 0.3) {
      this.playStep(this.step, this.nextNoteTime, z.root, SCALES[z.scale], eighth);
      this.nextNoteTime += eighth;
      this.step = (this.step + 1) % MELODY.length;
    }
  }

  private note(scale: number[], root: number, degree: number): number {
    const oct = Math.floor(degree / scale.length);
    const d = ((degree % scale.length) + scale.length) % scale.length;
    return root + oct * 12 + scale[d];
  }

  private playStep(step: number, time: number, root: number, scale: number[], eighth: number) {
    const bus = this.musicBus!;
    const deep = this.zone;
    const bar = Math.floor(step / 8) % 4;
    // bass/pad on each bar
    if (step % 8 === 0) {
      const m = this.note(scale, root - 24, BASS_DEG[bar]);
      this.tone(midiHz(m), time, eighth * 7.5, 'sine', 0.16, bus, 0.3);
      this.tone(midiHz(this.note(scale, root - 12, BASS_DEG[bar] + 2)), time, eighth * 7.5, 'triangle', 0.035, bus, 0.8);
      this.tone(midiHz(this.note(scale, root - 12, BASS_DEG[bar] + 4)), time, eighth * 7.5, 'triangle', 0.03, bus, 0.8);
    }
    const deg = MELODY[step];
    if (deg !== null && deg !== undefined) {
      const m = this.note(scale, root, deg);
      // Shallow water: bright marimba-ish plucks. Deep water: soft glassy bells.
      const type: OscillatorType = deep < 3 ? 'triangle' : 'sine';
      const out = this.tone(midiHz(m), time, deep < 3 ? 0.35 : 0.9, type, deep < 3 ? 0.09 : 0.07, bus, 0.004);
      if (out && this.echo) out.connect(this.echo);
      if (deep >= 3) this.tone(midiHz(m + 12), time, 0.6, 'sine', 0.02, bus, 0.004);
    }
    // little bubble percussion in the shallows
    if (deep < 2 && step % 4 === 2) this.blip(time, 900 + (step % 8) * 60, 0.025, bus);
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

  private blip(time: number, freq: number, vol: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, time);
    o.frequency.exponentialRampToValueAtTime(freq * 2.2, time + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + 0.12);
  }

  private noiseBurst(time: number, dur: number, vol: number, filter: BiquadFilterType, from: number, to: number) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(from, time);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), time + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f).connect(g).connect(this.sfxBus!);
    src.start(time, Math.random() * 1.5);
    src.stop(time + dur + 0.05);
  }

  private arp(notes: number[], time: number, gap: number, type: OscillatorType, vol: number, len = 0.35) {
    notes.forEach((m, i) => this.tone(midiHz(m), time + i * gap, len, type, vol, this.sfxBus!));
  }

  // ---- Effects -------------------------------------------------------------------------------

  play(name: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.soundOn || this.paused || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + 0.005;
    const bus = this.sfxBus;
    switch (name) {
      case 'tap':
        this.blip(t, 660, 0.12, bus);
        break;
      case 'drop':
        this.tone(520, t, 0.15, 'triangle', 0.15, bus);
        this.tone(390, t + 0.07, 0.2, 'triangle', 0.12, bus);
        break;
      case 'splash':
        this.noiseBurst(t, 0.6, 0.5, 'bandpass', 2400, 300);
        this.noiseBurst(t, 0.25, 0.3, 'highpass', 3000, 1500);
        for (let i = 0; i < 4; i++) this.blip(t + 0.1 + i * 0.06, 500 + Math.random() * 600, 0.06, bus);
        break;
      case 'bubble':
        this.blip(t, 400 + Math.random() * 500, 0.08, bus);
        break;
      case 'bump':
        this.tone(110, t, 0.25, 'sine', 0.35, bus);
        this.noiseBurst(t, 0.15, 0.2, 'lowpass', 600, 200);
        this.tone(300, t + 0.04, 0.15, 'triangle', 0.08, bus);
        break;
      case 'shield':
        this.blip(t, 700, 0.18, bus);
        this.blip(t + 0.05, 1100, 0.12, bus);
        this.noiseBurst(t, 0.2, 0.15, 'highpass', 2000, 4000);
        break;
      case 'rustle':
        this.noiseBurst(t, 0.35, 0.12, 'bandpass', 1500, 900);
        break;
      case 'notice':
        this.tone(midiHz(84), t, 0.18, 'sine', 0.1, bus);
        this.tone(midiHz(91), t + 0.07, 0.25, 'sine', 0.08, bus);
        break;
      case 'hook':
        this.noiseBurst(t, 0.15, 0.25, 'highpass', 3000, 6000);
        this.tone(220, t, 0.12, 'square', 0.06, bus);
        this.arp([76, 83], t + 0.04, 0.07, 'triangle', 0.18, 0.25);
        break;
      case 'reelTick':
        this.noiseBurst(t, 0.03, 0.08, 'highpass', 4000, 5000);
        break;
      case 'catch':
        this.noiseBurst(t, 0.4, 0.3, 'bandpass', 2000, 500);
        this.arp([72, 76, 79, 84], t + 0.1, 0.08, 'triangle', 0.16);
        break;
      case 'rare':
        this.arp([72, 76, 79, 84, 88], t, 0.07, 'triangle', 0.16);
        this.arp([96, 100], t + 0.4, 0.1, 'sine', 0.08, 0.6);
        break;
      case 'epic':
        this.arp([67, 71, 74, 79, 83, 86, 91], t, 0.065, 'triangle', 0.16);
        this.tone(midiHz(55), t, 1.2, 'sine', 0.2, bus, 0.05);
        this.arp([98, 103, 98, 103], t + 0.5, 0.08, 'sine', 0.06, 0.4);
        break;
      case 'legendary':
        [0, 0.35, 0.7].forEach((d, i) => {
          const chord = [[60, 64, 67], [65, 69, 72], [67, 71, 74, 79]][i];
          chord.forEach((m) => this.tone(midiHz(m), t + d, 0.9, 'triangle', 0.08, bus, 0.02));
        });
        this.arp([84, 88, 91, 96, 100, 103], t + 0.9, 0.06, 'sine', 0.09, 0.8);
        this.tone(midiHz(36), t, 1.6, 'sine', 0.25, bus, 0.05);
        break;
      case 'discover':
        this.arp([79, 84, 88, 91, 96], t, 0.09, 'sine', 0.12, 0.7);
        this.noiseBurst(t, 0.8, 0.06, 'highpass', 6000, 9000);
        break;
      case 'coins':
        for (let i = 0; i < 5; i++) {
          this.tone(midiHz(88 + (i % 2) * 5), t + i * 0.07, 0.15, 'square', 0.035, bus);
          this.tone(midiHz(100), t + i * 0.07 + 0.03, 0.1, 'sine', 0.04, bus);
        }
        break;
      case 'buy':
        this.arp([76, 81, 88], t, 0.08, 'square', 0.05, 0.2);
        this.arp([76, 81, 88], t, 0.08, 'triangle', 0.12, 0.3);
        break;
      case 'nope':
        this.tone(330, t, 0.15, 'triangle', 0.12, bus);
        this.tone(262, t + 0.12, 0.2, 'triangle', 0.12, bus);
        break;
      case 'zone':
        this.noiseBurst(t, 1.2, 0.18, 'bandpass', 300, 2000);
        this.tone(midiHz(48), t, 1.4, 'sine', 0.18, bus, 0.3);
        this.arp([72, 79, 84], t + 0.3, 0.15, 'sine', 0.08, 0.9);
        break;
      case 'sonar':
        this.tone(1500, t, 0.6, 'sine', 0.15, bus, 0.005);
        this.tone(1500, t + 0.45, 0.4, 'sine', 0.06, bus, 0.005);
        break;
      case 'treasure':
        this.noiseBurst(t, 0.12, 0.2, 'bandpass', 500, 300);
        for (let i = 0; i < 6; i++) this.tone(midiHz(86 + ((i * 5) % 12)), t + 0.08 + i * 0.055, 0.16, 'square', 0.03, bus);
        break;
      case 'pearl':
        this.arp([88, 95, 100], t, 0.07, 'sine', 0.11, 0.6);
        break;
      case 'mapPiece':
        this.noiseBurst(t, 0.2, 0.1, 'highpass', 2500, 5000);
        this.arp([67, 72, 76, 79, 84], t + 0.08, 0.09, 'triangle', 0.15, 0.45);
        break;
      case 'ice':
        this.tone(1900, t, 0.25, 'sine', 0.09, bus);
        this.noiseBurst(t, 0.3, 0.1, 'highpass', 5000, 3000);
        break;
      case 'trick':
        this.blip(t, 500, 0.12, bus);
        this.blip(t + 0.09, 700, 0.12, bus);
        this.blip(t + 0.18, 950, 0.12, bus);
        break;
      case 'bottom':
        this.tone(200, t, 0.3, 'triangle', 0.15, bus);
        this.tone(150, t + 0.1, 0.4, 'triangle', 0.12, bus);
        break;
      case 'record':
        this.arp([72, 79, 84, 88, 91], t, 0.07, 'triangle', 0.14, 0.4);
        break;
    }
  }
}
