import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

export default defineGame({
  id: 'deep-sea-catch',
  title: 'Deep Sea Catch',
  description: 'Drop your line, dive deep and catch rare and glowing fish!',
  thumbnail,
  category: 'adventure',
  ageRange: { min: 4, max: 10 },
  version: '1.0.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#1477BF', accent: '#FFC83A' },
  order: 3,
  load: () => import('./index'),
});
