import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'letter-safari',
  title: 'Letter Safari',
  description: 'Explore the savannah, jungle, ocean and woods, learn letters and sounds, and discover 26 animals!',
  thumbnail,
  category: 'learning',
  section: 'learning',
  ageRange: { min: 4, max: 7 },
  version: '1.1.0',
  status: 'available',
  orientation: 'any',
  theme: { background: '#FFD889', accent: '#35D0A5' },
  order: 1,
  load: () => import('./index'),
});
