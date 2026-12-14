import type { ReactNode } from 'react';

/** Shared pieces for drawing the safari animals: soft fur shading, eyes, legs and shadows. */

export const INK = '#3B2716';

/** Draws one animal. `u` is unique to each copy on the page, so gradient ids never clash. */
export type Draw = (u: string) => ReactNode;

/** Soft light from the top left: light, main and shade colours. */
export const Fur = ({ id, c }: { id: string; c: [string, string, string] }) => (
  <radialGradient id={id} cx="0.36" cy="0.22" r="0.95">
    <stop offset="0" stopColor={c[0]} />
    <stop offset="0.5" stopColor={c[1]} />
    <stop offset="1" stopColor={c[2]} />
  </radialGradient>
);

/** Near legs melt into the body at the top instead of starting with a hard edge. */
export const Melt = ({ id, c }: { id: string; c: string }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.02" stopColor={c} stopOpacity={0} />
    <stop offset="0.42" stopColor={c} />
  </linearGradient>
);

export const Eye = ({ x, y, r = 7, iris = '#7A4A22' }: { x: number; y: number; r?: number; iris?: string }) => (
  <g className="lsa-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
    <ellipse cx={x} cy={y} rx={r} ry={r * 1.16} fill="#24170E" />
    <path d={`M${x - r * 0.74} ${y + r * 0.2} A${r * 0.76} ${r * 0.86} 0 0 0 ${x + r * 0.74} ${y + r * 0.2} Q${x} ${y + r * 0.62} ${x - r * 0.74} ${y + r * 0.2}Z`} fill={iris} />
    <circle cx={x + r * 0.32} cy={y - r * 0.42} r={r * 0.36} fill="#fff" />
    <circle cx={x - r * 0.34} cy={y + r * 0.36} r={r * 0.16} fill="#fff" opacity={0.85} />
  </g>
);

export const Cheek = ({ x, y, r = 8, o = 0.38 }: { x: number; y: number; r?: number; o?: number }) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill="#FF7E9D" opacity={o} />;

export const Line = ({ d, w = 2.8, c = INK, o = 1 }: { d: string; w?: number; c?: string; o?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />
);

export const Ground = ({ x = 100, w = 70 }: { x?: number; w?: number }) => (
  <>
    <ellipse cx={x} cy={186} rx={w} ry={8} fill="#000" opacity={0.08} />
    <ellipse cx={x} cy={186} rx={w * 0.78} ry={5} fill="#000" opacity={0.1} />
  </>
);

/** A leg that tapers to the ankle and ends in a soft paw; (x, y) is its top middle. */
export const Leg = ({ x, y, w, fill, foot, h = 186 - y }: { x: number; y: number; w: number; fill: string; foot?: string; h?: number }) => {
  const a = w / 2;
  const b = y + h;
  return (
    <>
      <path d={`M${x - a} ${y} C${x - a} ${y + h * 0.5} ${x - a * 0.78} ${b - 14} ${x - a * 0.82} ${b - 8} Q${x - a} ${b} ${x - a * 0.5} ${b} H${x + a * 0.9} Q${x + a * 1.35} ${b - 1} ${x + a * 1.05} ${b - 8} C${x + a * 0.82} ${b - 13} ${x + a} ${y + h * 0.5} ${x + a} ${y} Z`} fill={fill} />
      {foot && <path d={`M${x - a * 0.86} ${b - 9} Q${x - a} ${b} ${x - a * 0.5} ${b} H${x + a * 0.9} Q${x + a * 1.35} ${b - 1} ${x + a * 1.05} ${b - 8} Q${x} ${b - 5} ${x - a * 0.86} ${b - 9}Z`} fill={foot} />}
    </>
  );
};

/** A ring of rounded petals: manes and feathery collars. */
export const petals = (cx: number, cy: number, r: number, out: number, n: number, off = 0) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    const m = a - Math.PI / n + 0.1;
    const p = `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    d += i ? `Q${(cx + Math.cos(m) * out).toFixed(1)} ${(cy + Math.sin(m) * out).toFixed(1)} ${p}` : `M${p}`;
  }
  return d + 'Z';
};

/** The far legs step out of time with the near ones. */
export const far = { animationDelay: '-0.35s' };
