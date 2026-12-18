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
  rocky: [-10, -40, 30],
  chug: [0, -46, 34],
  giggles: [0, -42, 36],
  zoom: [0, -42, 40],
  duck: [0, -43, 36],
  soldier: [0, -52, 30],
  starlight: [-4, -36, 32],
  zippy: [0, -38, 38],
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

const o = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

type Draw = (c: { main: string; acc: string; expr: Expression }) => ReactNode;

const ARMS_UP = (expr: Expression) => expr === 'victory' || expr === 'happy';

const DRAW: Record<string, Draw> = {
  teddy: ({ main, acc, expr }) => (
    <>
      <ellipse cx={-12} cy={40} rx={10} ry={6} fill={main} {...o} />
      <ellipse cx={12} cy={40} rx={10} ry={6} fill={main} {...o} />
      <ellipse cx={0} cy={20} rx={22} ry={22} fill={main} {...o} />
      <ellipse cx={0} cy={24} rx={13} ry={13} fill={acc} />
      <path d={ARMS_UP(expr) ? 'M-19 10 Q-30 -2 -26 -10' : 'M-19 10 Q-30 18 -24 28'} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-19 10 Q-30 -2 -26 -10' : 'M-19 10 Q-30 18 -24 28'} fill="none" stroke={main} strokeWidth={7} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M19 10 Q30 -2 26 -10' : 'M19 10 Q30 18 24 28'} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M19 10 Q30 -2 26 -10' : 'M19 10 Q30 18 24 28'} fill="none" stroke={main} strokeWidth={7} strokeLinecap="round" />
      <circle cx={-20} cy={-34} r={9} fill={main} {...o} />
      <circle cx={20} cy={-34} r={9} fill={main} {...o} />
      <circle cx={-20} cy={-34} r={4.5} fill={acc} />
      <circle cx={20} cy={-34} r={4.5} fill={acc} />
      <circle cx={0} cy={-16} r={25} fill={main} {...o} />
      <ellipse cx={0} cy={-7} rx={11} ry={8.5} fill={acc} />
      <ellipse cx={0} cy={-11} rx={4} ry={3} fill={INK} />
      <Face y={-18} expr={expr} gap={10} mouth={false} />
      {expr === 'surprised' ? <ellipse cx={0} cy={-3} rx={2.5} ry={3} fill="#B0304A" /> : expr === 'sad' ? <path d="M-4 -1 Q0 -5 4 -1" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" /> : <path d="M-5 -5 Q0 2 5 -5" fill={ARMS_UP(expr) ? '#B0304A' : 'none'} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />}
      <path d="M-6 30 l3 -3 l3 3 l3 -3 l3 3" fill="none" stroke="#C0587A" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
    </>
  ),

  bolt: ({ main, acc, expr }) => (
    <>
      <rect x={-17} y={34} width={12} height={10} rx={3} fill="#8A97B0" {...o} />
      <rect x={5} y={34} width={12} height={10} rx={3} fill="#8A97B0" {...o} />
      <rect x={-22} y={2} width={44} height={36} rx={9} fill={main} {...o} />
      <circle cx={0} cy={20} r={9} fill="#fff" {...o} strokeWidth={2.4} />
      <path d={expr === 'sad' ? 'M0 20 L-5 25' : 'M0 20 L5 14'} stroke="#E8434A" strokeWidth={2.6} strokeLinecap="round" />
      <circle cx={-13} cy={8} r={2.5} fill={acc} />
      <circle cx={13} cy={8} r={2.5} fill="#FF6FB5" />
      {/* wind-up key */}
      <rect x={22} y={16} width={8} height={4} fill="#C9A227" {...o} strokeWidth={2} />
      <path d="M30 18 c 0 -10 10 -10 8 -2 c -2 6 -8 2 -8 2 c 0 0 6 4 8 2 c 2 8 -8 8 -8 -2" fill={acc} {...o} strokeWidth={2.2} className="tt-spin-key" />
      <path d={ARMS_UP(expr) ? 'M-22 12 L-32 -4' : 'M-22 12 L-30 26'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-22 12 L-32 -4' : 'M-22 12 L-30 26'} stroke="#8A97B0" strokeWidth={5} strokeLinecap="round" />
      <circle cx={ARMS_UP(expr) ? -33 : -31} cy={ARMS_UP(expr) ? -6 : 28} r={4.5} fill={acc} {...o} strokeWidth={2} />
      <line x1={0} y1={-38} x2={0} y2={-48} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={-50} r={5} fill={acc} {...o} className="tt-antenna" />
      <rect x={-21} y={-38} width={42} height={36} rx={10} fill={main} {...o} />
      <rect x={-15} y={-32} width={30} height={23} rx={7} fill="#1F2E4F" />
      <Face y={-23} expr={expr} gap={7} eye="#7FF0FF" cheeks={null} scale={0.85} />
      <circle cx={-24} cy={-20} r={4} fill="#8A97B0" {...o} strokeWidth={2} />
      <circle cx={24} cy={-20} r={4} fill="#8A97B0" {...o} strokeWidth={2} />
    </>
  ),

  dino: ({ main, acc, expr }) => (
    <>
      <path d="M14 30 Q38 34 44 14 Q36 24 18 18 Z" fill={main} {...o} />
      <ellipse cx={-10} cy={40} rx={9} ry={6} fill={main} {...o} />
      <ellipse cx={12} cy={40} rx={9} ry={6} fill={main} {...o} />
      <ellipse cx={0} cy={20} rx={21} ry={22} fill={main} {...o} />
      <ellipse cx={-2} cy={24} rx={12} ry={15} fill="#E8F7C8" />
      {[-8, 2, 12].map((yy, i) => (
        <path key={i} d={`M${14 + i * 3} ${yy} l8 -2 l-4 8 z`} fill={acc} {...o} strokeWidth={2} />
      ))}
      <path d={ARMS_UP(expr) ? 'M-16 8 l-10 -10' : 'M-16 12 l-9 6'} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 8 l-10 -10' : 'M-16 12 l-9 6'} stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-4 -40 l4 -10 l5 9 l5 -9 l3 10" fill={acc} {...o} strokeWidth={2.2} />
      <path d="M-24 -18 Q-26 -44 2 -42 Q28 -42 28 -18 Q30 4 2 4 Q-24 4 -24 -18 Z" fill={main} {...o} />
      <ellipse cx={18} cy={-10} rx={2} ry={1.4} fill={INK} />
      <ellipse cx={8} cy={-10} rx={2} ry={1.4} fill={INK} />
      <Face x={0} y={-22} expr={expr} gap={9} />
    </>
  ),

  bubbles: ({ main, acc, expr }) => (
    <>
      <circle cx={20} cy={30} r={8} fill={acc} {...o} />
      <ellipse cx={-10} cy={40} rx={10} ry={6} fill={acc} {...o} />
      <ellipse cx={10} cy={40} rx={10} ry={6} fill={acc} {...o} />
      <ellipse cx={0} cy={20} rx={19} ry={21} fill={main} {...o} />
      <ellipse cx={0} cy={24} rx={11} ry={13} fill={acc} />
      <g className={expr === 'sad' ? 'tt-ears-droop' : undefined}>
        <path d="M-12 -30 Q-24 -74 -6 -66 Q2 -58 -2 -30 Z" fill={main} {...o} transform={expr === 'sad' ? 'rotate(-35 -8 -32)' : undefined} />
        <path d="M-10 -34 Q-17 -62 -7 -59 Q-3 -54 -5 -34 Z" fill="#FFD6E7" transform={expr === 'sad' ? 'rotate(-35 -8 -32)' : undefined} />
        <path d="M12 -30 Q24 -74 6 -66 Q-2 -58 2 -30 Z" fill={main} {...o} transform={expr === 'sad' ? 'rotate(35 8 -32)' : undefined} />
        <path d="M10 -34 Q17 -62 7 -59 Q3 -54 5 -34 Z" fill="#FFD6E7" transform={expr === 'sad' ? 'rotate(35 8 -32)' : undefined} />
      </g>
      <path d={ARMS_UP(expr) ? 'M-16 8 Q-28 -2 -24 -10' : 'M-16 10 Q-24 18 -18 26'} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 8 Q-28 -2 -24 -10' : 'M-16 10 Q-24 18 -18 26'} fill="none" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={0} cy={-14} rx={23} ry={21} fill={main} {...o} />
      <path d="M-2 -6 h4 l-2 2.5 z" fill="#E0569A" />
      <Face y={-16} expr={expr} gap={9} mouth={expr !== 'idle'} />
      {expr === 'idle' && <path d="M-4 -1 Q-2 2 0 -1 Q2 2 4 -1" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />}
      <rect x={-3} y={-1} width={6} height={4} rx={1} fill="#fff" stroke={INK} strokeWidth={1.2} />
    </>
  ),

  rocky: ({ main, acc, expr }) => (
    <>
      <path d="M-40 34 Q0 54 40 34" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M-40 34 Q0 54 40 34" fill="none" stroke="#B5582E" strokeWidth={6} strokeLinecap="round" />
      {[-22, -8, 8, 22].map((x) => (
        <line key={x} x1={x} y1={24} x2={x * 1.05} y2={40 - Math.abs(x) * 0.12} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      ))}
      {[-22, -8, 8, 22].map((x) => (
        <line key={`b${x}`} x1={x} y1={24} x2={x * 1.05} y2={40 - Math.abs(x) * 0.12} stroke={main} strokeWidth={2.5} strokeLinecap="round" />
      ))}
      <path d="M22 10 Q42 8 40 28 Q34 20 26 22 Z" fill={acc} {...o} />
      <rect x={-28} y={4} width={54} height={24} rx={12} fill={main} {...o} />
      <path d="M-6 4 h20 v12 q-10 6 -20 0 Z" fill="#E8434A" {...o} strokeWidth={2.2} />
      <circle cx={4} cy={10} r={2.6} fill="#FFD447" />
      <path d="M-26 12 Q-36 -10 -26 -34 Q-8 -46 4 -30 Q10 -18 -4 -12 L-12 8 Z" fill={main} {...o} />
      <path d="M-24 -34 Q-12 -50 2 -32 Q-6 -34 -8 -26 Q-16 -36 -24 -28 Z" fill={acc} {...o} strokeWidth={2.4} />
      <path d="M-18 -30 Q-30 -26 -28 -12" fill="none" stroke={acc} strokeWidth={6} strokeLinecap="round" />
      <path d="M-4 -40 l2 -10 l6 8" fill={main} {...o} strokeWidth={2.4} />
      <ellipse cx={-2} cy={-14} rx={9} ry={7} fill="#F6C69A" {...o} strokeWidth={2.4} />
      <circle cx={-5} cy={-15} r={1.3} fill={INK} />
      <circle cx={1} cy={-15} r={1.3} fill={INK} />
      <Face x={-12} y={-26} expr={expr} gap={6} scale={0.85} mouth={false} cheeks="#FF8FA8" />
      {expr === 'happy' || expr === 'victory' ? <path d="M-6 -10 Q-2 -5 2 -10" fill="#B0304A" stroke={INK} strokeWidth={1.8} /> : expr === 'sad' ? <path d="M-6 -8 Q-2 -12 2 -8" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" /> : null}
    </>
  ),

  chug: ({ main, acc, expr }) => (
    <>
      <rect x={-14} y={34} width={11} height={10} rx={3} fill="#2C2C44" {...o} />
      <rect x={3} y={34} width={11} height={10} rx={3} fill="#2C2C44" {...o} />
      <path d="M-18 6 h36 l4 32 h-44 Z" fill={main} {...o} />
      <rect x={-3} y={6} width={6} height={32} fill={acc} />
      {[14, 24].map((y) => (
        <circle key={y} cx={-8} cy={y} r={2.2} fill="#FFD447" stroke={INK} strokeWidth={1} />
      ))}
      <path d={ARMS_UP(expr) ? 'M18 10 L28 -6' : 'M18 12 L24 28'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 10 L28 -6' : 'M18 12 L24 28'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d="M-18 12 L-24 22" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M-18 12 L-24 22" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <rect x={-31} y={18} width={9} height={6} rx={2} fill="#C9CED8" {...o} strokeWidth={2} />
      <circle cx={0} cy={-16} r={22} fill="#F2C79B" {...o} />
      <path d="M-20 -24 Q-20 -46 0 -46 Q20 -46 20 -24 Z" fill={acc} {...o} />
      <rect x={-26} y={-28} width={40} height={7} rx={3.5} fill="#1E3F80" {...o} strokeWidth={2.4} />
      <circle cx={0} cy={-36} r={4} fill="#FFD447" stroke={INK} strokeWidth={1.6} />
      <Face y={-12} expr={expr} gap={8} />
      <path d="M-9 -3 Q-4 -7 0 -4 Q4 -7 9 -3 Q4 0 0 -2 Q-4 0 -9 -3 Z" fill="#8A4B22" opacity={expr === 'happy' || expr === 'victory' ? 0 : 1} />
    </>
  ),

  giggles: ({ main, acc, expr }) => (
    <>
      <ellipse cx={-11} cy={41} rx={11} ry={5.5} fill="#E8434A" {...o} />
      <ellipse cx={11} cy={41} rx={11} ry={5.5} fill="#E8434A" {...o} />
      <path d="M-20 2 Q-24 38 -14 38 h28 Q24 38 20 2 Z" fill={main} {...o} />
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
      <circle cx={-22} cy={-24} r={10} fill="#FF6FB5" {...o} />
      <circle cx={22} cy={-24} r={10} fill="#5EA8E8" {...o} />
      <circle cx={-14} cy={-38} r={9} fill="#FFD447" {...o} />
      <circle cx={14} cy={-38} r={9} fill="#5FC46A" {...o} />
      <circle cx={0} cy={-16} r={21} fill="#FFF4EA" {...o} />
      <path d="M-12 -32 l-2 -5 M12 -32 l2 -5" stroke={INK} strokeWidth={2} />
      <Face y={-18} expr={expr} gap={8} cheeks="#FF6F8E" />
      <circle cx={0} cy={-10} r={4.6} fill="#E8434A" stroke={INK} strokeWidth={1.8} />
      <circle cx={-1.4} cy={-11.6} r={1.3} fill="#fff" />
    </>
  ),

  zoom: ({ main, acc, expr }) => (
    <>
      <rect x={-26} y={4} width={12} height={26} rx={4} fill="#C9CED8" {...o} />
      <ellipse cx={-11} cy={40} rx={10} ry={6} fill="#8A97B0" {...o} />
      <ellipse cx={11} cy={40} rx={10} ry={6} fill="#8A97B0" {...o} />
      <rect x={-19} y={2} width={38} height={36} rx={12} fill={main} {...o} />
      <rect x={-19} y={26} width={38} height={5} fill={acc} />
      <rect x={-8} y={10} width={16} height={10} rx={2} fill="#5EA8E8" stroke={INK} strokeWidth={2} />
      <circle cx={-3} cy={15} r={1.6} fill="#E8434A" />
      <circle cx={3} cy={15} r={1.6} fill="#FFD447" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -8' : 'M18 10 L24 26'} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M18 8 L30 -8' : 'M18 10 L24 26'} stroke={main} strokeWidth={6} strokeLinecap="round" />
      <path d="M-18 10 L-24 24" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M-18 10 L-24 24" stroke={main} strokeWidth={6} strokeLinecap="round" />
      <circle cx={0} cy={-18} r={25} fill={main} {...o} />
      <rect x={-18} y={-32} width={36} height={28} rx={13} fill="#F2C79B" stroke={INK} strokeWidth={2.4} />
      <path d="M-17 -24 Q-6 -36 14 -30" fill="none" stroke="#6B3E1E" strokeWidth={5} strokeLinecap="round" />
      <Face y={-18} expr={expr} gap={7} scale={0.92} />
      <path d="M-14 -30 Q-4 -36 6 -33" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <circle cx={-25} cy={-18} r={5} fill={acc} {...o} strokeWidth={2} />
      <circle cx={25} cy={-18} r={5} fill={acc} {...o} strokeWidth={2} />
    </>
  ),

  duck: ({ main, acc, expr }) => (
    <>
      <ellipse cx={-10} cy={41} rx={9} ry={4.5} fill="#FF8A3D" {...o} />
      <ellipse cx={10} cy={41} rx={9} ry={4.5} fill="#FF8A3D" {...o} />
      <path d="M-26 20 Q-30 42 0 42 Q30 42 30 18 Q38 10 34 4 Q26 12 20 8 Q0 2 -26 20 Z" fill={main} {...o} />
      <path d={ARMS_UP(expr) ? 'M-10 18 Q-24 4 -30 -2 Q-14 8 -4 14' : 'M-12 20 Q0 32 14 22 Q2 26 -12 20'} fill="#FFC21A" {...o} strokeWidth={2.4} />
      <circle cx={0} cy={-14} r={22} fill={main} {...o} />
      <path d="M-24 -26 Q0 -54 24 -26 Q0 -32 -24 -26 Z" fill={acc} {...o} />
      <path d="M-28 -24 Q0 -20 28 -24" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M-5 -40 l5 -4 l5 4 l-5 4 Z" fill="#fff" />
      <path d="M2 -6 Q12 -10 20 -4 Q12 4 2 0 Z" fill="#FF8A3D" {...o} strokeWidth={2.4} />
      <path d="M-4 -24 L12 -18" stroke={INK} strokeWidth={1.6} />
      <circle cx={8} cy={-16} r={5} fill={INK} />
      <Face x={-8} y={-16} expr={expr} gap={0.01} mouth={false} cheeks="#FF8FA8" scale={0.9} />
      {(expr === 'happy' || expr === 'victory') && <path d="M4 -2 Q12 6 18 -2" fill="#B0304A" stroke={INK} strokeWidth={1.6} />}
    </>
  ),

  soldier: ({ main, acc, expr }) => (
    <>
      <rect x={-12} y={36} width={10} height={8} rx={2} fill="#2C2C44" {...o} />
      <rect x={2} y={36} width={10} height={8} rx={2} fill="#2C2C44" {...o} />
      <rect x={-12} y={22} width={24} height={16} fill={acc} {...o} />
      <line x1={0} y1={24} x2={0} y2={38} stroke={INK} strokeWidth={2} />
      <rect x={-16} y={0} width={32} height={26} rx={6} fill={main} {...o} />
      <path d="M-16 2 L16 22 M16 2 L-16 22" stroke="#fff" strokeWidth={3} opacity={0.9} />
      {[6, 14].map((y) => (
        <circle key={y} cx={0} cy={y} r={2} fill="#FFD447" stroke={INK} strokeWidth={1} />
      ))}
      <path d={ARMS_UP(expr) ? 'M16 4 L26 -10' : 'M16 6 L20 24'} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 L26 -10' : 'M16 6 L20 24'} stroke={main} strokeWidth={5} strokeLinecap="round" />
      <path d="M-16 6 L-20 24" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M-16 6 L-20 24" stroke={main} strokeWidth={5} strokeLinecap="round" />
      <rect x={-20} y={-6} width={8} height={5} rx={2} fill="#FFD447" {...o} strokeWidth={1.6} />
      <rect x={12} y={-6} width={8} height={5} rx={2} fill="#FFD447" {...o} strokeWidth={1.6} />
      <circle cx={0} cy={-14} r={16} fill="#F7D3B0" {...o} />
      <rect x={-14} y={-52} width={28} height={30} rx={6} fill="#2C2C44" {...o} />
      <rect x={-15} y={-26} width={30} height={5} rx={2} fill="#FFD447" {...o} strokeWidth={1.6} />
      <circle cx={0} cy={-44} r={3.5} fill="#E8434A" stroke={INK} strokeWidth={1.4} />
      <Face y={-12} expr={expr} gap={6} scale={0.85} cheeks="#FF6F8E" />
    </>
  ),

  starlight: ({ main, acc, expr }) => (
    <>
      <path d="M22 14 Q40 6 42 24 Q36 18 34 30 Q30 20 22 26 Z" fill="url(#tt-rainbow)" {...o} />
      {[-18, -6, 6, 18].map((x) => (
        <rect key={x} x={x - 4} y={30} width={8} height={14} rx={3} fill={main} {...o} />
      ))}
      {[-18, -6, 6, 18].map((x) => (
        <rect key={`h${x}`} x={x - 4} y={40} width={8} height={4} fill={acc} />
      ))}
      <ellipse cx={0} cy={22} rx={26} ry={14} fill={main} {...o} />
      <path d="M-20 18 Q-34 -6 -18 -28 Q-2 -40 8 -24 Q12 -14 -2 -10 L-8 14 Z" fill={main} {...o} />
      <path d="M-12 -42 L-8 -62 L-3 -40 Z" fill="#FFD447" {...o} strokeWidth={2.2} />
      <path d="M-11 -48 l5 -2 M-10 -54 l3 -1" stroke="#E0A400" strokeWidth={1.4} />
      <path d="M-22 -30 Q-4 -44 2 -28 Q-6 -24 -10 -18 Q-14 -6 -24 0 Q-30 -14 -22 -30 Z" fill={acc} {...o} strokeWidth={2.4} />
      <path d="M-18 -10 Q-26 4 -20 12" fill="none" stroke="#FF9ACB" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={2} cy={-14} rx={8} ry={6} fill="#FFE3F1" stroke={INK} strokeWidth={2} />
      <circle cx={0} cy={-15} r={1.2} fill={INK} />
      <circle cx={5} cy={-15} r={1.2} fill={INK} />
      <Face x={-8} y={-24} expr={expr} gap={6} scale={0.85} mouth={false} cheeks="#FF8FC8" />
      {(expr === 'happy' || expr === 'victory') && <path d="M-2 -9 Q2 -5 6 -9" fill="#B0304A" stroke={INK} strokeWidth={1.6} />}
      <path className="tt-sparkle" d="M30 -28 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#FFD447" />
    </>
  ),

  zippy: ({ main, acc, expr }) => (
    <>
      <ellipse cx={-10} cy={40} rx={9} ry={6} fill={main} {...o} />
      <ellipse cx={10} cy={40} rx={9} ry={6} fill={main} {...o} />
      <path d="M-18 6 Q-24 40 0 40 Q24 40 18 6 Z" fill={main} {...o} />
      <ellipse cx={0} cy={16} rx={26} ry={6} fill="#C9CED8" {...o} />
      {[-16, -6, 4, 14].map((x, i) => (
        <circle key={x} cx={x + 1} cy={16} r={2} fill={['#FFD447', '#FF6FB5', '#5EA8E8', '#FFD447'][i]} />
      ))}
      <path d={ARMS_UP(expr) ? 'M-16 4 Q-30 -6 -26 -14' : 'M-16 8 Q-28 14 -24 24'} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M-16 4 Q-30 -6 -26 -14' : 'M-16 8 Q-28 14 -24 24'} fill="none" stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 Q30 -6 26 -14' : 'M16 8 Q28 14 24 24'} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={ARMS_UP(expr) ? 'M16 4 Q30 -6 26 -14' : 'M16 8 Q28 14 24 24'} fill="none" stroke={main} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M-10 -34 Q-18 -46 -20 -52" fill="none" stroke={INK} strokeWidth={2.6} />
      <path d="M10 -34 Q18 -46 20 -52" fill="none" stroke={INK} strokeWidth={2.6} />
      <circle cx={-20} cy={-53} r={5} fill={acc} {...o} strokeWidth={2.2} className="tt-antenna" />
      <circle cx={20} cy={-53} r={5} fill={acc} {...o} strokeWidth={2.2} className="tt-antenna" />
      <path d="M-26 -14 Q-28 -40 0 -40 Q28 -40 26 -14 Q24 6 0 6 Q-24 6 -26 -14 Z" fill={main} {...o} />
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
      </defs>
      <ellipse className="tt-char-shadow" cx={0} cy={45} rx={26} ry={4.5} fill="#000" opacity={0.14} />
      <g className="tt-char-body">
        {draw({ main: def.color, acc: def.accent, expr: expression })}
        {hat && !locked && (
          <g transform={`translate(${head[0]} ${head[1]}) scale(${head[2] / 40})`}>
            <Hat id={hat} />
          </g>
        )}
      </g>
    </svg>
  );
});
