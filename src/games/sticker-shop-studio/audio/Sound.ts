/**
 * Soft stationery-shop sounds, made with Web Audio so there are no files to load: paper peels and
 * pats, little bells, and a slow music box. The hub's Sound and Music switches decide what plays,
 * and everything stops while the game is paused.
 */
export type Sfx = 'tap' | 'peel' | 'stick' | 'bin' | 'copy' | 'turn' | 'undo' | 'nope' | 'photo' | 'tick' | 'star' | 'open' | 'snap';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
// Music box in C, one note per half-beat; null is a rest.
const TUNE = [76, null, 79, null, 84, null, 83, 79, 81, null, 77, null, 72, null, null, null, 74, null, 77, null, 81, null, 79, 77, 76, null, 72, null, 67, null, null, null, 72, null, 76, null, 79, null, 81, 79, 77, null, 81, null, 84, null, null, null, 83, null, 79, null, 77, null, 74, null, 72, null, null, null, null, null, null, null];
const BASS = [48, 53, 50, 48, 48, 53, 55, 48];

export class Sound {
  private ctx: AudioContext | null = null;
  private fx: GainNode | null = null;
  private music: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private next = 0;
  private step = 0;
  private soundOn = false;
  private musicOn = false;
  private paused = false;
  private closed = false;

  /** Ready again after `close` (React StrictMode closes and reopens the game in development). */
  open() {
    this.closed = false;
  }
  close() {
    this.closed = true;
    this.stopMusic();
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  /** Browsers only allow sound after a touch, so this is called from every one. */
  unlock() {
    if (this.closed || this.paused) return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      try {
        this.ctx = new Ctx();
      } catch {
        return;
      }
      const { ctx } = this;
      this.fx = ctx.createGain();
      this.music = ctx.createGain();
      this.fx.gain.value = 0.55;
      this.music.gain.value = 0.16;
      this.fx.connect(ctx.destination);
      this.music.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    this.syncMusic();
  }

  setHub(sound: boolean, music: boolean) {
    this.soundOn = sound;
    this.musicOn = music;
    this.syncMusic();
  }
  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) void this.ctx?.suspend().catch(() => {});
    else void this.ctx?.resume().catch(() => {});
    this.syncMusic();
  }

  private stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
  private syncMusic() {
    const want = !!this.ctx && this.musicOn && !this.paused;
    if (!want) this.stopMusic();
    else if (!this.timer) {
      this.next = this.ctx!.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 120);
    }
  }
  private schedule() {
    const { ctx, music } = this;
    if (!ctx || !music) return;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.3) {
      const i = this.step % TUNE.length;
      const n = TUNE[i];
      if (n !== null) this.bell(n, this.next, 1.3, 0.5, music);
      if (i % 8 === 0) this.bell(BASS[i / 8], this.next, 1.6, 0.5, music);
      if (i % 8 === 4) this.bell(BASS[(i - 4) / 8] + 7, this.next, 1.2, 0.26, music);
      this.step++;
      this.next += 0.31;
    }
  }

  private bell(midi: number, t: number, dur: number, vol: number, out: AudioNode) {
    const ctx = this.ctx!;
    for (const [mult, v] of [[1, 1], [3, 0.16]]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = hz(midi) * mult;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / mult);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dur);
    }
  }
  private slide(f0: number, f1: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.fx!);
    o.start(t);
    o.stop(t + dur);
  }
  private paper(t: number, dur: number, f0: number, f1: number, vol: number) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.fx!);
    s.start(t);
    s.stop(t + dur);
  }

  play(name: Sfx) {
    const { ctx, fx } = this;
    if (!ctx || !fx || !this.soundOn || this.paused || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005;
    const chime = (notes: number[], gap: number, vol = 0.3) => notes.forEach((n, i) => this.bell(n, t + i * gap, 0.6, vol, fx));
    switch (name) {
      case 'tap': return this.slide(620, 480, t, 0.07, 0.16);
      case 'peel': return this.paper(t, 0.16, 900, 3800, 0.3);
      case 'stick': this.paper(t, 0.06, 1500, 500, 0.45); return this.slide(300, 170, t, 0.1, 0.35);
      case 'bin': this.paper(t, 0.25, 3000, 500, 0.35); return this.slide(420, 140, t + 0.05, 0.2, 0.2);
      case 'copy': return chime([79, 84], 0.07);
      case 'turn': return this.slide(380, 620, t, 0.1, 0.16);
      case 'undo': return this.slide(560, 330, t, 0.13, 0.18);
      case 'nope': return this.slide(260, 200, t, 0.14, 0.2);
      case 'photo': this.paper(t, 0.05, 4000, 2500, 0.5); this.paper(t + 0.09, 0.07, 2500, 1200, 0.4); return chime([84, 88, 91], 0.09, 0.22);
      case 'snap': return this.bell(91, t, 0.22, 0.13, fx);
      case 'tick': return chime([88, 93], 0.06, 0.22);
      case 'star': return chime([72, 76, 79, 84, 88], 0.1);
      case 'open': return chime([67, 72, 76], 0.08, 0.2);
    }
  }
}
