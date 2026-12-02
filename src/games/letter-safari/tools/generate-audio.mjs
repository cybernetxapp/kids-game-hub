#!/usr/bin/env node
/**
 * Letter Safari audio generator.
 *
 *   node src/games/letter-safari/tools/generate-audio.mjs [--voice "Microsoft Hazel Desktop"] [--only word-cat,snd-m]
 *
 * Needs Windows (for its built-in speech voices) and ffmpeg on the PATH. The game itself never
 * runs this: it plays the committed mp3 files in audio/clips/, so it works fully offline.
 *
 * What it does:
 *  1. Reads every clip from audio/clips.ts (letter names, sounds, words, facts, instructions).
 *  2. Speaks each one with a Windows voice (tools/tts.ps1), which also reports the exact phonemes
 *     it said and when. With the Qwen engine (the default) that is only the pronunciation
 *     dictionary: the audio is recorded again by Qwen3-TTS, every take checked by Whisper
 *     (tools/qwen_tts.py), and a clip that never passes keeps its old recording.
 *  3. Speech clips are trimmed and normalised.
 *     Letter SOUNDS are cut out of real words at the phoneme boundaries ("m" from "moon"), so
 *     they are pure sounds with no added "uh". Continuous sounds are gently stretched so a child
 *     can hear them ("mmm"); stops stay short.
 *  4. Checks letter names and sound sources against what the engine really said, and refuses to
 *     write a clip that does not match (for example a "zee" instead of "zed").
 *  5. Writes audio/clips/<id>.mp3 and audio/report.json (the phonemes heard in every clip,
 *     which the tests use to audit that each example word really starts with its letter's sound).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const gameDir = resolve(here, '..');
const repoRoot = resolve(gameDir, '../../..');
const outDir = join(gameDir, 'audio', 'clips');
const reportPath = join(gameDir, 'audio', 'report.json');

const args = process.argv.slice(2);
const argOf = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const voice = argOf('--voice') ?? '';
const only = argOf('--only')?.split(',');
// Who records the audio: Qwen3-TTS (default) or the Windows voice itself.
const engine = argOf('--engine') ?? 'qwen';
const speaker = argOf('--speaker') ?? 'ryan';
const python = argOf('--python') ?? process.env.QWEN_TTS_PYTHON ?? 'python';

// ---- 1. Load the clip list and phoneme data through Vite (TypeScript, bundler imports) ----------
const server = await createServer({ root: repoRoot, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
let CLIPS, PHONEME_BY_ID;
try {
  ({ CLIPS } = await server.ssrLoadModule('/src/games/letter-safari/audio/clips.ts'));
  ({ PHONEME_BY_ID } = await server.ssrLoadModule('/src/games/letter-safari/data/phonemes.ts'));
} finally {
  await server.close();
}
const clips = only ? CLIPS.filter((c) => only.includes(c.id)) : CLIPS;

// ---- 2. Record --------------------------------------------------------------------------------
// --reuse <dir> re-cuts and re-encodes from a folder kept by an earlier --keep run, without recording.
const reuse = argOf('--reuse');
const work = reuse ? resolve(reuse) : join(tmpdir(), `letter-safari-audio-${process.pid}`);
mkdirSync(work, { recursive: true });
mkdirSync(outDir, { recursive: true });

const jobs = [];
for (const c of clips) {
  if (c.kind === 'speech') jobs.push({ id: c.id, text: c.text, spell: !!c.spell, rate: c.rate });
  else {
    const p = PHONEME_BY_ID[c.phoneme];
    // Sound sources are spoken slowly so each phoneme is long and clean.
    jobs.push({ id: `src-${p.id}`, text: p.source.word, spell: false, rate: -3 });
  }
}
if (!reuse) {
  writeFileSync(join(work, 'jobs.json'), JSON.stringify(jobs));
  const ps = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(here, 'tts.ps1'), '-Jobs', join(work, 'jobs.json'), '-OutDir', work, ...(voice ? ['-Voice', voice] : [])], { encoding: 'utf8' });
  if (ps.status !== 0) {
    console.error(ps.stdout, ps.stderr);
    process.exit(1);
  }
  console.log(ps.stdout.trim());
}
const recorded = JSON.parse(readFileSync(join(work, 'phones.json'), 'utf8'));

// ---- 2b. Record again with Qwen3-TTS ------------------------------------------------------------
//
// With the Qwen engine the Windows voice above is only the pronunciation dictionary: it says which
// phonemes each word has (checked against `expect` and used by the tests) and roughly where they
// fall. The audio the game plays is recorded by Qwen3-TTS, and every take is transcribed by Whisper
// and only kept if it says the right thing (tools/qwen_tts.py).
const qwenDir = join(work, 'qwen');
let qwen = {};
if (engine === 'qwen') {
  // Letter names: how to write each one for the model (takes alternate between the two), and
  // what Whisper writes when it hears it. Whisper writes "zed" as "z", so Z is also checked by ear.
  const LETTER_SAY = {
    a: ['A.', 'Ay.'], b: ['B.', 'Bee.'], c: ['C.', 'See.'], d: ['D.', 'Dee.'], e: ['E.', 'Ee.'], f: ['F.', 'Eff.'],
    g: ['G.', 'Gee.'], h: ['H.', 'Aitch.'], i: ['I.', 'Eye.'], j: ['J.', 'Jay.'], k: ['K.', 'Kay.'], l: ['L.', 'Ell.'],
    m: ['M.', 'Em.'], n: ['N.', 'En.'], o: ['O.', 'Oh.'], p: ['P.', 'Pee.'], q: ['Q.', 'Queue.'], r: ['R.', 'Ar.'],
    s: ['S.', 'Ess.'], t: ['T.', 'Tee.'], u: ['You.', 'U.'], v: ['V.', 'Vee.'], w: ['W.', 'Double you.'], x: ['X.', 'Ex.'],
    y: ['Y.', 'Why.'], z: ['Zed.'],
  };
  const LETTER_HEARD = {
    a: ['a', 'ay'], b: ['b', 'bee'], c: ['c', 'see'], d: ['d', 'dee'], e: ['e'], f: ['f', 'ef'], g: ['g', 'gee'], h: ['h', 'aitch'],
    i: ['i', 'eye'], j: ['j', 'jay'], k: ['k', 'kay'], l: ['l', 'el'], m: ['m', 'em'], n: ['n', 'en'], o: ['o', 'oh'], p: ['p', 'pee'],
    q: ['q', 'queue', 'cue'], r: ['r', 'ar'], s: ['s', 'es', 'ess'], t: ['t', 'tee'], u: ['u', 'you'], v: ['v', 'vee'],
    w: ['w', 'double u', 'double you'], x: ['x', 'ex'], y: ['y', 'why'], z: ['zed', 'z'],
  };
  const PRAISE = /^line-(praise-|mission-done|trail-done|practice-done|well-done-stars|trace-done|new-place|camp-new)/;
  const norm = (s) => s.toLowerCase().replace(/-/g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  // How Whisper spells some words it hears correctly (it does not know "quokka", writes "tin" as
  // "10" and uses US spelling). Every combination is accepted.
  const HEARD_AS = { quokka: ['quacka', 'quaka', 'quaca', 'kwaka', 'quakka', 'kwokka', 'quokker'], quokkas: ['quackas', 'kwakas', 'quakas', 'quacas', 'kwokkas'], tin: ['10'], practise: ['practice'], yak: ['yack'], 'iguanas sit': ['iguana sit'] };
  // Spellings that steer the model to the right sound ("yak" otherwise tends towards "yuck").
  const SAY_AS = { yak: ['Yak.', 'Yack.', 'Yak!'] };
  const accepts = (text) => {
    let out = [norm(text)];
    for (const [w, alts] of Object.entries(HEARD_AS)) {
      const re = new RegExp(`\\b${w}\\b`);
      out = out.flatMap((s) => (re.test(s) ? [s, ...alts.map((a) => s.replace(re, a))] : [s]));
    }
    return out;
  };
  const WORD = 'Here is the next word.';
  const LETTER = 'Here is the next letter.';
  const qjobs = [];
  for (const c of clips) {
    if (c.kind === 'sound') {
      const w = PHONEME_BY_ID[c.phoneme].source.word;
      qjobs.push({ id: `src-${c.phoneme}`, say: `${WORD} ${cap(w)}.`, carrier: WORD, style: 'source', accept: [w] });
    } else if (c.id.startsWith('name-')) {
      const l = c.id.slice(5);
      qjobs.push({ id: c.id, say: LETTER_SAY[l].map((s) => `${LETTER} ${s}`), carrier: LETTER, style: 'letter', accept: LETTER_HEARD[l] });
    } else if (c.id.startsWith('word-')) {
      qjobs.push({ id: c.id, say: (SAY_AS[c.text] ?? [`${cap(c.text)}.`]).map((s) => `${WORD} ${s}`), carrier: WORD, style: 'word', accept: accepts(c.text) });
    } else {
      const style = c.id.startsWith('fact-') ? 'fact' : PRAISE.test(c.id) ? 'praise' : 'line';
      qjobs.push({ id: c.id, say: c.text, style, accept: accepts(c.text) });
    }
  }
  if (!reuse) {
    writeFileSync(join(work, 'qwen-jobs.json'), JSON.stringify(qjobs));
    const py = spawnSync(python, ['-I', join(here, 'qwen_tts.py'), join(work, 'qwen-jobs.json'), qwenDir, '--speaker', speaker], {
      stdio: ['ignore', 'inherit', 'inherit'],
      env: { ...process.env, HF_HUB_DISABLE_SYMLINKS_WARNING: '1' },
    });
    if (py.status !== 0) process.exit(1);
  }
  qwen = JSON.parse(readFileSync(join(qwenDir, 'qwen.json'), 'utf8'));
}
/** The recording the game will use for a job, or null if Qwen could not get it right. */
const recording = (jobId) => {
  if (engine !== 'qwen') return join(work, `${jobId}.wav`);
  return qwen[jobId]?.ok ? join(qwenDir, `${jobId}.wav`) : null;
};

