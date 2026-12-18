import { memo, type ReactNode } from 'react';
import { CHARACTER_BY_ID } from '../data/characters';
import { Hat } from './Icons';

/**
 * The twelve toy characters, drawn as SVG so they stay crisp at any size.
 *
 * Every character is drawn in a 100 x 110 box (feet at y = 44) and shares one face kit, so each
 * can show five expressions. Animation (idle bob, walking hop, happy jump, surprised shake,
 * disappointed droop, victory spin) is done in CSS on the wrapping element (see game.css),
 * keyed by `data-anim`.
 */

export type Expression = 'idle' | 'happy' | 'surprised' | 'sad' | 'victory';
export type Anim = 'none' | 'idle' | 'walk' | 'happy' | 'surprised' | 'sad' | 'victory';

export const INK = '#3B2A5A';
const SW = 3;

/** Where hats sit on each character: centre x, top of head y, head width. */
const HEAD_TOP: Record<string, [number, number, number]> = {
  teddy: [0, -40, 40],
  bolt: [0, -40, 38],
  dino: [4, -38, 40],
  bubbles: [0, -34, 34],
  rocky: [-24, -43, 26],
  chug: [0, -46, 34],
  giggles: [0, -42, 36],
  zoom: [0, -42, 40],
  duck: [0, -43, 36],
  soldier: [0, -52, 30],
  starlight: [0, -36, 36],
  zippy: [0, -38, 38],
};

/** Shiny highlights on the plastic toys: x, y, rx, ry, rotation. */
const GLOSS: Record<string, [number, number, number, number, number][]> = {
  bolt: [
    [-13, -32, 5, 2.4, -25],
    [-15, 7, 3.5, 1.8, -30],
  ],
  zoom: [[-15, -35, 6, 2.6, -38]],
  duck: [[-15, -6, 4, 2, -55]],
  zippy: [[-14, -32, 6, 2.8, -28]],
  soldier: [[-8, -42, 1.8, 5, 0]],
  dino: [[-14, -34, 5, 2.4, -30]],
};

interface FaceProps {
  x?: number;
  y?: number;
  expr: Expression;
  gap?: number;
  eye?: string;
  scale?: number;
  cheeks?: string | null;
  mouth?: boolean;
}

/** Shared eyes, cheeks and mouth. */
export function Face({ x = 0, y = 0, expr, gap = 9, eye = INK, scale = 1, cheeks = '#FF8FA8', mouth = true }: FaceProps) {
  const happy = expr === 'happy' || expr === 'victory';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {cheeks && (
        <>
          <ellipse cx={-gap - 4} cy={6} rx={4.5} ry={3} fill={cheeks} opacity={0.6} />
          <ellipse cx={gap + 4} cy={6} rx={4.5} ry={3} fill={cheeks} opacity={0.6} />
        </>
      )}
      {[-gap, gap].map((ex) => (
        <g key={ex} transform={`translate(${ex} 0)`}>
          {happy ? (
            <path d="M-4.5 1 Q0 -5 4.5 1" fill="none" stroke={eye} strokeWidth={2.6} strokeLinecap="round" />
          ) : expr === 'surprised' ? (
            <>
              <circle r={5.2} fill="#fff" stroke={eye} strokeWidth={1.6} />
              <circle r={2.6} fill={eye} />
              <circle cx={1} cy={-1.2} r={1} fill="#fff" />
            </>
          ) : expr === 'sad' ? (
            <>
              <path d="M-4 3 Q0 -2 4 3" fill="none" stroke={eye} strokeWidth={2.4} strokeLinecap="round" />
              <path d={ex < 0 ? 'M-5 -5 L3 -7' : 'M5 -5 L-3 -7'} stroke={eye} strokeWidth={2} strokeLinecap="round" />
            </>
          ) : (
            <g className="tt-blink">
              <ellipse rx={3.6} ry={4.4} fill={eye} />
              <circle cx={1.2} cy={-1.6} r={1.3} fill="#fff" />
            </g>
          )}
        </g>
      ))}
      {mouth &&
        (expr === 'happy' || expr === 'victory' ? (
          <path d="M-6 6 Q0 15 6 6 Z" fill="#B0304A" stroke={eye} strokeWidth={2} strokeLinejoin="round" />
        ) : expr === 'surprised' ? (
          <ellipse cx={0} cy={9} rx={3} ry={3.8} fill="#B0304A" stroke={eye} strokeWidth={1.8} />
        ) : expr === 'sad' ? (
          <path d="M-5 11 Q0 6 5 11" fill="none" stroke={eye} strokeWidth={2.4} strokeLinecap="round" />
        ) : (
          <path d="M-4.5 7 Q0 11 4.5 7" fill="none" stroke={eye} strokeWidth={2.4} strokeLinecap="round" />
        ))}
    </g>
  );
}


