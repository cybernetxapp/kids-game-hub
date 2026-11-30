import type { ReactNode } from 'react';

/**
 * The modular character model.
 *
 * Everything about how a resident looks is plain data (Appearance + Outfit), stored in the save.
 * Art lives in catalogues (face.tsx, hair.tsx, clothes/*.tsx) keyed by id. The renderer
 * (Character.tsx) draws every piece against the same body anchors in a fixed layer order,
 * so any hairstyle works with any garment and any accessory.
 */

export type FaceShapeId = 'round' | 'oval' | 'heart' | 'soft-square' | 'chubby';
export type EyeShapeId = 'round' | 'sparkle' | 'almond' | 'happy' | 'sleepy' | 'wide' | 'button' | 'doe';
export type BrowId = 'soft' | 'arched' | 'straight' | 'thick' | 'thin' | 'none';
export type MouthId = 'smile' | 'grin' | 'open' | 'tongue' | 'small' | 'cat' | 'toothy' | 'smirk';
export type NoseId = 'button' | 'dot' | 'soft' | 'none';
export type BeautyMarkId = 'none' | 'cheek' | 'chin' | 'eye';
export type FaceArtId = 'none' | 'heart' | 'star' | 'rainbow' | 'glitter' | 'flower' | 'whiskers';

export interface Appearance {
  skin: string;
  faceShape: FaceShapeId;
  eyes: EyeShapeId;
  eyeColor: string;
  brows: BrowId;
  lashes: boolean;
  nose: NoseId;
  mouth: MouthId;
  blush: 0 | 1 | 2;
  freckles: boolean;
  beautyMark: BeautyMarkId;
  faceArt: FaceArtId;
  hair: string;
  hairColor: string;
  /** Optional second colour for ombré tips ('' = none). */
  hairTips: string;
}

/** Something being worn: an item id plus which colour variant. */
export interface Worn {
  id: string;
  v: number;
}

export type AccSlot = 'head' | 'face' | 'ears' | 'neck' | 'wrist' | 'bag' | 'waist';
export const ACC_SLOTS: AccSlot[] = ['head', 'face', 'ears', 'neck', 'wrist', 'bag', 'waist'];

export interface Outfit {
  top?: Worn;
  bottom?: Worn;
  dress?: Worn;
  special?: Worn;
  shoes?: Worn;
  outer?: Worn;
  acc: Partial<Record<AccSlot, Worn>>;
}

export type ClothCat = 'top' | 'bottom' | 'dress' | 'shoes' | 'outer' | 'acc' | 'special';

export type SleeveLen = 'none' | 'cap' | 'short' | 'elbow' | 'long';

/** Everything a piece of art needs to draw itself. */
export interface Paint {
  /** main colour */
  c: string;
  /** accent colour */
  a: string;
  skin: string;
  /** unique prefix for SVG ids (gradients/patterns) for this garment on this character */
  uid: string;
  /** the character's id prefix (shared gradients such as the soft side shading) */
  root: string;
}

export type Draw = (p: Paint) => ReactNode;
export type DrawSide = (p: Paint, side: -1 | 1) => ReactNode;

export interface Garment {
  id: string;
  name: string;
  cat: ClothCat;
  /** Accessories only: which slot it occupies (one item per slot). */
  slot?: AccSlot;
  /** Colour variants: [main, accent]. The first is the default. */
  variants: [string, string][];
  /** Sleeves are drawn onto each arm so they move with it. */
  sleeve?: SleeveLen;
  sleeveStyle?: 'plain' | 'puff' | 'cuff' | 'ruffle' | 'stripe' | 'bell';
  /** Fraction of the leg covered (0..1) for trousers, leggings, onesies; drawn on each leg. */
  leg?: { len: number; flare?: boolean; style?: 'plain' | 'denim' | 'stripe' | 'side' | 'dots' | 'check' | 'stars' };
  /** Layers ---------------------------------------------------------------------------- */
  /** behind the body (wings, cape, coat back, backpack) */
  back?: Draw;
  /** waist/hip area, drawn above the legs (waistbands, skirts, shorts) */
  hip?: Draw;
  /** chest/torso (tops, dresses, jackets) */
  torso?: Draw;
  /** above torso clothes (pockets, belts, front details) */
  over?: Draw;
  /** neck area (necklaces, scarves, collars) */
  neck?: Draw;
  /** shoes: drawn per foot, local to the ankle */
  foot?: DrawSide;
  /** wrist items: drawn per arm, local to the wrist */
  wrist?: DrawSide;
  /** carried in the hand (local to hand, side 1 only) */
  hand?: Draw;
  /** on the ears (local to ear) */
  ear?: DrawSide;
  /** behind the head, in head space (hood back, big bows) */
  headBack?: Draw;
  /** on top of the hair, in head space (hats, bows, hoods) */
  head?: Draw;
  /** on the face, in head space (glasses) */
  face?: Draw;
  /** hide hair parts when worn (hats/hoods) */
  hides?: Array<'hairFront' | 'hairBack' | 'hairTop'>;
  /** a little decoration on the catalogue tile */
  tag?: string;
}

export type Personality = 'cheerful' | 'shy' | 'silly' | 'sporty' | 'dreamy' | 'kind' | 'brave' | 'creative';

export type Expression =
  | 'happy'
  | 'laugh'
  | 'surprised'
  | 'wink'
  | 'sleepy'
  | 'love'
  | 'proud'
  | 'shy'
  | 'sing';

export type Anim =
  | 'idle'
  | 'wave'
  | 'dance'
  | 'jump'
  | 'laugh'
  | 'walk'
  | 'cheer'
  | 'spin'
  | 'clap'
  | 'sleep'
  | 'swing'
  | 'twirl'
  | 'none';

export type Pose = 'stand' | 'sit' | 'lie';