// ---- helpers ----------------------------------------------------------------------------------
const PHONE = /^[a-z]{1,2}$/;
const realPhones = (list) => list.filter((x) => PHONE.test(x.p));

function readWav(path) {
  const buf = readFileSync(path);
  let off = 12;
  let rate = 22050;
  while (off < buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') rate = buf.readUInt32LE(off + 12);
    if (id === 'data') {
      const n = Math.floor(size / 2);
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(off + 8 + i * 2) / 32768;
      return { rate, data: out };
    }
    off += 8 + size + (size % 2);
  }
  throw new Error(`No audio in ${path}`);
}

function writeWav(path, rate, data) {
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + data.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  writeFileSync(path, buf);
}

const ms = (rate, t) => Math.round((t / 1000) * rate);

/** Removes near-silence from both ends, keeping a little padding. */
function trimSilence(data, rate, padMs = 15, threshold = 0.012) {
  let a = 0;
  let b = data.length - 1;
  while (a < b && Math.abs(data[a]) < threshold) a++;
  while (b > a && Math.abs(data[b]) < threshold) b--;
  const pad = ms(rate, padMs);
  return data.slice(Math.max(0, a - pad), Math.min(data.length, b + pad));
}

/**
 * The engine's phoneme timestamps run on their own clock, which drifts from the real audio
 * (about 25% long at slow speech rates). Map them onto the waveform: the first phoneme starts
 * where sound starts, the closing silence starts where sound ends, linear in between.
 */