/** Soft toy shading: every outlined part gets a gentle light-to-shadow gradient of its own colour. */
const shadeId = (c: string) => `tt-s-${c.slice(1).toLowerCase()}`;
function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const o = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

type Draw = (c: { main: string; acc: string; expr: Expression; S: (c: string) => string }) => ReactNode;

const ARMS_UP = (expr: Expression) => expr === 'victory' || expr === 'happy';

const DRAW: Record<string, Draw> = {
  teddy: ({ main, acc, expr, S }) => (
    <>
      <ellipse cx={-12} cy={40} rx={10} ry={6} fill={S(main)} {...o} />
      <ellipse cx={12} cy={40} rx={10} ry={6} fill={S(main)} {...o} />
      <ellipse cx={0} cy={20} rx={22} ry={22} fill={S(main)} {...o} />
      <ellipse cx={0} cy={24} rx={13} ry={13} fill={acc} />
      <path d={ARMS_UP(expr) ? 'M-19 10 Q-30 -2 -26 -10' : 'M-19 10 Q-30 18 -24 28'} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-19 10 Q-30 -2 -26 -10' : 'M-19 10 Q-30 18 -24 28'} fill="none" stroke={main} strokeWidth={7} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M19 10 Q30 -2 26 -10' : 'M19 10 Q30 18 24 28'} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M19 10 Q30 -2 26 -10' : 'M19 10 Q30 18 24 28'} fill="none" stroke={main} strokeWidth={7} strokeLinecap="round" />
      <circle cx={-20} cy={-34} r={9} fill={S(main)} {...o} />
      <circle cx={20} cy={-34} r={9} fill={S(main)} {...o} />
      <circle cx={-20} cy={-34} r={4.5} fill={acc} />
      <circle cx={20} cy={-34} r={4.5} fill={acc} />
      <circle cx={0} cy={-16} r={25} fill={S(main)} {...o} />
      <ellipse cx={0} cy={-7} rx={11} ry={8.5} fill={acc} />
      <ellipse cx={0} cy={-11} rx={4} ry={3} fill={INK} />
      <Face y={-18} expr={expr} gap={10} mouth={false} />
      {expr === 'surprised' ? <ellipse cx={0} cy={-3} rx={2.5} ry={3} fill="#B0304A" /> : expr === 'sad' ? <path d="M-4 -1 Q0 -5 4 -1" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" /> : <path d="M-5 -5 Q0 2 5 -5" fill={ARMS_UP(expr) ? '#B0304A' : 'none'} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />}
      <path d="M-6 30 l3 -3 l3 3 l3 -3 l3 3" fill="none" stroke="#C0587A" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
    </>
  ),

  bolt: ({ main, acc, expr, S }) => (
    <>
      <rect x={-17} y={34} width={12} height={10} rx={3} fill={S('#8A97B0')} {...o} />
      <rect x={5} y={34} width={12} height={10} rx={3} fill={S('#8A97B0')} {...o} />
      <rect x={-22} y={2} width={44} height={36} rx={9} fill={S(main)} {...o} />
      <circle cx={0} cy={20} r={9} fill="#fff" {...o} strokeWidth={2.4} />
      <path d={expr === 'sad' ? 'M0 20 L-5 25' : 'M0 20 L5 14'} stroke="#E8434A" strokeWidth={2.6} strokeLinecap="round" />
      <circle cx={-13} cy={8} r={2.5} fill={acc} />
      <circle cx={13} cy={8} r={2.5} fill="#FF6FB5" />
      {/* wind-up key */}
      <rect x={22} y={16} width={8} height={4} fill={S('#C9A227')} {...o} strokeWidth={2} />
      <path d="M30 18 c 0 -10 10 -10 8 -2 c -2 6 -8 2 -8 2 c 0 0 6 4 8 2 c 2 8 -8 8 -8 -2" fill={S(acc)} {...o} strokeWidth={2.2} className="tt-spin-key" />
      <path d={ARMS_UP(expr) ? 'M-22 12 L-32 -4' : 'M-22 12 L-30 26'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-22 12 L-32 -4' : 'M-22 12 L-30 26'} stroke="#8A97B0" strokeWidth={5} strokeLinecap="round" />
      <circle cx={ARMS_UP(expr) ? -33 : -31} cy={ARMS_UP(expr) ? -6 : 28} r={4.5} fill={S(acc)} {...o} strokeWidth={2} />
      <line x1={0} y1={-38} x2={0} y2={-48} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={-50} r={5} fill={S(acc)} {...o} className="tt-antenna" />
      <rect x={-21} y={-38} width={42} height={36} rx={10} fill={S(main)} {...o} />
      <rect x={-15} y={-32} width={30} height={23} rx={7} fill="#1F2E4F" />
      <Face y={-23} expr={expr} gap={7} eye="#7FF0FF" cheeks={null} scale={0.85} />
      <circle cx={-24} cy={-20} r={4} fill={S('#8A97B0')} {...o} strokeWidth={2} />
      <circle cx={24} cy={-20} r={4} fill={S('#8A97B0')} {...o} strokeWidth={2} />
    </>
  ),

  dino: ({ main, acc, expr, S }) => (
    <>
      <path d="M14 30 Q38 34 44 14 Q36 24 18 18 Z" fill={S(main)} {...o} />
      <ellipse cx={-10} cy={40} rx={9} ry={6} fill={S(main)} {...o} />
      <ellipse cx={12} cy={40} rx={9} ry={6} fill={S(main)} {...o} />
      <ellipse cx={0} cy={20} rx={21} ry={22} fill={S(main)} {...o} />
      <ellipse cx={-2} cy={24} rx={12} ry={15} fill="#E8F7C8" />
      {[-8, 2, 12].map((yy, i) => (
        <path key={i} d={`M${14 + i * 3} ${yy} l8 -2 l-4 8 z`} fill={S(acc)} {...o} strokeWidth={2} />
      ))}
      <path d={ARMS_UP(expr) ? 'M-16 8 l-10 -10' : 'M-16 12 l-9 6'} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 8 l-10 -10' : 'M-16 12 l-9 6'} stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-4 -40 l4 -10 l5 9 l5 -9 l3 10" fill={S(acc)} {...o} strokeWidth={2.2} />
      <path d="M-24 -18 Q-26 -44 2 -42 Q28 -42 28 -18 Q30 4 2 4 Q-24 4 -24 -18 Z" fill={S(main)} {...o} />
      <ellipse cx={18} cy={-10} rx={2} ry={1.4} fill={INK} />
      <ellipse cx={8} cy={-10} rx={2} ry={1.4} fill={INK} />
      <Face x={0} y={-22} expr={expr} gap={9} />
    </>
  ),

  bubbles: ({ main, acc, expr, S }) => (
    <>
      <circle cx={20} cy={30} r={8} fill={S(acc)} {...o} />
      <ellipse cx={-10} cy={40} rx={10} ry={6} fill={S(acc)} {...o} />
      <ellipse cx={10} cy={40} rx={10} ry={6} fill={S(acc)} {...o} />
      <ellipse cx={0} cy={20} rx={19} ry={21} fill={S(main)} {...o} />
      <ellipse cx={0} cy={24} rx={11} ry={13} fill={acc} />
      <g className={expr === 'sad' ? 'tt-ears-droop' : undefined}>
        <path d="M-12 -30 Q-24 -74 -6 -66 Q2 -58 -2 -30 Z" fill={S(main)} {...o} transform={expr === 'sad' ? 'rotate(-35 -8 -32)' : undefined} />
        <path d="M-10 -34 Q-17 -62 -7 -59 Q-3 -54 -5 -34 Z" fill="#FFD6E7" transform={expr === 'sad' ? 'rotate(-35 -8 -32)' : undefined} />
        <path d="M12 -30 Q24 -74 6 -66 Q-2 -58 2 -30 Z" fill={S(main)} {...o} transform={expr === 'sad' ? 'rotate(35 8 -32)' : undefined} />
        <path d="M10 -34 Q17 -62 7 -59 Q3 -54 5 -34 Z" fill="#FFD6E7" transform={expr === 'sad' ? 'rotate(35 8 -32)' : undefined} />
      </g>
      <path d={ARMS_UP(expr) ? 'M-16 8 Q-28 -2 -24 -10' : 'M-16 10 Q-24 18 -18 26'} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 8 Q-28 -2 -24 -10' : 'M-16 10 Q-24 18 -18 26'} fill="none" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={0} cy={-14} rx={23} ry={21} fill={S(main)} {...o} />
      <path d="M-2 -6 h4 l-2 2.5 z" fill="#E0569A" />
      <Face y={-16} expr={expr} gap={9} mouth={expr !== 'idle'} />
      {expr === 'idle' && <path d="M-4 -1 Q-2 2 0 -1 Q2 2 4 -1" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />}
      <rect x={-3} y={-1} width={6} height={4} rx={1} fill="#fff" stroke={INK} strokeWidth={1.2} />
    </>
  ),

  rocky: ({ main, acc, expr, S }) => {
    // Rocker curve: y = 30 + 48 t (1 - t) for x = -46 + 92 t.
    const rock = (x: number) => {
      const t = (x + 46) / 92;
      return 30 + 48 * t * (1 - t);
    };
    const legs: [number, number][] = [
      [-17, -25],
      [-9, -11],
      [11, 13],
      [19, 27],
    ];
    const happy = expr === 'happy' || expr === 'victory';
    return (
      <>
        {/* yarn tail */}
        {[0, 1, 2].map((i) => (
          <path key={`t${i}`} d={`M20 2 Q${36 + i * 3} ${-2 + i * 4} ${33 + i * 4} ${16 + i * 5}`} fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />
        ))}
        {[0, 1, 2].map((i) => (
          <path key={`u${i}`} d={`M20 2 Q${36 + i * 3} ${-2 + i * 4} ${33 + i * 4} ${16 + i * 5}`} fill="none" stroke={acc} strokeWidth={3.2} strokeLinecap="round" />
        ))}
        {/* legs down to the rocker */}
        {legs.map(([top, foot]) => (
          <path key={`l${top}`} d={`M${top} 14 L${foot} ${rock(foot) - 3}`} stroke={INK} strokeWidth={8.5} strokeLinecap="round" />
        ))}
        {legs.map(([top, foot]) => (
          <path key={`m${top}`} d={`M${top} 14 L${foot} ${rock(foot) - 3}`} stroke="#C8653A" strokeWidth={4} strokeLinecap="round" />
        ))}
        {/* wooden rocker */}
        <path d="M-46 30 Q0 54 46 30" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <path d="M-46 30 Q0 54 46 30" fill="none" stroke="#A9532B" strokeWidth={5.4} strokeLinecap="round" />
        <path d="M-36 33.6 Q0 48.5 36 33.6" fill="none" stroke="#E79A62" strokeWidth={1.3} strokeLinecap="round" />
        {/* body with dapples and a saddle */}
        <ellipse cx={0} cy={8} rx={25} ry={12} fill={S(main)} {...o} />
        <circle cx={15} cy={9} r={2.4} fill="#F3B486" />
        <circle cx={19} cy={4} r={1.6} fill="#F3B486" />
        <circle cx={-13} cy={12} r={1.8} fill="#F3B486" />
        <path d="M-7 -3 Q3 -8 13 -3 L11 11 Q3 14 -5 11 Z" fill={S('#E8434A')} {...o} strokeWidth={2.4} />
        <circle cx={3} cy={3} r={2.4} fill="#FFD447" stroke={INK} strokeWidth={1.2} />
        <path d="M3 11 v7" stroke={INK} strokeWidth={1.6} />
        <rect x={0} y={17} width={6} height={3.4} rx={1.4} fill="#FFD447" stroke={INK} strokeWidth={1.2} />
        {/* neck */}
        <path d="M-24 4 Q-29 -14 -22 -26 L-8 -22 Q-11 -6 -6 2 Z" fill={S(main)} {...o} />
        {/* head, looking forward with a long soft muzzle */}
        <path d="M-9 -31 Q-11 -44 -24 -42 Q-37 -40 -43 -27 Q-47 -17 -39 -12 Q-31 -9 -25 -16 Q-15 -14 -10 -20 Q-6 -25 -9 -31 Z" fill={S(main)} {...o} />
        <path d="M-13 -38 L-9 -53 L-3 -38 Z" fill={S(main)} {...o} strokeWidth={2.4} />
        <path d="M-10 -41 L-8.6 -48" stroke="#F2A0A8" strokeWidth={2} strokeLinecap="round" />
        <ellipse cx={-39} cy={-19} rx={8} ry={7} fill={S('#F6C69A')} {...o} strokeWidth={2.4} />
        <ellipse cx={-42.5} cy={-21.5} rx={1.3} ry={1.8} fill={INK} />
        {/* bridle */}
        <path d="M-32 -26 Q-29 -19 -32 -12" fill="none" stroke="#E8434A" strokeWidth={2.4} strokeLinecap="round" />
        <circle cx={-30} cy={-19} r={1.8} fill="#FFD447" stroke={INK} strokeWidth={1} />
        {/* yarn mane down the neck */}
        {[
          [-20, -43, 4.2],
          [-12, -41, 4.6],
          [-6, -34, 4.6],
          [-4, -25, 4.4],
          [-4, -16, 4.2],
          [-3.5, -7, 4],
          [-3.5, 1, 3.6],
        ].map(([x, y, r]) => (
          <circle key={`n${y}`} cx={x} cy={y} r={r} fill={S(acc)} {...o} strokeWidth={2} />
        ))}
        <ellipse cx={-22} cy={-21} rx={4} ry={2.6} fill="#FF8FA8" opacity={0.6} />
        <Face x={-25} y={-29} expr={expr} gap={0.01} scale={0.92} mouth={false} cheeks={null} />
        {happy ? (
          <path d="M-45 -15 Q-40 -9 -35 -14 Z" fill="#B0304A" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        ) : expr === 'sad' ? (
          <path d="M-44 -12 Q-40 -15 -36 -12" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        ) : expr === 'surprised' ? (
          <ellipse cx={-40} cy={-13.5} rx={2.2} ry={2.6} fill="#B0304A" stroke={INK} strokeWidth={1.4} />
        ) : (
          <path d="M-44 -14 Q-40 -11 -36 -14" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        )}
      </>
    );
  },

  chug: ({ main, acc, expr, S }) => (
    <>
      <rect x={-14} y={34} width={11} height={10} rx={3} fill={S('#2C2C44')} {...o} />
      <rect x={3} y={34} width={11} height={10} rx={3} fill={S('#2C2C44')} {...o} />
      <path d="M-18 6 h36 l4 32 h-44 Z" fill={S(main)} {...o} />
      <rect x={-3} y={6} width={6} height={32} fill={acc} />
      {[14, 24].map((y) => (
        <circle key={y} cx={-8} cy={y} r={2.2} fill="#FFD447" stroke={INK} strokeWidth={1} />
      ))}
      <path d={ARMS_UP(expr) ? 'M18 10 L28 -6' : 'M18 12 L24 28'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 10 L28 -6' : 'M18 12 L24 28'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d="M-18 12 L-24 22" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M-18 12 L-24 22" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <rect x={-31} y={18} width={9} height={6} rx={2} fill={S('#C9CED8')} {...o} strokeWidth={2} />
      <circle cx={0} cy={-16} r={22} fill={S('#F2C79B')} {...o} />
      <path d="M-20 -24 Q-20 -46 0 -46 Q20 -46 20 -24 Z" fill={S(acc)} {...o} />
      <rect x={-26} y={-28} width={40} height={7} rx={3.5} fill={S('#1E3F80')} {...o} strokeWidth={2.4} />
      <circle cx={0} cy={-36} r={4} fill="#FFD447" stroke={INK} strokeWidth={1.6} />
      <Face y={-12} expr={expr} gap={8} />
      <path d="M-9 -3 Q-4 -7 0 -4 Q4 -7 9 -3 Q4 0 0 -2 Q-4 0 -9 -3 Z" fill="#8A4B22" opacity={expr === 'happy' || expr === 'victory' ? 0 : 1} />
    </>
  ),

  giggles: ({ main, acc, expr, S }) => (
    <>
      <ellipse cx={-11} cy={41} rx={11} ry={5.5} fill={S('#E8434A')} {...o} />
      <ellipse cx={11} cy={41} rx={11} ry={5.5} fill={S('#E8434A')} {...o} />
      <path d="M-20 2 Q-24 38 -14 38 h28 Q24 38 20 2 Z" fill={S(main)} {...o} />
      {[
        [-10, 14],
        [8, 10],
        [0, 26],
        [-12, 30],
        [12, 28],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.2} fill={acc} />
      ))}
      <path d={ARMS_UP(expr) ? 'M-18 8 L-30 -6' : 'M-18 10 L-26 26'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-18 8 L-30 -6' : 'M-18 10 L-26 26'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -6' : 'M18 10 L26 26'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -6' : 'M18 10 L26 26'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d="M-22 2 l6 -6 l5 6 l5 -6 l6 6 l5 -6 l6 6 l5 -6 l6 6" fill="#fff" {...o} strokeWidth={2.2} />
      <circle cx={-22} cy={-24} r={10} fill={S('#FF6FB5')} {...o} />
      <circle cx={22} cy={-24} r={10} fill={S('#5EA8E8')} {...o} />
      <circle cx={-14} cy={-38} r={9} fill={S('#FFD447')} {...o} />
      <circle cx={14} cy={-38} r={9} fill={S('#5FC46A')} {...o} />
      <circle cx={0} cy={-16} r={21} fill={S('#FFF4EA')} {...o} />
      <path d="M-12 -32 l-2 -5 M12 -32 l2 -5" stroke={INK} strokeWidth={2} />
      <Face y={-18} expr={expr} gap={8} cheeks="#FF6F8E" />
      <circle cx={0} cy={-10} r={4.6} fill="#E8434A" stroke={INK} strokeWidth={1.8} />
      <circle cx={-1.4} cy={-11.6} r={1.3} fill="#fff" />
    </>
  ),

  zoom: ({ main, acc, expr, S }) => (
    <>
      <rect x={-26} y={4} width={12} height={26} rx={4} fill={S('#C9CED8')} {...o} />
      <ellipse cx={-11} cy={40} rx={10} ry={6} fill={S('#8A97B0')} {...o} />
      <ellipse cx={11} cy={40} rx={10} ry={6} fill={S('#8A97B0')} {...o} />
      <rect x={-19} y={2} width={38} height={36} rx={12} fill={S(main)} {...o} />
      <rect x={-19} y={26} width={38} height={5} fill={acc} />
      <rect x={-8} y={10} width={16} height={10} rx={2} fill="#5EA8E8" stroke={INK} strokeWidth={2} />
      <circle cx={-3} cy={15} r={1.6} fill="#E8434A" />
      <circle cx={3} cy={15} r={1.6} fill="#FFD447" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -8' : 'M18 10 L24 26'} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -8' : 'M18 10 L24 26'} stroke={main} strokeWidth={6} strokeLinecap="round" />
      <path d="M-18 10 L-24 24" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M-18 10 L-24 24" stroke={main} strokeWidth={6} strokeLinecap="round" />
      <circle cx={0} cy={-18} r={25} fill={S(main)} {...o} />
      <rect x={-18} y={-32} width={36} height={28} rx={13} fill="#F2C79B" stroke={INK} strokeWidth={2.4} />
      <path d="M-17 -24 Q-6 -36 14 -30" fill="none" stroke="#6B3E1E" strokeWidth={5} strokeLinecap="round" />
      <Face y={-18} expr={expr} gap={7} scale={0.92} />
      <path d="M-14 -30 Q-4 -36 6 -33" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <circle cx={-25} cy={-18} r={5} fill={S(acc)} {...o} strokeWidth={2} />
      <circle cx={25} cy={-18} r={5} fill={S(acc)} {...o} strokeWidth={2} />
    </>
  ),

  duck: ({ main, acc, expr, S }) => (
    <>
      <ellipse cx={-10} cy={41} rx={9} ry={4.5} fill={S('#FF8A3D')} {...o} />
      <ellipse cx={10} cy={41} rx={9} ry={4.5} fill={S('#FF8A3D')} {...o} />
      <path d="M-26 20 Q-30 42 0 42 Q30 42 30 18 Q38 10 34 4 Q26 12 20 8 Q0 2 -26 20 Z" fill={S(main)} {...o} />
      <path d={ARMS_UP(expr) ? 'M-10 18 Q-24 4 -30 -2 Q-14 8 -4 14' : 'M-12 20 Q0 32 14 22 Q2 26 -12 20'} fill={S('#FFC21A')} {...o} strokeWidth={2.4} />
      <circle cx={0} cy={-14} r={22} fill={S(main)} {...o} />
      <path d="M-24 -26 Q0 -54 24 -26 Q0 -32 -24 -26 Z" fill={S(acc)} {...o} />
      <path d="M-28 -24 Q0 -20 28 -24" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M-5 -40 l5 -4 l5 4 l-5 4 Z" fill="#fff" />
      <path d="M2 -6 Q12 -10 20 -4 Q12 4 2 0 Z" fill={S('#FF8A3D')} {...o} strokeWidth={2.4} />
      <path d="M-4 -24 L12 -18" stroke={INK} strokeWidth={1.6} />
      <circle cx={8} cy={-16} r={5} fill={INK} />
      <Face x={-8} y={-16} expr={expr} gap={0.01} mouth={false} cheeks="#FF8FA8" scale={0.9} />
      {(expr === 'happy' || expr === 'victory') && <path d="M4 -2 Q12 6 18 -2" fill="#B0304A" stroke={INK} strokeWidth={1.6} />}
    </>
  ),

  soldier: ({ main, acc, expr, S }) => (
    <>
      <rect x={-12} y={36} width={10} height={8} rx={2} fill={S('#2C2C44')} {...o} />
      <rect x={2} y={36} width={10} height={8} rx={2} fill={S('#2C2C44')} {...o} />
      <rect x={-12} y={22} width={24} height={16} fill={S(acc)} {...o} />
      <line x1={0} y1={24} x2={0} y2={38} stroke={INK} strokeWidth={2} />
      <rect x={-16} y={0} width={32} height={26} rx={6} fill={S(main)} {...o} />
      <path d="M-16 2 L16 22 M16 2 L-16 22" stroke="#fff" strokeWidth={3} opacity={0.9} />
      {[6, 14].map((y) => (
        <circle key={y} cx={0} cy={y} r={2} fill="#FFD447" stroke={INK} strokeWidth={1} />
      ))}
      <path d={ARMS_UP(expr) ? 'M16 4 L26 -10' : 'M16 6 L20 24'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 L26 -10' : 'M16 6 L20 24'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d="M-16 6 L-20 24" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M-16 6 L-20 24" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <rect x={-20} y={-6} width={8} height={5} rx={2} fill={S('#FFD447')} {...o} strokeWidth={1.6} />
      <rect x={12} y={-6} width={8} height={5} rx={2} fill={S('#FFD447')} {...o} strokeWidth={1.6} />
      <circle cx={0} cy={-14} r={16} fill={S('#F7D3B0')} {...o} />
      <rect x={-14} y={-52} width={28} height={30} rx={6} fill={S('#2C2C44')} {...o} />
      <rect x={-15} y={-26} width={30} height={5} rx={2} fill={S('#FFD447')} {...o} strokeWidth={1.6} />
      <circle cx={0} cy={-44} r={3.5} fill="#E8434A" stroke={INK} strokeWidth={1.4} />
      <Face y={-12} expr={expr} gap={6} scale={0.85} cheeks="#FF6F8E" />
    </>
  ),

  starlight: ({ main, acc, expr, S }) => {
    const up = ARMS_UP(expr);
    const happy = expr === 'happy' || expr === 'victory';
    return (
      <>
        {/* rainbow tail */}
        <path d="M14 22 Q40 28 40 8 Q40 -6 28 -2 Q35 4 31 13 Q26 21 13 15 Z" fill="url(#tt-rainbow)" {...o} />
        {/* back hooves */}
        <ellipse cx={-15} cy={41} rx={7} ry={4.5} fill={S(acc)} {...o} strokeWidth={2.4} />
        <ellipse cx={15} cy={41} rx={7} ry={4.5} fill={S(acc)} {...o} strokeWidth={2.4} />
        {/* plump body */}
        <ellipse cx={0} cy={22} rx={20} ry={18} fill={S(main)} {...o} />
        <ellipse cx={0} cy={26} rx={10} ry={10} fill="#FFE3F1" />
        <path d="M-5 26 l2 -2 l2 2 l2 -2 l2 2 l2 -2" fill="none" stroke="#F28DBE" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
        {/* front legs */}
        {[-8, 8].map((x) => (
          <g key={x}>
            <rect x={x - 5} y={30} width={10} height={14} rx={5} fill={S(main)} {...o} />
            <path d={`M${x - 5} 39.5 h10 v1 a3 3 0 0 1 -3 3 h-4 a3 3 0 0 1 -3 -3 Z`} fill={acc} />
          </g>
        ))}
        {/* waving hooves */}
        <path d={up ? 'M-17 10 Q-29 0 -26 -9' : 'M-17 12 Q-26 18 -22 27'} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <path d={up ? 'M-17 10 Q-29 0 -26 -9' : 'M-17 12 Q-26 18 -22 27'} fill="none" stroke="#F3F0FA" strokeWidth={5} strokeLinecap="round" />
        <path d={up ? 'M17 10 Q29 0 26 -9' : 'M17 12 Q26 18 22 27'} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <path d={up ? 'M17 10 Q29 0 26 -9' : 'M17 12 Q26 18 22 27'} fill="none" stroke="#F3F0FA" strokeWidth={5} strokeLinecap="round" />
        {/* ears */}
        <path d="M-21 -26 Q-29 -46 -11 -38 Z" fill={S(main)} {...o} strokeWidth={2.4} />
        <path d="M21 -26 Q29 -46 11 -38 Z" fill={S(main)} {...o} strokeWidth={2.4} />
        <path d="M-19 -30 Q-23 -41 -14 -37 Z" fill="#FFC4DF" />
        <path d="M19 -30 Q23 -41 14 -37 Z" fill="#FFC4DF" />
        {/* head and soft muzzle */}
        <ellipse cx={0} cy={-14} rx={24} ry={21} fill={S(main)} {...o} />
        <ellipse cx={0} cy={-2} rx={12} ry={7.5} fill={S('#FFE3F1')} {...o} strokeWidth={2.2} />
        <ellipse cx={-4} cy={-3.5} rx={1.4} ry={1.1} fill="#C0587A" />
        <ellipse cx={4} cy={-3.5} rx={1.4} ry={1.1} fill="#C0587A" />
        {/* pastel mane curls */}
        {[
          [-25, 4, 4.6, '#FF9ACB'],
          [-27, -4, 5.4, acc],
          [-27, -13, 5.8, '#7FD3FF'],
          [-23, -22, 6.2, '#FF9ACB'],
          [-16, -30, 6.4, acc],
          [-7, -35, 5.8, '#FF9ACB'],
          [4, -36, 5, '#7FD3FF'],
          [12, -34, 4.2, acc],
        ].map(([x, y, r, c]) => (
          <circle key={`${x}${y}`} cx={x as number} cy={y as number} r={r as number} fill={S(c as string)} {...o} strokeWidth={2} />
        ))}
        {/* golden horn */}
        <path d="M-5.5 -33 L0 -61 L5.5 -33 Z" fill={S('#FFD447')} {...o} strokeWidth={2.2} />
        <path d="M-4.2 -38.5 L4 -41 M-3 -45 L2.8 -47 M-1.8 -51 L1.6 -52.5" stroke="#D99300" strokeWidth={1.4} strokeLinecap="round" />
        <Face y={-15} expr={expr} gap={9} mouth={false} cheeks="#FF9ACB" />
        {expr !== 'happy' && expr !== 'victory' && expr !== 'sad' && (
          <path d="M-12.6 -16.5 l-3.4 -1 M-12.2 -14 l-3.4 0.4 M12.6 -16.5 l3.4 -1 M12.2 -14 l3.4 0.4" stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
        )}
        {happy ? (
          <path d="M-4 1 Q0 7 4 1 Z" fill="#B0304A" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        ) : expr === 'sad' ? (
          <path d="M-3.5 3.5 Q0 1 3.5 3.5" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" />
        ) : expr === 'surprised' ? (
          <ellipse cx={0} cy={2.5} rx={2} ry={2.4} fill="#B0304A" stroke={INK} strokeWidth={1.3} />
        ) : (
          <path d="M-3.5 1.5 Q0 4 3.5 1.5" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round" />
        )}
        <path className="tt-sparkle" d="M32 -30 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#FFD447" />
      </>
    );
  },

  zippy: ({ main, acc, expr, S }) => (
    <>
      <ellipse cx={-10} cy={40} rx={9} ry={6} fill={S(main)} {...o} />
      <ellipse cx={10} cy={40} rx={9} ry={6} fill={S(main)} {...o} />
      <path d="M-18 6 Q-24 40 0 40 Q24 40 18 6 Z" fill={S(main)} {...o} />
      <ellipse cx={0} cy={16} rx={26} ry={6} fill={S('#C9CED8')} {...o} />
      {[-16, -6, 4, 14].map((x, i) => (
        <circle key={x} cx={x + 1} cy={16} r={2} fill={['#FFD447', '#FF6FB5', '#5EA8E8', '#FFD447'][i]} />
      ))}
      <path d={ARMS_UP(expr) ? 'M-16 4 Q-30 -6 -26 -14' : 'M-16 8 Q-28 14 -24 24'} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 4 Q-30 -6 -26 -14' : 'M-16 8 Q-28 14 -24 24'} fill="none" stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 Q30 -6 26 -14' : 'M16 8 Q28 14 24 24'} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 Q30 -6 26 -14' : 'M16 8 Q28 14 24 24'} fill="none" stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-10 -34 Q-18 -46 -20 -52" fill="none" stroke={INK} strokeWidth={2.6} />
      <path d="M10 -34 Q18 -46 20 -52" fill="none" stroke={INK} strokeWidth={2.6} />
      <circle cx={-20} cy={-53} r={5} fill={S(acc)} {...o} strokeWidth={2.2} className="tt-antenna" />
      <circle cx={20} cy={-53} r={5} fill={S(acc)} {...o} strokeWidth={2.2} className="tt-antenna" />
      <path d="M-26 -14 Q-28 -40 0 -40 Q28 -40 26 -14 Q24 6 0 6 Q-24 6 -26 -14 Z" fill={S(main)} {...o} />
      <Face y={-18} expr={expr} gap={10} scale={1.1} cheeks="#FF6FB5" />
      <circle cx={0} cy={-30} r={3} fill={acc} opacity={0.7} />
    </>
  ),
};

