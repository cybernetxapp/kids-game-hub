import { shade } from '../color';
import { v } from '../palette';
import type { Garment } from '../types';
import { Bow, Flower, Heart, ol, Sparkles, Star } from './kit';

/**
 * Accessories. One per slot. Coordinates:
 *  head/face/headBack: head space (origin at neck, face centre (0,-56), head top -106, hair top ≈ -120)
 *  ear:   head space, drawn per side at the ear lobe (±49, -42)
 *  neck/over/back: body space
 *  wrist: arm space (wrist at y ≈ 58, +x outward)
 *  hand:  arm space of the right arm, hand at (0, 67)
 */
export const ACCESSORIES: Garment[] = [
  // ---- Head ------------------------------------------------------------------------
  {
    id: 'sun-hat',
    name: 'Sun Hat',
    cat: 'acc',
    slot: 'head',
    hides: ['hairTop'],
    variants: [
      ['#F6E2B3', '#F58BBE'],
      ['#FFFDF8', '#4F7FE0'],
      ['#F7A8C8', '#FFFFFF'],
      ['#CDB4F6', '#FFD54F'],
    ],
    headBack: (p) => <path d="M -80,-100 C -80,-122 80,-122 80,-100 Z" fill={shade(p.c, -0.12)} {...ol(p.c, 2)} />,
    head: (p) => (
      <g>
        <path d="M -42,-104 C -44,-140 -20,-150 0,-150 C 20,-150 44,-140 42,-104 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M -42,-112 Q 0,-104 42,-112 L 42,-104 Q 0,-96 -42,-104 Z" fill={p.a} />
        <path d="M -80,-100 C -80,-84 80,-84 80,-100 C 60,-106 -60,-106 -80,-100 Z" fill={p.c} {...ol(p.c, 2)} />
        <Flower x={30} y={-108} s={1.3} c={p.a} center="#FFD54F" />
        <path d="M -30,-138 Q -20,-146 -6,-146" stroke="#FFFFFF" strokeWidth={3} opacity={0.5} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'beanie',
    name: 'Bobble Beanie',
    cat: 'acc',
    slot: 'head',
    hides: ['hairTop'],
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#4F7FE0', '#FFD54F'],
      ['#9EE6C5', '#FFFFFF'],
      ['#FFD54F', '#9562E0'],
    ],
    head: (p) => (
      <g>
        <circle cx={0} cy={-150} r={12} fill={p.a} {...ol(p.a, 1.6)} />
        <path d="M -56,-92 C -58,-136 -30,-146 0,-146 C 30,-146 58,-136 56,-92 Z" fill={p.c} {...ol(p.c, 2)} />
        <g stroke={shade(p.c, -0.15)} strokeWidth={1.6}>
          {[-36, -18, 0, 18, 36].map((x) => (
            <path key={x} d={`M ${x},-140 Q ${x * 1.1},-118 ${x * 1.15},-96`} fill="none" />
          ))}
        </g>
        <path d="M -60,-100 Q 0,-110 60,-100 L 60,-84 Q 0,-94 -60,-84 Z" fill={shade(p.c, -0.08)} {...ol(p.c, 2)} />
        <path d="M -60,-92 Q 0,-102 60,-92" stroke={p.a} strokeWidth={3} fill="none" />
      </g>
    ),
  },
  {
    id: 'beret',
    name: 'Artist Beret',
    cat: 'acc',
    slot: 'head',
    hides: ['hairTop'],
    variants: v('red', 'black', 'pink', 'navy', 'lilac'),
    head: (p) => (
      <g transform="rotate(-10 0 -110)">
        <path d="M 0,-136 l 0,-8" stroke={shade(p.c, -0.3)} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={0} cy={-114} rx={58} ry={22} fill={p.c} {...ol(p.c, 2)} />
        <path d="M -44,-104 Q 0,-94 44,-104" stroke={shade(p.c, -0.15)} strokeWidth={4} fill="none" />
        <path d="M -30,-124 Q -10,-132 10,-130" stroke="#FFFFFF" strokeWidth={3} opacity={0.35} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'cap',
    name: 'Sporty Cap',
    cat: 'acc',
    slot: 'head',
    hides: ['hairTop'],
    variants: [
      ['#4F7FE0', '#FFFFFF'],
      ['#E5484D', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#58B86A', '#FFD54F'],
      ['#3B3440', '#FFD54F'],
    ],
    head: (p) => (
      <g>
        <path d="M -54,-96 C -56,-136 -28,-146 0,-146 C 28,-146 56,-136 54,-96 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M 0,-146 L 0,-98 M -30,-140 Q -40,-120 -42,-98 M 30,-140 Q 40,-120 42,-98" stroke={shade(p.c, -0.15)} strokeWidth={1.4} fill="none" />
        <circle cx={0} cy={-146} r={3.4} fill={p.a} />
        <path d="M -54,-98 Q 0,-104 54,-98 C 58,-88 30,-80 0,-80 C -30,-80 -58,-88 -54,-98 Z" fill={shade(p.c, -0.12)} {...ol(p.c, 2)} />
        <Star x={0} y={-118} s={1.3} c={p.a} />
      </g>
    ),
  },
  {
    id: 'crown',
    name: 'Royal Crown',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#F2C14E', '#E5484D'],
      ['#D9DCE6', '#4F7FE0'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    head: (p) => (
      <g>
        <path d="M -30,-112 L -36,-150 L -18,-132 L 0,-158 L 18,-132 L 36,-150 L 30,-112 Q 0,-104 -30,-112 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M -31,-118 Q 0,-110 31,-118" stroke={shade(p.c, -0.2)} strokeWidth={2} fill="none" />
        <circle cx={0} cy={-126} r={5} fill={p.a} stroke="#0000003a" />
        <circle cx={-18} cy={-122} r={3.4} fill="#4FC3F7" stroke="#0000003a" />
        <circle cx={18} cy={-122} r={3.4} fill="#7ED97E" stroke="#0000003a" />
        <circle cx={-36} cy={-152} r={3} fill={p.c} {...ol(p.c, 1.2)} />
        <circle cx={36} cy={-152} r={3} fill={p.c} {...ol(p.c, 1.2)} />
        <circle cx={0} cy={-160} r={3.4} fill={p.c} {...ol(p.c, 1.2)} />
        <path d="M -24,-130 L -26,-140" stroke="#FFFFFF" strokeWidth={2} opacity={0.6} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'tiara',
    name: 'Sparkle Tiara',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#D9DCE6', '#F58BBE'],
      ['#F2C14E', '#8CCBFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    head: (p) => (
      <g>
        <path d="M -40,-106 Q 0,-122 40,-106" stroke={p.c} strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M -24,-114 L -18,-130 L -10,-118 L 0,-140 L 10,-118 L 18,-130 L 24,-114 Q 0,-122 -24,-114 Z" fill={p.c} {...ol(p.c, 1.6)} />
        <path d="M 0,-130 L 4,-124 L 0,-118 L -4,-124 Z" fill={p.a} stroke="#0000002a" />
        <circle cx={-18} cy={-124} r={2.2} fill={p.a} />
        <circle cx={18} cy={-124} r={2.2} fill={p.a} />
        <Sparkles pts={[[12, -142, 1.4], [-14, -138, 1.1]]} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'flower-crown',
    name: 'Flower Crown',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#FF8FC2', '#FFFFFF'],
      ['#FFD54F', '#FF8A73'],
      ['#B99BFF', '#8CCBFF'],
    ],
    head: (p) => (
      <g>
        <path d="M -54,-90 Q 0,-130 54,-90" stroke="#58B86A" strokeWidth={4} fill="none" />
        {[-48, -34, -18, 0, 18, 34, 48].map((x, i) => {
          const y = -90 - (1 - (x / 54) ** 2) * 20;
          return (
            <g key={x}>
              <path d={`M ${x - 6},${y + 2} q 4,-6 8,-2`} fill="#7BC67E" />
              <Flower x={x} y={y} s={i % 2 ? 0.95 : 1.25} c={i % 2 ? p.a : p.c} />
            </g>
          );
        })}
      </g>
    ),
  },
  {
    id: 'hairband',
    name: 'Hairband',
    cat: 'acc',
    slot: 'head',
    variants: v('pink', 'red', 'navy', 'yellow', 'mint', 'purple'),
    head: (p) => (
      <g>
        <path d="M -54,-78 C -52,-118 -24,-126 0,-126 C 24,-126 52,-118 54,-78" stroke={ol(p.c).stroke} strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d="M -54,-78 C -52,-118 -24,-126 0,-126 C 24,-126 52,-118 54,-78" stroke={p.c} strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d="M -40,-110 C -30,-120 -16,-123 -4,-123" stroke="#FFFFFF" strokeWidth={2} opacity={0.5} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'big-bow',
    name: 'Big Bow',
    cat: 'acc',
    slot: 'head',
    variants: v('rose', 'pink', 'red', 'sky', 'yellow', 'purple', 'white'),
    head: (p) => <Bow x={-34} y={-112} c={p.c} s={1.6} />,
  },
  {
    id: 'star-clips',
    name: 'Star Clips',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#FFD54F', '#F58BBE'],
      ['#F58BBE', '#8CCBFF'],
      ['#8CCBFF', '#FFD54F'],
    ],
    head: (p) => (
      <g>
        <Star x={-38} y={-94} s={1.2} c={p.c} rot={-15} />
        <Star x={-26} y={-102} s={0.9} c={p.a} rot={10} />
        <Heart x={38} y={-94} s={1.2} c={p.a} />
      </g>
    ),
  },
  {
    id: 'bunny-ears',
    name: 'Bunny Ears',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#FFFFFF', '#FFB6D0'],
      ['#F7A8C8', '#FFFFFF'],
      ['#3B3440', '#F7A8C8'],
    ],
    headBack: (p) => (
      <g>
        <ellipse cx={-22} cy={-150} rx={11} ry={32} fill={p.c} {...ol(p.c, 2)} transform="rotate(-12 -22 -150)" />
        <ellipse cx={22} cy={-150} rx={11} ry={32} fill={p.c} {...ol(p.c, 2)} transform="rotate(16 22 -150)" />
        <ellipse cx={-22} cy={-148} rx={5} ry={22} fill={p.a} transform="rotate(-12 -22 -148)" />
        <ellipse cx={22} cy={-148} rx={5} ry={22} fill={p.a} transform="rotate(16 22 -148)" />
      </g>
    ),
    head: (p) => <path d="M -54,-80 C -52,-118 -24,-126 0,-126 C 24,-126 52,-118 54,-80" stroke={p.c} strokeWidth={6} fill="none" strokeLinecap="round" />,
  },
  {
    id: 'cat-ears',
    name: 'Kitty Ears',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#3B3440', '#F7A8C8'],
      ['#FFA94D', '#FFE3C2'],
      ['#FFFFFF', '#F7A8C8'],
      ['#CDB4F6', '#FFFFFF'],
    ],
    head: (p) => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M ${s * 20},-120 L ${s * 40},-150 L ${s * 50},-110 Z`} fill={p.c} {...ol(p.c, 2)} />
            <path d={`M ${s * 26},-118 L ${s * 39},-140 L ${s * 45},-114 Z`} fill={p.a} />
          </g>
        ))}
        <path d="M -54,-80 C -52,-118 -24,-126 0,-126 C 24,-126 52,-118 54,-80" stroke={p.c} strokeWidth={6} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'party-hat',
    name: 'Party Hat',
    cat: 'acc',
    slot: 'head',
    variants: [
      ['#9562E0', '#FFD54F'],
      ['#F58BBE', '#FFFFFF'],
      ['#33B6B0', '#FFD54F'],
    ],
    head: (p) => (
      <g transform="rotate(12 0 -112)">
        <path d="M -22,-112 L 0,-168 L 22,-112 Q 0,-104 -22,-112 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M -14,-132 L 12,-140 M -8,-148 L 6,-152 M -19,-118 L 18,-124" stroke={p.a} strokeWidth={4} strokeLinecap="round" />
        <circle cx={0} cy={-170} r={7} fill={p.a} {...ol(p.a, 1.4)} />
      </g>
    ),
  },
  // ---- Face ------------------------------------------------------------------------
  {
    id: 'round-glasses',
    name: 'Round Glasses',
    cat: 'acc',
    slot: 'face',
    variants: v('black', 'red', 'purple', 'gold', 'sky'),
    face: (p) => (
      <g fill="#FFFFFF33" stroke={p.c} strokeWidth={2.8}>
        <circle cx={-19} cy={-52} r={14} />
        <circle cx={19} cy={-52} r={14} />
        <path d="M -5,-54 Q 0,-58 5,-54 M -33,-54 L -48,-58 M 33,-54 L 48,-58" fill="none" />
      </g>
    ),
  },
  {
    id: 'heart-shades',
    name: 'Heart Shades',
    cat: 'acc',
    slot: 'face',
    variants: [
      ['#FF5C93', '#3B3440'],
      ['#FFD54F', '#9562E0'],
      ['#8CCBFF', '#33427A'],
    ],
    face: (p) => (
      <g>
        {[-1, 1].map((s) => (
          <path key={s} transform={`translate(${s * 20} -50) scale(1.9)`} d="M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z" fill={p.a} fillOpacity={0.85} stroke={p.c} strokeWidth={1.6} />
        ))}
        <path d="M -6,-56 Q 0,-60 6,-56 M -36,-58 L -48,-60 M 36,-58 L 48,-60" stroke={p.c} strokeWidth={2.8} fill="none" />
        <path d="M -26,-60 l 4,-2 M 14,-60 l 4,-2" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'star-shades',
    name: 'Star Shades',
    cat: 'acc',
    slot: 'face',
    variants: [
      ['#FFD54F', '#33427A'],
      ['#F58BBE', '#3B3440'],
      ['#9EE6C5', '#33427A'],
    ],
    face: (p) => (
      <g>
        {[-1, 1].map((s) => (
          <path key={s} transform={`translate(${s * 20} -52) scale(2)`} d="M 0,-8 L 2.4,-2.6 L 8,-2.4 L 3.6,1.2 L 5,7 L 0,3.8 L -5,7 L -3.6,1.2 L -8,-2.4 L -2.4,-2.6 Z" fill={p.a} fillOpacity={0.85} stroke={p.c} strokeWidth={1.4} strokeLinejoin="round" />
        ))}
        <path d="M -6,-56 Q 0,-60 6,-56" stroke={p.c} strokeWidth={2.8} fill="none" />
      </g>
    ),
  },
  {
    id: 'cat-eye-glasses',
    name: 'Fancy Glasses',
    cat: 'acc',
    slot: 'face',
    variants: v('rose', 'black', 'purple', 'teal'),
    face: (p) => (
      <g fill="#FFFFFF33" stroke={p.c} strokeWidth={2.8} strokeLinejoin="round">
        <path d="M -33,-62 Q -19,-60 -6,-58 Q -4,-40 -19,-40 Q -32,-40 -33,-62 Z" />
        <path d="M 33,-62 Q 19,-60 6,-58 Q 4,-40 19,-40 Q 32,-40 33,-62 Z" />
        <path d="M -6,-56 Q 0,-60 6,-56 M -33,-62 L -48,-60 M 33,-62 L 48,-60" fill="none" />
        <circle cx={-31} cy={-62} r={2} fill="#FFFFFF" stroke="none" />
        <circle cx={31} cy={-62} r={2} fill="#FFFFFF" stroke="none" />
      </g>
    ),
  },
  // ---- Ears ------------------------------------------------------------------------
  {
    id: 'pearl-earrings',
    name: 'Pearl Earrings',
    cat: 'acc',
    slot: 'ears',
    variants: [
      ['#FFFDF8', '#E8E0F0'],
      ['#FFD6EC', '#FFFFFF'],
    ],
    ear: (p, s) => <circle cx={s * 49} cy={-41} r={3.4} fill={p.c} stroke={p.a} strokeWidth={1.2} />,
  },
  {
    id: 'heart-earrings',
    name: 'Heart Earrings',
    cat: 'acc',
    slot: 'ears',
    variants: v('rose', 'gold', 'purple', 'red'),
    ear: (p, s) => (
      <g>
        <path d={`M ${s * 49},-42 L ${s * 49},-36`} stroke="#E0B44A" strokeWidth={1.2} />
        <Heart x={s * 49} y={-32} s={0.75} c={p.c} />
      </g>
    ),
  },
  {
    id: 'star-earrings',
    name: 'Star Earrings',
    cat: 'acc',
    slot: 'ears',
    variants: v('gold', 'sky', 'pink'),
    ear: (p, s) => (
      <g>
        <path d={`M ${s * 49},-42 L ${s * 49},-35`} stroke="#E0B44A" strokeWidth={1.2} />
        <Star x={s * 49} y={-30} s={0.7} c={p.c} />
      </g>
    ),
  },
  // ---- Neck ------------------------------------------------------------------------
  {
    id: 'pearl-necklace',
    name: 'Pearl Necklace',
    cat: 'acc',
    slot: 'neck',
    variants: [
      ['#FFFDF8', '#E8E0F0'],
      ['#FFD6EC', '#FFFFFF'],
      ['#CDB4F6', '#FFFFFF'],
    ],
    neck: (p) => (
      <g>
        {Array.from({ length: 11 }, (_, i) => {
          const t = i / 10;
          const x = -13 + 26 * t;
          const y = -170 + Math.sin(t * Math.PI) * 12;
          return <circle key={i} cx={x} cy={y} r={2.4} fill={p.c} stroke={p.a} strokeWidth={0.9} />;
        })}
      </g>
    ),
  },
  {
    id: 'heart-locket',
    name: 'Heart Locket',
    cat: 'acc',
    slot: 'neck',
    variants: v('gold', 'rose', 'grey'),
    neck: (p) => (
      <g>
        <path d="M -11,-171 Q 0,-150 11,-171" stroke={p.c} strokeWidth={1.6} fill="none" />
        <Heart x={0} y={-152} s={1.05} c={p.c} />
      </g>
    ),
  },
  {
    id: 'scarf',
    name: 'Cosy Scarf',
    cat: 'acc',
    slot: 'neck',
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#4F7FE0', '#FFD54F'],
      ['#58B86A', '#FFFFFF'],
      ['#9562E0', '#FFD54F'],
    ],
    neck: (p) => (
      <g>
        <path d="M 6,-168 L 22,-118 L 10,-114 L -2,-162 Z" fill={shade(p.c, -0.06)} {...ol(p.c, 1.8)} />
        <path d="M 12,-140 L 18,-142 M 16,-128 L 21,-130" stroke={p.a} strokeWidth={3} />
        <path d="M 10,-114 l -1,6 M 14,-115 l 0,6 M 18,-116 l 1,6 M 21,-118 l 2,5" stroke={p.c} strokeWidth={2} strokeLinecap="round" />
        <path d="M -22,-176 Q 0,-166 22,-176 L 24,-162 Q 0,-150 -24,-162 Z" fill={p.c} {...ol(p.c, 1.8)} />
        <path d="M -22,-169 Q 0,-158 22,-169" stroke={p.a} strokeWidth={3} fill="none" />
      </g>
    ),
  },
  {
    id: 'bow-tie',
    name: 'Bow Tie',
    cat: 'acc',
    slot: 'neck',
    variants: v('red', 'navy', 'pink', 'yellow', 'black'),
    neck: (p) => <Bow x={0} y={-166} c={p.c} s={0.8} />,
  },
  {
    id: 'flower-lei',
    name: 'Flower Garland',
    cat: 'acc',
    slot: 'neck',
    variants: [
      ['#FF8FC2', '#FFD54F'],
      ['#FFFFFF', '#F58BBE'],
      ['#B99BFF', '#8CCBFF'],
    ],
    neck: (p) => (
      <g>
        {Array.from({ length: 8 }, (_, i) => {
          const t = i / 7;
          return <Flower key={i} x={-20 + 40 * t} y={-170 + Math.sin(t * Math.PI) * 16} s={0.9} c={i % 2 ? p.a : p.c} />;
        })}
      </g>
    ),
  },
  // ---- Wrist -----------------------------------------------------------------------
  {
    id: 'bead-bracelet',
    name: 'Bead Bracelet',
    cat: 'acc',
    slot: 'wrist',
    variants: [
      ['#FF8FC2', '#8CCBFF'],
      ['#FFD54F', '#9EE6C5'],
      ['#B99BFF', '#FFFFFF'],
    ],
    wrist: (p, s) =>
      s === 1 ? (
        <g>
          {[-6, -3, 0, 3, 6].map((x, i) => (
            <circle key={x} cx={x} cy={57 + Math.abs(x) * 0.1} r={2.2} fill={i % 2 ? p.a : p.c} stroke="#0000002a" strokeWidth={0.6} />
          ))}
        </g>
      ) : null,
  },
  {
    id: 'watch',
    name: 'Fun Watch',
    cat: 'acc',
    slot: 'wrist',
    variants: v('pink', 'sky', 'mint', 'red'),
    wrist: (p, s) =>
      s === -1 ? (
        <g>
          <rect x={-7} y={54} width={14} height={5} rx={2} fill={p.c} {...ol(p.c, 1)} />
          <circle cx={0} cy={56.5} r={4.4} fill="#FFFFFF" stroke={shade(p.c, -0.3)} strokeWidth={1.2} />
          <path d="M 0,56.5 L 0,54 M 0,56.5 L 2,57.5" stroke="#3A2230" strokeWidth={0.8} />
        </g>
      ) : null,
  },
  {
    id: 'bangles',
    name: 'Bangles',
    cat: 'acc',
    slot: 'wrist',
    variants: [
      ['#F2C14E', '#F58BBE'],
      ['#D9DCE6', '#8CCBFF'],
    ],
    wrist: (p) => (
      <g fill="none" strokeWidth={2}>
        <ellipse cx={0} cy={54} rx={7.6} ry={2.4} stroke={p.c} />
        <ellipse cx={0} cy={58} rx={7.4} ry={2.4} stroke={p.a} />
      </g>
    ),
  },
  // ---- Bags --------------------------------------------------------------------------
  {
    id: 'handbag',
    name: 'Handbag',
    cat: 'acc',
    slot: 'bag',
    variants: v('rose', 'black', 'cream', 'sky', 'yellow', 'purple'),
    hand: (p) => (
      <g>
        <path d="M -6,72 Q 0,58 6,72" stroke={shade(p.c, -0.3)} strokeWidth={2.4} fill="none" />
        <path d="M -12,72 L 12,72 L 14,94 Q 0,98 -14,94 Z" fill={p.c} {...ol(p.c, 1.8)} />
        <path d="M -12,72 L 12,72 L 12,80 Q 0,86 -12,80 Z" fill={shade(p.c, -0.1)} {...ol(p.c, 1.4)} />
        <circle cx={0} cy={82} r={2.4} fill="#F2C14E" />
      </g>
    ),
  },
  {
    id: 'heart-purse',
    name: 'Heart Purse',
    cat: 'acc',
    slot: 'bag',
    variants: v('red', 'pink', 'purple', 'gold'),
    hand: (p) => (
      <g>
        <path d="M 0,64 L 0,74" stroke={shade(p.c, -0.3)} strokeWidth={1.6} />
        <Heart x={0} y={84} s={2.1} c={p.c} />
        <path d="M -6,80 Q -4,76 -1,77" stroke="#FFFFFF" strokeWidth={1.6} opacity={0.6} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'flower-basket',
    name: 'Flower Basket',
    cat: 'acc',
    slot: 'bag',
    variants: [
      ['#D8A86A', '#FF8FC2'],
      ['#FFFDF8', '#FFD54F'],
    ],
    hand: (p) => (
      <g>
        <path d="M -12,80 Q 0,54 12,80" stroke={shade(p.c, -0.3)} strokeWidth={2.4} fill="none" />
        <Flower x={-6} y={78} s={0.9} c={p.a} />
        <Flower x={5} y={76} s={1} c="#FFFFFF" />
        <Flower x={0} y={80} s={0.8} c="#B99BFF" />
        <path d="M -14,80 L 14,80 L 11,96 Q 0,99 -11,96 Z" fill={p.c} {...ol(p.c, 1.6)} />
        <path d="M -13,86 L 13,86 M -12,91 L 12,91" stroke={shade(p.c, -0.2)} strokeWidth={1.2} />
      </g>
    ),
  },
  {
    id: 'backpack',
    name: 'Backpack',
    cat: 'acc',
    slot: 'bag',
    variants: [
      ['#FF8A73', '#FFD54F'],
      ['#4F7FE0', '#FFD54F'],
      ['#F7A8C8', '#FFFFFF'],
      ['#58B86A', '#FFFFFF'],
      ['#9562E0', '#F7A8C8'],
    ],
    back: (p) => (
      <g>
        <path d="M -40,-160 C -44,-170 44,-170 40,-160 L 42,-100 Q 0,-94 -42,-100 Z" fill={p.c} {...ol(p.c, 2)} />
        <circle cx={-40} cy={-120} r={8} fill={p.a} {...ol(p.a, 1.4)} />
      </g>
    ),
    over: (p) => (
      <g>
        <path d="M -22,-168 C -26,-150 -26,-130 -24,-110" stroke={shade(p.c, -0.1)} strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M 22,-168 C 26,-150 26,-130 24,-110" stroke={shade(p.c, -0.1)} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  // ---- Waist -------------------------------------------------------------------------
  {
    id: 'belt',
    name: 'Belt',
    cat: 'acc',
    slot: 'waist',
    variants: v('brown', 'black', 'rose', 'white'),
    over: (p) => (
      <g>
        <path d="M -29,-118 Q 0,-114 29,-118 L 29.5,-110 Q 0,-106 -29.5,-110 Z" fill={p.c} {...ol(p.c, 1.4)} />
        <rect x={-6} y={-120} width={12} height={12} rx={2} fill="none" stroke="#F2C14E" strokeWidth={2.4} />
      </g>
    ),
  },
  {
    id: 'sparkle-belt',
    name: 'Sparkle Belt',
    cat: 'acc',
    slot: 'waist',
    variants: v('gold', 'pink', 'sky'),
    over: (p) => (
      <g>
        <path d="M -29,-118 Q 0,-114 29,-118 L 29.5,-111 Q 0,-107 -29.5,-111 Z" fill={p.c} {...ol(p.c, 1.2)} />
        {[-22, -11, 0, 11, 22].map((x) => (
          <circle key={x} cx={x} cy={-113.5} r={1.6} fill="#FFFFFF" />
        ))}
        <Star x={0} y={-114} s={0.9} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'ribbon-sash',
    name: 'Ribbon Sash',
    cat: 'acc',
    slot: 'waist',
    variants: v('pink', 'sky', 'yellow', 'lilac', 'red'),
    over: (p) => (
      <g>
        <path d="M -29,-120 Q 0,-115 29,-120 L 29.5,-109 Q 0,-104 -29.5,-109 Z" fill={p.c} {...ol(p.c, 1.4)} />
        <Bow x={20} y={-114} c={p.c} s={0.9} />
      </g>
    ),
  },
];