function calibrate(events, data, rate) {
  const real = realPhones(events);
  const closing = events.filter((x) => x.p === '_' && x.t > real[real.length - 1].t)[0];
  const evStart = real[0].t;
  const evEnd = closing ? closing.t : real[real.length - 1].t + real[real.length - 1].d;
  // Sound starts and ends where the 5 ms energy rises above the recording's own quiet edges.
  const fr = frames(data, rate);
  const onset = soundOnset(fr);
  const tail = fr.slice(-3).map((f) => f.rms).sort((x, y) => x - y)[1] ?? 0;
  const endThr = Math.max(0.006, tail * 3);
  let bi = fr.length - 1;
  while (bi > 0 && fr[bi].rms <= endThr) bi--;
  const offset = fr[bi].t + FRAME_MS;
  return (t) => onset + ((t - evStart) * (offset - onset)) / (evEnd - evStart);
}

// ---- Cutting one sound out of a word --------------------------------------------------------
//
// The engine's phoneme list tells us WHICH sounds are in the word. WHERE one sound ends and the
// vowel begins is found in the waveform itself, because that boundary decides whether a child
// hears a clean "s" or "suh". The vowel is the first stretch of strong, voiced sound (high
// energy, few zero crossings); frication, bursts and aspiration have many zero crossings or
// little energy.

