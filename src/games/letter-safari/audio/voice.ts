import { CLIPS, type LineKey } from './clips';

/**
 * Letter Safari's audio: the bundled voice clips, sound effects and gentle music.
 *
 * - Voice clips are the mp3 files in ./clips, imported through Vite so they are fingerprinted
 *   and precached for offline play. They are decoded on demand and kept in a small cache.
 * - `say()` plays a sequence of clips with pauses ("This is the letter" + "bee" + ...). A new
 *   `say()` interrupts the previous one, so tapping the replay button never overlaps voices.
 * - If a SPEECH clip cannot be played, the device's own speech is used as a fallback (preferring
 *   a New Zealand or British voice). Letter SOUNDS never fall back to device speech: a speech
 *   engine reading "b" would say the letter name, which would teach the wrong thing. A sound that
 *   cannot play is simply skipped; the visuals still show it.
 * - Everything follows the hub: nothing plays while Sound is off or the game is paused, and music
 *   only plays while Music is on.
 * - A pause HOLDS the line being said. `say()` waits, repeats the clip that was cut off once the
 *   game resumes, and only then resolves, so nothing that waits for a line can run on behind the
 *   pause screen, and a child who comes back always hears the question.
 */

const urls = import.meta.glob('./clips/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const URL_BY_ID: Record<string, string> = {};
for (const [path, url] of Object.entries(urls)) URL_BY_ID[path.slice('./clips/'.length, -'.mp3'.length)] = url;

const TEXT_BY_ID: Record<string, string> = {};
for (const c of CLIPS) if (c.kind === 'speech') TEXT_BY_ID[c.id] = c.text;

export type SayPart = string | { pause: number };
export const line = (key: LineKey) => `line-${key}`;

export type Sfx = 'tap' | 'correct' | 'gentle' | 'sparkle' | 'pop' | 'rustle' | 'fanfare' | 'star' | 'whoosh' | 'unlock' | 'chalk';

type Ctor = typeof AudioContext;

export class SafariAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private sayToken = 0;
  private current: AudioBufferSourceNode | null = null;
  private soundOn = true;
  private musicOn = true;
  private paused = false;
  private slow = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicWanted = false;
  /** Lines held by a pause, waiting to carry on (or to be dropped by stopVoice). */
  private held: (() => void)[] = [];

  /**
   * Creates the audio context, unless it is already open. Nothing plays until this is called.
   * The game calls it as it mounts (not in a constructor, which React may run for an object it
   * then throws away), and again after dispose() when React mounts the game a second time, as
   * StrictMode does in development: mount, unmount, mount.
   */
  open() {
    if (this.ctx) return;
    const C: Ctor | undefined = typeof window !== 'undefined' ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext : undefined;
    if (!C) return;
    try {
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = 1;
      this.voiceBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.05;
      this.musicBus.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  get available() {
    return !!this.ctx;
  }

  /** True when spoken prompts will actually be heard (sound on, audio working, not paused). */
  get audible() {
    return !!this.ctx && this.soundOn && !this.paused;
  }

  configure(o: { sound: boolean; music: boolean; slow: boolean }) {
    this.soundOn = o.sound;
    this.musicOn = o.music;
    this.slow = o.slow;
    if (!o.sound) this.stopVoice();
    this.updateMusic();
  }

  /**
   * Browsers only allow audio after a tap: call from pointer handlers. Any state but running needs
   * waking: iPhones report "interrupted" (not "suspended") after a call or an alarm.
   */
  unlock() {
    if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this.paused) void this.ctx.resume().catch(() => undefined);
  }

  pause() {
    this.paused = true;
    this.cutOff();
    this.updateMusic();
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => undefined);
  }

  resume() {
    this.paused = false;
    if (this.ctx) void this.ctx.resume().catch(() => undefined);
    this.updateMusic();
    this.letGo();
  }

  dispose() {
    this.stopVoice();
    this.musicWanted = false;
    this.updateMusic();
    if (this.ctx) void this.ctx.close().catch(() => undefined);
    this.ctx = null;
    this.master = this.voiceBus = this.musicBus = null;
    // Clips still loading belong to the closed context.
    this.loading.clear();
  }

  hasClip(id: string) {
    return !!URL_BY_ID[id];
  }

  /** Warm the cache for clips that are about to be needed. */
  preload(ids: string[]) {
    for (const id of ids) void this.load(id);
  }

  private load(id: string): Promise<AudioBuffer | null> {
    const ctx = this.ctx;
    const url = URL_BY_ID[id];
    if (!ctx || !url) return Promise.resolve(null);
    const hit = this.buffers.get(id);
    if (hit) return Promise.resolve(hit);
    let p = this.loading.get(id);
    if (!p) {
      p = fetch(url)
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buf) => {
          this.buffers.set(id, buf);
          // Keep memory small on phones: drop the oldest decoded clips.
          if (this.buffers.size > 90) this.buffers.delete(this.buffers.keys().next().value as string);
          return buf;
        })
        .catch(() => null)
        .finally(() => this.loading.delete(id));
      this.loading.set(id, p);
    }
    return p;
  }

  /** Stops talking and forgets the rest of the line. */
  stopVoice() {
    this.sayToken++;
    this.cutOff();
    this.letGo();
    this.setSpeaking(false);
  }

  /** Lets held lines look at the world again: they carry on, or stop if they were replaced. */
  private letGo() {
    for (const go of this.held.splice(0)) go();
  }

  /** Silences the clip playing now. */
  private cutOff() {
    try {
      this.current?.stop();
    } catch {
      /* already stopped */
    }
    this.current = null;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  /** Ducks the music under the voice. */
  private setSpeaking(on: boolean) {
    if (this.musicBus && this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.02 : 0.05, this.ctx.currentTime, 0.15);
  }

  /**
   * Speaks a sequence of clips. Resolves when finished, or straight away if it was interrupted
   * or sound is off. While the game is paused it waits. Unknown ids are skipped.
   */
  async say(parts: SayPart[], opts: { onPart?: (index: number) => void } = {}): Promise<void> {
    this.stopVoice();
    const token = this.sayToken;
    if (!this.soundOn) return;
    const ids = parts.filter((p): p is string => typeof p === 'string');
    this.preload(ids);
    this.setSpeaking(true);
    try {
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        while (this.paused && token === this.sayToken) await new Promise<void>((go) => this.held.push(go));
        if (token !== this.sayToken) return;
        if (typeof part !== 'string') {
          await wait(part.pause * (this.slow ? 1.5 : 1));
          continue;
        }
        opts.onPart?.(i);
        await this.playOne(part, token);
        if (token !== this.sayToken) return;
        if (this.paused) {
          i--; // Cut off by the pause: say this clip again afterwards.
          continue;
        }
        await wait(this.slow ? 140 : 60);
      }
    } finally {
      if (token === this.sayToken) this.setSpeaking(false);
    }
  }

  private async playOne(id: string, token: number): Promise<void> {
    const buf = await this.load(id);
    if (token !== this.sayToken || this.paused) return;
    if (!buf || !this.ctx || !this.voiceBus) {
      if (!id.startsWith('snd-') && TEXT_BY_ID[id]) await speakFallback(TEXT_BY_ID[id], this.slow);
      return;
    }
    await new Promise<void>((resolve) => {
      const src = this.ctx!.createBufferSource();
      src.buffer = buf;
      src.connect(this.voiceBus!);
      this.current = src;
      src.onended = () => resolve();
      try {
        src.start();
      } catch {
        resolve();
      }
      // Safety net in case `ended` never fires (suspended context, odd browsers).
      window.setTimeout(resolve, buf.duration * 1000 + 400);
    });
  }

  // ---- Sound effects (synthesised, no files) ---------------------------------------------------

  sfx(kind: Sfx) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.soundOn || this.paused) return;
    const t = ctx.currentTime + 0.01;
    const tone = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, glideTo?: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t + start);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + start + dur);
      g.gain.setValueAtTime(0.0001, t + start);
      g.gain.exponentialRampToValueAtTime(vol, t + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
      o.connect(g).connect(this.master!);
      o.start(t + start);
      o.stop(t + start + dur + 0.05);
    };
    const noise = (start: number, dur: number, vol: number, freq: number) => {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(this.master!);
      src.start(t + start);
    };
    switch (kind) {
      case 'tap':
        tone(660, 0, 0.08, 'triangle', 0.08);
        break;
      case 'pop':
        tone(500, 0, 0.12, 'sine', 0.15, 900);
        break;
      case 'correct':
        tone(784, 0, 0.18, 'triangle', 0.14);
        tone(1047, 0.1, 0.28, 'triangle', 0.14);
        break;
      case 'gentle':
        // A soft "hmm?" for a wrong answer: never a buzzer.
        tone(392, 0, 0.18, 'sine', 0.1, 440);
        break;
      case 'sparkle':
        [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.25, 'sine', 0.07));
        break;
      case 'star':
        tone(1047, 0, 0.12, 'triangle', 0.12);
        tone(1568, 0.07, 0.3, 'triangle', 0.12);
        break;
      case 'rustle':
        noise(0, 0.25, 0.5, 2500);
        noise(0.3, 0.25, 0.4, 2000);
        noise(0.62, 0.3, 0.5, 2800);
        break;
      case 'whoosh':
        noise(0, 0.35, 0.35, 900);
        break;
      case 'chalk':
        noise(0, 0.05, 0.12, 4000);
        break;
      case 'unlock':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.12));
        break;
      case 'fanfare':
        [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 5 ? 0.6 : 0.2, 'triangle', 0.13));
        tone(262, 0, 0.7, 'sine', 0.08);
        tone(392, 0.36, 0.7, 'sine', 0.08);
        break;
    }
  }

  // ---- Music: a soft marimba loop ---------------------------------------------------------------

  setMusic(on: boolean) {
    this.musicWanted = on;
    this.updateMusic();
  }

  private updateMusic() {
    const should = this.musicWanted && this.musicOn && this.soundOn && !this.paused && !!this.ctx;
    if (should && this.musicTimer === null) {
      this.musicTimer = window.setInterval(() => this.musicTick(), 300);
    } else if (!should && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private musicTick() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || ctx.state !== 'running') return;
    // Pentatonic, so it never clashes; 32-step phrase.
    const scale = [392, 440, 523, 587, 659, 784, 880];
    const melody = [0, null, 2, 3, 4, null, 3, 2, 1, null, 2, null, 0, null, null, null, 4, null, 5, 4, 3, null, 2, 3, 4, null, 2, null, 1, null, null, null];
    const bass = [196, 196, 220, 174.6];
    const step = this.musicStep++ % melody.length;
    const t = ctx.currentTime + 0.02;
    const note = (freq: number, vol: number, dur: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.musicBus!);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    const m = melody[step];
    if (m !== null) note(scale[m], 0.5, 0.5);
    if (step % 8 === 0) note(bass[(step / 8) % bass.length], 0.6, 1.2);
  }
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

let fallbackVoice: SpeechSynthesisVoice | null | undefined;
function pickVoice(): SpeechSynthesisVoice | null {
  if (fallbackVoice !== undefined) return fallbackVoice;
  const voices = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  for (const lang of ['en-NZ', 'en-GB', 'en-AU', 'en-IE', 'en']) {
    const v = voices.find((x) => x.lang.replace('_', '-').startsWith(lang));
    if (v) return (fallbackVoice = v);
  }
  // Voices load lazily in some browsers: only remember "none suitable" once the list has arrived.
  if (voices.length) fallbackVoice = null;
  return null;
}

/** Device speech, used only when a bundled speech clip cannot be played. Never for letter sounds. */
function speakFallback(text: string, slow: boolean): Promise<void> {
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'en-GB';
    u.rate = slow ? 0.75 : 0.9;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
    window.setTimeout(resolve, 600 + text.length * 120);
  });
}
