import type { ReactNode } from 'react';
import { ink, shade } from './color';
import type { Paint } from './types';

/**
 * Body anchors. Every piece of art is drawn against these numbers.
 *
 * Body space: x = 0 is the centre line, y = 0 is the ground, up is negative.
 *  - Head pivot (neck) at (0, -172). Head space has its origin there; face centre (0, -56).
 *  - Shoulders at (±29, -163). Arm space: origin at the shoulder, arm hangs down +y, hand at y ≈ 67.
 *  - Hips at (±12, -100). Leg space: origin at the hip, ankle at y = 88, sole at y = 100.
 *  - Foot space (shoes): origin at the ankle, sole at y = 12.
 * Animated parts (head, arms, legs) are wrapped in a translate to their pivot, so CSS rotations
 * turn them around the joint and everything attached (sleeves, bracelets, bags) moves with them.
 */
export const A = {
  neck: { x: 0, y: -172 },
  shoulder: { x: 29, y: -163 },
  hip: { x: 12, y: -100 },
  legLen: 88,
  armLen: 64,
  hand: 67,
  waist: -114,
  /** head space */
  face: { x: 0, y: -56, rx: 50, ry: 50 },
  eyeY: -52,
  eyeX: 19,
} as const;

export const HEIGHT = 300;

export type Neckline = 'crew' | 'v' | 'scoop' | 'square' | 'high' | 'sweetheart' | 'off';

const NECKS: Record<Neckline, { x: number; y: number; d: string }> = {
  crew: { x: 10, y: -171, d: 'Q 0,-163 10,-171' },
  v: { x: 11, y: -171, d: 'L 0,-152 L 11,-171' },
  scoop: { x: 13, y: -171, d: 'Q 0,-150 13,-171' },
  square: { x: 13, y: -171, d: 'L -13,-158 L 13,-158 L 13,-171' },
  high: { x: 9, y: -177, d: 'Q 0,-174 9,-177' },
  sweetheart: { x: 17, y: -166, d: 'Q -9,-163 0,-157 Q 9,-163 17,-166' },
  off: { x: 27, y: -160, d: 'Q 0,-153 27,-160' },
};

/**
 * Upper-body garment outline (tops, dress bodices, onesies).
 * bottom: hem y.  flare: extra hem width.  hem: 'straight' | 'round' | 'peplum'.
 */
export function shirtPath(o: { bottom?: number; flare?: number; neck?: Neckline; hem?: 'straight' | 'round' | 'scallop' } = {}): string {
  const b = o.bottom ?? -94;
  const f = o.flare ?? 0;
  const n = NECKS[o.neck ?? 'crew'];
  const sw = o.neck === 'off' || o.neck === 'sweetheart' ? 30 : 32;
  const cx = Math.min((n.x + sw) / 2 + 4, sw);
  let hem: string;
  if (o.hem === 'round') hem = `Q 0,${b + 6} ${-30 - f},${b}`;
  else if (o.hem === 'scallop') {
    const w = 30 + f;
    const seg = (2 * w) / 5;
    hem = '';
    for (let i = 0; i < 5; i++) {
      const x1 = w - seg * i;
      const x2 = w - seg * (i + 1);
      hem += ` Q ${(x1 + x2) / 2},${b + 7} ${x2},${b}`;
    }
  } else hem = `Q 0,${b + 2} ${-30 - f},${b}`;
  return `M ${-n.x},${n.y} ${n.d} C ${cx},${n.y} ${sw},-163 ${sw},-156 L 28.5,-122 C 28,-112 ${30 + f * 0.6},-104 ${30 + f},${b} ${hem} C ${-30 - f * 0.6},-104 -28,-112 -28.5,-122 L ${-sw},-156 C ${-sw},-163 ${-cx},${n.y} ${-n.x},${n.y} Z`;
}

/** A skirt from the waist to `bottom`, `w` = half-width at the hem. */
export function skirtPath(o: { top?: number; bottom: number; w: number; hem?: 'round' | 'scallop' | 'zigzag' | 'wave' | 'straight'; topW?: number }): string {
  const t = o.top ?? -116;
  const tw = o.topW ?? 27;
  const b = o.bottom;
  const w = o.w;
  let hem = '';
  const n = 6;
  if (o.hem === 'scallop' || o.hem === 'wave') {
    for (let i = 0; i < n; i++) {
      const x1 = w - ((2 * w) / n) * i;
      const x2 = w - ((2 * w) / n) * (i + 1);
      hem += ` Q ${(x1 + x2) / 2},${b + (o.hem === 'wave' ? (i % 2 ? -5 : 7) : 8)} ${x2},${b}`;
    }
  } else if (o.hem === 'zigzag') {
    for (let i = 0; i < n; i++) {
      const x1 = w - ((2 * w) / n) * i;
      const x2 = w - ((2 * w) / n) * (i + 1);
      hem += ` L ${(x1 + x2) / 2},${b + 7} L ${x2},${b}`;
    }
  } else if (o.hem === 'straight') hem = ` L ${-w},${b}`;
  else hem = ` Q 0,${b + 8} ${-w},${b}`;
  return `M ${-tw},${t} Q 0,${t + 3} ${tw},${t} C ${tw + 4},${t + 12} ${w - 2},${b - 12} ${w},${b}${hem} C ${-w + 2},${b - 12} ${-tw - 4},${t + 12} ${-tw},${t} Z`;
}