const FRAME_MS = 5;
function frames(data, rate) {
  const n = ms(rate, FRAME_MS);
  const out = [];
  for (let i = 0; i + n <= data.length; i += n) {
    let e = 0;
    let z = 0;
    for (let j = i; j < i + n; j++) {
      e += data[j] * data[j];
      if (j > i && Math.sign(data[j]) !== Math.sign(data[j - 1])) z++;
    }
    out.push({ t: (i / rate) * 1000, rms: Math.sqrt(e / n), zcr: z / n });
  }
  return out;
}
const isVoicedVowelish = (f) => f.rms > 0.04 && f.zcr < 0.12;

/** First frame from `fromMs` where steady vowel-like sound begins (3 frames in a row). */
function vowelStart(fr, fromMs) {
  for (let i = 0; i + 2 < fr.length; i++) {
    if (fr[i].t < fromMs) continue;
    if (isVoicedVowelish(fr[i]) && isVoicedVowelish(fr[i + 1]) && isVoicedVowelish(fr[i + 2])) return fr[i].t;
  }
  return null;
}
/**
 * Where sound begins. A Qwen recording starts with a little of the pause before the word, which
 * carries a faint noise floor, so "sound" means clearly above that floor.
 */
function soundOnset(fr) {
  const lead = Math.min(...fr.slice(0, 6).map((f) => f.rms));
  const thr = Math.max(0.003, lead * 3);
  // A soft fricative (/f/, /th/) is barely louder than the pause but crosses zero constantly, and
  // may already be under way when the recording starts.
  const hiss = (f) => f.zcr > 0.25 && f.rms > 0.002;
  return (fr.find((f) => f.rms > thr || hiss(f)) ?? fr[0]).t;
}

/** Time of a stop's release: the first sudden jump in energy before the vowel (or the vowel). */
function burst(fr, fromMs, vowelMs) {
  for (let i = 1; i < fr.length && fr[i].t < vowelMs; i++) {
    if (fr[i].t > fromMs && fr[i].rms > 0.03 && fr[i].rms > 2 * fr[i - 1].rms) return fr[i].t;
  }
  return vowelMs;
}

/** Voiceless hissing sounds: they end where the hiss stops (before any voicing). */
const HISS = new Set(['s', 'f', 'th', 'sh', 'ch']);
function hissEnd(fr, fromMs) {
  for (let i = 0; i + 2 < fr.length; i++) {
    if (fr[i].t < fromMs) continue;
    if (fr[i].zcr < 0.15 && fr[i + 1].zcr < 0.15 && fr[i + 2].zcr < 0.15) return fr[i].t;
  }
  return null;
}

/** Sounds whose end is found acoustically: frication, bursts, aspiration. */
const BEFORE_VOWEL = new Set(['s', 'f', 'th', 'sh', 'z', 'v', 'h', 'ch', 'j', 'p', 't', 'k', 'b', 'd', 'g', 'kw']);
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'oo', 'ee', 'ai']);

