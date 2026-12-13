import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'hop-dash',
  title: 'Hop Dash',
  description: 'Tap to hop over spikes and gaps in time with the music!',
  thumbnail,
  category: 'action',
  ageRange: { min: 4, max: 10 },
  version: '1.1.0',
  status: 'available',
  orientation: 'landscape',
  theme: { background: '#4FB3FF', accent: '#6FE04A' },
  order: 1,
  load: () => import('./index'),
});
