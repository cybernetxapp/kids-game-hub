/**
 * Bug Brawl sound: everything is synthesized with Web Audio (no files, works offline).
 *
 * - Music: a bouncy generated battle tune whose key and tempo follow the arena, and a calmer
 *   tune for the menus.
 * - Effects: swishes, thwacks, shell clangs, buzzing, pops of spray, boings, fanfares.
 *   Impacts are cartoony "bonk"s, never anything harsh.
 *
 * Nothing plays unless both the hub setting and the in-game toggle are on, everything stops
 * while the game is paused, and the audio context closes when the game closes. Browsers only
 * allow audio after a tap, so `unlock()` is called from pointer and key events.
 */

type Ctor = typeof AudioContext;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9],
};

/** Battle riff: scale degrees per 16th (null = rest). Loops every 2 bars. */
const RIFF: (number | null)[] = [0, null, 2, 4, null, 4, 5, null, 4, null, 2, null, 0, 2, null, null, 3, null, 4, 5, null, 7, 5, null, 4, null, 2, 4, null, 2, 1, null];
const BASS = [0, 0, 3, 4];
const MENU: (number | null)[] = [4, null, null, 2, null, 4, 5, null, 7, null, null, 5, 4, null, 2, null, 0, null, null, 2, null, 4, 2, null, 1, null, null, null, 2, null, null, null];

