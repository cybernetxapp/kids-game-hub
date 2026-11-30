/**
 * Development-only games. Lists the starter template in `npm run dev` so the full
 * launch → save → exit flow can be tried without a real game.
 * Production builds replace this file with devGames.prod.ts (see vite.config.ts),
 * so the template is never shipped to the phone.
 */
export const devGames: Record<string, unknown> = import.meta.glob('../game-template/game.config.ts', {
  eager: true,
  import: 'default',
});
