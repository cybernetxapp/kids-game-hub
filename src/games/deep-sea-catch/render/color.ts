/** Tiny colour helpers for the canvas renderer (cached, allocation-light). */

const rgbCache = new Map<string, [number, number, number]>();

export function hexToRgb(hex: string): [number, number, number] {
  let c = rgbCache.get(hex);
  if (c) return c;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  rgbCache.set(hex, c);
  return c;
}

const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const rgbToHex = (r: number, g: number, b: number) => `#${toHex(r)}${toHex(g)}${toHex(b)}`;

const mixCache = new Map<string, string>();

/** Blend two hex colours, t = 0 → a, 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const q = Math.round(t * 64) / 64;
  const key = `${a}|${b}|${q}`;
  let out = mixCache.get(key);
  if (out) return out;
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  out = rgbToHex(A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q);
  if (mixCache.size > 4000) mixCache.clear();
  mixCache.set(key, out);
  return out;
}

/** Bright enough that white text on it is hard to read. */
export function isPale(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255 > 0.72;
}

export const shade = (c: string, amt: number) => (amt >= 0 ? mix(c, '#ffffff', amt) : mix(c, '#000000', -amt));

export function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

/** Stable small hash of a string (for per-species pattern placement). */
export function strHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hsl(h: number, s: number, l: number, a = 1): string {
  return `hsla(${Math.round(((h % 360) + 360) % 360)},${s}%,${l}%,${a})`;
}

/** Like hsl(), but as hex so it can go through rgba() and the cached glow sprites. Hue snaps to 12 degrees. */
export function hslHex(h: number, s: number, l: number): string {
  const H = ((Math.round(h / 12) * 12) % 360 + 360) % 360;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + H / 30) % 12;
    return 255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return rgbToHex(f(0), f(8), f(4));
}
