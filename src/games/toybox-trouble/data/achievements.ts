/**
 * Awards. Each one is earned once per child, pays its stars once, and some unlock an item
 * (a character, dice or hat) directly. Progress is read from saved stats (see progress/save.ts).
 */

export type AwardIcon = 'flag' | 'trophy' | 'dice' | 'ramp' | 'chest' | 'crown' | 'medal' | 'people' | 'compass' | 'toys' | 'bubble' | 'bolt' | 'party';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: AwardIcon;
  color: string;
  goal: number;
  stars: number;
  /** Item ids unlocked straight away. */
  unlocks: string[];
}

export const ACHIEVEMENT_STARS = 5;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first-game', name: 'First Game', description: 'Finish your first match.', icon: 'flag', color: '#5EA8E8', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: [] },
  { id: 'first-victory', name: 'First Victory', description: 'Win your first match.', icon: 'trophy', color: '#FFC21A', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: [] },
  { id: 'lucky-roller', name: 'Lucky Roller', description: 'Roll a six.', icon: 'dice', color: '#FF6FB5', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: [] },
  { id: 'ladder-legend', name: 'Ramp Legend', description: 'Ride 3 toy ramps in one match.', icon: 'ramp', color: '#FF8A3D', goal: 3, stars: ACHIEVEMENT_STARS, unlocks: [] },
  { id: 'treasure-hunter', name: 'Treasure Hunter', description: 'Open 5 treasure chests.', icon: 'chest', color: '#C98A4B', goal: 5, stars: ACHIEVEMENT_STARS, unlocks: ['duck'] },
  { id: 'toybox-champion', name: 'Toybox Champion', description: 'Win 5 matches.', icon: 'crown', color: '#FFCF3F', goal: 5, stars: ACHIEVEMENT_STARS, unlocks: ['soldier', 'hat-crown'] },
  { id: 'big-winner', name: 'Big Winner', description: 'Win 10 matches.', icon: 'medal', color: '#E8434A', goal: 10, stars: ACHIEVEMENT_STARS, unlocks: ['dice-gold'] },
  { id: 'champion-collector', name: 'Champion Collector', description: 'Have 6 characters.', icon: 'people', color: '#9B6CF0', goal: 6, stars: ACHIEVEMENT_STARS, unlocks: ['dice-rainbow'] },
  { id: 'event-explorer', name: 'Event Explorer', description: 'Meet all 11 kinds of surprise square.', icon: 'compass', color: '#2FB7A8', goal: 11, stars: ACHIEVEMENT_STARS, unlocks: ['zippy'] },
  { id: 'toy-collector', name: 'Toy Collector', description: 'Collect 12 toys.', icon: 'toys', color: '#F6A6C8', goal: 12, stars: ACHIEVEMENT_STARS, unlocks: ['starlight'] },
  { id: 'bubble-saver', name: 'Bubble Saver', description: 'Let a Bubble Shield stop a slide or slip.', icon: 'bubble', color: '#7FD3FF', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: [] },
  { id: 'hard-hero', name: 'Super Star', description: 'Beat the computer on Hard.', icon: 'bolt', color: '#6C4DF6', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: ['fx-fireworks'] },
  { id: 'full-house', name: 'Full House', description: 'Finish a match with 4 players.', icon: 'party', color: '#5FC46A', goal: 1, stars: ACHIEVEMENT_STARS, unlocks: [] },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
