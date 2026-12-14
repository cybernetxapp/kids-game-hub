import type { TinySave } from '../engine/types';
import { ROOM_SETS } from './items';

/**
 * Awards. Each pays Pet Coins once. None of them depend on playing every day: there are no
 * streaks and nothing is lost for taking a break.
 */
export interface AchievementDef {
  id: string;
  name: string;
  text: string;
  coins: number;
  icon: string;
  test: (s: TinySave) => boolean;
}

const pet = (s: TinySave) => s.pet;
const tot = (s: TinySave, k: keyof NonNullable<TinySave['pet']>['totals']) => (s.pet?.totals[k] ?? 0) + s.memorial.reduce((a, m) => a + (m.totals[k] ?? 0), 0);
const formsOf = (s: TinySave, species: string) => ['star', 'sporty', 'dreamy', 'scamp'].filter((f) => s.discovered.includes(`${species}:${f}`)).length;
const formCount = (s: TinySave) => s.discovered.filter((d) => /:(star|sporty|dreamy|scamp)$/.test(d)).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'hatched', name: 'Hello, Little One', text: 'Hatch your first egg.', coins: 10, icon: 'egg', test: (s) => s.discovered.some((d) => d.endsWith(':baby')) },
  { id: 'first-meal', name: 'First Meal', text: 'Feed your pet for the first time.', coins: 5, icon: 'food', test: (s) => tot(s, 'meals') + tot(s, 'snacks') >= 1 },
  { id: 'sprout-up', name: 'Growing Up', text: 'Raise a pet to a Child.', coins: 15, icon: 'grow', test: (s) => s.discovered.some((d) => d.endsWith(':child')) },
  { id: 'teen', name: 'Teen Time', text: 'Raise a pet to a Teen.', coins: 25, icon: 'grow', test: (s) => s.discovered.some((d) => d.endsWith(':teen')) },
  { id: 'adult', name: 'All Grown Up', text: 'Raise a pet to an Adult.', coins: 40, icon: 'grow', test: (s) => formCount(s) >= 1 },
  { id: 'senior', name: 'Wise Old Friend', text: 'Care for a pet until it is a Senior.', coins: 60, icon: 'heart', test: (s) => s.discovered.some((d) => d.endsWith(':senior')) },
  { id: 'star-form', name: 'Shining Star', text: 'Raise a pet into its Star form.', coins: 30, icon: 'star', test: (s) => s.discovered.some((d) => d.endsWith(':star')) },
  { id: 'sporty-form', name: 'Sporty Spirit', text: 'Raise a pet into its Sporty form.', coins: 30, icon: 'ball', test: (s) => s.discovered.some((d) => d.endsWith(':sporty')) },
  { id: 'dreamy-form', name: 'Sweet Dreams', text: 'Raise a pet into its Dreamy form.', coins: 30, icon: 'moon', test: (s) => s.discovered.some((d) => d.endsWith(':dreamy')) },
  { id: 'forms-4', name: 'Form Finder', text: 'Discover 4 grown-up forms.', coins: 40, icon: 'book', test: (s) => formCount(s) >= 4 },
  { id: 'all-forms-one', name: 'Every Way to Grow', text: 'Discover all 4 forms of one kind of pet.', coins: 60, icon: 'book', test: (s) => (s.unlocked.some((id) => formsOf(s, id) >= 4)) },
  { id: 'squeaky', name: 'Squeaky Clean', text: 'Clean up 10 times.', coins: 15, icon: 'clean', test: (s) => tot(s, 'cleans') >= 10 },
  { id: 'doctor', name: 'Pet Doctor', text: 'Help a poorly pet feel better 3 times.', coins: 20, icon: 'medicine', test: (s) => tot(s, 'cures') >= 3 },
  { id: 'playmate', name: 'Best Playmate', text: 'Play together 25 times.', coins: 20, icon: 'ball', test: (s) => tot(s, 'plays') >= 25 },
  { id: 'gamer', name: 'Game Explorer', text: 'Try 5 different mini-games.', coins: 20, icon: 'star', test: (s) => s.played.length >= 5 },
  { id: 'green-thumb', name: 'Green Thumb', text: 'Pick 3 crops in the garden.', coins: 20, icon: 'grow', test: (s) => s.garden.picked >= 3 },
  { id: 'teacher', name: 'Kind Teacher', text: 'Gently teach your pet 5 times.', coins: 15, icon: 'teach', test: (s) => tot(s, 'taught') >= 5 },
  { id: 'night-owl', name: 'Lights Out', text: 'Turn the lights off at bedtime on 5 nights.', coins: 20, icon: 'moon', test: (s) => tot(s, 'nightsLightsOff') >= 5 },
  { id: 'cuddles', name: 'Cuddle Bug', text: 'Pet your pet 30 times.', coins: 10, icon: 'heart', test: (s) => tot(s, 'pets') >= 30 },
  { id: 'friends', name: 'Good Friends', text: 'Reach bond level 3.', coins: 20, icon: 'heart', test: (s) => (pet(s)?.bondLevel ?? 0) >= 3 || s.memorial.some((m) => m.bondLevel >= 3) },
  { id: 'best-friends', name: 'Best Friends Forever', text: 'Reach bond level 5.', coins: 40, icon: 'heart', test: (s) => (pet(s)?.bondLevel ?? 0) >= 5 || s.memorial.some((m) => m.bondLevel >= 5) },
  { id: 'decorator', name: 'Interior Designer', text: 'Change your room 5 times.', coins: 15, icon: 'room', test: (s) => s.roomChanges >= 5 },
  { id: 'theme-room', name: 'New World', text: 'Use a whole themed room set.', coins: 25, icon: 'room', test: (s) => ROOM_SETS.some((set) => (Object.keys(set.room) as (keyof typeof s.room)[]).every((k) => s.room[k] === set.room[k])) },
  { id: 'fashion', name: 'Dress-up Star', text: 'Own 8 accessories.', coins: 25, icon: 'hat', test: (s) => s.owned.filter((id) => /^(hat|face|neck|body|sleep|fx)-/.test(id)).length >= 8 },
  { id: 'family', name: 'Big Family', text: 'Start 3 pets.', coins: 30, icon: 'egg', test: (s) => s.petsStarted >= 3 },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
