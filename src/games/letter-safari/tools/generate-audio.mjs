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
 *     it said and when.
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
const work = join(tmpdir(), `letter-safari-audio-${process.pid}`);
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
writeFileSync(join(work, 'jobs.json'), JSON.stringify(jobs));
const ps = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(here, 'tts.ps1'), '-Jobs', join(work, 'jobs.json'), '-OutDir', work, ...(voice ? ['-Voice', voice] : [])], { encoding: 'utf8' });
if (ps.status !== 0) {
  console.error(ps.stdout, ps.stderr);
  process.exit(1);
}
console.log(ps.stdout.trim());
const recorded = JSON.parse(readFileSync(join(work, 'phones.json'), 'utf8'));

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
  let a = 0;
  while (a < data.length && Math.abs(data[a]) < 0.015) a++;
  let b = data.length - 1;
  while (b > a && Math.abs(data[b]) < 0.006) b--;
  const onset = (a / rate) * 1000;
  const offset = (b / rate) * 1000;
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
const soundOnset = (fr) => (fr.find((f) => f.rms > 0.003) ?? fr[0]).t;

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

  if (BEFORE_VOWEL.has(p.id) && take[0] === 0) {
    // From the first sound to just before the vowel. /kw/ skips its burst before looking.
    const v = vowelStart(fr, onset + (p.id === 'kw' ? 40 : 10));
    if (v == null) throw new Error(`${p.id}: no vowel found in "${p.source.word}"`);
    // b, d, g are so quiet on their own that they keep 20 ms of the vowel's very start:
    // far too short to be heard as "buh", but enough to be heard at all.
    const extra = ['b', 'd', 'g'].includes(p.id) ? 20 : -FRAME_MS;
    return [onset, v + extra];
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
    // Glides melt straight into the vowel; keep only their first 70 ms.
    return [onset, onset + 70];
  }
  if (p.id === 'ks') return [toAudio(phones[take[0]].t), (fr[fr.length - 1].t)];
  if (p.id === 'ng') return [toAudio(phones[take[0]].t) + 25, roughEnd];
  // m, n, l, r: a nasal or liquid before a vowel. Stop a little early so no vowel leaks in.
  return [onset, Math.min(roughEnd - 25, onset + 150)];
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
const report = existsSync(reportPath) && only ? JSON.parse(readFileSync(reportPath, 'utf8')) : { clips: {} };
report.voice = recorded.voice;
report.generated = new Date().toISOString().slice(0, 10);
const problems = [];

for (const c of clips) {
  if (c.kind === 'speech') {
    const phones = recorded.clips[c.id] ?? [];
    const said = realPhones(phones).map((x) => x.p);
    if (c.expect && said.join(' ') !== c.expect.join(' ')) {
      problems.push(`${c.id}: expected "${c.expect.join(' ')}" but the voice said "${said.join(' ')}"`);
      continue;
    }
    const { rate, data } = readWav(join(work, `${c.id}.wav`));
    const out = normalise(fade(trimSilence(data, rate, 30), rate, 5, 25), 0.85);
    encode(c.id, rate, out);
    report.clips[c.id] = { phones: said.join(' '), ms: Math.round((out.length / rate) * 1000) };
  } else {
    const p = PHONEME_BY_ID[c.phoneme];
    const all = recorded.clips[`src-${p.id}`] ?? [];
    const phones = realPhones(all);
    const got = p.source.take.map((i) => phones[i]?.p);
    if (got.join(' ') !== p.source.sapi.join(' ')) {
      problems.push(`${c.id}: cutting [${p.source.take}] from "${p.source.word}" gives "${got.join(' ')}", expected "${p.source.sapi.join(' ')}" (heard: ${phones.map((x) => x.p).join(' ')})`);
      continue;
    }
    const { rate, data } = readWav(join(work, `src-${p.id}.wav`));
    const [startMs, endMs] = findCut(p, phones, all, data, rate);
    let seg = data.slice(ms(rate, startMs), ms(rate, endMs));
    report.cuts ??= {};
    report.cuts[c.id] = { from: p.source.word, startMs: Math.round(startMs), endMs: Math.round(endMs) };
    seg = trimSilence(seg, rate, 5, 0.004);
    const segMs = (seg.length / rate) * 1000;
    if (p.kind === 'continuous') {
      const vowel = ['a', 'e', 'i', 'o', 'u', 'oo', 'ee', 'ai'].includes(p.id);
      const target = vowel ? 330 : 480;
      // Keep the edges crisp: fade a touch before stretching, then again after.
      if (segMs < target) seg = stretch(fade(seg, rate, 4, 4), rate, Math.max(0.3, segMs / target), c.id);
    }
    const out = normalise(fade(seg, rate, 6, p.kind === 'stop' ? 8 : 30), p.kind === 'stop' ? 0.9 : 0.8);
    encode(c.id, rate, out);
    report.clips[c.id] = { phones: got.join(' '), from: p.source.word, ms: Math.round((out.length / rate) * 1000) };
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
else rmSync(work, { recursive: true, force: true });

if (problems.length) {
  console.error(`\n${problems.length} clip(s) NOT written because the speech did not match:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Wrote ${clips.length} clips to ${outDir}`);
