import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { SafariAudio } from './audio/voice';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import config from './game.config';
import { LetterSafari } from './LetterSafari';
import report from './audio/report.json';
import { CLIPS, LINES } from './audio/clips';
import { ANIMALS, ANIMAL_BY_LETTER } from './data/animals';
import { ENVIRONMENTS } from './data/environments';
import { LETTERS, LETTER_BY_ID } from './data/letters';
import { MISSIONS } from './data/missions';
import { PHONEMES, PHONEME_BY_ID } from './data/phonemes';
import { CAMP_ITEMS, PRESET_EXPLORERS } from './data/rewards';
import { LETTER_TEACHING_ORDER, PHONICS_STAGES, PLAYABLE_STAGES, soundsUpTo } from './data/sequence';
import { WORDS, WORD_BY_ID } from './data/words';
import { ANIMAL_ART_IDS, AnimalArt } from './art/animals';
import { PICTURE_IDS } from './art/pictures';
import { DAY, HOUR, letterState, recordSkill, REVIEW_INTERVALS, skillState } from './engine/mastery';
import { buildMissionSteps, buildPracticeSteps, buildTrailSteps, lettersNeedingPractice, reviewCandidates } from './engine/planner';
import { campItemUnlocked, completeMission, completePractice, defaultSave, envUnlocked, stageUnlocked, starsFor, totalStars, trailUnlocked } from './engine/progress';
import { buildQuestion, lettersClash, seededRng, soundOfGrapheme, soundsClash, type Question } from './engine/questions';
import { repairSave } from './engine/save';
import { TOLERANCE, TraceTracker } from './engine/trace';
import type { Difficulty, SafariSave, SkillId } from './engine/types';

const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];
const clipFiles = Object.keys(import.meta.glob('./audio/clips/*.mp3', { query: '?url', import: 'default', eager: true })).map((p) => p.split('/').pop()!.replace('.mp3', ''));
type Report = { clips: Record<string, { phones: string; ms: number; from?: string; voice?: string; heard?: string }> };
// The pronunciation of a clip, from the speech engine's dictionary (see tools/generate-audio.mjs).
const phonesOf = (id: string) => (report as Report).clips[id]?.phones.split(' ') ?? [];
const T0 = Date.UTC(2026, 11, 2, 9, 0);
const DIFFS: Difficulty[] = ['beginner', 'standard', 'challenge'];

// ================================================================================================
describe('Letter Safari: registration', () => {
  it('has a valid definition in the Learning section', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
    expect(config.id).toBe('letter-safari');
    expect(config.section).toBe('learning');
    expect(config.category).toBe('learning');
    expect(config.status).toBe('available');
    expect(config.orientation).toBe('any');
    expect(config.ageRange).toEqual({ min: 4, max: 7 });
  });
});

