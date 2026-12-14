/** Small colour helpers shared by all artwork (characters, houses, furniture). */

function parse(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [200, 200, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** amt > 0 lightens towards white, amt < 0 darkens (with a little warmth so shadows aren't grey). */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = parse(hex);
  if (amt >= 0) return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  const k = 1 + amt;
  return toHex(r * k + 8 * -amt, g * k, b * k + 14 * -amt);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Outline colour for a fill: a deeper, slightly purple-tinted shade (storybook ink). */
export function ink(hex: string): string {
  return mix(shade(hex, -0.42), '#4a2f6b', 0.18);
}

export function luminance(hex: string): number {
  const [r, g, b] = parse(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Warm outline for skin (the storybook ink goes grey on peach tones). */
export const skinInk = (skin: string) => mix(shade(skin, -0.45), '#8a3a2a', luminance(skin) > 0.45 ? 0.3 : 0.05);
