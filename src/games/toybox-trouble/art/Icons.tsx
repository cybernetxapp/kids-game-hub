import { memo, type ReactNode } from 'react';
import type { AwardIcon as AwardIconName } from '../data/achievements';
import { COSMETIC_BY_ID } from '../data/shop';
import { TOY_BY_ID, type ToyKind } from '../data/toys';
import type { EventKind } from '../engine/board';

/** Icons and small pictures: events, toys, hats, awards, stars, dice. All original SVG. */

const INK = '#3B2A5A';
const o = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Svg({ size = 48, children, label, box = '-30 -30 60 60', className }: { size?: number | string; children: ReactNode; label?: string; box?: string; className?: string }) {
  return (
    <svg viewBox={box} width={size} height={size} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children}
    </svg>
  );
}

// ---- Stars, locks, keys ---------------------------------------------------------------------------

export const starPath = (r: number, inner = 0.5) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`;
  }
  return d + 'Z';
};

export function StarIcon({ size = 28, label }: { size?: number | string; label?: string }) {
  return (
    <Svg size={size} label={label}>
      <path d={starPath(26, 0.5)} fill="#FFD447" {...o} strokeWidth={4} />
      <path d={starPath(14, 0.5)} fill="#FFF0A0" transform="translate(-3 -3)" opacity={0.8} />
    </Svg>
  );
}

export function LockIcon({ size = 28 }: { size?: number | string }) {
  return (
    <Svg size={size}>
      <path d="M-12 -4 V-12 Q-12 -24 0 -24 Q12 -24 12 -12 V-4" fill="none" stroke={INK} strokeWidth={6} />
      <rect x={-18} y={-6} width={36} height={30} rx={7} fill="#FFC21A" {...o} />
      <circle cx={0} cy={6} r={4} fill={INK} />
      <rect x={-2} y={6} width={4} height={9} rx={2} fill={INK} />
    </Svg>
  );
}

export function KeyIcon({ size = 28, label }: { size?: number | string; label?: string }) {
  return (
    <Svg size={size} label={label}>
      <rect x={-4} y={-2} width={26} height={8} rx={3} fill="#C9A227" {...o} />
      <path d="M-4 2 C -4 -22 -28 -22 -24 -4 C -20 10 -4 2 -4 2 C -4 2 -20 -6 -24 10 C -20 26 -4 22 -4 2" fill="#FFD447" {...o} />
      <rect x={14} y={6} width={5} height={8} fill="#C9A227" stroke={INK} strokeWidth={2} />
    </Svg>
  );
}

export function ShieldIcon({ size = 28, label }: { size?: number | string; label?: string }) {
  return (
    <Svg size={size} label={label}>
      <circle r={24} fill="#BDE8FF" fillOpacity={0.75} {...o} />
      <path d="M-12 -12 Q-4 -20 6 -18" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <circle cx={10} cy={10} r={4} fill="#fff" opacity={0.8} />
    </Svg>
  );
}

// ---- Event icons ---------------------------------------------------------------------------------

/** Surprise-square pictures. S(colour) gives a soft top-left-lit fill for that colour. */
const shadeId = (c: string) => `tt-e-${c.slice(1).toLowerCase()}`;
function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const EVENT_ART: Record<EventKind, (S: (c: string) => string) => ReactNode> = {
  jack: (S) => (
    <>
      {/* open lid */}
      <path d="M-18 6 L-28 -5 L-24 -8.5 L-14 3 Z" fill={S('#FF6F8E')} {...o} strokeWidth={2.4} />
      {/* spring */}
      <path d="M0 7 l-6 -2.6 l12 -2.6 l-12 -2.6 l12 -2.6 l-6 -1.6" fill="none" stroke={INK} strokeWidth={4.2} strokeLinejoin="round" />
      <path d="M0 7 l-6 -2.6 l12 -2.6 l-12 -2.6 l12 -2.6 l-6 -1.6" fill="none" stroke="#C9CED8" strokeWidth={2} strokeLinejoin="round" />
      {/* box with a star */}
      <rect x={-18} y={6} width={36} height={22} rx={3} fill={S('#E8434A')} {...o} />
      <path d="M-18 11 h36" stroke="#FFD447" strokeWidth={3} />
      <path d={starPath(5)} fill="#FFD447" stroke={INK} strokeWidth={1.2} transform="translate(0 19)" />
      {/* crank */}
      <path d="M18 16 h7 v-6" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={25} cy={8.5} r={2.6} fill={S('#FFD447')} stroke={INK} strokeWidth={1.6} />
      {/* ruff, head and hat */}
      <path d="M-11 -5 l3.7 3.4 l3.7 -3.4 l3.6 3.4 l3.7 -3.4 l3.7 3.4 l3.6 -3.4 Q0 2 -11 -5 Z" fill={S('#FFFFFF')} {...o} strokeWidth={2} />
      <circle cx={0} cy={-13} r={9} fill={S('#FFF4EA')} {...o} strokeWidth={2.6} />
      <path d="M-8 -19 L0 -27 L8 -19 Z" fill={S('#9B6CF0')} {...o} strokeWidth={2.2} />
      <circle cx={0} cy={-27.4} r={2.4} fill="#FFD447" stroke={INK} strokeWidth={1.4} />
      <circle cx={-3.4} cy={-14} r={1.5} fill={INK} />
      <circle cx={3.4} cy={-14} r={1.5} fill={INK} />
      <path d="M-4 -9.5 Q0 -6 4 -9.5" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={0} cy={-11.2} r={1.9} fill="#E8434A" />
      <ellipse cx={-6} cy={-10.6} rx={2} ry={1.2} fill="#FF8FA8" opacity={0.7} />
      <ellipse cx={6} cy={-10.6} rx={2} ry={1.2} fill="#FF8FA8" opacity={0.7} />
    </>
  ),
  treasure: (S) => (
    <>
      <path d="M-24 -6 Q-24 -24 0 -24 Q24 -24 24 -6 Z" fill={S('#C98A4B')} {...o} />
      <rect x={-24} y={-6} width={48} height={28} rx={3} fill={S('#B06A30')} {...o} />
      <path d="M-24 4 h48 M-12 -24 v46 M12 -24 v46" stroke="#FFC21A" strokeWidth={4} />
      <rect x={-5} y={-9} width={10} height={12} rx={2} fill="#FFD447" stroke={INK} strokeWidth={2} />
      <path d={starPath(6)} fill="#FFF3B0" transform="translate(16 -24)" />
    </>
  ),
  rocket: (S) => (
    <>
      <path d="M0 -28 Q14 -14 10 12 H-10 Q-14 -14 0 -28 Z" fill={S('#F2F4FA')} {...o} />
      <circle cx={0} cy={-8} r={6} fill="#5EA8E8" stroke={INK} strokeWidth={2.4} />
      <path d="M-10 0 L-20 16 L-10 12 Z M10 0 L20 16 L10 12 Z" fill={S('#E8434A')} {...o} strokeWidth={2.4} />
      <path d="M-6 14 Q0 30 6 14 Z" fill="#FFB547" stroke="#FF6F3A" strokeWidth={2} />
    </>
  ),
  windup: (S) => (
    <>
      <rect x={-14} y={-12} width={28} height={30} rx={6} fill={S('#5EA8E8')} {...o} />
      <rect x={-9} y={-7} width={18} height={10} rx={3} fill="#1F2E4F" />
      <circle cx={-4} cy={-2} r={2} fill="#7FF0FF" />
      <circle cx={4} cy={-2} r={2} fill="#7FF0FF" />
      <line x1={0} y1={-12} x2={0} y2={-20} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={-22} r={4} fill="#FFD447" stroke={INK} strokeWidth={2} />
      <path d="M14 6 h6 c 0 -10 10 -10 8 -2 c -2 6 -8 2 -8 2 c 0 0 6 4 8 2 c 2 8 -8 8 -8 -2" fill={S('#FFD447')} {...o} strokeWidth={2.2} />
    </>
  ),
  tumble: (S) => (
    <>
      <rect x={-24} y={-4} width={30} height={22} rx={3} fill={S('#9B6CF0')} {...o} transform="rotate(-24 -9 7)" />
      <rect x={4} y={6} width={14} height={14} rx={2} fill={S('#FFD447')} {...o} strokeWidth={2.4} transform="rotate(18 11 13)" />
      <rect x={-4} y={-22} width={12} height={12} rx={2} fill={S('#5FC46A')} {...o} strokeWidth={2.4} transform="rotate(30 2 -16)" />
      <circle cx={18} cy={-12} r={6} fill={S('#FF6F8E')} {...o} strokeWidth={2.4} />
      <path d="M-26 24 q8 -6 16 0 q8 6 16 0" fill="none" stroke={INK} strokeWidth={2.4} />
    </>
  ),
  bouncy: (S) => (
    <>
      {/* back wall with bumps and a flag */}
      <path d="M0 -12 V-25" stroke={INK} strokeWidth={1.8} />
      <path d="M0 -25 L9 -22 L0 -19 Z" fill="#FFD447" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      {[-10, 0, 10].map((x) => (
        <circle key={x} cx={x} cy={-9} r={4} fill={S('#7FD3FF')} {...o} strokeWidth={2.2} />
      ))}
      <rect x={-17} y={-9} width={34} height={18} rx={4} fill={S('#7FD3FF')} {...o} strokeWidth={2.4} />
      {/* puffy towers */}
      {[-21.5, 21.5].map((x) => (
        <g key={x}>
          <rect x={x - 5.5} y={-14} width={11} height={26} rx={5.5} fill={S('#FFD447')} {...o} strokeWidth={2.4} />
          <circle cx={x} cy={-16} r={5} fill={S('#FF6FB5')} {...o} strokeWidth={2.2} />
        </g>
      ))}
      {/* bouncy floor and door */}
      <rect x={-26} y={6} width={52} height={17} rx={7} fill={S('#FF6FB5')} {...o} />
      <path d="M-16 8 v13 M16 8 v13 M-26 14 h10 M16 14 h10" stroke="#FFB3D6" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M-8 23 V14 Q0 5 8 14 V23 Z" fill={S('#FFFFFF')} {...o} strokeWidth={2.2} />
    </>
  ),
  gift: (S) => (
    <>
      <rect x={-20} y={-6} width={40} height={28} rx={3} fill={S('#5FC46A')} {...o} />
      <rect x={-23} y={-14} width={46} height={10} rx={3} fill={S('#7FD98A')} {...o} />
      <rect x={-4} y={-14} width={8} height={36} fill="#FF6FB5" />
      <path d="M0 -14 Q-16 -30 -16 -18 Q-14 -10 0 -14 Q16 -30 16 -18 Q14 -10 0 -14 Z" fill={S('#FF6FB5')} {...o} strokeWidth={2.4} />
      <text x={0} y={16} textAnchor="middle" fontSize={16} fontWeight={800} fill="#fff" stroke={INK} strokeWidth={1}>?</text>
    </>
  ),
  train: (S) => (
    <>
      <path d="M-28 22 H28" stroke="#8A97B0" strokeWidth={2.4} strokeLinecap="round" />
      {/* steam */}
      <circle cx={8} cy={-21} r={4} fill="#fff" stroke={INK} strokeWidth={1.4} />
      <circle cx={15} cy={-25} r={3} fill="#fff" stroke={INK} strokeWidth={1.3} />
      <circle cx={21} cy={-27.5} r={2.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
      {/* chimney, boiler and cab */}
      <path d="M5 -6 L3.5 -16 H12.5 L11 -6 Z" fill={S('#2C2C44')} {...o} strokeWidth={2.2} />
      <rect x={-8} y={-7} width={25} height={15} rx={6} fill={S('#E8434A')} {...o} strokeWidth={2.6} />
      <path d="M0 -7 v15" stroke="#FFD447" strokeWidth={2.4} />
      <circle cx={17} cy={0} r={2.6} fill="#FFD447" stroke={INK} strokeWidth={1.4} />
      <rect x={-23} y={-15} width={16} height={23} rx={2} fill={S('#2F5FB3')} {...o} strokeWidth={2.6} />
      <rect x={-20} y={-11} width={10} height={7.5} rx={2} fill="#BDE8FF" stroke={INK} strokeWidth={1.6} />
      <rect x={-25.5} y={-19} width={21} height={4.6} rx={2} fill={S('#2C2C44')} {...o} strokeWidth={2} />
      {/* chassis, cow-catcher and wheels */}
      <rect x={-25} y={7} width={43} height={5} rx={2} fill={S('#2C2C44')} {...o} strokeWidth={2} />
      <path d="M18 7 L25 13 H18 Z" fill={S('#FFD447')} {...o} strokeWidth={2} />
      {[
        [-15, 15, 6],
        [1, 16, 5],
        [12, 16, 5],
      ].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill={S('#FFD447')} {...o} strokeWidth={2.4} />
          <circle cx={x} cy={y} r={1.6} fill={INK} />
        </g>
      ))}
      <path d="M-15 15 L12 16" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  slippery: (S) => (
    <>
      <rect x={-22} y={0} width={18} height={18} rx={3} fill={S('#5EA8E8')} {...o} transform="rotate(-12 -13 9)" />
      <rect x={2} y={-6} width={18} height={18} rx={3} fill={S('#FFB547')} {...o} transform="rotate(16 11 3)" />
      <path d="M-26 24 q6 -5 12 0 q6 5 12 0 q6 -5 12 0 q6 5 12 0" fill="none" stroke="#7FD3FF" strokeWidth={4} strokeLinecap="round" />
      <path d="M-16 -18 l4 6 M-4 -24 l2 8 M10 -22 l-2 7" stroke="#7FD3FF" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  golden: (S) => (
    <>
      <path d="M-26 -12 H26 V-4 A4 4 0 0 0 26 4 V12 H-26 V4 A4 4 0 0 0 -26 -4 Z" fill={S('#FFD447')} {...o} transform="rotate(-10)" />
      <path d={starPath(9)} fill="#FFF3B0" stroke="#E0A400" strokeWidth={2} transform="rotate(-10) translate(-12 0)" />
      <path d="M2 -4 h16 M2 4 h12" stroke="#B88400" strokeWidth={3} strokeLinecap="round" transform="rotate(-10)" />
    </>
  ),
  bubble: (S) => (
    <>
      <circle r={22} fill={S('#BDE8FF')} fillOpacity={0.7} {...o} />
      <path d="M-10 -12 Q-2 -18 8 -15" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <circle cx={-20} cy={18} r={5} fill="#E9D4FF" stroke={INK} strokeWidth={2} />
      <circle cx={22} cy={-20} r={4} fill="#E9D4FF" stroke={INK} strokeWidth={2} />
    </>
  ),
};

export const EventIcon = memo(function EventIcon({ kind, size = 48, label }: { kind: EventKind; size?: number | string; label?: string }) {
  const used = new Set<string>();
  const S = (c: string) => {
    used.add(c.toLowerCase());
    return `url(#${shadeId(c)})`;
  };
  const body = EVENT_ART[kind](S);
  return (
    <Svg size={size} label={label}>
      <defs>
        {[...used].map((c) => (
          <radialGradient key={c} id={shadeId(c)} cx="0.38" cy="0.32" r="0.8" fx="0.3" fy="0.2">
            <stop offset="0" stopColor={mix(c, '#ffffff', 0.55)} />
            <stop offset="0.45" stopColor={c} />
            <stop offset="1" stopColor={mix(c, '#3b2a5a', 0.3)} />
          </radialGradient>
        ))}
      </defs>
      {body}
    </Svg>
  );
});

