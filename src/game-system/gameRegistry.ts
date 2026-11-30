import { buildRegistry, entriesFromGlob } from './registry';
import { devGames } from './devGames';

/**
 * The hub's game catalogue, discovered automatically at build time.
 *
 * Any folder in src/games/ that contains a `game.config.ts` is registered.
 * Only the small config files are bundled with the launcher; each game's code
 * is a separate chunk loaded through its `load()` function when it is opened.
 */
const games = import.meta.glob('../games/*/game.config.ts', { eager: true, import: 'default' });

export const registry = buildRegistry([...entriesFromGlob(games), ...entriesFromGlob(devGames)]);

if (registry.errors.length) {
  for (const error of registry.errors) console.error(`[games] ${error}`);
}
