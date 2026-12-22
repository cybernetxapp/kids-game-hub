/**
 * Tiny Tails data model.
 *
 * Everything here is plain JSON so it can be saved through `sdk.progress` exactly as it is.
 * All needs are 0..100 where HIGHER IS BETTER (a full tummy is 100, a hungry pet is near 0).
 */

export type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'senior';
export const STAGES: Stage[] = ['egg', 'baby', 'child', 'teen', 'adult', 'senior'];

export type Personality = 'playful' | 'sleepy' | 'curious' | 'shy' | 'mischievous' | 'affectionate' | 'energetic' | 'calm';

/** The four grown-up forms every species can become. */
export type FormId = 'star' | 'sporty' | 'dreamy' | 'scamp';
export const FORMS: FormId[] = ['star', 'sporty', 'dreamy', 'scamp'];

export type CareMode = 'classic' | 'gentle';
export type LifePace = 'normal' | 'relaxed';

/** Things the pet can call about. */
export type CallKind = 'hungry' | 'sad' | 'poop' | 'sick' | 'tired' | 'lights' | 'attention' | 'cheeky';

/** How the pet is misbehaving, when it is. */
export type MischiefKind = 'fake-call' | 'fussy' | 'mess';

export type PatternId = 'none' | 'spots' | 'stripes' | 'hearts' | 'stars';
export type EyeStyle = 'round' | 'sparkle' | 'lashes' | 'button';

export interface Needs {
  /** Tummy: 100 = full, 0 = starving. */
  fullness: number;
  happy: number;
  energy: number;
  /** Cleanliness of the pet and its room. */
  hygiene: number;
  health: number;
  discipline: number;
  /** Playful "bounce" measure: 50 is just right, high = roly-poly, low = super sporty. */
  weight: number;
}

export interface Look {
  palette: number;
  pattern: PatternId;
  eyes: EyeStyle;
}

export type WearSlot = 'hat' | 'face' | 'neck' | 'body' | 'sleep' | 'effect';
export type Wear = Partial<Record<WearSlot, string>>;

export interface Alert {
  /** Absolute timestamp (ms) the pet started calling. */
  since: number;
  /** True once ignoring this call has been counted as a care mistake. */
  counted: boolean;
}

/** Per-stage care record used to decide how the pet evolves. Reset at every stage change. */
export interface StageCare {
  /** Awake hours lived in this stage. */
  hours: number;
  /** Sum over awake hours of the "care score" (0..100). careSum / hours = average care. */
  careSum: number;
  mistakes: number;
  plays: number;
  /** Hours slept with the lights off. */
  sleepGood: number;
  /** Hours slept in total. */
  sleepTotal: number;
  taught: number;
  missedTeach: number;
}

export interface Totals {
  meals: number;
  snacks: number;
  plays: number;
  games: number;
  cleans: number;
  cures: number;
  taught: number;
  pets: number;
  mistakes: number;
  nightsLightsOff: number;
  sicknesses: number;
}

export interface HistoryEntry {
  stage: Stage;
  form: FormId | null;
  /** Absolute timestamp of the change. */
  at: number;
  /** Pet age (ms) at the change. */
  ageMs: number;
  /** Plain-language reason shown on the evolution screen and in the Pet Book. */
  why?: string;
}

