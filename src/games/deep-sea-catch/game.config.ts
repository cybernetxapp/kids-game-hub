import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'deep-sea-catch',
  title: 'Deep Sea Catch',
  description: 'Dive for rare and glowing fish, find treasure and fill your own aquarium!',
  thumbnail,
  category: 'adventure',
  ageRange: { min: 4, max: 10 },
  version: '1.3.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#1477BF', accent: '#4FE0F0' },
  order: 3,
  load: () => import('./index'),
});
