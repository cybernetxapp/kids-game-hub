import type { GameCategory, GameDefinition, GameSection, GameStatus, OrientationPreference } from './types';

export const GAME_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STATUSES: GameStatus[] = ['available', 'coming-soon', 'hidden'];
const ORIENTATIONS: OrientationPreference[] = ['any', 'portrait', 'landscape'];
export const CATEGORIES: Record<GameCategory, { label: string; emoji: string }> = {
  puzzle: { label: 'Puzzle', emoji: '🧩' },
  learning: { label: 'Learning', emoji: '📚' },
  creative: { label: 'Creative', emoji: '🎨' },
  action: { label: 'Action', emoji: '⚡' },
  music: { label: 'Music', emoji: '🎵' },
  memory: { label: 'Memory', emoji: '🧠' },
  adventure: { label: 'Adventure', emoji: '🗺️' },
  other: { label: 'Fun', emoji: '✨' },
};

export const SECTIONS: Record<GameSection, { label: string; emoji: string }> = {
  fun: { label: 'Fun & Games', emoji: '🎮' },
  learning: { label: 'Learning', emoji: '📚' },
};
export const SECTION_IDS = Object.keys(SECTIONS) as GameSection[];

/** The library tab a game belongs in (see `GameDefinition.section`). */
export function sectionOf(game: Pick<GameDefinition, 'section' | 'category'>): GameSection {
  return game.section ?? (game.category === 'learning' ? 'learning' : 'fun');
}

export interface RegistryEntry {
  /** Path the config was discovered at, used for helpful error messages. */
  source: string;
  definition: unknown;
}

export interface GameRegistry {
  /** Every valid game, sorted for display (includes hidden ones). */
  all: readonly GameDefinition[];
  /** Games children can see in the library: available first, then coming soon. */
  visible: readonly GameDefinition[];
  get(id: string): GameDefinition | undefined;
  /** Visible games in one library tab. */
  inSection(section: GameSection): readonly GameDefinition[];
  /** Problems found while registering. Invalid games are skipped, never crash the hub. */
  errors: readonly string[];
}

/** Returns a list of problems with a game definition (empty when valid). */
export function validateGameDefinition(def: unknown, folderName?: string): string[] {
  const problems: string[] = [];
  if (!def || typeof def !== 'object') return ['config must default-export defineGame({...})'];
  const d = def as Partial<Record<keyof GameDefinition, unknown>>;
  const str = (k: keyof GameDefinition) => typeof d[k] === 'string' && (d[k] as string).trim().length > 0;

  if (!str('id')) problems.push('"id" is required');
  else if (!GAME_ID_PATTERN.test(d.id as string)) problems.push(`"id" must be kebab-case (got "${String(d.id)}")`);
  else if (folderName && folderName !== d.id) problems.push(`"id" ("${String(d.id)}") must match its folder name ("${folderName}")`);

  if (!str('title')) problems.push('"title" is required');
  if (!str('description')) problems.push('"description" is required');
  if (!str('thumbnail')) problems.push('"thumbnail" is required');
  if (!str('version')) problems.push('"version" is required');
  if (typeof d.category !== 'string' || !(d.category in CATEGORIES))
    problems.push(`"category" must be one of: ${Object.keys(CATEGORIES).join(', ')}`);
  if (!STATUSES.includes(d.status as GameStatus)) problems.push(`"status" must be one of: ${STATUSES.join(', ')}`);
  if (d.orientation !== undefined && !ORIENTATIONS.includes(d.orientation as OrientationPreference))
    problems.push(`"orientation" must be one of: ${ORIENTATIONS.join(', ')}`);
  if (d.section !== undefined && !SECTION_IDS.includes(d.section as GameSection))
    problems.push(`"section" must be one of: ${SECTION_IDS.join(', ')}`);
  if (typeof d.load !== 'function') problems.push('"load" must be a function: () => import(\'./index\')');

  if (d.ageRange !== undefined) {
    const a = d.ageRange as { min?: unknown; max?: unknown };
    if (typeof a?.min !== 'number' || a.min < 0) problems.push('"ageRange.min" must be a number');
    else if (a.max !== undefined && (typeof a.max !== 'number' || a.max < a.min))
      problems.push('"ageRange.max" must be a number no smaller than min');
  }
  return problems;
}

function folderOf(source: string): string | undefined {
  // ".../games/<folder>/game.config.ts"
  const parts = source.split('/');
  return parts.length >= 2 ? parts[parts.length - 2] : undefined;
}

function sortGames(a: GameDefinition, b: GameDefinition): number {
  const rank = (g: GameDefinition) => (g.status === 'available' ? 0 : 1);
  return rank(a) - rank(b) || (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title);
}

export function buildRegistry(entries: RegistryEntry[]): GameRegistry {
  const errors: string[] = [];
  const byId = new Map<string, GameDefinition>();

  for (const { source, definition } of entries) {
    const problems = validateGameDefinition(definition, folderOf(source));
    if (problems.length) {
      errors.push(`${source}: ${problems.join('; ')}`);
      continue;
    }
    const def = definition as GameDefinition;
    if (byId.has(def.id)) {
      errors.push(`${source}: duplicate game id "${def.id}" (already registered); skipped`);
      continue;
    }
    byId.set(def.id, Object.freeze({ orientation: 'any', ...def, section: sectionOf(def) }));
  }

  const all = [...byId.values()].sort(sortGames);
  const visible = all.filter((g) => g.status !== 'hidden');
  return {
    all,
    visible,
    inSection: (section) => visible.filter((g) => g.section === section),
    get: (id) => byId.get(id),
    errors,
  };
}

/** Converts the result of `import.meta.glob(..., { eager: true, import: 'default' })` into entries. */
export function entriesFromGlob(modules: Record<string, unknown>): RegistryEntry[] {
  return Object.entries(modules).map(([source, definition]) => ({ source, definition }));
}

export function formatAgeRange(range?: { min: number; max?: number }): string | null {
  if (!range) return null;
  if (range.max === undefined) return `Ages ${range.min}+`;
  if (range.max === range.min) return `Age ${range.min}`;
  return `Ages ${range.min}–${range.max}`;
}
