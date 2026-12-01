/** Colour helpers for the procedural artwork. */

const cache = new Map<string, [number, number, number, number]>();

export function parse(c: string): [number, number, number, number] {
  const hit = cache.get(c);
  if (hit) return hit;
  let out: [number, number, number, number] = [0, 0, 0, 1];
  if (c.startsWith('#')) {
    const h = c.slice(1);
    const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
    out = [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16), 1];
  } else if (c.startsWith('hsl')) {
    const m = c.match(/hsla?\(([^)]+)\)/);
    if (m) {
      const [h, s, l, a] = m[1].split(',').map((x) => parseFloat(x));
      const sat = s / 100;
      const lig = l / 100;
      const k = (n: number) => (n + h / 30) % 12;
      const f = (n: number) => lig - sat * Math.min(lig, 1 - lig) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
      out = [f(0) * 255, f(8) * 255, f(4) * 255, a ?? 1];
    }
  } else {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(',').map((s) => parseFloat(s));
      out = [p[0], p[1], p[2], p[3] ?? 1];
    }
  }
  cache.set(c, out);
  return out;
}

const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

export function rgb(r: number, g: number, b: number, a = 1): string {
  return a >= 1 ? `#${hex2(r)}${hex2(g)}${hex2(b)}` : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a.toFixed(3)})`;
}

/** Mix toward white (amt > 0) or black (amt < 0). */
export function shade(c: string, amt: number): string {
  const [r, g, b, a] = parse(c);
  const t = amt > 0 ? 255 : 0;
  const k = Math.abs(amt);
  return rgb(r + (t - r) * k, g + (t - g) * k, b + (t - b) * k, a);
}

export function mix(c1: string, c2: string, k: number): string {
  const a = parse(c1);
  const b = parse(c2);
  return rgb(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k);
}

export function alpha(c: string, a: number): string {
  const [r, g, b] = parse(c);
  return rgb(r, g, b, a);
}

export function hsl(h: number, s: number, l: number, a = 1): string {
  return `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
}

/** Relative brightness 0..1. */
export function luma(c: string): number {
  const [r, g, b] = parse(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
