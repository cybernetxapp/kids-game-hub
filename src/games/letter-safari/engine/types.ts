import type { ExplorerLook } from '../data/rewards';
import type { ActivityStep } from '../data/missions';

export type Difficulty = 'beginner' | 'standard' | 'challenge';

/** The separately tracked letter skills. */
export type SkillId =
  /** Recognising the uppercase form. */
  | 'upper'
  /** Recognising the lowercase form. */
  | 'lower'
  /** Linking the spoken letter name to the letter. */
  | 'name'
  /** Linking the letter to its sound. */
  | 'sound'
  /** Hearing the letter's sound at the start (or end) of a word. */
  | 'firstSound'
  /** Tracing / writing practice. */
  | 'trace';

export const SKILLS: SkillId[] = ['upper', 'lower', 'name', 'sound', 'firstSound', 'trace'];

export type MasteryState = 'not-introduced' | 'learning' | 'practising' | 'confident';

export interface SkillRecord {
  /** Times practised. */
  n: number;
  /** Times right first time. */
  ok: number;
  /** Spaced-review box 0..5. Rises with right-first-time answers spread over time; falls gently. */
  box: number;
  /** When this skill is next due for review (ms timestamp). */
  due: number;
  /** Last practised (ms timestamp). */
  last: number;
  /** Results of the most recent attempts, newest last (1 = first time, 0 = needed help). */
  recent: number[];
}

export interface WordRecord {
  /** Times blended / built correctly. */
  blended: number;
  built: number;
  attempts: number;
}

/** A mission or trip in progress, so a child can close the game and carry on later. */
export interface ActiveRun {
  kind: 'mission' | 'trail' | 'practice';
  /** Letter (mission), stage id (trail) or 'practice'. */
  id: string;
  steps: ActivityStep[];
  step: number;
  /** Per finished step: 1 = right first time, 0 = needed help. */
  results: number[];
  startedAt: number;
}

export interface SafariSave {
  v: 1;
  explorer: ExplorerLook | null;
  difficulty: Difficulty;
  /** Slower animations and speech pauses (a grown-up setting). */
  slow: boolean;
  /** Grown-up setting: open every place without waiting. */
  openAll: boolean;
  /** Best stars (1-3) per mission, keyed by letter. */
  missions: Record<string, { best: number; plays: number }>;
  /** Best stars per Sound Trail stage. */
  trail: Record<string, { best: number; plays: number }>;
  /** Stars from practice trips (these only ever go up). */
  practiceStars: number;
  /** Animal ids in the order they were discovered. */
  discovered: string[];
  /** Animals discovered but not yet looked at in the book. */
  unseenAnimals: string[];
  skills: Record<string, Partial<Record<SkillId, SkillRecord>>>;
  words: Record<string, WordRecord>;
  /** How often the child picked `chosen` when the answer was `target` ("b>d": 3). */
  confusions: Record<string, number>;
  camp: { placed: Record<string, string>; seen: string[] };
  active: ActiveRun | null;
  /** Number of times the game has been opened. */
  sessions: number;
  /** Times the child has blended a word correctly (all words). */
  totalAnswers: number;
  firstTryAnswers: number;
}
