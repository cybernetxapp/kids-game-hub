import { LETTERS } from '../data/letters';
import type { MasteryState, SafariSave, SkillId, SkillRecord } from './types';
import { SKILLS } from './types';

/**
 * Letter mastery with spaced review.
 *
 * Each letter has six skills tracked separately. A skill climbs through "boxes" 0..5:
 * - Right first time, and the skill was DUE for review: up one box.
 * - Right first time but practised again too soon: counted, but no box change. Repetition within
 *   minutes is not the same as remembering, so confidence needs success spread over time.
 * - Needed help: down ONE box (never back to zero in one go).
 *
 * The box sets when the skill comes back for review. Wobbly skills come back within minutes
 * (inside the same session); confident ones after days.
 */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** How long until a skill in each box is due again. */
export const REVIEW_INTERVALS = [0, 4 * MINUTE, 16 * HOUR, 2 * DAY, 5 * DAY, 12 * DAY];

/** Skills that decide a letter's overall state (tracing is practice, not recognition). */
export const CORE_SKILLS: SkillId[] = ['upper', 'lower', 'name', 'sound', 'firstSound'];

export function emptySkill(): SkillRecord {
  return { n: 0, ok: 0, box: 0, due: 0, last: 0, recent: [] };
}

export function getSkill(save: SafariSave, letter: string, skill: SkillId): SkillRecord {
  return save.skills[letter]?.[skill] ?? emptySkill();
}

/** Records one answer. `firstTry` = right without any hint. Returns the updated record. */
export function recordSkill(save: SafariSave, letter: string, skill: SkillId, firstTry: boolean, now: number): SkillRecord {
  const prev = getSkill(save, letter, skill);
  const rec: SkillRecord = { ...prev, recent: [...prev.recent, firstTry ? 1 : 0].slice(-6) };
  rec.n += 1;
  rec.last = now;
  if (firstTry) {
    rec.ok += 1;
    // Early boxes can climb within a session; later boxes only when actually due.
    if (rec.box < 2 || now >= prev.due) rec.box = Math.min(5, rec.box + 1);
  } else {
    rec.box = Math.max(0, rec.box - 1);
  }
  rec.due = now + REVIEW_INTERVALS[rec.box];
  save.skills[letter] = { ...save.skills[letter], [skill]: rec };
  return rec;
}

export function skillState(rec: SkillRecord | undefined): MasteryState {
  if (!rec || rec.n === 0) return 'not-introduced';
  if (rec.box <= 1) return 'learning';
  if (rec.box <= 3) return 'practising';
  return 'confident';
}

/** Overall state of a letter: the average box of its core skills (unpractised skills count as 0). */
export function letterState(save: SafariSave, letter: string): MasteryState {
  const recs = CORE_SKILLS.map((s) => save.skills[letter]?.[s]);
  if (recs.every((r) => !r || r.n === 0)) return 'not-introduced';
  const avg = recs.reduce((sum, r) => sum + (r?.box ?? 0), 0) / recs.length;
  if (avg >= 3.5) return 'confident';
  if (avg >= 1.5) return 'practising';
  return 'learning';
}

/** 0..1: how much a letter needs practice. Higher = weaker. */
export function weakness(save: SafariSave, letter: string, now: number): number {
  let total = 0;
  let count = 0;
  for (const s of SKILLS) {
    const r = save.skills[letter]?.[s];
    if (!r || r.n === 0) continue;
    count++;
    const recentMiss = r.recent.length ? 1 - r.recent.reduce((a, b) => a + b, 0) / r.recent.length : 0;
    const lowBox = 1 - r.box / 5;
    const overdue = now >= r.due ? Math.min(1, (now - r.due) / (REVIEW_INTERVALS[Math.max(1, r.box)] || MINUTE) + 0.3) : 0;
    total += 0.45 * recentMiss + 0.35 * lowBox + 0.2 * overdue;
  }
  return count ? total / count : 0;
}

/** The skill of a letter that most needs practice right now (lowest box, then most overdue). */
export function weakestSkill(save: SafariSave, letter: string, now: number, allowed: SkillId[] = SKILLS): SkillId {
  let best: SkillId = allowed[0];
  let bestScore = -Infinity;
  for (const s of allowed) {
    const r = getSkill(save, letter, s);
    const score = (5 - r.box) * 2 + (now >= r.due ? 1 : 0) + (r.recent.length && r.recent[r.recent.length - 1] === 0 ? 2 : 0) - (r.n === 0 ? 3 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

export function introducedLetters(save: SafariSave): string[] {
  return LETTERS.map((l) => l.id).filter((id) => letterState(save, id) !== 'not-introduced');
}

/** Records that the child picked `chosen` when the answer was `target`, to tune distractors. */
export function recordConfusion(save: SafariSave, target: string, chosen: string) {
  const key = `${target}>${chosen}`;
  save.confusions[key] = (save.confusions[key] ?? 0) + 1;
}
