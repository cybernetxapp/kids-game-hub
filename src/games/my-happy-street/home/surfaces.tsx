import type { ReactNode } from 'react';
import { shade } from '../character/color';

/** Wallpapers and floors. Each renders a <pattern> with a stable id plus its base colour. */

export interface Surface {
  id: string;
  name: string;
  base: string;
  pattern: (id: string) => ReactNode;
  /** true for garden skies / grounds */
  outdoor?: boolean;
}

const P = ({ id, w, h, children, base }: { id: string; w: number; h: number; children: ReactNode; base: string }) => (
  <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse">
    <rect width={w} height={h} fill={base} />
    {children}
  </pattern>
);

const heart = 'M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z';
const star = 'M 0,-8 L 2.4,-2.6 L 8,-2.4 L 3.6,1.2 L 5,7 L 0,3.8 L -5,7 L -3.6,1.2 L -8,-2.4 L -2.4,-2.6 Z';

export const WALLPAPERS: Surface[] = [
  {
    id: 'pink-stripes',
    name: 'Candy Stripes',
    base: '#FFE1EE',
    pattern: (id) => (
      <P id={id} w={60} h={60} base="#FFE1EE">
        <rect x={0} width={24} height={60} fill="#FFCFE3" />
        <rect x={28} width={3} height={60} fill="#FFFFFF" opacity={0.7} />
      </P>
    ),
  },
  {
    id: 'mint-dots',
    name: 'Mint Dots',
    base: '#DDF7EC',
    pattern: (id) => (
      <P id={id} w={50} h={50} base="#DDF7EC">
        <circle cx={12} cy={12} r={6} fill="#FFFFFF" />
        <circle cx={37} cy={37} r={6} fill="#B9EBD5" />
      </P>
    ),
  },
  {
    id: 'stars',
    name: 'Starry Night',
    base: '#3E4A8C',
    pattern: (id) => (
      <P id={id} w={90} h={90} base="#3E4A8C">
        <path d={star} transform="translate(20 22) scale(1.3)" fill="#FFE97A" />
        <path d={star} transform="translate(66 62) scale(0.9)" fill="#FFFFFF" />
        <circle cx={70} cy={18} r={2} fill="#FFFFFF" />
        <circle cx={22} cy={70} r={2.4} fill="#C9B6FF" />
      </P>
    ),
  },
  {
    id: 'hearts',
    name: 'Little Hearts',
    base: '#FFF0F5',
    pattern: (id) => (
      <P id={id} w={70} h={70} base="#FFF0F5">
        <path d={heart} transform="translate(18 20) scale(1.6)" fill="#FFB0CF" />
        <path d={heart} transform="translate(52 54) scale(1.2)" fill="#FFD3E3" />
      </P>
    ),
  },
  {
    id: 'flowers',
    name: 'Flower Garden',
    base: '#FFF8E6',
    pattern: (id) => (
      <P id={id} w={80} h={80} base="#FFF8E6">
        {[
          [20, 22, '#FFB0CF'],
          [60, 60, '#B9A6FF'],
        ].map(([x, y, c]) => (
          <g key={String(x)} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={0} cy={-6} rx={4.4} ry={7} fill={String(c)} transform={`rotate(${r})`} />
            ))}
            <circle r={3.6} fill="#FFD54F" />
          </g>
        ))}
        <path d="M 50,20 q 6,-8 12,-2" stroke="#9EDCAA" strokeWidth={3} fill="none" />
        <path d="M 10,60 q 6,-8 12,-2" stroke="#9EDCAA" strokeWidth={3} fill="none" />
      </P>
    ),
  },
  {
    id: 'clouds',
    name: 'Sky Clouds',
    base: '#CFEBFF',
    pattern: (id) => (
      <P id={id} w={140} h={110} base="#CFEBFF">
        <g fill="#FFFFFF">
          <circle cx={30} cy={34} r={14} />
          <circle cx={48} cy={28} r={18} />
          <circle cx={66} cy={36} r={12} />
          <rect x={30} y={34} width={36} height={14} />
          <circle cx={100} cy={84} r={10} />
          <circle cx={114} cy={78} r={13} />
          <circle cx={128} cy={86} r={9} />
        </g>
      </P>
    ),
  },
  {
    id: 'rainbow-stripes',
    name: 'Rainbow',
    base: '#FFF6FB',
    pattern: (id) => (
      <P id={id} w={150} h={40} base="#FFF6FB">
        {['#FFD1D1', '#FFE5C2', '#FFF6B8', '#D6F5D6', '#D1EBFF', '#E6DAFF'].map((c, i) => (
          <rect key={c} x={i * 25} width={25} height={40} fill={c} />
        ))}
      </P>
    ),
  },
  {
    id: 'lilac-check',
    name: 'Lilac Check',
    base: '#EFE7FF',
    pattern: (id) => (
      <P id={id} w={48} h={48} base="#EFE7FF">
        <rect width={48} height={16} fill="#E0D2FF" opacity={0.8} />
        <rect width={16} height={48} fill="#E0D2FF" opacity={0.8} />
      </P>
    ),
  },
  {
    id: 'leaves',
    name: 'Jungle Leaves',
    base: '#E6F6E0',
    pattern: (id) => (
      <P id={id} w={90} h={90} base="#E6F6E0">
        <path d="M 20,60 Q 20,30 50,20 Q 48,52 20,60 Z" fill="#AEDDA0" />
        <path d="M 60,86 Q 62,62 86,54 Q 84,80 60,86 Z" fill="#C6E8B8" />
      </P>
    ),
  },
  {
    id: 'tiles-blue',
    name: 'Blue Tiles',
    base: '#E4F3FF',
    pattern: (id) => (
      <P id={id} w={40} h={40} base="#E4F3FF">
        <rect x={1} y={1} width={38} height={38} rx={4} fill="#F2FAFF" stroke="#C6E2F6" strokeWidth={2} />
      </P>
    ),
  },
  {
    id: 'tiles-pink',
    name: 'Pink Tiles',
    base: '#FFE6EF',
    pattern: (id) => (
      <P id={id} w={40} h={40} base="#FFE6EF">
        <rect x={1} y={1} width={38} height={38} rx={4} fill="#FFF3F8" stroke="#F6CADB" strokeWidth={2} />
      </P>
    ),
  },
  {
    id: 'wood-panel',
    name: 'Wood Panels',
    base: '#F2DCC0',
    pattern: (id) => (
      <P id={id} w={60} h={200} base="#F2DCC0">
        <rect x={0} width={58} height={200} fill="#F2DCC0" />
        <rect x={58} width={2} height={200} fill="#D9B990" />
        <path d="M 20,40 q 6,10 0,20 M 40,120 q -6,10 0,20" stroke="#E2C49E" strokeWidth={2} fill="none" />
      </P>
    ),
  },
  {
    id: 'royal',
    name: 'Royal Gold',
    base: '#FFF3D6',
    pattern: (id) => (
      <P id={id} w={70} h={90} base="#FFF3D6">
        <path d="M 35,10 C 50,30 50,50 35,70 C 20,50 20,30 35,10 Z" fill="none" stroke="#EBCB7E" strokeWidth={3} />
        <circle cx={35} cy={40} r={5} fill="#EBCB7E" />
        <circle cx={0} cy={0} r={4} fill="#EBCB7E" />
        <circle cx={70} cy={90} r={4} fill="#EBCB7E" />
      </P>
    ),
  },
  {
    id: 'sunny',
    name: 'Sunshine',
    base: '#FFF4C2',
    pattern: (id) => (
      <P id={id} w={100} h={100} base="#FFF4C2">
        <circle cx={30} cy={30} r={10} fill="#FFE07A" />
        <circle cx={80} cy={80} r={6} fill="#FFE9A0" />
      </P>
    ),
  },
  {
    id: 'bubbles',
    name: 'Bubbles',
    base: '#DFF4FF',
    pattern: (id) => (
      <P id={id} w={90} h={90} base="#DFF4FF">
        <circle cx={22} cy={24} r={12} fill="none" stroke="#FFFFFF" strokeWidth={3} />
        <circle cx={66} cy={60} r={8} fill="none" stroke="#B8E0F6" strokeWidth={3} />
        <circle cx={60} cy={20} r={4} fill="#FFFFFF" />
      </P>
    ),
  },
];

