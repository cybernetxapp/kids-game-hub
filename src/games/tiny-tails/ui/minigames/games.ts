import type { IconName } from '../icons';

export type GameId = 'stars' | 'treat' | 'beat' | 'ball' | 'pattern' | 'butterfly' | 'firefly';

export const GAMES: { id: GameId; name: string; blurb: string; icon: IconName; color: string; how: string; garden?: boolean }[] = [
  { id: 'stars', name: 'Catch the Star', blurb: 'Tap the twinkly stars', icon: 'star', color: '#FFC83D', how: 'Stars appear one at a time. Tap them before they fade away. No rush: there are plenty!' },
  { id: 'treat', name: 'Find the Treat', blurb: 'Which bowl has it?', icon: 'food', color: '#FF9F45', how: 'Watch where the treat goes, then tap the bowl you think it is under.' },
  { id: 'beat', name: 'Follow the Beat', blurb: 'Drum along together', icon: 'music', color: '#B78CFF', how: 'Tap the drum when the ring reaches it. Your pet will dance along!' },
  { id: 'ball', name: 'Ball Chase', blurb: 'Drag the ball around', icon: 'ball', color: '#FF6F91', how: 'Drag the ball around the garden and let your pet chase it. Can it catch it 5 times?' },
  { id: 'pattern', name: 'Remember the Pattern', blurb: 'Copy the colours', icon: 'sparkle', color: '#4FC3F7', how: 'Watch the colours light up, then tap them in the same order.' },
  { id: 'butterfly', name: 'Butterfly Catch', blurb: 'Make fluttery friends', icon: 'sparkle', color: '#8BCB74', how: 'Tap the butterflies as they flutter past. They come and sit with your pet!', garden: true },
  { id: 'firefly', name: 'Firefly Count', blurb: 'How many lights?', icon: 'moon', color: '#8E9CFF', how: 'Count the fireflies and tap the right number. If you are not sure, we count them together.', garden: true },
];
