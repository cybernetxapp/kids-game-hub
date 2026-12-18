import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'toybox-trouble',
  title: 'Toybox Trouble',
  description: 'Race your toy past ramps, slides and silly surprises to reach the Golden Star!',
  thumbnail,
  category: 'adventure',
  section: 'fun',
  ageRange: { min: 4, max: 10 },
  version: '1.0.0',
  status: 'available',
  orientation: 'any',
  theme: { background: '#FF8A3D', accent: '#FFD447' },
  order: 8,
  load: () => import('./index'),
});
