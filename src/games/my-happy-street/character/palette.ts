/** Colour choices offered in the character creator. Ids are stored in the save. */

export interface Swatch {
  id: string;
  hex: string;
  name: string;
}

export const SKIN_TONES: Swatch[] = [
  { id: 's1', hex: '#FFE3D3', name: 'Porcelain' },
  { id: 's2', hex: '#FAD3BC', name: 'Peach' },
  { id: 's3', hex: '#F3C2A0', name: 'Light' },
  { id: 's4', hex: '#E9B48C', name: 'Honey' },
  { id: 's5', hex: '#DDA377', name: 'Golden' },
  { id: 's6', hex: '#C98B5E', name: 'Caramel' },
  { id: 's7', hex: '#B0754A', name: 'Bronze' },
  { id: 's8', hex: '#94603B', name: 'Chestnut' },
  { id: 's9', hex: '#7A4B2E', name: 'Cocoa' },
  { id: 's10', hex: '#613A24', name: 'Espresso' },
  { id: 's11', hex: '#4E2E1D', name: 'Deep' },
  { id: 's12', hex: '#F7D6C4', name: 'Rosy' },
];

export const EYE_COLORS: Swatch[] = [
  { id: 'brown', hex: '#6B3E1F', name: 'Brown' },
  { id: 'dark', hex: '#2E1A12', name: 'Dark brown' },
  { id: 'hazel', hex: '#8A6A2A', name: 'Hazel' },
  { id: 'green', hex: '#3E8A4F', name: 'Green' },
  { id: 'blue', hex: '#3A78C9', name: 'Blue' },
  { id: 'sky', hex: '#5BB8E8', name: 'Sky' },
  { id: 'grey', hex: '#6F7F8F', name: 'Grey' },
  { id: 'violet', hex: '#8E5BD6', name: 'Violet' },
  { id: 'pink', hex: '#E05C9E', name: 'Pink' },
  { id: 'gold', hex: '#D89A1E', name: 'Gold' },
];

export const HAIR_COLORS: Swatch[] = [
  { id: 'black', hex: '#2A2026', name: 'Black' },
  { id: 'darkbrown', hex: '#4A2E22', name: 'Dark brown' },
  { id: 'brown', hex: '#7A4A2C', name: 'Brown' },
  { id: 'chestnut', hex: '#9C5A32', name: 'Chestnut' },
  { id: 'auburn', hex: '#A8432A', name: 'Auburn' },
  { id: 'ginger', hex: '#D9743A', name: 'Ginger' },
  { id: 'strawberry', hex: '#E5A06E', name: 'Strawberry' },
  { id: 'honey', hex: '#D9A54E', name: 'Honey' },
  { id: 'blonde', hex: '#F1CF76', name: 'Blonde' },
  { id: 'platinum', hex: '#F4E9C8', name: 'Platinum' },
  { id: 'silver', hex: '#C9CCD6', name: 'Silver' },
  { id: 'pink', hex: '#F58BBE', name: 'Bubblegum' },
  { id: 'rose', hex: '#E0517F', name: 'Rose' },
  { id: 'lilac', hex: '#C3A3F0', name: 'Lilac' },
  { id: 'purple', hex: '#8B55D9', name: 'Purple' },
  { id: 'blue', hex: '#4D8EF0', name: 'Blue' },
  { id: 'teal', hex: '#2BB7B0', name: 'Teal' },
  { id: 'mint', hex: '#8FE3C2', name: 'Mint' },
  { id: 'rainbow', hex: '#F58BBE', name: 'Rainbow' },
];

/** Clothing colour families, used to build garment variants quickly. [main, accent] */
export const C = {
  pink: ['#F7A8C8', '#FFFFFF'],
  rose: ['#E9578A', '#FFD3E3'],
  red: ['#E5484D', '#FFE08A'],
  coral: ['#FF8A73', '#FFF1D6'],
  orange: ['#FFA94D', '#FFF4D6'],
  yellow: ['#FFD54F', '#FF8FB1'],
  lemon: ['#FFF0A0', '#7BC67E'],
  mint: ['#9EE6C5', '#FFFFFF'],
  green: ['#58B86A', '#FFE27A'],
  teal: ['#33B6B0', '#E6FFFB'],
  sky: ['#8CCBFF', '#FFFFFF'],
  blue: ['#4F7FE0', '#FFD54F'],
  navy: ['#33427A', '#FFFFFF'],
  lilac: ['#CDB4F6', '#FFFFFF'],
  purple: ['#9562E0', '#FFD3F5'],
  white: ['#FFFDF8', '#F7A8C8'],
  cream: ['#FFF1DA', '#C69C6D'],
  grey: ['#B9BCC8', '#F6F6FA'],
  black: ['#3B3440', '#F7A8C8'],
  brown: ['#A9744F', '#FFE3C2'],
  denim: ['#5C86C4', '#F2E4C4'],
  gold: ['#F2C14E', '#FFF6D6'],
} as const satisfies Record<string, readonly [string, string]>;

export type Fam = keyof typeof C;
export const v = (...fams: Fam[]): [string, string][] => fams.map((f) => [C[f][0], C[f][1]]);

export function swatchHex(list: Swatch[], id: string, fallback = 0): string {
  return (list.find((s) => s.id === id) ?? list[fallback]).hex;
}