// ================================================================================================
describe('Letter Safari: alphabet and phonics data', () => {
  it('has all 26 letters, a to z, each with an animal, examples and tracing paths', () => {
    expect(LETTERS.map((l) => l.id).join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    for (const l of LETTERS) {
      expect(l.upper).toBe(l.id.toUpperCase());
      expect(l.lower).toBe(l.id);
      expect(ANIMAL_BY_LETTER[l.id], l.id).toBeTruthy();
      expect(l.examples.length, l.id).toBeGreaterThanOrEqual(2);
      expect(l.trace.upper.length, l.id).toBeGreaterThan(0);
      expect(l.trace.lower.length, l.id).toBeGreaterThan(0);
      for (const s of l.sounds) expect(PHONEME_BY_ID[s], `${l.id}: ${s}`).toBeTruthy();
    }
  });

  it('calls Z "zed", and never spells a letter name as its sound', () => {
    expect(LETTER_BY_ID.z.name).toBe('Zed');
    expect(LETTER_BY_ID.z.nameSpeech.text).toBe('zed');
    expect(phonesOf('name-z')).toEqual(['z', 'eh', 'd']);
    // Letters whose names start with a different sound are spelled out as names, not sounded.
    expect(phonesOf('name-h')[0]).toBe('ey');
    expect(phonesOf('name-w')[0]).toBe('d');
    expect(phonesOf('name-y')[0]).toBe('w');
  });

  it('teaches the tricky letters correctly: C, G, X, Q and the vowels', () => {
    expect(LETTER_BY_ID.c.sounds).toEqual(['k', 's']);
    expect(LETTER_BY_ID.c.otherExamples?.[0]).toMatchObject({ sound: 's' });
    expect(LETTER_BY_ID.g.sounds).toEqual(['g', 'j']);
    expect(LETTER_BY_ID.g.otherExamples?.[0]).toMatchObject({ sound: 'j' });
    expect(LETTER_BY_ID.x.sounds).toEqual(['ks']);
    expect(LETTER_BY_ID.x.position).toBe('end');
    expect(LETTER_BY_ID.q.sounds).toEqual(['kw']);
    for (const v of 'aeiou') expect(PHONEME_BY_ID[LETTER_BY_ID[v].sounds[0]].kind, v).toBe('continuous');
    // Short vowel sounds, not the vowel names.
    expect(LETTER_BY_ID.a.sounds[0]).toBe('a');
    expect(PHONEME_BY_ID.a.ipa).toBe('/æ/');
  });

  it("every animal and example word really begins (or, for X, ends) with its letter's sound", () => {
    for (const l of LETTERS) {
      const main = l.sounds[0];
      for (const id of [ANIMAL_BY_LETTER[l.id].id, ...l.examples]) {
        const w = WORD_BY_ID[id];
        expect(w, `${l.id}: ${id}`).toBeTruthy();
        if (l.position === 'end') expect(w.ends, `${l.id}: ${id}`).toBe(main);
        else expect(w.starts, `${l.id}: ${id}`).toBe(main);
      }
      for (const o of l.otherExamples ?? []) for (const id of o.words) expect(WORD_BY_ID[id].starts, id).toBe(o.sound);
    }
  });

  it('each example word is pronounced with the right first (or last) sound', () => {
    for (const l of LETTERS) {
      const p = PHONEME_BY_ID[l.sounds[0]];
      for (const id of l.examples) {
        const phones = phonesOf(`word-${id}`);
        expect(phones.length, `word-${id} missing from the audio report`).toBeGreaterThan(0);
        if (p.source.sapi.length > 1) {
          // Two-sound letters: X is /ks/ at the end, Q is /kw/ at the start.
          const seq = p.source.sapi.join(' ');
          if (l.position === 'end') expect(phones.slice(-2).join(' '), id).toBe(seq);
          else expect(phones.slice(0, 2).join(' '), id).toBe(seq);
        } else {
          expect(p.matches, `${id} starts with "${phones[0]}"`).toContain(phones[0]);
        }
      }
    }
  });

  it('letter sounds are pure: short clips cut from real words, with no added "uh"', () => {
    for (const p of PHONEMES.filter((x) => !x.future)) {
      const clip = (report as Report).clips[`snd-${p.id}`];
      expect(clip, p.id).toBeTruthy();
      expect(clip.from).toBe(p.source.word);
      expect(clip.phones.split(' '), p.id).toEqual(p.source.sapi);
      // A stop with a vowel stuck on would be 150 ms or more; real bursts are far shorter.
      if (p.kind === 'stop') expect(clip.ms, `${p.id} is ${clip.ms} ms`).toBeLessThan(150);
      expect(clip.ms, p.id).toBeGreaterThan(20);
    }
  });

  it('every clip has a bundled audio file and every file belongs to a clip', () => {
    const ids = CLIPS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(clipFiles, id).toContain(id);
    for (const f of clipFiles) expect(ids, f).toContain(f);
    expect(Object.keys(LINES).length).toBeGreaterThan(40);
  });

  it('every clip is in the one narrator voice, and the recorded words and letter names were heard right', () => {
    const clips = (report as Report).clips;
    const voices = new Set(CLIPS.map((c) => clips[c.id]?.voice));
    expect([...voices]).toHaveLength(1);
    const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    // How the speech-recognition check spells a few things it heard correctly.
    const SPELT: Record<string, string[]> = {
      quokka: ['quacka', 'quaka', 'quaca', 'kwaka', 'quakka', 'kwokka', 'quokker'], tin: ['10'], yak: ['yack'],
      o: ['oh'], u: ['you'], y: ['why'], z: ['zed'],
    };
    for (const c of CLIPS) {
      const h = clips[c.id]?.heard;
      if (c.kind === 'speech' && !voices.has('sapi')) expect(h, `${c.id} has no speech-recognition check`).toBeDefined();
      if (h === undefined) continue;
      let said: string | undefined;
      if (c.id.startsWith('word-')) said = WORD_BY_ID[c.id.slice(5)].text;
      if (c.id.startsWith('name-')) said = c.id.slice(5);
      if (said) expect([said, ...(SPELT[said] ?? [])].map(squash), `${c.id} was heard as "${h}"`).toContain(squash(h));
    }
  });

  it('has art for every animal and picture for every word', () => {
    expect(ANIMALS).toHaveLength(26);
    for (const a of ANIMALS) {
      expect(ANIMAL_ART_IDS, a.id).toContain(a.id);
      expect(a.facts).toHaveLength(2);
      expect(LETTER_BY_ID[a.letter]).toBeTruthy();
    }
    for (const w of WORDS) expect([...PICTURE_IDS, ...ANIMAL_ART_IDS], w.id).toContain(w.picture);
  });

  it('places every letter in exactly one environment and has one mission per letter', () => {
    const all = ENVIRONMENTS.flatMap((e) => e.letters).sort();
    expect(all.join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    expect(ENVIRONMENTS.map((e) => e.id)).toEqual(['savannah', 'jungle', 'ocean', 'woodland']);
    expect(MISSIONS).toHaveLength(26);
    // Missions are not 26 identical quizzes: several different recipes, each mixing activity types.
    const recipes = new Set(MISSIONS.map((m) => m.steps.map((s) => s.type).join(',')));
    expect(recipes.size).toBeGreaterThanOrEqual(4);
    for (const m of MISSIONS) {
      expect(m.steps[0].type).toBe('meet');
      expect(new Set(m.steps.map((s) => s.type)).size, m.letter).toBeGreaterThanOrEqual(4);
    }
  });
});

// ================================================================================================
describe('Letter Safari: phonics progression', () => {
  it('follows s a t p i n, then m d g o, c k e u r, h b f l', () => {
    expect(LETTER_TEACHING_ORDER.slice(0, 6).join('')).toBe('satpin');
    expect(LETTER_TEACHING_ORDER.slice(6, 19).join('')).toBe('mdgockeurhbfl');
    expect(PHONICS_STAGES[0].sounds).toEqual(['s', 'a', 't', 'p', 'i', 'n']);
    expect(PHONICS_STAGES.some((s) => s.future)).toBe(true); // digraph and vowel-team stages are ready to extend
  });

  it('every Sound Trail word uses only sounds taught by that stage, and has graphemes to blend', () => {
    PHONICS_STAGES.forEach((stage, i) => {
      if (stage.future) return;
      const known = soundsUpTo(i);
      for (const id of stage.words) {
        const w = WORD_BY_ID[id];
        expect(w?.parts, id).toBeTruthy();
        expect(w.parts!.map(([g]) => g).join(''), id).toBe(w.text);
        for (const [g, s] of w.parts!) {
          expect(known.has(s), `${stage.id}: ${id} uses /${s}/ before it is taught`).toBe(true);
          expect(soundOfGrapheme(g), `${id}: ${g}`).toBe(s);
        }
      }
    });
  });

  it('builds a varied trail stage: listening, blending, building and more', () => {
    PLAYABLE_STAGES.forEach((_, i) => {
      const steps = buildTrailSteps(i, 'standard', seededRng(i + 1));
      const types = new Set(steps.map((s) => s.type));
      expect(types.has('sound-match')).toBe(true);
      expect(types.has('blend')).toBe(true);
      expect(steps.length).toBeGreaterThanOrEqual(5);
      for (const s of steps) expect(() => buildQuestion(s, { save: defaultSave(), difficulty: 'standard', rng: seededRng(3) })).not.toThrow();
    });
  });
});

// ================================================================================================
describe('Letter Safari: questions and distractors', () => {
  function questions(type: 'find-letter' | 'match-case' | 'sound-match' | 'first-sound' | 'find-object', difficulty: Difficulty, save = defaultSave()) {
    const out: { letter: string; q: Question }[] = [];
    for (const l of LETTERS) for (let seed = 1; seed <= 12; seed++) {
      const variant = seed % 2 ? 'upper' : 'lower';
      out.push({ letter: l.id, q: buildQuestion({ type, target: l.id, variant }, { save, difficulty, rng: seededRng(seed * 31 + l.id.charCodeAt(0)) }, seed) });
    }
    return out;
  }
  const choicesOf = (q: Question) => ('choices' in q ? q.choices : []);

  it('always has exactly one right answer and the right number of choices', () => {
    for (const d of DIFFS) {
      for (const type of ['find-letter', 'match-case', 'sound-match', 'first-sound', 'find-object'] as const) {
        for (const { letter, q } of questions(type, d)) {
          const c = choicesOf(q);
          expect(c.filter((x) => x.correct), `${type} ${letter}`).toHaveLength(1);
          expect(new Set(c.map((x) => x.id)).size).toBe(c.length);
          expect(c.length).toBe(d === 'beginner' ? 2 : type === 'find-object' && d === 'standard' ? 3 : 4);
        }
      }
    }
  });

  it('never offers two letters that make the same sound in a sound question (c/k, x/s, q/k...)', () => {
    for (const d of DIFFS) {
      for (const type of ['sound-match', 'first-sound'] as const) {
        for (const { letter, q } of questions(type, d)) {
          for (const c of choicesOf(q)) if (!c.correct) expect(lettersClash(c.id, letter), `${type} ${letter} offered ${c.id}`).toBe(false);
        }
      }
    }
  });

  it('never offers a picture that starts with the same sound in "find something that starts with"', () => {
    for (const d of DIFFS) {
      for (const { letter, q } of questions('find-object', d)) {
        const l = LETTER_BY_ID[letter];
        for (const c of choicesOf(q)) {
          const w = WORD_BY_ID[c.id];
          if (c.correct) {
            expect(l.position === 'end' ? w.ends : w.starts, `${letter}: ${c.id}`).toBe(l.sounds[0]);
          } else if (l.position === 'end') {
            expect(soundsClash(w.ends ?? '', l.sounds[0]), `${letter}: ${c.id}`).toBe(false);
          } else {
            expect(soundsClash(w.starts, l.sounds[0]), `${letter}: ${c.id}`).toBe(false);
          }
        }
      }
    }
  });

  it('keeps look-alike letters (b/d, p/q, m/w...) away on Beginner, and brings them in on Challenge', () => {
    for (const { letter, q } of questions('find-letter', 'beginner')) {
      const l = LETTER_BY_ID[letter];
      for (const c of choicesOf(q)) if (!c.correct) expect(l.confusable, `${letter} offered ${c.id}`).not.toContain(c.id);
    }
    const bOnChallenge = questions('find-letter', 'challenge').filter((x) => x.letter === 'b');
    const offered = new Set(bOnChallenge.flatMap((x) => choicesOf(x.q).map((c) => c.id)));
    expect([...offered].some((id) => ['d', 'p', 'q'].includes(id))).toBe(true);
  });

  it('on Standard, look-alikes appear only once the letter is going well', () => {
    const early = questions('find-letter', 'standard').filter((x) => x.letter === 'b');
    for (const { q } of early) for (const c of choicesOf(q)) if (!c.correct) expect(['d', 'p', 'q']).not.toContain(c.id);
    const save = defaultSave();
    for (const skill of ['upper', 'lower'] as SkillId[]) {
      recordSkill(save, 'b', skill, true, T0);
      recordSkill(save, 'b', skill, true, T0 + 1);
    }
    const later = questions('find-letter', 'standard', save).filter((x) => x.letter === 'b');
    expect(later.some(({ q }) => choicesOf(q).some((c) => ['d', 'p', 'q'].includes(c.id)))).toBe(true);
  });
});

// ================================================================================================
describe('Letter Safari: mastery and spaced review', () => {
  it('moves a skill through Learning, Practising and Confident only with spaced success', () => {
    const save = defaultSave();
    expect(skillState(undefined)).toBe('not-introduced');
    let t = T0;
    let rec = recordSkill(save, 'a', 'sound', true, t);
    expect(skillState(rec)).toBe('learning');
    // Ten right answers in one sitting cannot make a skill "confident".
    for (let i = 0; i < 10; i++) rec = recordSkill(save, 'a', 'sound', true, (t += 1000));
    expect(rec.box).toBe(2);
    expect(skillState(rec)).toBe('practising');
    // Coming back when it is due, on later days, does.
    for (let i = 0; i < 3; i++) {
      t = rec.due + HOUR;
      rec = recordSkill(save, 'a', 'sound', true, t);
    }
    expect(rec.box).toBe(5);
    expect(skillState(rec)).toBe('confident');
    // Needing help steps it back one box (not to zero), and brings the review sooner.
    rec = recordSkill(save, 'a', 'sound', false, t + 1);
    expect(rec.box).toBe(4);
    expect(rec.due).toBe(t + 1 + REVIEW_INTERVALS[4]);
  });

  /** A child who reliably knows A, B and C but keeps missing D and G. */
  function mixedChild(): SafariSave {
    const save = defaultSave();
    let t = T0 - 20 * DAY;
    const skills: SkillId[] = ['upper', 'lower', 'name', 'sound', 'firstSound'];
    for (let day = 0; day < 6; day++) {
      t = T0 - (20 - day * 3) * DAY;
      for (const l of ['a', 'b', 'c']) for (const s of skills) recordSkill(save, l, s, true, t + day);
      for (const l of ['d', 'g']) for (const s of skills) recordSkill(save, l, s, day % 3 === 0, t + day);
    }
    return save;
  }

  it('ranks D and G as needing practice ahead of A, B and C', () => {
    const save = mixedChild();
    expect(letterState(save, 'a')).toBe('confident');
    expect(['learning', 'practising']).toContain(letterState(save, 'd'));
    const ranked = reviewCandidates(save, T0).map((c) => c.letter);
    expect(ranked.slice(0, 2).sort()).toEqual(['d', 'g']);
    expect(lettersNeedingPractice(save, T0)).toEqual(expect.arrayContaining(['d', 'g']));
    expect(lettersNeedingPractice(save, T0)).not.toContain('a');
  });

  it('brings D and G back far more often in missions and Ranger Patrol', () => {
    const save = mixedChild();
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 200; seed++) {
      for (const s of buildPracticeSteps(save, T0, seededRng(seed))) count[s.target] = (count[s.target] ?? 0) + 1;
      const review = buildMissionSteps(save, 'e', 'standard', T0, seededRng(seed)).find((s) => s.review);
      if (review) count[review.target] = (count[review.target] ?? 0) + 1;
    }
    const weak = (count.d ?? 0) + (count.g ?? 0);
    const strong = (count.a ?? 0) + (count.b ?? 0) + (count.c ?? 0);
    expect(weak).toBeGreaterThan(strong * 2);
    expect(strong).toBeGreaterThan(0); // known letters still come round now and then
  });

  it('slips review into a mission as one step, before the final activity, without turning it into a test', () => {
    const save = mixedChild();
    const steps = buildMissionSteps(save, 'e', 'standard', T0, seededRng(4));
    const reviews = steps.filter((s) => s.review);
    expect(reviews).toHaveLength(1);
    expect(steps[0]).toMatchObject({ type: 'meet', target: 'e' });
    expect(steps[steps.length - 1].target).toBe('e');
    expect(buildMissionSteps(defaultSave(), 'a', 'standard', T0, seededRng(1)).some((s) => s.review)).toBe(false);
  });

  it('adds a word-building step on Challenge', () => {
    expect(buildMissionSteps(defaultSave(), 'a', 'challenge', T0, seededRng(1)).some((s) => s.type === 'build-word')).toBe(true);
    expect(buildMissionSteps(defaultSave(), 'a', 'beginner', T0, seededRng(1)).some((s) => s.type === 'build-word')).toBe(false);
  });
});

// ================================================================================================
describe('Letter Safari: progression and rewards', () => {
  it('gives 1 to 3 stars and never zero', () => {
    expect(starsFor([1, 1, 1, 1])).toBe(3);
    expect(starsFor([1, 1, 0, 1])).toBe(2);
    expect(starsFor([0, 0, 0, 0])).toBe(1);
  });

  it('discovers the animal on the first mission, and keeps the best stars', () => {
    const save = defaultSave();
    const first = completeMission(save, 'a', [0, 0, 1, 0]);
    expect(first.newAnimal).toBe('ant');
    expect(save.discovered).toEqual(['ant']);
    expect(save.unseenAnimals).toEqual(['ant']);
    const again = completeMission(save, 'a', [1, 1, 1, 1]);
    expect(again.newAnimal).toBeNull();
    expect(again.starsGained).toBe(2);
    expect(save.missions.a).toEqual({ best: 3, plays: 2 });
    expect(completeMission(save, 'a', [0, 0]).starsGained).toBe(0);
    expect(save.missions.a.best).toBe(3);
  });

  it('opens new places, the Sound Trail and camp treasures as the child plays', () => {
    const save = defaultSave();
    expect(envUnlocked(save, 'savannah')).toBe(true);
    expect(envUnlocked(save, 'jungle')).toBe(false);
    let opened: string | null = null;
    for (const l of ['a', 'h', 'l', 'e']) opened = completeMission(save, l, [1, 1, 1, 1]).envUnlocked ?? opened;
    expect(opened).toBe('jungle');
    expect(trailUnlocked(save)).toBe(false);
    completeMission(save, 'z', [1]);
    const sixth = completeMission(save, 'v', [1]);
    expect(trailUnlocked(save)).toBe(true);
    expect(sixth.trailOpened).toBe(true);
    expect(sixth.allFound).toBe(false);
    expect(sixth.envCompleted).toBe('savannah');
    expect(sixth.newCampItems).toContain('statue-elephant');
    expect(stageUnlocked(save, 0)).toBe(true);
    expect(stageUnlocked(save, 1)).toBe(false);
    expect(campItemUnlocked(save, 'campfire')).toBe(totalStars(save) >= 3);
    for (const item of CAMP_ITEMS) expect(item.stars ?? 0).toBeGreaterThanOrEqual(0);
  });

  it('always rewards practice, and can open every place for a grown-up', () => {
    const save = defaultSave();
    expect(completePractice(save, [0, 0, 0, 0, 0, 0]).stars).toBeGreaterThanOrEqual(1);
    save.openAll = true;
    for (const e of ENVIRONMENTS) expect(envUnlocked(save, e.id)).toBe(true);
  });

  it('repairs damaged or unknown saves instead of crashing', () => {
    expect(repairSave(null)).toEqual(defaultSave());
    expect(repairSave('nonsense')).toEqual(defaultSave());
    const fixed = repairSave({
      difficulty: 'impossible',
      missions: { a: { best: 9, plays: -3 }, '%': { best: 1 } },
      discovered: ['ant', 'dragon', 'ant', 5],
      unseenAnimals: ['ant', 'lion'],
      skills: { a: { sound: { n: 3, ok: 2, box: 99, due: 'x', last: 0, recent: [1, 0, 'y'] } }, zz: {} },
      practiceStars: -4,
      active: { kind: 'mission', id: 'not-a-letter', steps: [], step: 0, results: [], startedAt: 1 },
    });
    expect(fixed.difficulty).toBe('standard');
    expect(fixed.missions).toEqual({ a: { best: 3, plays: 1 } });
    expect(fixed.discovered).toEqual(['ant']);
    expect(fixed.unseenAnimals).toEqual(['ant']);
    expect(fixed.skills.a.sound?.box).toBeLessThanOrEqual(5);
    expect(fixed.skills.zz).toBeUndefined();
    expect(fixed.practiceStars).toBe(0);
    expect(fixed.active).toBeNull();
  });
});

// ================================================================================================
describe('Letter Safari: tracing', () => {
  /** Follows every stroke along its own centre line, as a careful finger would. */
  function trace(tracker: TraceTracker) {
    let guard = 0;
    while (!tracker.done && guard++ < 50) {
      const s = tracker.current!;
      tracker.down(s.points[0]);
      if (!s.dot) {
        for (const p of s.points) tracker.move(p);
        tracker.up();
      }
    }
    return tracker.done;
  }

  it('every letter, big and small, can be traced to the end on every difficulty', () => {
    for (const l of LETTERS) {
      for (const which of ['upper', 'lower'] as const) {
        for (const d of DIFFS) expect(trace(new TraceTracker(l.trace[which], TOLERANCE[d])), `${l.id} ${which} ${d}`).toBe(true);
      }
    }
  });

  it('every tracing path stays inside the writing box', () => {
    for (const l of LETTERS) {
      for (const which of ['upper', 'lower'] as const) {
        const t = new TraceTracker(l.trace[which], TOLERANCE.standard);
        for (const s of t.strokes) for (const p of s.points) {
          expect(p.x, `${l.id} ${which}`).toBeGreaterThanOrEqual(-10);
          expect(p.x, `${l.id} ${which}`).toBeLessThanOrEqual(110);
          expect(p.y, `${l.id} ${which}`).toBeGreaterThanOrEqual(0);
          expect(p.y, `${l.id} ${which}`).toBeLessThanOrEqual(140);
        }
      }
    }
  });

  it('does not count scribbling far from the letter, and does not jump ahead', () => {
    const t = new TraceTracker(LETTER_BY_ID.l.trace.upper, TOLERANCE.standard);
    t.down({ x: 95, y: 130 });
    t.move({ x: 90, y: 20 });
    expect(t.reached).toBe(0);
    const s = t.current!;
    t.down(s.points[0]);
    t.move(s.points[s.points.length - 1]); // straight to the end of the stroke
    expect(t.stroke).toBe(0);
  });
});

// ================================================================================================
describe('Letter Safari: the game', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function setup(save?: SafariSave, nickname = 'Robin') {
    const mock = createMockSdk({ gameId: 'letter-safari', player: { nickname } });
    if (save) mock.sdk.progress.save(save);
    const view = render(<LetterSafari sdk={mock.sdk} />);
    return { mock, view, saved: () => mock.sdk.progress.load<SafariSave>()! };
  }

  it('asks a new child to choose an explorer, then shows the title screen', () => {
    const { saved } = setup();
    expect(screen.getByRole('heading', { name: 'Choose your explorer!' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Explorer 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('heading', { name: 'Letter Safari' })).toBeInTheDocument();
    expect(saved().explorer).not.toBeNull();
    expect(saved().sessions).toBe(1);
  });

  it('lights a dot on the map for each animal found', () => {
    const { view } = setup({ ...defaultSave(), explorer: PRESET_EXPLORERS[1], discovered: ['ant', 'lion'] });
    fireEvent.click(screen.getByRole('button', { name: /Play/ }));
    expect(view.container.querySelectorAll('.ls-marker--savannah .is-on')).toHaveLength(2);
    expect(view.container.querySelectorAll('.ls-marker__dots .is-on')).toHaveLength(2);
  });

  it('gives every copy of an animal its own gradient ids', () => {
    const { container } = render(<>{[...ANIMAL_ART_IDS, ...ANIMAL_ART_IDS].map((id, i) => <AnimalArt key={i} id={id} />)}</>);
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const used = [...container.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(used.filter((u) => !ids.includes(u))).toEqual([]);
  });

  it('plays a mission step and saves what the child got right straight away', async () => {
    const { saved } = setup({ ...defaultSave(), explorer: PRESET_EXPLORERS[1] });
    fireEvent.click(screen.getByRole('button', { name: /Play/ }));
    fireEvent.click(screen.getByRole('button', { name: /Sunny Savannah/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Hiding place, letter A' }));
    expect(saved().active).toMatchObject({ kind: 'mission', id: 'a', step: 0 });
    expect(screen.getByRole('button', { name: /Big A/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(saved().active?.step).toBe(1);
    // Step 2: find the letter A among other letters.
    const right = await screen.findByRole('button', { name: /^Letter [Aa]$/ });
    await act(async () => {
      fireEvent.click(right);
      await new Promise((r) => setTimeout(r, 1200));
    });
    const after = saved();
    expect(after.active?.step).toBe(2);
    expect(after.totalAnswers).toBe(1);
    expect(after.firstTryAnswers).toBe(1);
    const skills = after.skills.a;
    expect(Object.values(skills).some((r) => r.n === 1 && r.ok === 1)).toBe(true);
  });

  it('offers to continue an unfinished mission after the game is closed', () => {
    const save = defaultSave();
    save.explorer = PRESET_EXPLORERS[2];
    save.active = { kind: 'mission', id: 'h', steps: [{ type: 'meet', target: 'h' }, { type: 'find-letter', target: 'h', variant: 'upper' }], step: 1, results: [], startedAt: T0 };
    setup(repairSave(save));
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    expect(screen.getByText('Letter Hh')).toBeInTheDocument();
    expect(screen.getByText(/Find the big letter H/)).toBeInTheDocument();
  });

  it("keeps each child's safari separate and saves only through the hub", () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    const one = setup(undefined, 'Ari');
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    one.view.unmount();
    const two = setup(undefined, 'Bo');
    expect(screen.getByRole('heading', { name: 'Choose your explorer!' })).toBeInTheDocument();
    expect(two.saved().explorer).toBeNull();
    expect(one.saved().explorer).not.toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('follows hub pause and calm-motion settings', () => {
    const { mock, view } = setup();
    const root = view.container.querySelector('.letter-safari')!;
    expect(root.classList.contains('ls--calm')).toBe(true); // the mock hub has reduced motion on
    act(() => mock.pause());
    expect(root.classList.contains('ls--paused')).toBe(true);
    act(() => mock.resume());
    expect(root.classList.contains('ls--paused')).toBe(false);
    act(() => mock.setSettings({ reducedMotion: false }));
    expect(root.classList.contains('ls--calm')).toBe(false);
  });

  it('keeps the grown-ups area behind a question, and has no links, shop or timers', () => {
    const { view } = setup({ ...defaultSave(), explorer: PRESET_EXPLORERS[0] });
    expect(view.container.querySelector('a[href]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Progress/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Grown-ups' }));
    const gate = screen.getByRole('dialog', { name: 'Grown-ups only' });
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const digits = () => within(gate).getByText(/^\w+( - \w+){3}$/).textContent!.split(' - ').map((w) => String(words.indexOf(w)));
    const type = (ds: string[]) => ds.forEach((d) => fireEvent.click(within(gate).getByRole('button', { name: d })));
    type(digits().reverse());
    expect(within(gate).getByRole('alert')).toBeInTheDocument();
    type(digits());
    expect(screen.getByText(/Robin's progress/)).toBeInTheDocument();
    expect(screen.getByText(/There are no timers and no lives/)).toBeInTheDocument();
    expect(view.container.textContent).not.toMatch(/buy|purchase|\$\d/i);
  });
});

describe('Letter Safari: audio across remounts', () => {
  // jsdom has no Web Audio, so a small stand-in records which contexts were opened and closed.
  class FakeAudioContext {
    static made: FakeAudioContext[] = [];
    state = 'suspended';
    closed = false;
    currentTime = 0;
    destination = {};
    constructor() {
      FakeAudioContext.made.push(this);
    }
    createGain() {
      return { gain: { value: 1, setTargetAtTime() {} }, connect() {}, disconnect() {} };
    }
    resume() {
      return Promise.resolve();
    }
    suspend() {
      return Promise.resolve();
    }
    close() {
      this.closed = true;
      return Promise.resolve();
    }
  }

  beforeEach(() => {
    FakeAudioContext.made = [];
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('reopens its audio after being disposed', () => {
    const audio = new SafariAudio();
    expect(audio.available).toBe(false);
    audio.open();
    expect(audio.available).toBe(true);
    audio.dispose();
    expect(audio.available).toBe(false);
    audio.open();
    expect(audio.available).toBe(true);
    expect(FakeAudioContext.made.filter((c) => !c.closed)).toHaveLength(1);
  });

  it('still has working audio after StrictMode mounts the game twice', () => {
    const mock = createMockSdk({ gameId: 'letter-safari', player: { nickname: 'Robin' } });
    render(
      <StrictMode>
        <LetterSafari sdk={mock.sdk} />
      </StrictMode>,
    );
    expect(FakeAudioContext.made.filter((c) => !c.closed)).toHaveLength(1);
    cleanup();
    expect(FakeAudioContext.made.filter((c) => !c.closed)).toHaveLength(0);
  });
});
