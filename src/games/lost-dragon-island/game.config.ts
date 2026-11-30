import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

export default defineGame({
  id: 'lost-dragon-island',
  title: 'Lost Dragon Island',
  description: 'Hatch baby dragons, raise them and bring a magical island back to life!',
  thumbnail,
  category: 'adventure',
  ageRange: { min: 4, max: 10 },
  version: '1.0.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#3FA9D9', accent: '#FFB13D' },
  order: 4,
  load: () => import('./index'),
});
