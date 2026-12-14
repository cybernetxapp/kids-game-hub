import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'critter-chaos',
  title: 'Critter Chaos',
  description: 'Run, dodge and pop hundreds of cheeky critters. Mix your powers and watch them evolve!',
  thumbnail,
  category: 'action',
  ageRange: { min: 5, max: 10 },
  version: '1.2.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#7CC25A', accent: '#FF7A4A' },
  order: 7,
  load: () => import('./index'),
});