function findCut(p, phones, all, data, rate) {
  const fr = frames(data, rate);
  const onset = soundOnset(fr);
  const toAudio = calibrate(all, data, rate);
  const take = p.source.take;
  const after = all.find((x) => x.t > phones[take[take.length - 1]].t);
  const roughEnd = toAudio(after ? after.t : phones[take[take.length - 1]].t + 200);

  if (HISS.has(p.id) && take[0] === 0) {
    // From the start of the hiss to where it stops, so not even the start of the vowel's voicing
    // is kept. (/ch/ starts with a short silent closure, so it looks past its burst.)
    const end = hissEnd(fr, onset + (p.id === 'ch' ? 30 : 15));
    const v = vowelStart(fr, onset + 10);
    const stop = Math.min(end ?? Infinity, v ?? Infinity);
    if (!Number.isFinite(stop)) throw new Error(`${p.id}: no end of the hiss found in "${p.source.word}"`);
    // /f/ is soft, so the vowel's voicing is under way a little before the hiss test sees it.
    return [onset, p.id === 'f' ? stop - 15 : stop];
  }
  if (BEFORE_VOWEL.has(p.id) && take[0] === 0) {
    // From the first sound to just before the vowel. /kw/ skips its burst before looking.
    const v = vowelStart(fr, onset + (p.id === 'kw' ? 40 : 10));
    if (v == null) throw new Error(`${p.id}: no vowel found in "${p.source.word}"`);
    // b, d, g are so quiet on their own that they keep 30 ms of the vowel's very start:
    // far too short to be heard as "buh", but enough to be heard at all. A long run of voicing
    // before their burst (a hum) is trimmed to its last 40 ms.
    const voicedStop = ['b', 'd', 'g'].includes(p.id);
    const extra = voicedStop ? 30 : -FRAME_MS;
    const start = voicedStop ? Math.max(onset, burst(fr, onset, v) - 40) : onset;
    // Caps: /p/ /t/ /k/ keep the burst and a short puff, not a long breath; /kw/ the burst and the
    // start of the /w/, not a long glide; /j/ stays brief.
    const cap = { p: 100, t: 100, k: 100, kw: 200, j: 160 }[p.id];
    const end = Math.min(p.id === 'kw' ? v - FRAME_MS : v + extra, cap ? onset + cap : Infinity);
    return [start, end];
  }
  if (VOWELS.has(p.id)) {
    // Source words put the vowel before a voiceless stop (cat, tip, cup...), so the vowel ends
    // where the sound drops into the stop's silent closure.
    const v = vowelStart(fr, onset) ?? toAudio(phones[take[0]].t);
    const startIdx = fr.findIndex((f) => f.t >= v);
    let end = fr.length - 1;
    for (let i = startIdx + 12; i < fr.length; i++) if (fr[i].rms < 0.02) { end = i; break; }
    return [v, fr[end].t];
  }
  if (p.id === 'w' || p.id === 'y') {
    // Glides melt straight into the vowel and cannot be held (a held /w/ is just "oo"), so they
    // keep the glide and the soft start of the vowel, ending as it gets loud: /w/ from "wit"
    // as a light "wih", /y/ from "yes" until halfway up. Both chosen by ear; a fixed 70 ms
    // was only a click.
    const peak = Math.max(...fr.map((f) => f.rms));
    const share = p.id === 'w' ? 0.7 : 0.48;
    const loud = fr.find((f) => f.t > onset + 60 && f.rms >= share * peak);
    return [onset, loud ? loud.t : onset + 200];
  }
  if (p.id === 'ks') return [toAudio(phones[take[0]].t), (fr[fr.length - 1].t)];
  if (p.id === 'ng') return [toAudio(phones[take[0]].t) + 25, roughEnd];
  // l, r melt into the vowel with no clear step in energy: stop a little early, by the engine's
  // timing, so no vowel leaks in.
  if (p.id === 'l' || p.id === 'r' || p.id === 'm') return [onset, Math.min(roughEnd - 25, onset + 150)];
  // m, n: a nasal murmur before a vowel. The vowel is clearly louder than the murmur, so
  // the sound ends where the energy rises well above the murmur's own level (and a little
  // early, so no vowel leaks in). The engine's rough timing is only a fallback.
  const body = fr.filter((f) => f.t >= onset + 15 && f.t < onset + 45).map((f) => f.rms).sort((a, b) => a - b);
  const murmur = body[Math.floor(body.length / 2)] ?? 0;
  let rise = null;
  for (let i = 0; i + 1 < fr.length; i++) {
    if (fr[i].t < onset + 50) continue;
    if (fr[i].rms > 1.45 * murmur && fr[i + 1].rms > 1.45 * murmur) { rise = fr[i].t; break; }
  }
  const end = (rise ?? roughEnd) - 20;
  return [onset, Math.max(onset + 60, Math.min(end, onset + 220))];
}

/**
 * An /h/ made from a recording of a word that starts with it. /h/ is breath shaped by the mouth
 * already set for the next vowel, so: measure the shape of the loud vowel (linear prediction),
 * then pass soft noise through that shape. The result is a natural "hh", as long as
 * wanted, with none of the vowel's voicing. The noise is seeded, so reruns sound the same.
 */
