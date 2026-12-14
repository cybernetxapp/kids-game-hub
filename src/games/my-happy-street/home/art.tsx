import type { ReactNode, SVGProps } from 'react';
import { ink, shade } from '../character/color';

/** Drawing helpers shared by all furniture. Light comes from the top left. */

export const SH = '#3a1f5c';
export const STAR = 'M 0,-9 L 2.7,-3 9,-2.6 4,1.6 5.6,8 0,4.4 -5.6,8 -4,1.6 -9,-2.6 -2.7,-3 Z';
export const HEART = 'M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z';

/** Standard outline for a fill colour. */
export const o = (c: string, w = 3) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

/**
 * "Solid" shapes: the same element drawn twice, once in its colour and once with the shared
 * volume gradient (lit from above, soft shade below), so every piece of furniture has the same
 * gentle depth without each drawing having to do it by hand.
 */
function solid<T extends 'rect' | 'circle' | 'ellipse' | 'path'>(tag: T) {
  return function Solid(p: SVGProps<SVGElement>) {
    const Tag = tag as unknown as React.ElementType;
    const { fill: _f, stroke: _s, strokeWidth: _w, strokeLinejoin: _j, strokeLinecap: _c, className: _n, ...shape } = p;
    return (
      <>
        <Tag {...p} />
        <Tag {...shape} fill="url(#mhs-vol)" pointerEvents="none" />
      </>
    );
  };
}
export const Rect = solid('rect');
export const Circle = solid('circle');
export const Ellipse = solid('ellipse');
export const Path = solid('path');

export const Star = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => <path transform={`translate(${x} ${y}) scale(${s})`} d={STAR} fill={c} />;
export const Heart = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => <path transform={`translate(${x} ${y}) scale(${s})`} d={HEART} fill={c} />;

/** Tapered furniture leg. */
export const leg = (x: number, y: number, h: number, c: string, w = 9) => <path d={`M ${x - w / 2},${y} L ${x + w / 2},${y} L ${x + w / 3},${y + h} L ${x - w / 3},${y + h} Z`} fill={c} {...o(c, 2.5)} />;

export const knob = (x: number, y: number, c = '#F2C14E') => (
  <g key={`knob${x},${y}`}>
    <circle cx={x} cy={y} r={4.6} fill={c} {...o(c, 2)} />
    <circle cx={x - 1.4} cy={y - 1.6} r={1.4} fill="#fff" opacity={0.8} />
  </g>
);

export const shine = (d: string) => <path d={d} stroke="#FFFFFF" strokeWidth={5} opacity={0.45} fill="none" strokeLinecap="round" />;

/** A puffy cushion box: lit top edge, rounded shade underneath. */
export const puff = (x: number, y: number, w: number, h: number, c: string, r = 16) => {
  const rr = Math.min(r, h / 2, w / 2);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rr} fill={c} {...o(c)} />
      <path d={`M ${x + 1.5},${y + h * 0.66} Q ${x + w / 2},${y + h * 0.84} ${x + w - 1.5},${y + h * 0.6} L ${x + w - 1.5},${y + h - rr} Q ${x + w - 1.5},${y + h - 1.5} ${x + w - rr},${y + h - 1.5} L ${x + rr},${y + h - 1.5} Q ${x + 1.5},${y + h - 1.5} ${x + 1.5},${y + h - rr} Z`} fill={SH} opacity={0.12} />
      <path d={`M ${x + rr * 0.8 + 2},${y + Math.min(9, h * 0.22)} Q ${x + w / 2},${y + 3} ${x + w - rr * 0.9 - 2},${y + Math.min(9, h * 0.22)}`} stroke="#fff" strokeWidth={4.6} opacity={0.5} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** A wooden board with a lit edge and a little grain. */
export const wood = (x: number, y: number, w: number, h: number, c: string, r = 6, grain = true) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={c} {...o(c)} />
    <rect x={x + 2} y={y + h * 0.62} width={w - 4} height={h * 0.38 - 1.5} rx={Math.min(r, h * 0.18)} fill={SH} opacity={0.12} />
    <path d={`M ${x + r + 2},${y + 4.5} L ${x + w - r - 2},${y + 4.5}`} stroke="#fff" strokeWidth={3} opacity={0.45} strokeLinecap="round" />
    {grain && w > 90 && <path d={`M ${x + w * 0.2},${y + h * 0.55} h ${w * 0.16} M ${x + w * 0.55},${y + h * 0.62} h ${w * 0.2}`} stroke={shade(c, -0.22)} strokeWidth={2} strokeLinecap="round" opacity={0.55} />}
  </g>
);

/** A little stack of steam puffs. */
export const steam = (x: number, y: number) => (
  <g className="mhs-float" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.8} strokeLinecap="round">
    <path d={`M ${x},${y} q 6,-10 0,-20 q -6,-10 0,-20`} />
  </g>
);

export const notes = (on: boolean): ReactNode =>
  on ? (
    <g className="mhs-notes" fill="#7C5CFF">
      <path d="M -20,-10 L -20,-40 L -6,-44 L -6,-14" stroke="#7C5CFF" strokeWidth={3} fill="none" />
      <circle cx={-24} cy={-10} r={5} />
      <circle cx={-10} cy={-14} r={5} />
    </g>
  ) : null;
