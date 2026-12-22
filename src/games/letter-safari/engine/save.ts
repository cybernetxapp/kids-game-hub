import { ANIMAL_BY_ID } from '../data/animals';
import { LETTER_BY_ID } from '../data/letters';
import type { ActivityStep } from '../data/missions';
import { ACCESSORIES, CAMP_ITEM_BY_ID, HAIR_STYLES, HATS, PRESET_EXPLORERS, type ExplorerLook } from '../data/rewards';
import { PHONICS_STAGES } from '../data/sequence';
import { WORD_BY_ID } from '../data/words';
import { defaultSave } from './progress';
import { buildQuestion, seededRng } from './questions';
import { SKILLS, type ActiveRun, type Difficulty, type SafariSave, type SkillRecord } from './types';

/**
 * Loading saved progress safely.
 *
 * Saves come from the hub's per-child storage (sdk.progress), so every child has their own.
 * Anything missing, unknown or malformed is repaired rather than trusted, so an old or damaged
 * save can never crash the game; unknown letters, animals and items are dropped.
 */

const DIFFICULTIES: Difficulty[] = ['beginner', 'standard', 'challenge'];
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

function repairSkill(x: unknown): SkillRecord | null {
  if (!isObj(x)) return null;
  return {
    n: Math.max(0, num(x.n)),
    ok: Math.max(0, num(x.ok)),
    box: Math.min(5, Math.max(0, Math.round(num(x.box)))),
    due: num(x.due),
    last: num(x.last),
    recent: Array.isArray(x.recent) ? x.recent.filter((r) => r === 0 || r === 1).slice(-6) : [],
  };
}

function repairExplorer(x: unknown): ExplorerLook | null {
  if (!isObj(x)) return null;
  const base = PRESET_EXPLORERS[0];
  const out = { ...base };
  const allowed: Partial<Record<keyof ExplorerLook, readonly string[]>> = { hairStyle: HAIR_STYLES, hat: HATS, accessory: ACCESSORIES };
  for (const k of Object.keys(base) as (keyof ExplorerLook)[]) {
    const v = x[k];
    if (typeof v === 'string' && (allowed[k]?.includes(v) ?? true)) (out as Record<string, string>)[k] = v;
  }
  return out;
}

/** True if the game can really play this step (the activity, letter and word all still exist). */
function playable(x: unknown): x is ActivityStep {
  if (!isObj(x) || typeof x.target !== 'string') return false;
  const step = x as unknown as ActivityStep;
  if ((step.type === 'blend' || step.type === 'build-word') && !WORD_BY_ID[step.target]?.parts) return false;
  try {
    return !!buildQuestion(step, { save: defaultSave(), difficulty: 'standard', rng: seededRng(1) });
  } catch {
    return false;
  }
}

function repairRun(x: unknown): ActiveRun | null {
  if (!isObj(x) || !Array.isArray(x.steps) || !x.steps.length) return null;
  if (x.kind !== 'mission' && x.kind !== 'trail' && x.kind !== 'practice') return null;
  const step = Math.max(0, Math.round(num(x.step)));
  if (step >= x.steps.length) return null;
  if (x.kind === 'mission' && !LETTER_BY_ID[String(x.id)]) return null;
  if (!x.steps.every(playable)) return null;
  return {
    kind: x.kind,
    id: String(x.id),
    steps: x.steps as ActiveRun['steps'],
    step,
    results: Array.isArray(x.results) ? x.results.filter((r) => r === 0 || r === 1) : [],
    startedAt: num(x.startedAt),
  };
}

export function repairSave(raw: unknown): SafariSave {
  const save = defaultSave();
  if (!isObj(raw)) return save;
  save.explorer = repairExplorer(raw.explorer);
  if (DIFFICULTIES.includes(raw.difficulty as Difficulty)) save.difficulty = raw.difficulty as Difficulty;
  save.slow = raw.slow === true;
  save.openAll = raw.openAll === true;

  if (isObj(raw.missions)) {
    for (const [k, v] of Object.entries(raw.missions)) {
      if (LETTER_BY_ID[k] && isObj(v)) save.missions[k] = { best: Math.min(3, Math.max(1, num(v.best, 1))), plays: Math.max(1, num(v.plays, 1)) };
    }
  }
  const stageIds = new Set(PHONICS_STAGES.map((s) => s.id));
  if (isObj(raw.trail)) {
    for (const [k, v] of Object.entries(raw.trail)) {
      if (stageIds.has(k) && isObj(v)) save.trail[k] = { best: Math.min(3, Math.max(1, num(v.best, 1))), plays: Math.max(1, num(v.plays, 1)) };
    }
  }
  save.practiceStars = Math.max(0, Math.round(num(raw.practiceStars)));
  if (Array.isArray(raw.discovered)) save.discovered = [...new Set(raw.discovered.filter((a): a is string => typeof a === 'string' && !!ANIMAL_BY_ID[a]))];
  if (Array.isArray(raw.unseenAnimals)) save.unseenAnimals = raw.unseenAnimals.filter((a): a is string => typeof a === 'string' && save.discovered.includes(a));

  if (isObj(raw.skills)) {
    for (const [letter, rec] of Object.entries(raw.skills)) {
      if (!LETTER_BY_ID[letter] || !isObj(rec)) continue;
      for (const s of SKILLS) {
        const r = repairSkill(rec[s]);
        if (r) save.skills[letter] = { ...save.skills[letter], [s]: r };
      }
    }
  }
  if (isObj(raw.words)) {
    for (const [w, rec] of Object.entries(raw.words)) {
      if (WORD_BY_ID[w] && isObj(rec)) save.words[w] = { blended: Math.max(0, num(rec.blended)), built: Math.max(0, num(rec.built)), attempts: Math.max(0, num(rec.attempts)) };
    }
  }
  if (isObj(raw.confusions)) {
    for (const [k, v] of Object.entries(raw.confusions)) if (/^[a-z]{1,2}>[a-z]{1,2}$/.test(k)) save.confusions[k] = Math.max(0, num(v));
  }
  if (isObj(raw.camp)) {
    const placed = isObj(raw.camp.placed) ? raw.camp.placed : {};
    save.camp.placed = {};
    for (const [spot, id] of Object.entries(placed)) if (typeof id === 'string' && CAMP_ITEM_BY_ID[id] && /^\d+$/.test(spot)) save.camp.placed[spot] = id;
    if (Array.isArray(raw.camp.seen)) save.camp.seen = raw.camp.seen.filter((id): id is string => typeof id === 'string' && !!CAMP_ITEM_BY_ID[id]);
  }
  save.active = repairRun(raw.active);
  save.sessions = Math.max(0, Math.round(num(raw.sessions)));
  save.totalAnswers = Math.max(0, Math.round(num(raw.totalAnswers)));
  save.firstTryAnswers = Math.max(0, Math.min(save.totalAnswers, Math.round(num(raw.firstTryAnswers))));
  return save;
}