function breathFrom(data, rate, lengthMs) {
  const fr = frames(data, rate);
  const peak = Math.max(...fr.map((f) => f.rms));
  const at = ms(rate, fr.find((f) => f.rms > 0.5 * peak).t);
  const n = ms(rate, 40);
  const win = Float64Array.from({ length: n }, (_, i) => (data[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))));
  const order = Math.floor(rate / 1000) + 4;
  const ac = Array.from({ length: order + 1 }, (_, lag) => {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += win[i] * win[i + lag];
    return s;
  });
  ac[0] *= 1.0001;
  // Levinson-Durbin: the filter coefficients from the autocorrelation.
  let lpc = new Float64Array(order + 1);
  lpc[0] = 1;
  let err = ac[0];
  for (let i = 1; i <= order; i++) {
    let acc = ac[i];
    for (let j = 1; j < i; j++) acc += lpc[j] * ac[i - j];
    const k = -acc / err;
    const next = Float64Array.from(lpc);
    for (let j = 1; j <= i; j++) next[j] = lpc[j] + k * lpc[i - j];
    lpc = next;
    err *= 1 - k * k;
  }
  // Seeded noise (mulberry32 + Box-Muller), a little brighter than flat, as breath is.
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const len = ms(rate, lengthMs);
  const out = new Float32Array(len);
  const hist = new Float64Array(order + 1);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const g = Math.sqrt(-2 * Math.log(rand() || 1e-12)) * Math.cos(2 * Math.PI * rand());
    let y = g + 0.6 * (g - prev);
    prev = g;
    for (let j = 1; j <= order; j++) y -= lpc[j] * hist[j];
    for (let j = order; j > 1; j--) hist[j] = hist[j - 1];
    hist[1] = y;
    out[i] = y;
  }
  // Breathe in softly over 30 ms, fade out over 80 ms.
  const rise = ms(rate, 30);
  const fall = ms(rate, 80);
  for (let i = 0; i < rise; i++) out[i] *= (i / rise) ** 1.5;
  for (let i = 0; i < fall; i++) out[len - 1 - i] *= (i / fall) ** 2;
  return normalise(out, 0.55);
}

function fade(data, rate, inMs, outMs) {
  const fi = Math.min(ms(rate, inMs), data.length);
  const fo = Math.min(ms(rate, outMs), data.length);
  for (let i = 0; i < fi; i++) data[i] *= i / fi;
  for (let i = 0; i < fo; i++) data[data.length - 1 - i] *= i / fo;
  return data;
}

function normalise(data, peakTarget) {
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < data.length; i++) data[i] *= peakTarget / peak;
  return data;
}

function ffmpeg(argsList) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...argsList], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
}

function stretch(data, rate, tempo, name) {
  if (tempo >= 0.98) return data;
  const filters = [];
  let t = tempo;
  while (t < 0.5) {
    filters.push('atempo=0.5');
    t /= 0.5;
  }
  filters.push(`atempo=${t.toFixed(4)}`);
  const a = join(work, `${name}.pre.wav`);
  const b = join(work, `${name}.str.wav`);
  writeWav(a, rate, data);
  ffmpeg(['-i', a, '-af', filters.join(','), b]);
  return readWav(b).data;
}

function encode(id, rate, data) {
  const tmp = join(work, `${id}.final.wav`);
  writeWav(tmp, rate, data);
  ffmpeg(['-i', tmp, '-ac', '1', '-ar', '22050', '-codec:a', 'libmp3lame', '-b:a', '48k', join(outDir, `${id}.mp3`)]);
}

// ---- 3 & 4. Process ---------------------------------------------------------------------------
// Clips that are not re-recorded (or fail their checks) keep their old file and report entry.
const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : { clips: {} };
report.voice = engine === 'qwen' ? `Qwen3-TTS 12Hz 1.7B CustomVoice, speaker "${speaker}" (pronunciation: ${recorded.voice})` : recorded.voice;
report.generated = new Date().toISOString().slice(0, 10);
const voiceTag = engine === 'qwen' ? `qwen:${speaker}` : 'sapi';
const problems = [];
const notRecorded = (id, jobId) => `${id}: Qwen did not say "${jobId}" right in any take (Whisper heard "${qwen[jobId]?.heard ?? ''}"); kept the old clip`;

