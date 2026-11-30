import type { ReactNode } from 'react';
import { ink, shade } from '../color';
import { pat, shirtPath, skirtFolds, skirtPath, type Neckline, type PatternKind } from '../anatomy';
import type { Paint } from '../types';

/** Shared drawing helpers for garments. All coordinates are body space unless noted. */

export const ol = (c: string, w = 2) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

/** Soft side shading overlay (gradient defined once per character in Character.tsx). */
export const shadeFill = (p: Paint) => `url(#${p.root}-shade)`;

export function Fill({ p, d, kind, k, bg, fg, w = 2, color }: { p: Paint; d: string; kind?: PatternKind; k: string; bg?: string; fg?: string; w?: number; color?: string }) {
  const base = color ?? bg ?? p.c;
  if (!kind) {
    return (
      <>
        <path d={d} fill={base} {...ol(base, w)} />
        <path d={d} fill={shadeFill(p)} />
      </>
    );
  }
  const f = pat(p, kind, k, base, fg ?? p.a);
  return (
    <>
      {f.def}
      <path d={d} fill={f.fill} {...ol(base, w)} />
      <path d={d} fill={shadeFill(p)} />
    </>
  );
}

export function Shirt({ p, k, neck, bottom, flare, hem, kind, color, fg }: { p: Paint; k: string; neck?: Neckline; bottom?: number; flare?: number; hem?: 'straight' | 'round' | 'scallop'; kind?: PatternKind; color?: string; fg?: string }) {
  return <Fill p={p} k={k} d={shirtPath({ neck, bottom, flare, hem })} kind={kind} color={color} fg={fg} />;
}

export function Skirt({ p, k, top, bottom, w, hem, kind, color, fg, folds = 4, topW }: { p: Paint; k: string; top?: number; bottom: number; w: number; hem?: 'round' | 'scallop' | 'zigzag' | 'wave' | 'straight'; kind?: PatternKind; color?: string; fg?: string; folds?: number; topW?: number }) {
  const c = color ?? p.c;
  return (
    <g>
      <Fill p={p} k={k} d={skirtPath({ top, bottom, w, hem, topW })} kind={kind} color={c} fg={fg} />
      {folds > 0 && skirtFolds(top ?? -116, bottom, w, ink(c), folds)}
    </g>
  );
}

/** Waistband across the hips. */
export const Waistband = ({ c, y = -117, h = 7 }: { c: string; y?: number; h?: number }) => (
  <path d={`M -28.5,${y} Q 0,${y + 3} 28.5,${y} L 28.5,${y + h} Q 0,${y + h + 3} -28.5,${y + h} Z`} fill={c} {...ol(c, 1.6)} />
);

export const Buttons = ({ x = 0, ys, c, r = 2.2 }: { x?: number; ys: number[]; c: string; r?: number }) => (
  <g>
    {ys.map((y) => (
      <circle key={y} cx={x} cy={y} r={r} fill={c} stroke={shade(c, -0.35)} strokeWidth={0.8} />
    ))}
  </g>
);

export const Bow = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0,0 C -6,-8 -16,-8 -16,0 C -16,8 -6,8 0,0 Z" fill={c} {...ol(c, 1.4)} />
    <path d="M 0,0 C 6,-8 16,-8 16,0 C 16,8 6,8 0,0 Z" fill={c} {...ol(c, 1.4)} />
    <path d="M -2,2 L -6,12 L -2,11 Z M 2,2 L 6,12 L 2,11 Z" fill={c} {...ol(c, 1.2)} />
    <circle r={3.4} fill={shade(c, -0.08)} {...ol(c, 1.2)} />
  </g>
);

export const Heart = ({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z" fill={c} stroke={shade(c, -0.3)} strokeWidth={0.8} />
);

export const Star = ({ x, y, s = 1, c, rot = 0 }: { x: number; y: number; s?: number; c: string; rot?: number }) => (
  <path transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} d="M 0,-8 L 2.4,-2.6 L 8,-2.4 L 3.6,1.2 L 5,7 L 0,3.8 L -5,7 L -3.6,1.2 L -8,-2.4 L -2.4,-2.6 Z" fill={c} stroke={shade(c, -0.3)} strokeWidth={0.8} strokeLinejoin="round" />
);

