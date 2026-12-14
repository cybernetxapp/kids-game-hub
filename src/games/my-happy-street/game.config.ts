import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'my-happy-street',
  title: 'My Happy Street',
  description: 'Create friends, dress them up, decorate their homes and play together on your street!',
  thumbnail,
  category: 'creative',
  ageRange: { min: 4, max: 9 },
  version: '2.0.0',
  status: 'available',
  // The street and rooms are wide scenes, so (like Hop Dash) the hub locks landscape or shows
  // its "turn your phone" prompt.
  orientation: 'landscape',
  theme: { background: '#FFB8D6', accent: '#FF7DB8' },
  order: 2,
  load: () => import('./index'),
});
