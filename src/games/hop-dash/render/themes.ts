import type { ThemeId } from '../engine/types';
import type { Ctx } from './draw';
import { candy } from './worlds/candy';
import { cloud } from './worlds/cloud';
import { dino } from './worlds/dino';
import { frost } from './worlds/frost';
import { galaxy } from './worlds/galaxy';
import { jungle } from './worlds/jungle';
import { ocean } from './worlds/ocean';
import { sunny } from './worlds/sunny';

/** What a theme needs to know when drawing live (animated) parts. */
export interface ThemeEnv {
  w: number;
  h: number;
  /** Screen y of the ground line (world y = 0) for the current camera. */
  horizon: number;
  unit: number;
  /** Real time in seconds, for idle animation. */
  time: number;
  /** Music position in beats. */
  beat: number;
  /** 1 right on a beat, fading to 0 before the next. */
  pulse: number;
  camX: number;
  camY: number;
  reduced: boolean;
}

export type EdgeStyle = 'grass' | 'frosting' | 'sand' | 'moss' | 'neon' | 'snow' | 'cloud';
export type BobberStyle = 'bee' | 'sweet' | 'jelly' | 'bird' | 'comet' | 'snowball' | 'ptero' | 'raincloud';
export type SpikeStyle = 'crystal' | 'corn' | 'shell' | 'thorn' | 'icicle' | 'tooth' | 'storm';
export type BlockStyle = 'crate' | 'wafer' | 'reef' | 'temple' | 'panel' | 'ice' | 'rock' | 'castle';
/** Little things buried in the soil. */
export type BuriedStyle = 'roots' | 'cake' | 'shells' | 'bones' | 'circuit' | 'ice' | 'fossils' | 'none';
/** What fills the gaps in the ground. */
export type PitStyle = 'water' | 'syrup' | 'lava' | 'deep' | 'glow' | 'stars' | 'sky';

export interface LayerDef {
  parallax: number;
  /** Paint one seamless horizontal tile. `horizon` is the ground line inside the tile. */
  paint(ctx: Ctx, w: number, h: number, horizon: number, unit: number): void;
}

export interface Theme {
  id: ThemeId;
  sky: Array<[number, string]>;
  ground: { edge: EdgeStyle; top: string; topDark: string; lit: string; body: string; bodyDark: string; speck: string; bury: BuriedStyle };
  block: { kind: BlockStyle; fill: string; fillDark: string; top: string; topDark: string; edge: string };
  spike: { kind: SpikeStyle; fill: string; fillDark: string; tip: string; edge: string };
  pit: { kind: PitStyle; far: string; deep: string; lit: string };
  platform: { fill: string; edge: string };
  bobber: BobberStyle;
  pad: { cap: string; spots: string; stem: string };
  /** Glow colour for beat pulses and the finish gate. */
  glow: string;
  /** HUD and UI accent. */
  accent: string;
  particles: string[];
  /** Outline colour for objects (dark ink or neon). */
  ink: string;
  layers: LayerDef[];
  backdrop(ctx: Ctx, env: ThemeEnv): void;
  ambient(ctx: Ctx, env: ThemeEnv): void;
  /** Small decoration on the ground at screen (x, y); `r` is a stable 0..1 random. */
  deco(ctx: Ctx, x: number, y: number, unit: number, r: number, env: ThemeEnv): void;
}

export const THEMES: Record<ThemeId, Theme> = { sunny, candy, ocean, jungle, galaxy, frost, dino, cloud };