/** Fold/shadow lines for skirts. */
export function skirtFolds(top: number, bottom: number, w: number, color: string, count = 4): ReactNode {
  const out: ReactNode[] = [];
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const xt = -22 + 44 * t;
    const xb = -w + 2 * w * t;
    out.push(<path key={i} d={`M ${xt},${top + 6} Q ${(xt + xb) / 2},${(top + bottom) / 2} ${xb},${bottom - 2}`} stroke={color} strokeWidth={1.6} fill="none" opacity={0.35} strokeLinecap="round" />);
  }
  return out;
}

/** Pattern fills. Returns a <defs> node to render next to the shape, and the fill url. */
export type PatternKind = 'dots' | 'stripes' | 'vstripes' | 'check' | 'hearts' | 'stars' | 'flowers' | 'sparkle' | 'denim' | 'rainbow' | 'knit' | 'leaf';

export function pat(p: Paint, kind: PatternKind, key: string, bg = p.c, fg = p.a): { def: ReactNode; fill: string } {
  const id = `${p.uid}-${key}-${kind}`;
  let body: ReactNode;
  let size = 12;
  switch (kind) {
    case 'dots':
      size = 11;
      body = (
        <>
          <circle cx={3} cy={3} r={2} fill={fg} />
          <circle cx={8.5} cy={8.5} r={2} fill={fg} />
        </>
      );
      break;
    case 'stripes':
      size = 10;
      body = <rect y={0} width={10} height={4} fill={fg} />;
      break;
    case 'vstripes':
      size = 10;
      body = <rect x={0} width={4} height={10} fill={fg} />;
      break;
    case 'check':
      size = 14;
      body = (
        <>
          <rect width={14} height={5} fill={fg} opacity={0.5} />
          <rect width={5} height={14} fill={fg} opacity={0.5} />
        </>
      );
      break;
    case 'hearts':
      size = 14;
      body = <path d="M7,10 C1,6 2,2 5,2.4 C6.2,2.6 7,3.6 7,4.4 C7,3.6 7.8,2.6 9,2.4 C12,2 13,6 7,10 Z" fill={fg} />;
      break;
    case 'stars':
      size = 16;
      body = <path d="M8,2 L9.6,6 L14,6.3 L10.6,9 L11.8,13.3 L8,10.9 L4.2,13.3 L5.4,9 L2,6.3 L6.4,6 Z" fill={fg} transform="scale(0.8) translate(2,2)" />;
      break;
    case 'flowers':
      size = 16;
      body = (
        <g transform="translate(8,8)">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx={0} cy={-3.4} rx={2.2} ry={3} fill={fg} transform={`rotate(${r})`} />
          ))}
          <circle r={1.8} fill="#FFD54F" />
        </g>
      );
      break;
    case 'sparkle':
      size = 18;
      body = (
        <>
          <path d="M5,1 L6,4 L9,5 L6,6 L5,9 L4,6 L1,5 L4,4 Z" fill={fg} opacity={0.9} />
          <circle cx={13} cy={13} r={1.2} fill={fg} opacity={0.8} />
        </>
      );
      break;
    case 'denim':
      size = 6;
      body = <path d="M0,6 L6,0" stroke={shade(bg, -0.15)} strokeWidth={1.2} />;
      break;
    case 'knit':
      size = 8;
      body = <path d="M0,0 L4,5 L8,0 M0,4 L4,9 L8,4" stroke={shade(bg, -0.14)} strokeWidth={1.2} fill="none" />;
      break;
    case 'leaf':
      size = 18;
      body = <path d="M4,14 Q4,6 12,4 Q12,12 4,14 Z" fill={fg} opacity={0.85} />;
      break;
    case 'rainbow':
      size = 30;
      body = (
        <>
          {['#FF8A8A', '#FFC26B', '#FFE97A', '#8FE39B', '#7EC8FF', '#B99BFF'].map((col, i) => (
            <rect key={col} y={i * 5} width={30} height={5} fill={col} />
          ))}
        </>
      );
      break;
  }
  const def = (
    <defs>
      <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
        <rect width={size} height={size} fill={bg} />
        {body}
      </pattern>
    </defs>
  );
  return { def, fill: `url(#${id})` };
}

/** Standard storybook outline for a fill colour. */
export const line = (fill: string, w = 2) => ({ stroke: ink(fill), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

/** Sleeve lengths along the arm (arm space). */
export const SLEEVE_LEN = { none: 0, cap: 13, short: 27, elbow: 42, long: 62 } as const;
