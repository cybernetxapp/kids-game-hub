import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'tiny-tails',
  title: 'Tiny Tails: Virtual Pet Life',
  description: 'Hatch a tiny pet and look after it every day. It keeps living even when the game is closed!',
  thumbnail,
  category: 'creative',
  ageRange: { min: 4, max: 10 },
  version: '1.0.0',
  status: 'available',
  orientation: 'any',
  theme: { background: '#FFB8D2', accent: '#BFA0FF' },
  order: 6,
  load: () => import('./index'),
});
