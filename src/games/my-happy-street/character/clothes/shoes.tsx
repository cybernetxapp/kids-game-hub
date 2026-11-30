import { shade } from '../color';
import { v } from '../palette';
import type { Garment } from '../types';
import { Bow, ol, Star } from './kit';

/**
 * Shoes, drawn per foot in foot space: origin at the ankle, sole at y = 12, +x points outward
 * (the renderer mirrors the left foot). The leg above the ankle is ~13 wide.
 */
const SHOE = 'M -9,0 C -11,4 -12.5,8 -11.5,11.5 Q 1,14.5 13.5,11.5 C 14.5,7 12,2 9,0 Q 0,-3 -9,0 Z';
const SOLE = 'M -11.8,10.5 Q 1,13.5 13.8,10.5 L 13.8,12.6 Q 1,16 -11.8,12.6 Z';
const boot = (top: number, w = 8.5) => `M ${-w},${top} L ${w},${top} L ${w + 0.5},0 C 12,2 14.5,7 13.5,11.5 Q 1,14.5 -11.5,11.5 C -12.5,8 -11,4 ${-w - 0.5},0 Z`;

const Base = ({ c, sole = '#FFFFFF', d = SHOE }: { c: string; sole?: string; d?: string }) => (
  <g>
    <path d={d} fill={c} {...ol(c, 1.8)} />
    <path d={SOLE} fill={sole} {...ol(sole, 1.4)} />
    <path d="M -6,3 Q 0,1 6,3" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.45} fill="none" strokeLinecap="round" />
  </g>
);

