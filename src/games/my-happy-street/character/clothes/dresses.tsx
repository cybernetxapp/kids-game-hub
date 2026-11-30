import { shade } from '../color';
import { shirtPath, skirtPath } from '../anatomy';
import { v } from '../palette';
import type { Garment } from '../types';
import { Bow, Buttons, Fill, Flower, Heart, ol, PeterPan, Pocket, Ruffle, Shirt, Skirt, Sparkles, Star, Tulle } from './kit';

const BODICE = -110;

export const DRESSES: Garment[] = [
  {
    id: 'princess-gown',
    name: 'Princess Gown',
    cat: 'dress',
    sleeve: 'cap',
    sleeveStyle: 'puff',
    variants: [
      ['#F7A8C8', '#FFE08A'],
      ['#8CCBFF', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
      ['#CDB4F6', '#FFE08A'],
      ['#E9578A', '#FFE08A'],
      ['#9EE6C5', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="pg3" top={-114} bottom={-4} w={66} hem="scallop" folds={6} />
        <path d={skirtPath({ top: -114, bottom: -24, w: 40, hem: 'round' })} fill={shade(p.c, 0.3)} {...ol(p.c, 1.4)} />
        <Sparkles pts={[[-30, -40, 2], [24, -30, 2.2], [-8, -60, 1.6], [40, -16, 1.6], [-46, -14, 1.8], [10, -86, 1.4]]} c={p.a} />
        <Ruffle x0={-64} x1={64} y={-8} c={shade(p.c, 0.35)} n={10} h={5} />
        <Fill p={p} k="pgb" d={shirtPath({ neck: 'sweetheart', bottom: -110 })} color={shade(p.c, -0.05)} />
        <path d="M -12,-150 L 0,-112 L 12,-150" stroke={p.a} strokeWidth={2} fill="none" opacity={0.8} />
        <path d="M -28.5,-116 Q 0,-109 28.5,-116 L 28,-109 Q 0,-102 -28,-109 Z" fill={p.a} {...ol(p.a, 1.3)} />
        <Star x={0} y={-160} s={0.8} c={p.a} />
      </g>
    ),
  },
  {
    id: 'sundress',
    name: 'Sundress',
    cat: 'dress',
    sleeve: 'none',
    variants: [
      ['#FFF0A0', '#F58BBE'],
      ['#9EE6C5', '#FFFFFF'],
      ['#8CCBFF', '#FFD54F'],
      ['#FF8A73', '#FFFFFF'],
      ['#FFFDF8', '#E5484D'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="sdk" top={BODICE} bottom={-56} w={46} kind="flowers" folds={4} />
        <Fill p={p} k="sdb" kind="flowers" d="M -22,-162 L -15,-162 Q 0,-150 15,-162 L 22,-162 L 26,-150 L 28.5,-122 L 28,-108 Q 0,-104 -28,-108 L -28.5,-122 L -26,-150 Z" />
        <path d="M -22,-162 L -20,-174 M 22,-162 L 20,-174" stroke={shade(p.c, -0.2)} strokeWidth={3} strokeLinecap="round" />
        <Bow x={0} y={-110} c={p.a} s={0.7} />
      </g>
    ),
  },
  {
    id: 'party-dress',
    name: 'Party Dress',
    cat: 'dress',
    sleeve: 'none',
    variants: v('rose', 'purple', 'sky', 'gold', 'mint', 'pink'),
    torso: (p) => (
      <g>
        <Tulle p={p} top={BODICE} bottom={-50} w={54} c={p.c} layers={4} />
        <Fill p={p} k="pdb" kind="sparkle" fg="#FFFFFF" d={shirtPath({ neck: 'sweetheart', bottom: -108 })} />
        <path d="M -28.5,-116 Q 0,-110 28.5,-116 L 28,-108 Q 0,-102 -28,-108 Z" fill={shade(p.c, -0.18)} />
        <Bow x={16} y={-112} c={shade(p.c, -0.2)} s={0.9} />
        <Sparkles pts={[[-24, -78, 1.8], [18, -64, 2], [-4, -88, 1.4], [34, -60, 1.4]]} />
      </g>
    ),
  },
  {
    id: 'tea-dress',
    name: 'Flower Tea Dress',
    cat: 'dress',
    sleeve: 'short',
    sleeveStyle: 'puff',
    variants: [
      ['#FFFDF8', '#F58BBE'],
      ['#CDB4F6', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
      ['#8CCBFF', '#FFFFFF'],
      ['#F7A8C8', '#58B86A'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="tds" top={BODICE} bottom={-48} w={46} kind="flowers" hem="round" folds={5} />
        <Shirt p={p} k="tdb" kind="flowers" bottom={-108} />
        <PeterPan c="#FFFFFF" />
        <path d="M -28.5,-114 Q 0,-108 28.5,-114 L 28,-108 Q 0,-102 -28,-108 Z" fill="#FFFFFF" {...ol('#FFFFFF', 1.2)} />
        <Buttons ys={[-152, -140, -128]} c="#FFFFFF" r={1.8} />
      </g>
    ),
  },
  {
    id: 'star-dress',
    name: 'Starry Night',
    cat: 'dress',
    sleeve: 'elbow',
    sleeveStyle: 'bell',
    variants: [
      ['#33427A', '#FFD54F'],
      ['#9562E0', '#FFE97A'],
      ['#3B3440', '#F7A8C8'],
      ['#4F7FE0', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="sts" top={BODICE} bottom={-40} w={50} kind="stars" folds={4} />
        <Shirt p={p} k="stb" kind="stars" neck="scoop" bottom={-108} />
        <path d="M -48,-44 Q 0,-34 48,-44" stroke={p.a} strokeWidth={2} fill="none" strokeDasharray="1 5" strokeLinecap="round" />
        <path d="M -28.5,-114 Q 0,-108 28.5,-114 L 28,-108 Q 0,-102 -28,-108 Z" fill={p.a} />
        <path d="M 2,-140 A 9 9 0 1 1 -6,-126 A 7 7 0 1 0 2,-140 Z" fill={p.a} />
      </g>
    ),
  },
  {
    id: 'tshirt-dress',
    name: 'Stripy Dress',
    cat: 'dress',
    sleeve: 'short',
    sleeveStyle: 'cuff',
    variants: [
      ['#FFFFFF', '#E5484D'],
      ['#FFFFFF', '#33427A'],
      ['#FFD54F', '#FFFFFF'],
      ['#9EE6C5', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Fill p={p} k="tsd" kind="stripes" d={shirtPath({ bottom: -60, flare: 12 })} />
        <path d="M -10,-171 Q 0,-163 10,-171" stroke={p.a} strokeWidth={3} fill="none" />
        <Pocket x={-20} y={-92} c={p.a === '#FFFFFF' ? shade(p.c, -0.1) : p.a} w={12} h={11} />
        <Heart x={-20} y={-87} s={0.6} c="#FF7FB0" />
      </g>
    ),
  },
  {
    id: 'velvet-bow',
    name: 'Velvet Bow Dress',
    cat: 'dress',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: [
      ['#B0263F', '#FFFFFF'],
      ['#33427A', '#FFFFFF'],
      ['#2F6B4F', '#FFE08A'],
      ['#6B3FA0', '#FFD3F5'],
      ['#E9578A', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="vbs" top={BODICE} bottom={-40} w={48} folds={6} />
        <path d={skirtPath({ top: -46, bottom: -40, w: 48, topW: 46 })} fill={p.a} opacity={0.9} />
        <Shirt p={p} k="vbb" bottom={-108} />
        <PeterPan c={p.a} />
        <path d="M -28.5,-116 Q 0,-110 28.5,-116 L 28,-106 Q 0,-100 -28,-106 Z" fill={p.a} {...ol(p.a, 1.3)} />
        <Bow x={0} y={-112} c={p.a} s={1.2} />
      </g>
    ),
  },
  {
    id: 'rainbow-dream',
    name: 'Rainbow Dream',
    cat: 'dress',
    sleeve: 'cap',
    sleeveStyle: 'ruffle',
    variants: v('white', 'lilac', 'pink', 'sky'),
    torso: (p) => (
      <g>
        <Skirt p={p} k="rds" top={BODICE} bottom={-30} w={56} kind="rainbow" hem="scallop" folds={5} />
        <Fill p={p} k="rdb" kind="sparkle" fg="#FFD54F" d={shirtPath({ neck: 'scoop', bottom: -108 })} />
        <path d="M -28.5,-116 Q 0,-110 28.5,-116 L 28,-108 Q 0,-102 -28,-108 Z" fill="#FFFFFF" {...ol('#FFFFFF', 1.2)} />
        <g transform="translate(0 -140)">
          <ellipse cx={-7} cy={2} rx={7} ry={4.6} fill="#fff" stroke="#DADAF0" />
          <ellipse cx={7} cy={2} rx={7} ry={4.6} fill="#fff" stroke="#DADAF0" />
          <ellipse cx={0} cy={-1} rx={6} ry={5} fill="#fff" stroke="#DADAF0" />
        </g>
      </g>
    ),
  },
  {
    id: 'pinafore',
    name: 'Pinafore Dress',
    cat: 'dress',
    sleeve: 'short',
    sleeveStyle: 'puff',
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#5C86C4', '#FFFFFF'],
      ['#58B86A', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="pfw" color="#FFFFFF" bottom={-108} />
        <PeterPan c="#FFFFFF" />
        <Skirt p={p} k="pfs" top={-118} bottom={-56} w={44} kind="check" folds={5} />
        <Fill p={p} k="pfb" kind="check" d="M -20,-148 L 20,-148 L 24,-116 L -24,-116 Z" />
        <path d="M -20,-148 L -24,-170 L -17,-171 L -13,-148 Z M 20,-148 L 24,-170 L 17,-171 L 13,-148 Z" fill={p.c} {...ol(p.c, 1.4)} />
        <Buttons ys={[-146]} x={-16} c="#FFFFFF" r={2.2} />
        <Buttons ys={[-146]} x={16} c="#FFFFFF" r={2.2} />
        <Pocket x={-20} y={-96} c={shade(p.c, -0.08)} w={12} h={10} />
      </g>
    ),
  },
  {
    id: 'ballet-dress',
    name: 'Ballerina',
    cat: 'dress',
    sleeve: 'none',
    variants: v('pink', 'white', 'lilac', 'sky', 'mint', 'rose'),
    torso: (p) => (
      <g>
        <Tulle p={p} top={-112} bottom={-76} w={60} c={shade(p.c, 0.15)} layers={4} />
        <Fill p={p} k="bdb" d="M -22,-166 L -14,-166 L 0,-146 L 14,-166 L 22,-166 L 26,-150 L 28.5,-122 L 28,-108 Q 0,-104 -28,-108 L -28.5,-122 L -26,-150 Z" />
        <path d="M -14,-166 L 0,-146 L 14,-166" stroke={shade(p.c, -0.2)} strokeWidth={1.6} fill="none" />
        <path d="M -28,-112 Q 0,-106 28,-112" stroke={shade(p.c, -0.2)} strokeWidth={3} fill="none" />
        <Flower x={-18} y={-112} s={0.9} c="#FFFFFF" center={shade(p.c, -0.2)} />
      </g>
    ),
  },
  {
    id: 'heart-dress',
    name: 'Sweetheart Dress',
    cat: 'dress',
    sleeve: 'short',
    sleeveStyle: 'ruffle',
    variants: [
      ['#FFFDF8', '#FF5C93'],
      ['#F7A8C8', '#FFFFFF'],
      ['#E5484D', '#FFFFFF'],
      ['#CDB4F6', '#FF5C93'],
    ],
    torso: (p) => (
      <g>
        <Skirt p={p} k="hds" top={BODICE} bottom={-50} w={50} kind="hearts" hem="scallop" folds={4} />
        <Fill p={p} k="hdb" kind="hearts" d={shirtPath({ neck: 'sweetheart', bottom: -108 })} />
        <path d="M -28.5,-116 Q 0,-110 28.5,-116 L 28,-108 Q 0,-102 -28,-108 Z" fill={p.a} />
        <Heart x={0} y={-112} s={1.1} c={p.a} />
      </g>
    ),
  },
  {
    id: 'smock-dress',
    name: 'Smock Dress',
    cat: 'dress',
    sleeve: 'elbow',
    sleeveStyle: 'puff',
    variants: v('sky', 'lemon', 'mint', 'pink', 'lilac', 'cream'),
    torso: (p) => (
      <g>
        <Fill p={p} k="smk" d={shirtPath({ bottom: -26, flare: 22, neck: 'square', hem: 'round' })} />
        <path d="M -13,-158 L 13,-158 L 15,-140 L -15,-140 Z" fill={shade(p.c, -0.08)} {...ol(p.c, 1.2)} />
        <path d="M -12,-153 L 12,-153 M -12,-148 L 12,-148 M -12,-143 L 12,-143" stroke={p.a === '#FFFFFF' ? shade(p.c, -0.3) : p.a} strokeWidth={1.4} strokeDasharray="2 2" />
        <Ruffle x0={-54} x1={54} y={-28} c={shade(p.c, 0.25)} n={9} h={4} />
        <Flower x={-26} y={-60} s={0.9} c="#FFFFFF" />
        <Flower x={20} y={-80} s={0.7} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'mermaid-dress',
    name: 'Mermaid Dress',
    cat: 'dress',
    sleeve: 'none',
    variants: [
      ['#33B6B0', '#B99BFF'],
      ['#9562E0', '#8CCBFF'],
      ['#F58BBE', '#FFE97A'],
      ['#4F7FE0', '#9EE6C5'],
    ],
    torso: (p) => (
      <g>
        <path d="M -24,-50 C -40,-30 -58,-16 -62,-4 Q -30,4 0,-2 Q 30,4 62,-4 C 58,-16 40,-30 24,-50 Z" fill={p.a} {...ol(p.a, 1.8)} />
        <path d="M -40,-14 L -30,-40 M -20,-6 L -14,-44 M 0,-4 L 0,-46 M 20,-6 L 14,-44 M 40,-14 L 30,-40" stroke={shade(p.a, -0.2)} strokeWidth={1.4} />
        <Fill p={p} k="mmd" kind="leaf" fg={shade(p.c, 0.25)} d="M -28.5,-122 L -28,-108 C -30,-90 -26,-70 -24,-50 Q 0,-44 24,-50 C 26,-70 30,-90 28,-108 L 28.5,-122 L 26,-150 L 22,-166 L 14,-166 Q 0,-154 -14,-166 L -22,-166 L -26,-150 Z" />
        <path d="M -22,-166 C -14,-158 -6,-158 0,-150 C 6,-158 14,-158 22,-166" stroke="#FFFFFF" strokeWidth={2} fill="none" />
        {[-14, -4, 6, 16].map((x) => (
          <circle key={x} cx={x} cy={-160 + Math.abs(x) * 0.3} r={2.2} fill="#FFFFFF" stroke="#E2E2F2" />
        ))}
      </g>
    ),
  },
  {
    id: 'swing-dress',
    name: 'Polka Swing',
    cat: 'dress',
    sleeve: 'cap',
    sleeveStyle: 'plain',
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#33427A', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
      ['#58B86A', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <path d={skirtPath({ top: BODICE, bottom: -54, w: 56, hem: 'scallop' })} fill="#FFFFFF" {...ol('#FFFFFF', 1.4)} />
        <Skirt p={p} k="swd" top={BODICE} bottom={-60} w={54} kind="dots" folds={5} />
        <Shirt p={p} k="swb" kind="dots" neck="v" bottom={-108} />
        <path d="M -28.5,-116 Q 0,-110 28.5,-116 L 28,-106 Q 0,-100 -28,-106 Z" fill="#FFFFFF" />
        <circle cx={-22} cy={-111} r={4} fill="#FFFFFF" stroke="#DADAE8" />
      </g>
    ),
  },
];
