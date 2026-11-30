/**
 * The six rarity levels. Everything about how rare a fish feels (spawn weight, colours,
 * glow, sparkles, first-find bonus) is driven from this one table.
 */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythical';

export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'];

export interface RarityInfo {
  id: Rarity;
  label: string;
  /** Badge / UI colour. */
  color: string;
  /** Darker edge for badges and buttons. */
  dark: string;
  /** Relative spawn weight before bait and depth adjustments. */
  weight: number;
  /** Halo strength drawn around the fish underwater (0 = none). */
  glow: number;
  /** Sparkles per second emitted while swimming. */
  sparkles: number;
  /** Shell Coins for catching the first fish of this rarity. */
  firstBonus: number;
  /** 1–6, shown as little stars on cards. */
  stars: number;
}

export const RARITY: Record<Rarity, RarityInfo> = {
  common: { id: 'common', label: 'Common', color: '#8FA8BF', dark: '#5D7489', weight: 100, glow: 0, sparkles: 0, firstBonus: 0, stars: 1 },
  uncommon: { id: 'uncommon', label: 'Uncommon', color: '#3CCB73', dark: '#1F8F4D', weight: 42, glow: 0, sparkles: 0, firstBonus: 10, stars: 2 },
  rare: { id: 'rare', label: 'Rare', color: '#3FA2FF', dark: '#1D69C2', weight: 15, glow: 0.35, sparkles: 0, firstBonus: 25, stars: 3 },
  epic: { id: 'epic', label: 'Epic', color: '#B067FF', dark: '#7434C4', weight: 4.5, glow: 0.6, sparkles: 2.5, firstBonus: 60, stars: 4 },
  legendary: { id: 'legendary', label: 'Legendary', color: '#FFB21E', dark: '#C77800', weight: 1.3, glow: 0.85, sparkles: 5, firstBonus: 150, stars: 5 },
  mythical: { id: 'mythical', label: 'Mythical', color: '#FF4FB0', dark: '#B5207A', weight: 0.4, glow: 1, sparkles: 8, firstBonus: 400, stars: 6 },
};

export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);
