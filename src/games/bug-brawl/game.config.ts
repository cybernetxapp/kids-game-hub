import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'bug-brawl',
  title: 'Bug Brawl: Backyard Champions',
  description: 'Train real insects, learn their special moves and battle your way to champion!',
  thumbnail,
  category: 'action',
  ageRange: { min: 5, max: 11 },
  version: '2.2.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#5FAE40', accent: '#FFC23A' },
  order: 5,
  load: () => import('./index'),
});
