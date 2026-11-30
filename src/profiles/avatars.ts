export interface Avatar {
  id: string;
  emoji: string;
  /** Background colour of the avatar bubble. */
  color: string;
  /** Spoken/accessible name, e.g. "Lion". */
  label: string;
}

export const AVATARS: readonly Avatar[] = [
  { id: 'lion', emoji: '🦁', color: '#FFC83D', label: 'Lion' },
  { id: 'panda', emoji: '🐼', color: '#A8E6CF', label: 'Panda' },
  { id: 'fox', emoji: '🦊', color: '#FF9F68', label: 'Fox' },
  { id: 'frog', emoji: '🐸', color: '#B8F28C', label: 'Frog' },
  { id: 'unicorn', emoji: '🦄', color: '#F7B5E4', label: 'Unicorn' },
  { id: 'octopus', emoji: '🐙', color: '#FF9AA8', label: 'Octopus' },
  { id: 'dino', emoji: '🦖', color: '#8FE3B0', label: 'Dinosaur' },
  { id: 'penguin', emoji: '🐧', color: '#9ED8FF', label: 'Penguin' },
  { id: 'bunny', emoji: '🐰', color: '#FFD6E8', label: 'Bunny' },
  { id: 'robot', emoji: '🤖', color: '#C9C4FF', label: 'Robot' },
  { id: 'koala', emoji: '🐨', color: '#D5DCE6', label: 'Koala' },
  { id: 'rocket', emoji: '🚀', color: '#B4C8FF', label: 'Rocket' },
];

export const DEFAULT_AVATAR = AVATARS[0];

export function getAvatar(id: string): Avatar {
  return AVATARS.find((a) => a.id === id) ?? DEFAULT_AVATAR;
}
