import { degreeToMidi, patternDegree, type Song } from './songs';

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Seconds of music scheduled ahead of the game clock. */
const LOOKAHEAD = 0.15;

interface MusicSession {
  song: Song;
  bus: GainNode;
  leadIn: GainNode;
  stepDur: number;
  nextStep: number;
  timeScale: number;
  /** Echo loop, unhooked when the song stops so it can't keep running. */
  echo: AudioNode[];
}

type AudioCtor = typeof AudioContext;

/**
 * All Hop Dash sound: synthesized with the Web Audio API (no files, works offline).
 *
 * Music is scheduled from the GAME clock, not a separate timer, so the beat always matches
 * the level: pausing the game freezes the music, and restarting at a checkpoint resumes the
 * song from exactly that point. Sound and music each follow the hub's global settings and
 * the game's own toggles; nothing plays while the game is paused.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private music: MusicSession | null = null;
  private paused = false;
  soundOn = false;
  musicOn = false;

  /** Call from a tap/click handler: browsers only allow audio after a user gesture. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor: AudioCtor | undefined =
        typeof window !== 'undefined'
          ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
          : undefined;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor({ latencyHint: 'interactive' });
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
      this.sfxBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      // iOS: play one silent sample inside the gesture to fully unlock output.
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start();
    }
    // iOS also has an 'interrupted' state after a phone call or Siri.
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this.paused) void this.ctx.resume().catch(() => {});
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  setEnabled(sound: boolean, music: boolean): void {
    this.soundOn = sound;
    if (this.musicOn && !music) this.stopMusic();
    this.musicOn = music;
  }

  dispose(): void {
    this.stopMusic(0);
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx) void ctx.close().catch(() => {});
  }

  // ---- Music -------------------------------------------------------------------

  get musicPlaying(): boolean {
    return !!this.music;
  }

  /**
   * Starts a song at `songTime` seconds into it. `timeScale` < 1 plays it slower,
   * matching Easy Mode's slower game clock.
   */
  startMusic(song: Song, bpm: number, songTime: number, timeScale = 1): void {
    this.stopMusic(0.05);
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.musicOn) return;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.05);
    bus.connect(this.master);
    const leadIn = ctx.createGain();
    leadIn.connect(bus);
    const stepDur = 60 / bpm / 4;
    const echo: AudioNode[] = [leadIn];
    if (song.echo > 0) {
      const delay = ctx.createDelay(2);
      delay.delayTime.value = (stepDur * 3) / timeScale;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      const wet = ctx.createGain();
      wet.gain.value = song.echo;
      leadIn.connect(delay);
      delay.connect(lp).connect(fb).connect(delay);
      lp.connect(wet).connect(bus);
      echo.push(delay, lp, fb, wet);
    }
    this.music = { song, bus, leadIn, stepDur, nextStep: Math.ceil(songTime / stepDur - 1e-6), timeScale, echo };
  }

  stopMusic(fade = 0.15): void {
    const m = this.music;
    this.music = null;
    if (!m || !this.ctx) return;
    const now = this.ctx.currentTime;
    m.bus.gain.cancelScheduledValues(now);
    m.bus.gain.setValueAtTime(m.bus.gain.value, now);
    m.bus.gain.linearRampToValueAtTime(0, now + Math.max(0.01, fade));
    setTimeout(() => [m.bus, ...m.echo].forEach((n) => n.disconnect()), (fade + 0.6) * 1000);
  }

  /** Schedules notes up to just ahead of `songTime`. Call every frame while playing. */
  updateMusic(songTime: number): void {
    const m = this.music;
    const ctx = this.ctx;
    if (!m || !ctx || this.paused || ctx.state !== 'running') return;
    const horizon = songTime + LOOKAHEAD * m.timeScale;
    let guard = 0;
    while (m.nextStep * m.stepDur < horizon && guard++ < 64) {
      const stepTime = m.nextStep * m.stepDur;
      const delay = (stepTime - songTime) / m.timeScale;
      if (delay > -0.03) this.playStep(m, m.nextStep, ctx.currentTime + Math.max(0, delay));
      m.nextStep++;
    }
  }

  private playStep(m: MusicSession, step: number, t: number) {
    const song = m.song;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chordDeg = song.chords[bar % song.chords.length];
    const dur = m.stepDur / m.timeScale;
    const melodic = bar >= song.intro;

    if (song.kick[s] === 'x') this.kick(m.bus, t, 1);
    if (melodic || bar >= 1) {
      if (song.snare[s] === 'x') this.snare(m.bus, t, 1);
      else if (song.snare[s] === 'o') this.snare(m.bus, t, 0.5);
    }
    if (song.hat[s] === 'x') this.hat(m.bus, t, 1);
    else if (song.hat[s] === 'o') this.hat(m.bus, t, 0.55);

    const root = degreeToMidi(song, chordDeg) - 24;
    const b = song.bass[s];
    if (b === 'x') this.tone(m.bus, song.bassWave, root, t, dur * 1.8, 0.28, 500);
    else if (b === 'o') this.tone(m.bus, song.bassWave, root + 12, t, dur * 1.5, 0.22, 600);
    else if (b === '5') this.tone(m.bus, song.bassWave, degreeToMidi(song, chordDeg + 4) - 24, t, dur * 1.5, 0.24, 500);

    if (s === 0) {
      const triad = [0, 2, 4].map((k) => degreeToMidi(song, chordDeg + k));
      for (const n of triad) this.tone(m.bus, song.padWave, n, t, dur * 16, 0.045, 1400, 0.15);
      if (melodic && bar % 8 === song.intro % 8) this.cymbal(m.bus, t);
    }

    if (melodic) {
      const mbar = bar - song.intro;
      const phrase = Math.floor(mbar / 4) % 2 === 0 ? song.leadA : song.leadB;
      const line = phrase[mbar % 4];
      const deg = patternDegree(line[s]);
      if (deg !== null) {
        let len = 1;
        while (s + len < 16 && line[s + len] === '-') len++;
        this.tone(m.leadIn, song.leadWave, degreeToMidi(song, deg) + 12, t, dur * len * 0.95, 0.16 * song.leadVolume, 3200, 0.01, true);
      }
      if (song.arp && mbar >= 4) {
        const a = patternDegree(song.arp[s]);
        if (a !== null) this.tone(m.bus, 'triangle', degreeToMidi(song, chordDeg + a - 1) + 12, t, dur * 0.8, 0.05, 2600);
      }
    }
  }

  // ---- Instruments --------------------------------------------------------------

  private tone(
    out: AudioNode,
    wave: OscillatorType,
    midi: number,
    t: number,
    dur: number,
    vol: number,
    cutoff = 4000,
    attack = 0.008,
    vibrato = false,
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToHz(midi), t);
    if (vibrato && dur > 0.25) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(midiToHz(midi) * 0.012, t + dur);
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(vol * 0.6, t + attack + Math.min(0.12, dur * 0.4));
    g.gain.setValueAtTime(vol * 0.6, t + Math.max(attack + 0.01, dur - 0.04));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    osc.connect(filter).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.12);
  }

  private kick(out: AudioNode, t: number, vol: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.13);
    g.gain.setValueAtTime(0.75 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  private noiseHit(out: AudioNode, t: number, type: BiquadFilterType, freq: number, decay: number, vol: number) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.02);
  }

  private snare(out: AudioNode, t: number, vol: number) {
    this.noiseHit(out, t, 'bandpass', 1900, 0.16, 0.32 * vol);
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(230, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    g.gain.setValueAtTime(0.18 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  private hat(out: AudioNode, t: number, vol: number) {
    this.noiseHit(out, t, 'highpass', 7500, 0.045, 0.1 * vol);
  }

  private cymbal(out: AudioNode, t: number) {
    this.noiseHit(out, t, 'highpass', 5000, 0.9, 0.06);
  }

  // ---- Sound effects -----------------------------------------------------------

  private sfxOk(): boolean {
    return !!this.ctx && !!this.sfxBus && this.soundOn && !this.paused && this.ctx.state === 'running';
  }

  private sweep(wave: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.sfxBus!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private chime(freqs: number[], gap: number, dur: number, vol: number, wave: OscillatorType = 'triangle') {
    freqs.forEach((f, i) => this.sweep(wave, f, f * 1.01, dur, vol, i * gap));
  }

  jump(): void {
    if (!this.sfxOk()) return;
    this.sweep('triangle', 360, 720, 0.11, 0.16);
    this.sweep('sine', 720, 1100, 0.08, 0.06);
  }

  land(impact: number): void {
    if (!this.sfxOk() || impact < 6) return;
    this.sweep('sine', 140, 60, 0.07, Math.min(0.14, impact / 150));
  }

  star(): void {
    if (!this.sfxOk()) return;
    this.chime([1046.5, 1318.5, 1568, 2093], 0.05, 0.22, 0.13);
  }

  pad(): void {
    if (!this.sfxOk()) return;
    this.sweep('sine', 180, 900, 0.28, 0.22);
    this.sweep('triangle', 360, 1200, 0.2, 0.06, 0.03);
  }

  orb(): void {
    if (!this.sfxOk()) return;
    this.chime([880, 1318.5], 0.04, 0.3, 0.12, 'sine');
  }

  checkpoint(): void {
    if (!this.sfxOk()) return;
    this.chime([659.3, 987.8], 0.09, 0.25, 0.1);
  }

  /** Caught a bubble shield. */
  bubble(): void {
    if (!this.sfxOk()) return;
    this.sweep('sine', 420, 980, 0.2, 0.14);
    this.sweep('sine', 700, 1500, 0.18, 0.08, 0.06);
  }

  /** The bubble took a bump. */
  pop(): void {
    if (!this.sfxOk()) return;
    this.sweep('sine', 1300, 320, 0.1, 0.22);
    this.sweep('triangle', 500, 900, 0.14, 0.1, 0.08);
  }

  /** The parasol opens. */
  glide(): void {
    if (!this.sfxOk() || !this.ctx) return;
    this.noiseHit(this.sfxBus!, this.ctx.currentTime, 'bandpass', 1400, 0.22, 0.1);
    this.sweep('sine', 500, 760, 0.22, 0.07);
  }

  /** Hopping on or off the cloud. */
  ride(): void {
    if (!this.sfxOk()) return;
    this.chime([523.3, 784, 1046.5], 0.06, 0.25, 0.1, 'sine');
  }

  /** Sparkles climb a scale as they are collected one after another. */
  spark(streak: number): void {
    if (!this.sfxOk()) return;
    const note = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, streak)];
    const f = 784 * Math.pow(2, note / 12);
    this.sweep('sine', f, f * 1.01, 0.14, 0.07);
  }

  /** A soft, silly "bwoop" — never scary. */
  oops(): void {
    if (!this.sfxOk()) return;
    this.sweep('triangle', 560, 170, 0.32, 0.2);
    this.sweep('sine', 280, 120, 0.3, 0.1, 0.02);
    if (this.noise && this.ctx) this.noiseHit(this.sfxBus!, this.ctx.currentTime, 'lowpass', 900, 0.25, 0.08);
  }

  complete(): void {
    if (!this.sfxOk()) return;
    this.chime([523.3, 659.3, 784, 1046.5], 0.1, 0.3, 0.14);
    this.chime([784, 987.8, 1318.5], 0.0, 0.9, 0.06, 'sine');
  }

  /** Rising dings as stars appear on the results screen. */
  starReveal(i: number): void {
    if (!this.sfxOk()) return;
    const base = [784, 987.8, 1174.7][i] ?? 1174.7;
    this.chime([base, base * 1.5], 0.06, 0.35, 0.13);
  }

  /** Counting back in after a pause. The last count is higher. */
  count(last: boolean): void {
    if (!this.sfxOk()) return;
    this.sweep('triangle', last ? 1046.5 : 698.5, last ? 1050 : 700, last ? 0.22 : 0.1, 0.13);
  }

  tap(): void {
    if (!this.sfxOk()) return;
    this.sweep('triangle', 520, 600, 0.06, 0.1);
  }
}