export const FLOORS: Surface[] = [
  {
    id: 'wood',
    name: 'Honey Wood',
    base: '#E0B486',
    pattern: (id) => (
      <P id={id} w={160} h={40} base="#E0B486">
        <rect width={160} height={20} fill="#E6BD92" />
        <path d="M 0,20 L 160,20 M 0,40 L 160,40 M 60,0 L 60,20 M 130,20 L 130,40" stroke="#C99A6A" strokeWidth={2} />
      </P>
    ),
  },
  {
    id: 'dark-wood',
    name: 'Cocoa Wood',
    base: '#A8744E',
    pattern: (id) => (
      <P id={id} w={160} h={40} base="#A8744E">
        <rect width={160} height={20} fill="#B07C56" />
        <path d="M 0,20 L 160,20 M 0,40 L 160,40 M 90,0 L 90,20 M 30,20 L 30,40" stroke="#8A5C3A" strokeWidth={2} />
      </P>
    ),
  },
  {
    id: 'checker',
    name: 'Checkers',
    base: '#FFFFFF',
    pattern: (id) => (
      <P id={id} w={80} h={40} base="#FFFFFF">
        <rect width={40} height={20} fill="#F3B4CC" />
        <rect x={40} y={20} width={40} height={20} fill="#F3B4CC" />
      </P>
    ),
  },
  {
    id: 'mono-check',
    name: 'Black & White',
    base: '#FFFFFF',
    pattern: (id) => (
      <P id={id} w={80} h={40} base="#FFFFFF">
        <rect width={40} height={20} fill="#5A5468" />
        <rect x={40} y={20} width={40} height={20} fill="#5A5468" />
      </P>
    ),
  },
  {
    id: 'blue-tile',
    name: 'Sea Tiles',
    base: '#BFE3F7',
    pattern: (id) => (
      <P id={id} w={60} h={30} base="#BFE3F7">
        <rect x={1} y={1} width={58} height={28} rx={3} fill="#D2ECFA" stroke="#9DCDE8" strokeWidth={2} />
      </P>
    ),
  },
  {
    id: 'carpet-pink',
    name: 'Fluffy Pink',
    base: '#F9C6DA',
    pattern: (id) => (
      <P id={id} w={20} h={12} base="#F9C6DA">
        <circle cx={5} cy={4} r={1.6} fill="#FBD6E4" />
        <circle cx={15} cy={9} r={1.6} fill="#F4B6CE" />
      </P>
    ),
  },
  {
    id: 'carpet-lilac',
    name: 'Fluffy Lilac',
    base: '#D8C8F6',
    pattern: (id) => (
      <P id={id} w={20} h={12} base="#D8C8F6">
        <circle cx={5} cy={4} r={1.6} fill="#E4D8FA" />
        <circle cx={15} cy={9} r={1.6} fill="#C9B6F0" />
      </P>
    ),
  },
  {
    id: 'stone',
    name: 'Stone',
    base: '#D8D4E0',
    pattern: (id) => (
      <P id={id} w={120} h={40} base="#D8D4E0">
        <rect x={2} y={2} width={56} height={16} rx={6} fill="#E4E0EA" />
        <rect x={62} y={2} width={56} height={16} rx={6} fill="#CECADA" />
        <rect x={32} y={22} width={56} height={16} rx={6} fill="#E4E0EA" />
      </P>
    ),
  },
  {
    id: 'rainbow-carpet',
    name: 'Rainbow Carpet',
    base: '#FFE5C2',
    pattern: (id) => (
      <P id={id} w={10} h={60} base="#FFE5C2">
        {['#FFD1D1', '#FFE5C2', '#FFF6B8', '#D6F5D6', '#D1EBFF', '#E6DAFF'].map((c, i) => (
          <rect key={c} y={i * 10} width={10} height={10} fill={c} />
        ))}
      </P>
    ),
  },
  {
    id: 'mint-tile',
    name: 'Mint Tiles',
    base: '#C9F0DE',
    pattern: (id) => (
      <P id={id} w={40} h={20} base="#C9F0DE">
        <rect x={1} y={1} width={38} height={18} rx={3} fill="#DAF6E9" stroke="#AEE0C8" strokeWidth={2} />
      </P>
    ),
  },
];