export const Flower = ({ x, y, s = 1, c, center = '#FFD54F' }: { x: number; y: number; s?: number; c: string; center?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((r) => (
      <ellipse key={r} cx={0} cy={-4.4} rx={3.2} ry={4.4} fill={c} transform={`rotate(${r})`} stroke={shade(c, -0.25)} strokeWidth={0.6} />
    ))}
    <circle r={2.8} fill={center} />
  </g>
);

/** Collar pieces (two rounded flaps). */
export const PeterPan = ({ c }: { c: string }) => (
  <g>
    <path d="M -1,-170 C -10,-171 -20,-170 -22,-164 C -22,-158 -10,-156 -1,-163 Z" fill={c} {...ol(c, 1.5)} />
    <path d="M 1,-170 C 10,-171 20,-170 22,-164 C 22,-158 10,-156 1,-163 Z" fill={c} {...ol(c, 1.5)} />
  </g>
);

export const ShirtCollar = ({ c }: { c: string }) => (
  <g>
    <path d="M -1,-163 L -12,-174 L -20,-162 L -8,-158 Z" fill={c} {...ol(c, 1.5)} />
    <path d="M 1,-163 L 12,-174 L 20,-162 L 8,-158 Z" fill={c} {...ol(c, 1.5)} />
  </g>
);

export const Pocket = ({ x, y, w = 12, h = 10, c }: { x: number; y: number; w?: number; h?: number; c: string }) => (
  <path d={`M ${x - w / 2},${y} L ${x + w / 2},${y} L ${x + w / 2},${y + h - 3} Q ${x},${y + h + 2} ${x - w / 2},${y + h - 3} Z`} fill={c} {...ol(c, 1.3)} />
);

/** Ruffle band along a horizontal line. */
export function Ruffle({ x0, x1, y, c, n = 7, h = 5 }: { x0: number; x1: number; y: number; c: string; n?: number; h?: number }) {
  let d = `M ${x0},${y - 2}`;
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) d += ` Q ${x0 + step * (i + 0.5)},${y + h * 1.6} ${x0 + step * (i + 1)},${y - 2}`;
  d += ` L ${x0},${y - 2} Z`;
  return <path d={d} fill={c} {...ol(c, 1.3)} />;
}

/** Tulle layers for tutus/party skirts. */
export function Tulle({ p, top, bottom, w, c, layers = 3 }: { p: Paint; top: number; bottom: number; w: number; c: string; layers?: number }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const b = bottom - (bottom - top) * t * 0.45;
    const ww = w - t * 6;
    const col = shade(c, 0.1 + t * 0.12);
    out.push(
      <g key={i}>
        <path d={skirtPath({ top, bottom: b, w: ww, hem: 'zigzag' })} fill={col} opacity={0.92} {...ol(c, 1.4)} />
      </g>,
    );
  }
  void p;
  return <g>{out}</g>;
}

/** Sparkle dots sprinkled over an area. */
export const Sparkles = ({ pts, c = '#FFFFFF' }: { pts: [number, number, number?][]; c?: string }) => (
  <g fill={c}>
    {pts.map(([x, y, r = 1.6]) => (
      <path key={`${x},${y}`} d={`M ${x},${y - r * 2.2} L ${x + r * 0.55},${y - r * 0.55} L ${x + r * 2.2},${y} L ${x + r * 0.55},${y + r * 0.55} L ${x},${y + r * 2.2} L ${x - r * 0.55},${y + r * 0.55} L ${x - r * 2.2},${y} L ${x - r * 0.55},${y - r * 0.55} Z`} />
    ))}
  </g>
);

/** Hood shape around the face, in head space. Opening follows the face. */
export function Hood({ c, ears, uid }: { c: string; ears?: ReactNode; uid: string }) {
  void uid;
  return (
    <g>
      {ears}
      <path
        fillRule="evenodd"
        d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z M 0,-112 C -34,-112 -52,-90 -52,-58 C -52,-28 -32,-8 0,-8 C 32,-8 52,-28 52,-58 C 52,-90 34,-112 0,-112 Z"
        fill={c}
        {...ol(c, 2.2)}
      />
      <path d="M 0,-112 C -34,-112 -52,-90 -52,-58 C -52,-28 -32,-8 0,-8 C 32,-8 52,-28 52,-58 C 52,-90 34,-112 0,-112 Z" fill="none" stroke={shade(c, -0.18)} strokeWidth={3} opacity={0.5} />
    </g>
  );
}

export const legLen = 88;