export const SHOES: Garment[] = [
  {
    id: 'sneakers',
    name: 'Sneakers',
    cat: 'shoes',
    variants: v('white', 'pink', 'sky', 'red', 'black', 'mint'),
    foot: (p) => (
      <g>
        <Base c={p.c} />
        <path d="M -4,0 L 4,0 M -5,3 L 5,3" stroke={p.a} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M 6,6 Q 10,4 12,8" stroke={p.a} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'high-tops',
    name: 'High-Tops',
    cat: 'shoes',
    variants: v('red', 'navy', 'purple', 'yellow', 'black', 'teal'),
    foot: (p) => (
      <g>
        <Base c={p.c} d={boot(-14, 8)} />
        <path d="M -12,10 Q 1,4 13.5,10" fill="#FFFFFF" stroke="#E4E4EE" strokeWidth={1} />
        <path d="M -4,-10 L 4,-8 M -4,-6 L 4,-4 M -4,-2 L 4,0" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={7} cy={-6} r={2.6} fill="#FFFFFF" stroke={shade(p.c, -0.3)} strokeWidth={0.8} />
      </g>
    ),
  },
  {
    id: 'ankle-boots',
    name: 'Ankle Boots',
    cat: 'shoes',
    variants: v('brown', 'black', 'cream', 'rose', 'purple'),
    foot: (p) => (
      <g>
        <Base c={p.c} d={boot(-24, 8.5)} sole={shade(p.c, -0.35)} />
        <path d="M -8.5,-24 L 8.5,-24 L 8.6,-19 L -8.6,-19 Z" fill={shade(p.c, -0.12)} />
        <circle cx={7} cy={-10} r={1.4} fill="#E0B44A" />
        <circle cx={7} cy={-4} r={1.4} fill="#E0B44A" />
      </g>
    ),
  },
  {
    id: 'rain-boots',
    name: 'Rain Boots',
    cat: 'shoes',
    variants: [
      ['#FFD54F', '#FFFFFF'],
      ['#E5484D', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#58B86A', '#FFE27A'],
      ['#4F7FE0', '#FFFFFF'],
    ],
    foot: (p) => (
      <g>
        <Base c={p.c} d={boot(-42, 9.5)} sole={shade(p.c, -0.3)} />
        <path d="M -10,-42 L 10,-42 L 10,-36 L -10,-36 Z" fill={shade(p.c, -0.12)} {...ol(p.c, 1.2)} />
        <path d="M -4,-30 Q -5,-14 -4,-2" stroke="#FFFFFF" strokeWidth={2.4} opacity={0.6} strokeLinecap="round" fill="none" />
        <circle cx={4} cy={-24} r={2.2} fill={p.a} />
        <circle cx={2} cy={-14} r={1.6} fill={p.a} />
        <circle cx={6} cy={-8} r={1.8} fill={p.a} />
      </g>
    ),
  },
  {
    id: 'sandals',
    name: 'Sandals',
    cat: 'shoes',
    variants: v('brown', 'pink', 'gold', 'white', 'sky'),
    foot: (p) => (
      <g>
        <path d={SHOE} fill={p.skin} {...ol(p.skin, 1.4)} />
        <path d="M -4,10 L -4,8 M 1,10 L 1,8 M 6,10 L 6,8" stroke={shade(p.skin, -0.25)} strokeWidth={1} />
        <path d={SOLE} fill={p.c} {...ol(p.c, 1.4)} />
        <path d="M -10,4 Q 1,0 12,4" stroke={p.c} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M -8,-1 L 8,-1" stroke={p.c} strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={1} cy={3} r={2.4} fill={p.a === '#FFFFFF' ? '#FF7FB0' : p.a} />
      </g>
    ),
  },
  {
    id: 'ballet-flats',
    name: 'Ballet Flats',
    cat: 'shoes',
    variants: v('pink', 'black', 'red', 'cream', 'lilac', 'gold'),
    foot: (p) => (
      <g>
        <path d={SHOE} fill={p.skin} />
        <path d="M -11.5,6 Q 1,3 13.5,6 C 14.5,8 14,10 13.5,11.5 Q 1,14.5 -11.5,11.5 C -12.5,9 -12,7 -11.5,6 Z" fill={p.c} {...ol(p.c, 1.6)} />
        <Bow x={1} y={5.5} c={shade(p.c, -0.15)} s={0.32} />
      </g>
    ),
  },
  {
    id: 'mary-janes',
    name: 'Mary Janes',
    cat: 'shoes',
    variants: v('black', 'red', 'pink', 'navy', 'white'),
    foot: (p) => (
      <g>
        <path d="M -7.5,-16 L 7.5,-16 L 8,1 L -8,1 Z" fill="#FFFFFF" stroke="#E2E0EA" strokeWidth={1.2} />
        <path d="M -8,-16 Q -6,-20 -4,-16 Q -2,-20 0,-16 Q 2,-20 4,-16 Q 6,-20 8,-16" fill="#FFFFFF" stroke="#E2E0EA" strokeWidth={1} />
        <Base c={p.c} sole={shade(p.c, -0.3)} />
        <path d="M -9,0 L 9,0" stroke={p.c} strokeWidth={3} strokeLinecap="round" />
        <circle cx={7} cy={0} r={1.6} fill="#E0B44A" />
        <path d="M -4,4 Q 1,2 6,4" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.6} fill="none" />
      </g>
    ),
  },
  {
    id: 'sparkle-shoes',
    name: 'Sparkle Shoes',
    cat: 'shoes',
    variants: v('gold', 'pink', 'purple', 'sky', 'rose'),
    foot: (p) => (
      <g>
        <path d="M -8,6 L -10,13 L -6,13 Z" fill={shade(p.c, -0.3)} />
        <Base c={p.c} sole={shade(p.c, -0.2)} />
        <g fill="#FFFFFF" opacity={0.85}>
          <circle cx={-5} cy={4} r={1} />
          <circle cx={2} cy={7} r={1.2} />
          <circle cx={8} cy={3} r={0.9} />
          <circle cx={-2} cy={9} r={0.8} />
        </g>
        <Star x={2} y={2} s={0.5} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'bunny-slippers',
    name: 'Bunny Slippers',
    cat: 'shoes',
    variants: v('pink', 'white', 'lilac', 'grey'),
    foot: (p) => (
      <g>
        <ellipse cx={-3} cy={-6} rx={3} ry={8} fill={p.c} {...ol(p.c, 1.4)} transform="rotate(-14 -3 -6)" />
        <ellipse cx={5} cy={-6} rx={3} ry={8} fill={p.c} {...ol(p.c, 1.4)} transform="rotate(14 5 -6)" />
        <ellipse cx={-3} cy={-6} rx={1.4} ry={5} fill="#FFB6D0" transform="rotate(-14 -3 -6)" />
        <ellipse cx={5} cy={-6} rx={1.4} ry={5} fill="#FFB6D0" transform="rotate(14 5 -6)" />
        <path d="M -12,12 C -14,0 -6,-2 1,-2 C 8,-2 16,0 14,12 Q 1,15 -12,12 Z" fill={p.c} {...ol(p.c, 1.8)} />
        <circle cx={-2} cy={4} r={1.1} fill="#3A2230" />
        <circle cx={4} cy={4} r={1.1} fill="#3A2230" />
        <ellipse cx={1} cy={7} rx={1.6} ry={1.2} fill="#FF8FA6" />
      </g>
    ),
  },
  {
    id: 'cowboy-boots',
    name: 'Cowgirl Boots',
    cat: 'shoes',
    variants: v('brown', 'rose', 'white', 'black', 'sky'),
    foot: (p) => (
      <g>
        <path d="M 8,4 L 10,13 L 5,13 Z" fill={shade(p.c, -0.35)} />
        <Base c={p.c} d="M -9,-34 Q 0,-30 9,-34 L 9,0 C 12,2 14.5,7 13.5,11.5 Q 1,14.5 -11.5,11.5 C -12.5,8 -11,4 -9,0 Z" sole={shade(p.c, -0.35)} />
        <path d="M -5,-26 Q 0,-20 5,-26 M -5,-18 Q 0,-12 5,-18" stroke={p.a === '#FFFFFF' ? shade(p.c, -0.3) : p.a} strokeWidth={1.4} fill="none" />
        <Star x={0} y={-6} s={0.5} c={p.a === '#FFFFFF' ? '#FFD54F' : p.a} />
      </g>
    ),
  },
  {
    id: 'snow-boots',
    name: 'Snow Boots',
    cat: 'shoes',
    variants: v('purple', 'sky', 'pink', 'brown', 'white'),
    foot: (p) => (
      <g>
        <Base c={p.c} d={boot(-26, 9.5)} sole={shade(p.c, -0.3)} />
        <path d="M -12,-24 C -14,-34 -6,-36 0,-34 C 6,-36 14,-34 12,-24 C 10,-20 -10,-20 -12,-24 Z" fill="#FFFFFF" stroke="#E4E0EC" strokeWidth={1.2} />
        <path d="M -9,-8 L 9,-8" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="2 2" />
      </g>
    ),
  },
  {
    id: 'glass-slippers',
    name: 'Glass Slippers',
    cat: 'shoes',
    variants: [
      ['#CFF0FF', '#FFFFFF'],
      ['#FFD6EC', '#FFFFFF'],
      ['#E3D6FF', '#FFFFFF'],
    ],
    foot: (p) => (
      <g>
        <path d={SHOE} fill={p.skin} />
        <path d="M -8,6 L -10,13 L -6,13 Z" fill={shade(p.c, -0.1)} />
        <path d={SHOE} fill={p.c} opacity={0.75} {...ol(p.c, 1.5)} />
        <path d="M -6,2 Q 0,0 6,2" stroke="#FFFFFF" strokeWidth={2} fill="none" />
        <path d="M 5,6 L 6,4 L 7,6 L 9,7 L 7,8 L 6,10 L 5,8 L 3,7 Z" fill="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'roller-skates',
    name: 'Roller Skates',
    cat: 'shoes',
    variants: v('white', 'pink', 'mint', 'lilac', 'yellow'),
    foot: (p) => (
      <g transform="translate(0 -6)">
        <Base c={p.c} d={boot(-16, 8.5)} sole={shade(p.c, -0.25)} />
        <path d="M -4,-12 L 4,-10 M -4,-7 L 4,-5 M -4,-2 L 4,0" stroke={p.a === '#FFFFFF' ? '#FF8FC2' : p.a} strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={-6} cy={15.5} r={3.6} fill="#FF8FC2" stroke="#C2306A" strokeWidth={1} />
        <circle cx={8} cy={15.5} r={3.6} fill="#FF8FC2" stroke="#C2306A" strokeWidth={1} />
        <circle cx={-6} cy={15.5} r={1.2} fill="#fff" />
        <circle cx={8} cy={15.5} r={1.2} fill="#fff" />
      </g>
    ),
  },
];