/** Garden: the "wallpaper" is the sky, the "floor" is the ground. */
export const SKIES: Surface[] = [
  {
    id: 'sky-day',
    name: 'Sunny Day',
    base: '#9FD8FF',
    outdoor: true,
    pattern: (id) => (
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#7CC6FF" />
        <stop offset={1} stopColor="#D6F0FF" />
      </linearGradient>
    ),
  },
  {
    id: 'sky-sunset',
    name: 'Sunset',
    base: '#FFB38A',
    outdoor: true,
    pattern: (id) => (
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#9C7CE0" />
        <stop offset={0.55} stopColor="#FF9FB8" />
        <stop offset={1} stopColor="#FFD38A" />
      </linearGradient>
    ),
  },
  {
    id: 'sky-night',
    name: 'Starry',
    base: '#2E3870',
    outdoor: true,
    pattern: (id) => (
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#1E2558" />
        <stop offset={1} stopColor="#5A4E9C" />
      </linearGradient>
    ),
  },
  {
    id: 'sky-candy',
    name: 'Candy Sky',
    base: '#FFD6EC',
    outdoor: true,
    pattern: (id) => (
      <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#F7B8FF" />
        <stop offset={1} stopColor="#FFE6F2" />
      </linearGradient>
    ),
  },
];

