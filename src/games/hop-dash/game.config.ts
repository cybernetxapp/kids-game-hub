import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

export default defineGame({
  id: 'hop-dash',
  title: 'Hop Dash',
  description: 'Tap to hop over spikes and gaps in time with the music!',
  thumbnail,
  category: 'action',
  ageRange: { min: 4, max: 10 },
  version: '1.0.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#4FB3FF', accent: '#FFC23D' },
  order: 1,
  load: () => import('./index'),
});
