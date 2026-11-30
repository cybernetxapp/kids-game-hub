import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

export default defineGame({
  id: 'my-happy-street',
  title: 'My Happy Street',
  description: 'Create friends, dress them up, decorate their homes and play together on your street!',
  thumbnail,
  category: 'creative',
  ageRange: { min: 4, max: 9 },
  version: '1.0.0',
  status: 'available',
  // The street and houses are wide, but the creator and wardrobe also work upright,
  // so the game adapts to whichever way the device is held.
  orientation: 'any',
  theme: { background: '#FFB8D6', accent: '#7C5CFF' },
  order: 2,
  load: () => import('./index'),
});