for (const c of clips) {
  if (c.kind === 'speech') {
    const phones = recorded.clips[c.id] ?? [];
    const said = realPhones(phones).map((x) => x.p);
    if (c.expect && said.join(' ') !== c.expect.join(' ')) {
      problems.push(`${c.id}: expected "${c.expect.join(' ')}" but the voice said "${said.join(' ')}"`);
      continue;
    }
    const file = recording(c.id);
    if (!file) {
      problems.push(notRecorded(c.id, c.id));
      continue;
    }
    const { rate, data } = readWav(file);
    const out = normalise(fade(trimSilence(data, rate, 30, engine === 'qwen' ? 0.008 : 0.012), rate, 5, 25), 0.85);
    encode(c.id, rate, out);
    report.clips[c.id] = { phones: said.join(' '), ms: Math.round((out.length / rate) * 1000), voice: voiceTag, ...(engine === 'qwen' ? { heard: qwen[c.id].heard } : {}) };
  } else {
    const p = PHONEME_BY_ID[c.phoneme];
    const all = recorded.clips[`src-${p.id}`] ?? [];
    const phones = realPhones(all);
    const got = p.source.take.map((i) => phones[i]?.p);
    if (got.join(' ') !== p.source.sapi.join(' ')) {
      problems.push(`${c.id}: cutting [${p.source.take}] from "${p.source.word}" gives "${got.join(' ')}", expected "${p.source.sapi.join(' ')}" (heard: ${phones.map((x) => x.p).join(' ')})`);
      continue;
    }
    const file = recording(`src-${p.id}`);
    if (!file) {
      problems.push(notRecorded(c.id, `src-${p.id}`));
      continue;
    }
    const { rate, data } = readWav(file);
    if (p.id === 'h') {
      // The voice breathes the /h/ of "hat" too briefly and quietly to cut out cleanly: every cut
      // was either a blip or caught the start of the "a". Instead the breath is made from the
      // shape of an "a" (see breathFrom), which is what an /h/ is. The shape comes from the
      // Windows voice's slow "hat" (always recorded, for the phonemes): that version was chosen
      // by ear, and breath carries almost nothing of who is speaking.
      const sapi = readWav(join(work, `src-${p.id}.wav`));
      const out = breathFrom(sapi.data, sapi.rate, 200);
      report.cuts ??= {};
      report.cuts[c.id] = { from: p.source.word, breathMs: 200 };
      encode(c.id, rate, out);
      report.clips[c.id] = { phones: got.join(' '), from: p.source.word, ms: Math.round((out.length / rate) * 1000), voice: voiceTag };
      continue;
    }
    const [startMs, endMs] = findCut(p, phones, all, data, rate);
    let seg = data.slice(ms(rate, startMs), ms(rate, endMs));
    seg = trimSilence(seg, rate, 5, 0.004);
    const segMs = (seg.length / rate) * 1000;
    if (segMs < 25) {
      problems.push(`${c.id}: the cut from "${p.source.word}" is only ${Math.round(segMs)} ms of sound; kept the old clip`);
      continue;
    }
    report.cuts ??= {};
    report.cuts[c.id] = { from: p.source.word, startMs: Math.round(startMs), endMs: Math.round(endMs) };
    if (p.kind === 'continuous') {
      const vowel = ['a', 'e', 'i', 'o', 'u', 'oo', 'ee', 'ai'].includes(p.id);
      const target = vowel ? 330 : 480;
      // Keep the edges crisp: fade a touch before stretching, then again after.
      // /f/ is stretched at most to 1.7x: further, it warbles (chosen by ear).
      const slowest = p.id === 'f' ? 0.6 : 0.3;
      if (segMs < target) seg = stretch(fade(seg, rate, 4, 4), rate, Math.max(slowest, segMs / target), c.id);
    }
    // Glides fade out slowly into where the vowel would go; /f/ is a little quieter, as a
    // full-volume /f/ sounds harsh.
    const fadeOut = p.kind === 'stop' ? 8 : p.id === 'w' ? 70 : p.id === 'y' ? 60 : p.id === 'f' ? 40 : 30;
    const out = normalise(fade(seg, rate, 6, fadeOut), p.kind === 'stop' ? 0.9 : p.id === 'f' ? 0.7 : 0.8);
    encode(c.id, rate, out);
    report.clips[c.id] = { phones: got.join(' '), from: p.source.word, ms: Math.round((out.length / rate) * 1000), voice: voiceTag };
  }
}

// Remove clips that no longer exist in the list (full runs only).
if (!only) {
  const keep = new Set(CLIPS.map((c) => `${c.id}.mp3`));
  for (const f of readdirSync(outDir)) if (f.endsWith('.mp3') && !keep.has(f)) unlinkSync(join(outDir, f));
  for (const id of Object.keys(report.clips)) if (!keep.has(`${id}.mp3`)) delete report.clips[id];
}
report.clips = Object.fromEntries(Object.entries(report.clips).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(reportPath, JSON.stringify(report, null, 1) + '\n');
if (args.includes('--keep')) console.log(`Kept recordings in ${work}`);
else if (!reuse) rmSync(work, { recursive: true, force: true });

if (problems.length) {
  console.error(`\n${problems.length} clip(s) NOT written because the speech did not match:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Wrote ${clips.length} clips to ${outDir}`);