export type Sfx =
  | 'tap'
  | 'swish'
  | 'hit'
  | 'heavy'
  | 'crit'
  | 'block'
  | 'shield'
  | 'shieldBreak'
  | 'heal'
  | 'charge'
  | 'land'
  | 'slam'
  | 'shot'
  | 'spray'
  | 'dodge'
  | 'counter'
  | 'summon'
  | 'trap'
  | 'stun'
  | 'ko'
  | 'victory'
  | 'defeat'
  | 'levelup'
  | 'unlock'
  | 'coins'
  | 'buy'
  | 'nope'
  | 'warn'
  | 'phase'
  | 'bounce'
  | 'pollen'
  | 'fight'
  | 'buzz'
  | 'finisher';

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
  private mode: 'menu' | 'battle' = 'menu';
  private key = { root: 67, scale: 'major', tempo: 128 };
  private intensity = 0;
  private last = new Map<Sfx, number>();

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
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(comp).connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.soundOn ? 1 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.42 : 0;
      this.musicBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
    }
    this.sync();
  }

  /** The audio engine only runs when there is something to hear (it uses battery even when silent). */
  private sync() {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.paused || (!this.soundOn && !this.musicOn)) {
      this.stopTimer();
      void ctx.suspend().catch(() => {});
      return;
    }
    // asked every time: it may be suspended, about to be, or 'interrupted' by a call on an iPhone
    void ctx.resume().catch(() => {});
    this.ensureMusic();
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.soundOn = sound;
    this.musicOn = music;
    const ctx = this.ctx;
    if (ctx && this.sfxBus && this.musicBus) {
      this.sfxBus.gain.setTargetAtTime(sound ? 1 : 0, ctx.currentTime, 0.05);
      this.musicBus.gain.setTargetAtTime(music ? 0.42 : 0, ctx.currentTime, 0.2);
    }
    this.sync();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.sync();
  }

  /** Switch tunes: calm menu music, or battle music in an arena's key. */
  setMusic(mode: 'menu' | 'battle', key?: { root: number; scale: string; tempo: number }) {
    this.mode = mode;
    if (key) this.key = key;
    this.step = 0;
  }

  /** 0..1: champions and low health make the music a little more exciting. */
  setIntensity(v: number) {
    this.intensity = v;
  }

  dispose(): void {
    this.stopTimer();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  private ensureMusic() {
    if (!this.ctx || this.paused || !this.musicOn || this.timer) return;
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
    if (!this.musicOn) {
      this.stopTimer();
      return;
    }
    const tempo = this.mode === 'menu' ? 104 : this.key.tempo + this.intensity * 10;
    const six = 60 / tempo / 4;
    if (this.nextNote < ctx.currentTime - 0.5) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.25) {
      this.playStep(this.step, this.nextNote, six);
      this.nextNote += six;
      this.step = (this.step + 1) % 64;
    }
  }

  private note(scale: number[], root: number, deg: number) {
    const o = Math.floor(deg / scale.length);
    const d = ((deg % scale.length) + scale.length) % scale.length;
    return root + o * 12 + scale[d];
  }

  private playStep(step: number, time: number, six: number) {
    const bus = this.musicBus!;
    const menu = this.mode === 'menu';
    const root = menu ? 67 : this.key.root;
    const scale = SCALES[menu ? 'major' : this.key.scale] ?? SCALES.major;
    const bar = Math.floor(step / 16) % 4;
    if (menu) {
      if (step % 16 === 0) {
        this.tone(midiHz(this.note(scale, root - 24, BASS[bar])), time, six * 15, 'sine', 0.14, bus, 0.05);
        this.tone(midiHz(this.note(scale, root - 12, BASS[bar] + 2)), time, six * 14, 'triangle', 0.03, bus, 0.2);
      }
      const deg = MENU[step % 32];
      if (deg !== null && step % 2 === 0) this.tone(midiHz(this.note(scale, root, deg)), time, 0.4, 'triangle', 0.07, bus, 0.005);
      return;
    }
    // drums: kick on beats, a woody clack on the off-beats, shaker 16ths
    if (step % 4 === 0) this.kick(time, step % 16 === 0 ? 0.32 : 0.22);
    if (step % 8 === 4) this.clack(time, 0.16);
    if (step % 2 === 1) this.hat(time, 0.025 + this.intensity * 0.02);
    // bass line
    if (step % 4 === 0 || step % 8 === 6) {
      const m = this.note(scale, root - 24, BASS[bar] + (step % 8 === 6 ? 4 : 0));
      this.tone(midiHz(m), time, six * 2.5, 'square', 0.06, bus, 0.005, 900);
    }
    // riff
    const deg = RIFF[step % 32];
    if (deg !== null && deg !== undefined) {
      const lift = bar === 3 ? 2 : 0;
      this.tone(midiHz(this.note(scale, root, deg + lift)), time, six * 1.6, 'triangle', 0.075, bus, 0.004);
      if (this.intensity > 0.4 && step % 4 === 0) this.tone(midiHz(this.note(scale, root + 12, deg + lift)), time, six, 'square', 0.018, bus, 0.004, 2500);
    }
  }

  private tone(freq: number, time: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, attack = 0.01, lowpass?: number): GainNode | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    if (lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      o.connect(f).connect(g).connect(dest);
    } else o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + dur + 0.05);
    return g;
  }

  private sweep(from: number, to: number, time: number, dur: number, type: OscillatorType, vol: number, dest?: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g).connect(dest ?? this.sfxBus!);
    o.start(time);
    o.stop(time + dur + 0.05);
  }

  private noiseHit(time: number, dur: number, vol: number, type: BiquadFilterType, from: number, to: number, dest?: AudioNode, q = 1) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(from, time);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), time + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f).connect(g).connect(dest ?? this.sfxBus!);
    src.start(time, Math.random() * 0.5);
    src.stop(time + dur + 0.05);
  }

  private kick(time: number, vol: number) {
    this.sweep(150, 45, time, 0.18, 'sine', vol, this.musicBus!);
  }
  private clack(time: number, vol: number) {
    this.noiseHit(time, 0.08, vol, 'bandpass', 1800, 1200, this.musicBus!, 4);
  }
  private hat(time: number, vol: number) {
    this.noiseHit(time, 0.04, vol, 'highpass', 7000, 9000, this.musicBus!);
  }

  private arp(notes: number[], time: number, gap: number, type: OscillatorType, vol: number, len = 0.3) {
    notes.forEach((m, i) => this.tone(midiHz(m), time + i * gap, len, type, vol, this.sfxBus!));
  }

  play(name: Sfx, opts: { pitch?: number } = {}): void {
    const ctx = this.ctx;
    if (!ctx || !this.soundOn || this.paused || ctx.state !== 'running' || !this.sfxBus) return;
    // don't stack the same sound many times in one instant
    const now = ctx.currentTime;
    if ((this.last.get(name) ?? -1) > now - 0.035) return;
    this.last.set(name, now);
    const t = now + 0.005;
    const p = opts.pitch ?? 1;
    const bus = this.sfxBus;
    switch (name) {
      case 'tap':
        this.tone(760, t, 0.08, 'sine', 0.12, bus);
        break;
      case 'swish':
        this.noiseHit(t, 0.12, 0.12, 'bandpass', 900 * p, 3200 * p, bus, 2);
        break;
      case 'hit':
        this.sweep(380 * p, 140 * p, t, 0.1, 'triangle', 0.22);
        this.noiseHit(t, 0.07, 0.18, 'lowpass', 2200, 600);
        break;
      case 'heavy':
        this.sweep(220 * p, 60, t, 0.22, 'sine', 0.38);
        this.noiseHit(t, 0.16, 0.25, 'lowpass', 1500, 200);
        this.tone(660 * p, t + 0.02, 0.1, 'square', 0.04, bus);
        break;
      case 'crit':
        this.arp([84, 91], t, 0.05, 'square', 0.05, 0.12);
        this.sweep(500, 150, t, 0.15, 'triangle', 0.25);
        break;
      case 'block':
        this.tone(900 * p, t, 0.18, 'triangle', 0.1, bus);
        this.tone(1350 * p, t, 0.12, 'sine', 0.06, bus);
        this.noiseHit(t, 0.05, 0.1, 'highpass', 3000, 5000);
        break;
      case 'shield':
        this.arp([72, 79, 84], t, 0.06, 'sine', 0.1, 0.4);
        this.noiseHit(t, 0.3, 0.05, 'highpass', 4000, 8000);
        break;
      case 'shieldBreak':
        this.noiseHit(t, 0.25, 0.18, 'highpass', 5000, 2000);
        this.arp([84, 79, 72], t, 0.04, 'triangle', 0.08, 0.2);
        break;
      case 'heal':
        this.arp([72, 76, 79, 84, 88], t, 0.07, 'sine', 0.09, 0.5);
        break;
      case 'charge':
        this.sweep(90, 160, t, 0.4, 'sawtooth', 0.05);
        this.noiseHit(t, 0.4, 0.12, 'lowpass', 400, 900);
        break;
      case 'land':
        this.sweep(140, 40, t, 0.25, 'sine', 0.35);
        this.noiseHit(t, 0.2, 0.15, 'lowpass', 800, 150);
        break;
      case 'slam':
        this.sweep(110, 35, t, 0.45, 'sine', 0.45);
        this.noiseHit(t, 0.4, 0.25, 'lowpass', 900, 100);
        break;
      case 'shot':
        this.sweep(700 * p, 300 * p, t, 0.09, 'square', 0.05);
        this.noiseHit(t, 0.06, 0.1, 'bandpass', 2500, 1500);
        break;
      case 'spray':
        this.noiseHit(t, 0.25, 0.15, 'bandpass', 3000, 1200, bus, 1.5);
        this.tone(1200, t, 0.06, 'sine', 0.08, bus);
        break;
      case 'dodge':
        this.noiseHit(t, 0.16, 0.1, 'bandpass', 600, 2800, bus, 1.4);
        break;
      case 'counter':
        this.tone(1180, t, 0.3, 'triangle', 0.12, bus);
        this.tone(1770, t, 0.25, 'sine', 0.06, bus);
        this.sweep(300, 120, t + 0.05, 0.15, 'triangle', 0.2);
        break;
      case 'summon':
        for (let i = 0; i < 4; i++) this.tone(midiHz(84 + (i % 2) * 5), t + i * 0.05, 0.06, 'square', 0.03, bus);
        break;
      case 'trap':
        this.sweep(300, 900, t, 0.15, 'triangle', 0.12);
        this.noiseHit(t, 0.1, 0.08, 'highpass', 3000, 4000);
        break;
      case 'stun':
        for (let i = 0; i < 3; i++) this.tone(midiHz(96 - i * 3), t + i * 0.07, 0.12, 'sine', 0.06, bus);
        break;
      case 'ko':
        this.sweep(900, 200, t, 0.5, 'triangle', 0.12);
        this.arp([79, 76, 72], t + 0.25, 0.1, 'sine', 0.06, 0.25);
        break;
      case 'victory':
        [0, 0.16, 0.32].forEach((d, i) => [[72, 76, 79], [74, 77, 81], [76, 79, 84]][i].forEach((m) => this.tone(midiHz(m), t + d, 0.3, 'triangle', 0.07, bus, 0.01)));
        this.arp([84, 88, 91, 96], t + 0.5, 0.08, 'square', 0.04, 0.4);
        this.tone(midiHz(48), t + 0.5, 0.8, 'sine', 0.2, bus, 0.02);
        break;
      case 'defeat':
        this.arp([72, 71, 69, 67], t, 0.18, 'triangle', 0.08, 0.35);
        this.tone(midiHz(64), t + 0.75, 0.7, 'sine', 0.08, bus);
        break;
      case 'levelup':
        this.arp([67, 72, 76, 79, 84, 88, 91, 96], t, 0.06, 'square', 0.04, 0.3);
        this.arp([67, 72, 76, 79, 84, 88, 91, 96], t, 0.06, 'triangle', 0.08, 0.4);
        this.tone(midiHz(48), t, 1, 'sine', 0.18, bus, 0.02);
        break;
      case 'unlock':
        this.arp([79, 84, 88, 91, 96, 100], t, 0.08, 'sine', 0.1, 0.6);
        this.noiseHit(t, 0.8, 0.05, 'highpass', 6000, 9000);
        break;
      case 'coins':
        for (let i = 0; i < 5; i++) this.tone(midiHz(88 + (i % 2) * 5), t + i * 0.06, 0.12, 'square', 0.03, bus);
        break;
      case 'buy':
        this.arp([76, 81, 88], t, 0.07, 'triangle', 0.12, 0.3);
        break;
      case 'nope':
        this.tone(330, t, 0.12, 'triangle', 0.12, bus);
        this.tone(262, t + 0.1, 0.18, 'triangle', 0.12, bus);
        break;
      case 'warn':
        this.tone(988, t, 0.08, 'square', 0.05, bus);
        this.tone(988, t + 0.12, 0.08, 'square', 0.05, bus);
        break;
      case 'phase':
        this.sweep(80, 220, t, 0.6, 'sawtooth', 0.08);
        this.tone(midiHz(45), t, 1, 'sine', 0.25, bus, 0.1);
        this.arp([69, 72, 76], t + 0.4, 0.1, 'square', 0.04, 0.4);
        break;
      case 'bounce':
        this.sweep(200, 700, t, 0.22, 'sine', 0.2);
        break;
      case 'pollen':
        this.arp([88, 91, 96, 100], t, 0.05, 'sine', 0.05, 0.4);
        break;
      case 'fight':
        this.tone(midiHz(60), t, 0.6, 'square', 0.06, bus);
        this.tone(midiHz(67), t, 0.6, 'square', 0.05, bus);
        this.noiseHit(t, 0.3, 0.2, 'lowpass', 3000, 300);
        this.arp([72, 79, 84], t + 0.1, 0.07, 'triangle', 0.1, 0.4);
        break;
      case 'buzz':
        this.tone(170 * p, t, 0.25, 'sawtooth', 0.025, bus, 0.03, 900);
        break;
      case 'finisher':
        this.arp([79, 86], t, 0.04, 'square', 0.05, 0.12);
        break;
    }
  }
}