export const GROUNDS: Surface[] = [
  {
    id: 'grass',
    name: 'Grass',
    base: '#8FD67E',
    outdoor: true,
    pattern: (id) => (
      <P id={id} w={60} h={30} base="#8FD67E">
        <path d="M 10,20 l 3,-8 l 3,8 M 40,10 l 3,-8 l 3,8" stroke="#74C266" strokeWidth={2.4} fill="none" />
      </P>
    ),
  },
  {
    id: 'meadow',
    name: 'Meadow',
    base: '#9EDB86',
    outdoor: true,
    pattern: (id) => (
      <P id={id} w={80} h={40} base="#9EDB86">
        <circle cx={14} cy={12} r={3.4} fill="#FFFFFF" />
        <circle cx={14} cy={12} r={1.4} fill="#FFD54F" />
        <circle cx={56} cy={30} r={3.4} fill="#FFB0CF" />
        <path d="M 34,20 l 3,-8 l 3,8" stroke="#7CC868" strokeWidth={2.4} fill="none" />
      </P>
    ),
  },
  {
    id: 'sand',
    name: 'Beach Sand',
    base: '#F6E0A8',
    outdoor: true,
    pattern: (id) => (
      <P id={id} w={40} h={20} base="#F6E0A8">
        <circle cx={8} cy={6} r={1.4} fill="#E8CC8A" />
        <circle cx={28} cy={14} r={1.4} fill="#E8CC8A" />
      </P>
    ),
  },
  {
    id: 'paving',
    name: 'Patio',
    base: '#E2DCE8',
    outdoor: true,
    pattern: (id) => (
      <P id={id} w={100} h={40} base="#E2DCE8">
        <rect x={2} y={2} width={46} height={16} rx={4} fill="#EEE9F2" />
        <rect x={52} y={2} width={46} height={16} rx={4} fill="#D8D0E2" />
        <rect x={26} y={22} width={46} height={16} rx={4} fill="#EEE9F2" />
      </P>
    ),
  },
];

const ALL = [...WALLPAPERS, ...FLOORS, ...SKIES, ...GROUNDS];
export function surface(id: string): Surface {
  return ALL.find((s) => s.id === id) ?? WALLPAPERS[0];
}

export function wallsFor(room: string): Surface[] {
  return room === 'garden' ? SKIES : WALLPAPERS;
}
export function floorsFor(room: string): Surface[] {
  return room === 'garden' ? GROUNDS : FLOORS;
}

export const skirting = (c: string) => shade(c, -0.15);
