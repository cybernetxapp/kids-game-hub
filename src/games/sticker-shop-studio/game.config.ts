import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.webp';

export default defineGame({
  id: 'sticker-shop-studio',
  title: 'Sticker Shop Studio',
  description: 'Fill four tiny shops with stickers, just the way you like them!',
  thumbnail,
  category: 'creative',
  section: 'fun',
  ageRange: { min: 4, max: 9 },
  version: '1.0.0',
  status: 'available',
  orientation: 'any',
  theme: { background: '#FFC9D8', accent: '#F5839C' },
  order: 9,
  load: () => import('./index'),
});