export interface ToyCharacterProps {
  id: string;
  expression?: Expression;
  anim?: Anim;
  hat?: string | null;
  size?: number | string;
  title?: string;
  className?: string;
  /** Faded silhouette for locked characters. */
  locked?: boolean;
}

/** One toy character as an SVG. */
export const ToyCharacter = memo(function ToyCharacter({ id, expression = 'idle', anim = 'none', hat = null, size = 100, title, className, locked }: ToyCharacterProps) {
  const def = CHARACTER_BY_ID.get(id) ?? CHARACTER_BY_ID.get('teddy')!;
  const draw = DRAW[def.id] ?? DRAW.teddy;
  const head = HEAD_TOP[def.id] ?? [0, -40, 36];
  const used = new Set<string>();
  const S = (c: string) => {
    used.add(c.toLowerCase());
    return `url(#${shadeId(c)})`;
  };
  const body = draw({ main: def.color, acc: def.accent, expr: expression, S });
  return (
    <svg
      className={`tt-char ${className ?? ''}`}
      data-anim={anim}
      viewBox="-50 -66 100 114"
      width={size}
      height={typeof size === 'number' ? size * 1.14 : undefined}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={locked ? { filter: 'brightness(0) opacity(0.28)' } : undefined}
    >
      <defs>
        <linearGradient id="tt-rainbow" x1="0" x2="1">
          <stop offset="0" stopColor="#FF6F8E" />
          <stop offset="0.33" stopColor="#FFD447" />
          <stop offset="0.66" stopColor="#5FC46A" />
          <stop offset="1" stopColor="#5EA8E8" />
        </linearGradient>
        {[...used].map((c) => (
          <radialGradient key={c} id={shadeId(c)} cx="0.38" cy="0.32" r="0.8" fx="0.3" fy="0.2">
            <stop offset="0" stopColor={mix(c, '#ffffff', 0.55)} />
            <stop offset="0.45" stopColor={c} />
            <stop offset="1" stopColor={mix(c, '#3b2a5a', 0.3)} />
          </radialGradient>
        ))}
      </defs>
      <ellipse className="tt-char-shadow" cx={0} cy={45} rx={26} ry={4.5} fill="#000" opacity={0.14} />
      <g className="tt-char-body">
        {body}
        {(GLOSS[def.id] ?? []).map(([x, y, rx, ry, rot], i) => (
          <ellipse key={`g${i}`} cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity={0.55} transform={`rotate(${rot} ${x} ${y})`} />
        ))}
        {hat && !locked && (
          <g transform={`translate(${head[0]} ${head[1]}) scale(${head[2] / 40})`}>
            <Hat id={hat} />
          </g>
        )}
      </g>
    </svg>
  );
});
