import { BROWS, EYE_SHAPES, FACE_ART, FACE_SHAPES, MOUTHS, NOSES } from './face';
import { HAIRSTYLES } from './hair';
import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from './palette';
import type { Appearance, Personality } from './types';

const pick = <T,>(arr: readonly T[], rnd: () => number) => arr[Math.floor(rnd() * arr.length)];

export const DEFAULT_LOOK: Appearance = {
  skin: 's4',
  faceShape: 'round',
  eyes: 'round',
  eyeColor: 'brown',
  brows: 'soft',
  lashes: true,
  nose: 'button',
  mouth: 'smile',
  blush: 1,
  freckles: false,
  beautyMark: 'none',
  faceArt: 'none',
  hair: 'long-sleek',
  hairColor: 'brown',
  hairTips: '',
};

export function randomLook(rnd: () => number = Math.random): Appearance {
  const natural = rnd() < 0.72;
  const hairPool = natural ? HAIR_COLORS.slice(0, 11) : HAIR_COLORS;
  const eyeShapes = EYE_SHAPES.filter((e) => e.id !== 'sleepy');
  return {
    skin: pick(SKIN_TONES, rnd).id,
    faceShape: pick(FACE_SHAPES, rnd).id,
    eyes: pick(eyeShapes, rnd).id,
    eyeColor: pick(EYE_COLORS, rnd).id,
    brows: pick(BROWS.slice(0, 5), rnd).id,
    lashes: rnd() < 0.6,
    nose: pick(NOSES.slice(0, 3), rnd).id,
    mouth: pick(MOUTHS, rnd).id,
    blush: rnd() < 0.7 ? 1 : rnd() < 0.5 ? 2 : 0,
    freckles: rnd() < 0.2,
    beautyMark: rnd() < 0.12 ? 'cheek' : 'none',
    faceArt: rnd() < 0.12 ? pick(FACE_ART.slice(1, 6), rnd).id : 'none',
    hair: pick(HAIRSTYLES, rnd).id,
    hairColor: pick(hairPool, rnd).id,
    hairTips: !natural && rnd() < 0.3 ? pick(HAIR_COLORS.slice(11), rnd).id : '',
  };
}

export const PERSONALITIES: { id: Personality; name: string; hello: string[]; color: string }[] = [
  { id: 'cheerful', name: 'Cheerful', color: '#FFC93D', hello: ['Hello there!', 'What a lovely day!', 'Yay!', 'I feel so happy!'] },
  { id: 'shy', name: 'Shy', color: '#F7A8C8', hello: ['Oh! Hi…', 'Hee hee.', 'You found me!', 'Hello, friend.'] },
  { id: 'silly', name: 'Silly', color: '#FF8A73', hello: ['Boop!', 'Wiggle wiggle!', 'Ha ha ha!', 'Banana!'] },
  { id: 'sporty', name: 'Sporty', color: '#58B86A', hello: ['Let’s race!', 'Jump with me!', 'High five!', 'Go go go!'] },
  { id: 'dreamy', name: 'Dreamy', color: '#B99BFF', hello: ['I love clouds…', 'Look, a rainbow!', 'La la la…', 'Sweet dreams!'] },
  { id: 'kind', name: 'Kind', color: '#8CCBFF', hello: ['Want a hug?', 'You are lovely!', 'Let’s share!', 'Thank you!'] },
  { id: 'brave', name: 'Brave', color: '#E5484D', hello: ['Adventure time!', 'I can do it!', 'Follow me!', 'Ta-da!'] },
  { id: 'creative', name: 'Creative', color: '#33B6B0', hello: ['Let’s paint!', 'I made a song!', 'So colourful!', 'Ooh, pretty!'] },
];

export const NAME_IDEAS = [
  'Emma', 'Lily', 'Sophie', 'Mia', 'Ava', 'Zoe', 'Ruby', 'Isla', 'Leo', 'Max', 'Sam', 'Noah', 'Ivy', 'Rosa', 'Kai', 'Nina',
  'Poppy', 'Daisy', 'Finn', 'Luna', 'Theo', 'Maya', 'Elsie', 'Ollie', 'Amara', 'Yuki', 'Priya', 'Zara', 'Jamal', 'Ana', 'Ben', 'Coco',
];
