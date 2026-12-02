import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

/**
 * Game metadata. The launcher reads this file automatically — no other registration needed.
 * Only this file is bundled with the launcher; the game code in ./index.ts loads when the game opens.
 */
export default defineGame({
  id: 'game-template', // ← must match the folder name (kebab-case)
  title: 'Game Template',
  description: 'Starter template that shows how games talk to the hub.',
  thumbnail,
  category: 'other',
  section: 'fun', // library tab: 'fun' (Fun & Games) | 'learning' (Learning)
  ageRange: { min: 3, max: 8 },
  version: '1.0.0',
  status: 'available', // 'available' | 'coming-soon' | 'hidden'
  orientation: 'any', // 'any' | 'portrait' | 'landscape'
  theme: { background: '#2EC4B6', accent: '#FFC83D' },
  load: () => import('./index'),
});