export interface PetState {
  id: string;
  species: string;
  name: string;
  look: Look;
  wear: Wear;
  /** Absolute timestamp the egg was chosen. */
  bornAt: number;
  /** Real time lived (ms). Advances in real time while alive, including while the game is closed. */
  ageMs: number;
  stage: Stage;
  form: FormId | null;
  /** The ONLY clock the simulation trusts: the absolute time this state is correct for. */
  lastUpdatedAt: number;
  needs: Needs;
  asleep: boolean;
  sleepKind: 'night' | 'nap' | null;
  lightsOn: boolean;
  /** How long (hours) the lights have been off while the pet was awake. */
  darkAwakeHours: number;
  poops: number;
  /** Hours of digestion since the last poop. */
  poopTimer: number;
  /** 0 = well, 1 = poorly (a cold), 2 = very poorly. */
  sick: 0 | 1 | 2;
  sickHours: number;
  /** Doses of medicine still needed. */
  medsNeeded: number;
  /** Builds up from mess, hunger and sadness; at GERMS_SICK the pet catches a cold. */
  germs: number;
  /** Recent snacks; too many at once gives a tummy ache. Decays over time. */
  snackLoad: number;
  alerts: Partial<Record<CallKind, Alert>>;
  /** Present while the pet is being cheeky (needs gentle teaching). */
  mischief: { kind: MischiefKind; since: number } | null;
  /** Awake hours until the pet next wants attention / gets cheeky. */
  attentionIn: number;
  mischiefIn: number;
  /**
   * How much friendship the next few cuddles, meals and games can still earn at full value. It
   * refills with time, so a bond is built over days rather than by tapping quickly.
   */
  bondFresh: number;
  /** Set when the device clock jumped far back: the latest time this pet had already lived to. */
  clockPeak?: number;
  /** 0..100. Levels at every 20. Never drops below the level already reached. */
  bond: number;
  /** Gentle Mode only: worn out and resting until cared for. */
  weak: boolean;
  /** Set when the pet has passed away (Classic Mode). */
  passed: { at: number; cause: 'neglect' | 'illness' } | null;
  care: StageCare;
  totals: Totals;
  history: HistoryEntry[];
  /** Deterministic random state (mulberry32 seed). */
  rng: number;
  /** Local day key of the last night the lights were left on (counts once per night). */
  lightsNight: string | null;
  /** Local day key of the last night the lights went off (for the achievement). */
  darkNight: string | null;
  /** Highest bond level reached (for unlocks). */
  bondLevel: number;
}

export interface MemorialEntry {
  id: string;
  name: string;
  species: string;
  look: Look;
  wear: Wear;
  stage: Stage;
  form: FormId | null;
  bornAt: number;
  endedAt: number;
  ageMs: number;
  /** "passed" after neglect/illness in Classic Mode; "retired" for a happy send-off. */
  ending: 'passed' | 'retired';
  bondLevel: number;
  totals: Totals;
  history: HistoryEntry[];
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Crop = 'strawberry' | 'carrot' | 'corn';

export interface Plot {
  crop: Crop;
  /** Growth (0..1) at the moment `at`. */
  grown: number;
  /** Absolute timestamp the growth above is correct for. */
  at: number;
  /** Soil stays damp until this time. */
  wetUntil: number;
}

export interface GardenState {
  plots: (Plot | null)[];
  /** Picked food waiting to be eaten: food id -> how many. */
  basket: Record<string, number>;
  /** Plots picked altogether. */
  picked: number;
}

export interface RoomSetup {
  wall: string;
  floor: string;
  bed: string;
  rug: string;
  lamp: string;
  art: string;
  furniture: string;
  window: string;
  toy1: string;
  toy2: string;
}

export interface TinySave {
  v: 1;
  mode: CareMode;
  pace: LifePace;
  /** True once the child has read the Classic Mode explanation. */
  introSeen: boolean;
  coins: number;
  coinsEarned: number;
  pet: PetState | null;
  unlocked: string[];
  /** "species:stage" or "species:form" keys seen. */
  discovered: string[];
  owned: string[];
  room: RoomSetup;
  garden: GardenState;
  /** Which edition of the default room this save has been given. */
  roomEdition: number;
  memorial: MemorialEntry[];
  achievements: string[];
  played: string[];
  settings: { musicOn: boolean; soundOn: boolean };
  petsStarted: number;
  roomChanges: number;
  /** Ids of pet milestone rewards already paid (never paid twice). */
  paid: string[];
}