// ---- Ramps & slides (board legend) ------------------------------------------------------------------

export function RampIcon({ size = 40 }: { size?: number | string }) {
  return (
    <Svg size={size}>
      <path d="M-22 22 L22 -22" stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d="M-22 22 L22 -22" stroke="#FF8A3D" strokeWidth={10} strokeLinecap="round" />
      <path d="M-10 4 l6 -8 l2 10 M4 -10 l6 -8 l2 10" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function SlideIcon({ size = 40 }: { size?: number | string }) {
  return (
    <Svg size={size}>
      <path d="M-20 -22 C 20 -18 -20 6 20 22" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d="M-20 -22 C 20 -18 -20 6 20 22" fill="none" stroke="#9B6CF0" strokeWidth={10} strokeLinecap="round" />
      <path d="M-20 -22 C 20 -18 -20 6 20 22" fill="none" stroke="#D9C8FF" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

// ---- Toys -----------------------------------------------------------------------------------------

function toyArt(kind: ToyKind, c: string, c2: string): ReactNode {
  switch (kind) {
    case 'car':
      return (
        <>
          <path d="M-26 8 V0 Q-24 -6 -16 -6 L-10 -18 H10 L18 -6 Q26 -4 26 2 V8 Z" fill={c} {...o} />
          <path d="M-8 -14 H0 V-6 H-12 Z M4 -14 H9 L13 -6 H4 Z" fill="#BDE8FF" stroke={INK} strokeWidth={2} />
          <circle cx={-14} cy={10} r={7} fill="#2C2C44" {...o} />
          <circle cx={14} cy={10} r={7} fill="#2C2C44" {...o} />
          <circle cx={-14} cy={10} r={2.5} fill={c2} />
          <circle cx={14} cy={10} r={2.5} fill={c2} />
          <rect x={20} y={-2} width={5} height={4} fill={c2} />
        </>
      );
    case 'robot':
      return (
        <>
          <rect x={-14} y={-4} width={28} height={24} rx={5} fill={c} {...o} />
          <rect x={-16} y={-24} width={32} height={20} rx={6} fill={c} {...o} />
          <circle cx={-6} cy={-14} r={3.5} fill={c2} stroke={INK} strokeWidth={2} />
          <circle cx={6} cy={-14} r={3.5} fill={c2} stroke={INK} strokeWidth={2} />
          <line x1={0} y1={-24} x2={0} y2={-30} stroke={INK} strokeWidth={3} />
          <circle cx={0} cy={-30} r={3} fill={c2} stroke={INK} strokeWidth={2} />
          <rect x={-6} y={4} width={12} height={8} rx={2} fill={c2} stroke={INK} strokeWidth={2} />
          <path d="M-14 4 h-8 M14 4 h8" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </>
      );
    case 'teddy':
      return (
        <>
          <circle cx={-14} cy={-18} r={7} fill={c} {...o} />
          <circle cx={14} cy={-18} r={7} fill={c} {...o} />
          <ellipse cx={0} cy={14} rx={16} ry={14} fill={c} {...o} />
          <circle cx={0} cy={-8} r={16} fill={c} {...o} />
          <ellipse cx={0} cy={-3} rx={7} ry={5} fill={c2} />
          <circle cx={0} cy={-5} r={2.2} fill={INK} />
          <circle cx={-6} cy={-11} r={2} fill={INK} />
          <circle cx={6} cy={-11} r={2} fill={INK} />
          <ellipse cx={0} cy={16} rx={8} ry={7} fill={c2} />
        </>
      );
    case 'duck':
      return (
        <>
          <path d="M-24 4 Q-26 22 0 22 Q24 22 24 4 Q30 -2 26 -8 Q18 0 12 -2 Q-6 -6 -24 4 Z" fill={c} {...o} />
          <circle cx={-4} cy={-12} r={13} fill={c} {...o} />
          <path d="M6 -10 Q16 -14 22 -8 Q14 -2 6 -4 Z" fill={c2} {...o} strokeWidth={2.4} />
          <circle cx={-2} cy={-15} r={2.5} fill={INK} />
          <path d="M-14 8 Q-4 16 8 8" fill="none" stroke={INK} strokeWidth={2.4} opacity={0.5} />
        </>
      );
    case 'rocket':
      return (
        <>
          <path d="M0 -28 Q14 -14 10 14 H-10 Q-14 -14 0 -28 Z" fill={c} {...o} />
          <circle cx={0} cy={-8} r={5} fill="#BDE8FF" stroke={INK} strokeWidth={2.2} />
          <path d="M-10 2 L-20 18 L-10 14 Z M10 2 L20 18 L10 14 Z" fill={c2} {...o} strokeWidth={2.4} />
          <path d="M-5 16 Q0 28 5 16 Z" fill="#FFB547" />
        </>
      );
    case 'dino':
      return (
        <>
          <path d="M10 10 Q28 12 30 -2 Q22 6 12 2 Z" fill={c} {...o} />
          <ellipse cx={0} cy={8} rx={16} ry={14} fill={c} {...o} />
          <path d="M-18 -8 Q-20 -28 0 -26 Q16 -26 14 -10 Q12 2 -4 2 Q-18 2 -18 -8 Z" fill={c} {...o} />
          <circle cx={-6} cy={-14} r={2.6} fill={INK} />
          <path d="M-14 -4 Q-6 2 4 -4" fill="none" stroke={INK} strokeWidth={2.2} />
          {[0, 8, 14].map((x, i) => (
            <path key={i} d={`M${2 + x} ${-24 + i * 9} l6 -2 l-2 7 Z`} fill={c2} stroke={INK} strokeWidth={1.8} />
          ))}
          <rect x={-10} y={18} width={8} height={8} rx={3} fill={c} {...o} strokeWidth={2.4} />
          <rect x={4} y={18} width={8} height={8} rx={3} fill={c} {...o} strokeWidth={2.4} />
        </>
      );
    case 'top':
      return (
        <>
          <path d="M-24 -6 Q0 -18 24 -6 L0 26 Z" fill={c} {...o} />
          <path d="M-24 -6 Q0 6 24 -6" fill="none" stroke={c2} strokeWidth={5} />
          <rect x={-3} y={-26} width={6} height={14} rx={2} fill={c2} {...o} strokeWidth={2.4} />
          <path d="M-30 18 q4 -4 8 0 M22 18 q4 -4 8 0" fill="none" stroke={INK} strokeWidth={2} />
        </>
      );
    case 'yoyo':
      return (
        <>
          <path d="M0 -10 V-30" stroke={INK} strokeWidth={2} />
          <circle cx={0} cy={4} r={20} fill={c} {...o} />
          <circle cx={0} cy={4} r={11} fill={c2} stroke={INK} strokeWidth={2.4} />
          <circle cx={0} cy={4} r={3} fill={c} stroke={INK} strokeWidth={2} />
        </>
      );
    case 'ball':
      return (
        <>
          <circle r={24} fill={c} {...o} />
          <path d="M0 -24 Q-14 0 0 24" fill="none" stroke={c2} strokeWidth={7} />
          <path d="M0 -24 Q14 0 0 24" fill="none" stroke="#FFD447" strokeWidth={7} />
          <circle r={24} fill="none" {...o} />
          <path d="M-12 -14 Q-6 -20 2 -19" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        </>
      );
    case 'drum':
      return (
        <>
          <path d="M-22 -10 V14 Q0 26 22 14 V-10" fill={c} {...o} />
          <ellipse cx={0} cy={-10} rx={22} ry={8} fill={c2} {...o} />
          <path d="M-22 -4 L-10 16 L0 -2 L10 16 L22 -4" fill="none" stroke="#FFD447" strokeWidth={3} />
          <path d="M-8 -16 L-20 -28 M8 -16 L20 -28" stroke="#C98A4B" strokeWidth={4} strokeLinecap="round" />
          <circle cx={-20} cy={-28} r={3.5} fill="#FFF4EA" stroke={INK} strokeWidth={1.6} />
          <circle cx={20} cy={-28} r={3.5} fill="#FFF4EA" stroke={INK} strokeWidth={1.6} />
        </>
      );
    case 'boat':
      return (
        <>
          <path d="M-26 6 H26 L16 20 H-16 Z" fill={c} {...o} />
          <path d="M-2 4 V-26 L-20 2 Z" fill={c2} {...o} strokeWidth={2.4} />
          <path d="M2 4 V-22 L18 2 Z" fill="#FFD447" {...o} strokeWidth={2.4} />
          <path d="M-28 26 q5 -4 10 0 q5 4 10 0 q5 -4 10 0 q5 4 10 0 q5 -4 10 0" fill="none" stroke="#7FD3FF" strokeWidth={3} />
        </>
      );
    case 'blocks':
      return (
        <>
          <rect x={-24} y={2} width={22} height={22} rx={3} fill={c} {...o} />
          <rect x={2} y={2} width={22} height={22} rx={3} fill={c2} {...o} />
          <rect x={-11} y={-22} width={22} height={22} rx={3} fill="#5EA8E8" {...o} transform="rotate(8)" />
          <text x={-13} y={19} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">A</text>
          <text x={13} y={19} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">B</text>
          <text x={-1} y={-6} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff" transform="rotate(8)">C</text>
        </>
      );
  }
}

export const ToyIcon = memo(function ToyIcon({ id, size = 56, locked, label }: { id: string; size?: number | string; locked?: boolean; label?: string }) {
  const t = TOY_BY_ID.get(id);
  if (!t) return null;
  return (
    <Svg size={size} label={label} className={locked ? 'tt-silhouette' : undefined}>
      {toyArt(t.kind, t.color, t.color2)}
    </Svg>
  );
});

/** Small decorative toy pictures for the board and menus. */
export function ToyKindIcon({ kind, color, color2, size = 40 }: { kind: ToyKind; color: string; color2: string; size?: number | string }) {
  return <Svg size={size}>{toyArt(kind, color, color2)}</Svg>;
}

// ---- Hats (drawn with the head top at 0,0; 40 wide) --------------------------------------------------

export function Hat({ id }: { id: string }) {
  const c = COSMETIC_BY_ID.get(id)?.colors ?? ['#FF6FB5', '#FFD447'];
  switch (id) {
    case 'hat-party':
      return (
        <g>
          <path d="M-12 2 L0 -30 L12 2 Z" fill={c[0]} {...o} strokeWidth={2.6} />
          <path d="M-7 -10 L7 -6 M-10 -2 L9 2" stroke={c[1]} strokeWidth={3} />
          <circle cx={0} cy={-31} r={5} fill={c[1]} {...o} strokeWidth={2} />
        </g>
      );
    case 'hat-bow':
      return (
        <g transform="translate(10 0) rotate(15)">
          <path d="M0 -4 L-16 -14 Q-20 -4 -16 6 Z M0 -4 L16 -14 Q20 -4 16 6 Z" fill={c[0]} {...o} strokeWidth={2.6} />
          <circle cx={0} cy={-4} r={5} fill={c[0]} {...o} strokeWidth={2.4} />
          <circle cx={-10} cy={-6} r={1.8} fill={c[1]} />
          <circle cx={10} cy={-6} r={1.8} fill={c[1]} />
        </g>
      );
    case 'hat-shades':
      return (
        <g transform="translate(0 22)">
          <rect x={-20} y={-5} width={17} height={11} rx={4} fill={c[0]} {...o} strokeWidth={2.2} />
          <rect x={3} y={-5} width={17} height={11} rx={4} fill={c[0]} {...o} strokeWidth={2.2} />
          <path d="M-3 -1 h6" stroke={INK} strokeWidth={2.4} />
          <path d="M-16 -2 l4 -2 M7 -2 l4 -2" stroke={c[1]} strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case 'hat-propeller':
      return (
        <g>
          <path d="M-18 4 Q-18 -14 0 -14 Q18 -14 18 4 Z" fill={c[0]} {...o} strokeWidth={2.6} />
          <path d="M-18 4 Q-18 -14 0 -14 L0 4 Z" fill={c[2]} opacity={0.85} />
          <line x1={0} y1={-14} x2={0} y2={-20} stroke={INK} strokeWidth={2.4} />
          <g className="tt-propeller">
            <ellipse cx={-9} cy={-21} rx={9} ry={3} fill={c[1]} {...o} strokeWidth={2} />
            <ellipse cx={9} cy={-21} rx={9} ry={3} fill={c[2]} {...o} strokeWidth={2} />
          </g>
        </g>
      );
    case 'hat-pirate':
      return (
        <g>
          <path d="M-24 2 Q-14 -6 -10 -18 Q0 -26 10 -18 Q14 -6 24 2 Q0 -4 -24 2 Z" fill={c[0]} {...o} strokeWidth={2.6} />
          <circle cx={0} cy={-11} r={4} fill={c[1]} />
          <path d="M-3 -6 l6 4 M3 -6 l-6 4" stroke={c[1]} strokeWidth={1.6} />
        </g>
      );
    case 'hat-crown':
      return (
        <g>
          <path d="M-16 4 L-18 -18 L-8 -8 L0 -22 L8 -8 L18 -18 L16 4 Z" fill={c[0]} {...o} strokeWidth={2.6} />
          <circle cx={0} cy={-3} r={3} fill={c[1]} stroke={INK} strokeWidth={1.4} />
          <circle cx={-9} cy={-1} r={2} fill="#5EA8E8" />
          <circle cx={9} cy={-1} r={2} fill="#5FC46A" />
        </g>
      );
    default:
      return null;
  }
}

export function HatIcon({ id, size = 56 }: { id: string; size?: number | string }) {
  return (
    <Svg size={size} box={id === 'hat-shades' ? '-28 4 56 36' : '-28 -36 56 48'}>
      <Hat id={id} />
    </Svg>
  );
}

// ---- Dice -----------------------------------------------------------------------------------------

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

const RAINBOW_PIPS = ['#E8434A', '#FF8A3D', '#FFC21A', '#5FC46A', '#3E7FE0', '#9B6CF0'];

export const DieFace = memo(function DieFace({ value, skin = 'dice-classic', size = 64, label }: { value: number; skin?: string; size?: number | string; label?: string }) {
  const [face, dot, edge] = COSMETIC_BY_ID.get(skin)?.colors ?? ['#FFFFFF', INK, '#D9D2EE'];
  const pips = PIPS[Math.min(6, Math.max(1, value))] ?? PIPS[1];
  return (
    <Svg size={size} label={label}>
      <rect x={-26} y={-24} width={52} height={52} rx={12} fill={edge} stroke={INK} strokeWidth={3} />
      <rect x={-26} y={-28} width={52} height={50} rx={12} fill={face} stroke={INK} strokeWidth={3} />
      {skin === 'dice-wooden' && <path d="M-20 -14 Q0 -18 20 -12 M-20 4 Q0 0 20 6" fill="none" stroke={edge} strokeWidth={1.6} opacity={0.6} />}
      {skin === 'dice-starry' && <path d={starPath(4)} transform="translate(16 -18)" fill="#fff" opacity={0.6} />}
      {pips.map(([x, y], i) => (
        <circle key={i} cx={x * 12} cy={y * 12 - 3} r={5.2} fill={skin === 'dice-rainbow' ? RAINBOW_PIPS[(value + i) % 6] : dot} />
      ))}
      <path d="M-18 -22 Q-8 -26 4 -24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
});

// ---- Award icons ------------------------------------------------------------------------------------

export function AwardIcon({ icon, color, size = 56, locked }: { icon: AwardIconName; color: string; size?: number | string; locked?: boolean }) {
  const inner: Record<AwardIconName, ReactNode> = {
    flag: <path d="M-8 16 V-16 M-8 -16 L12 -10 L-8 -2" fill="#fff" {...o} strokeWidth={2.6} />,
    trophy: (
      <>
        <path d="M-10 -14 H10 V-4 Q10 6 0 6 Q-10 6 -10 -4 Z" fill="#fff" {...o} strokeWidth={2.4} />
        <path d="M-10 -10 H-15 Q-15 -2 -9 0 M10 -10 H15 Q15 -2 9 0" fill="none" stroke={INK} strokeWidth={2.4} />
        <rect x={-6} y={10} width={12} height={5} rx={1.5} fill="#fff" stroke={INK} strokeWidth={2.2} />
      </>
    ),
    dice: <DieInline />,
    ramp: <path d="M-14 14 L14 -14 M2 -14 H14 V-2" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />,
    chest: (
      <>
        <rect x={-13} y={-4} width={26} height={16} rx={2} fill="#fff" {...o} strokeWidth={2.4} />
        <path d="M-13 -4 Q-13 -14 0 -14 Q13 -14 13 -4" fill="#fff" {...o} strokeWidth={2.4} />
        <rect x={-3} y={-6} width={6} height={7} fill={color} stroke={INK} strokeWidth={1.6} />
      </>
    ),
    crown: <path d="M-14 10 L-16 -10 L-6 -2 L0 -14 L6 -2 L16 -10 L14 10 Z" fill="#fff" {...o} strokeWidth={2.4} />,
    medal: (
      <>
        <path d="M-8 -16 L-2 -2 M8 -16 L2 -2" stroke="#fff" strokeWidth={5} />
        <circle cx={0} cy={6} r={10} fill="#fff" {...o} strokeWidth={2.4} />
        <path d={starPath(5)} transform="translate(0 6)" fill={color} />
      </>
    ),
    people: (
      <>
        <circle cx={-7} cy={-6} r={6} fill="#fff" {...o} strokeWidth={2.2} />
        <circle cx={8} cy={-6} r={6} fill="#fff" {...o} strokeWidth={2.2} />
        <path d="M-17 14 Q-7 0 3 14 M-2 14 Q8 0 18 14" fill="#fff" {...o} strokeWidth={2.2} />
      </>
    ),
    compass: (
      <>
        <circle r={14} fill="#fff" {...o} strokeWidth={2.4} />
        <path d="M0 -10 L4 0 L0 10 L-4 0 Z" fill={color} stroke={INK} strokeWidth={1.6} />
      </>
    ),
    toys: (
      <>
        <rect x={-14} y={0} width={12} height={12} rx={2} fill="#fff" {...o} strokeWidth={2.2} />
        <circle cx={7} cy={6} r={7} fill="#fff" {...o} strokeWidth={2.2} />
        <path d="M-8 -2 L-2 -16 L4 -2 Z" fill="#fff" {...o} strokeWidth={2.2} />
      </>
    ),
    bubble: (
      <>
        <circle r={13} fill="#fff" fillOpacity={0.85} {...o} strokeWidth={2.4} />
        <path d="M-6 -6 Q-2 -10 3 -9" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
      </>
    ),
    bolt: <path d="M2 -16 L-10 2 H0 L-4 16 L10 -4 H0 Z" fill="#fff" {...o} strokeWidth={2.4} />,
    party: (
      <>
        <path d="M-12 14 L-2 -14 L10 12 Z" fill="#fff" {...o} strokeWidth={2.4} />
        <circle cx={12} cy={-10} r={2.5} fill="#fff" />
        <circle cx={-14} cy={-8} r={2} fill="#fff" />
      </>
    ),
  };
  return (
    <Svg size={size} className={locked ? 'tt-award-locked' : undefined}>
      <path d={starPath(28, 0.82)} fill={locked ? '#CFC8DC' : color} {...o} />
      <circle r={20} fill={locked ? '#E6E1EE' : color} stroke="#fff" strokeWidth={2} opacity={0.9} />
      {inner[icon]}
    </Svg>
  );
}

function DieInline() {
  return (
    <>
      <rect x={-13} y={-13} width={26} height={26} rx={6} fill="#fff" {...o} strokeWidth={2.4} />
      {[
        [-6, -6],
        [6, -6],
        [-6, 6],
        [6, 6],
        [0, 0],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.4} fill={INK} />
      ))}
    </>
  );
}
