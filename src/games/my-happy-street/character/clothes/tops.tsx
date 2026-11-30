import { shade } from '../color';
import { v } from '../palette';
import type { Garment } from '../types';
import { Bow, Buttons, Fill, Flower, Heart, ol, PeterPan, Pocket, Ruffle, Shirt, ShirtCollar, Sparkles, Star } from './kit';

/** Tops: drawn on the torso, untucked over bottoms. Sleeves are drawn on the arms by the renderer. */
export const TOPS: Garment[] = [
  {
    id: 'heart-tee',
    name: 'Heart Tee',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'cuff',
    variants: v('pink', 'white', 'yellow', 'sky', 'mint', 'lilac'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="ht" />
        <path d="M -10,-171 Q 0,-163 10,-171" stroke={shade(p.c, -0.2)} strokeWidth={3} fill="none" />
        <Heart x={0} y={-136} s={1.7} c={p.c === '#FFFDF8' ? '#FF7FB0' : p.a === '#FFFFFF' ? shade(p.c, -0.25) : p.a} />
      </g>
    ),
  },
  {
    id: 'stripe-tee',
    name: 'Stripy Tee',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'stripe',
    variants: [
      ['#FFFFFF', '#5C86C4'],
      ['#FFFFFF', '#E5484D'],
      ['#FFF1DA', '#58B86A'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="st" kind="stripes" />
        <path d="M -10,-171 Q 0,-163 10,-171" stroke={p.a} strokeWidth={3} fill="none" />
      </g>
    ),
  },
  {
    id: 'frill-blouse',
    name: 'Frilly Blouse',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'puff',
    variants: v('white', 'pink', 'lilac', 'lemon', 'mint', 'sky'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="fb" neck="scoop" hem="round" />
        <Ruffle x0={-15} x1={15} y={-166} c={p.c === '#FFFDF8' ? '#FFE0EE' : '#FFFFFF'} n={6} />
        <Ruffle x0={-6} x1={6} y={-150} c={p.c === '#FFFDF8' ? '#FFE0EE' : '#FFFFFF'} n={3} h={4} />
        <Ruffle x0={-6} x1={6} y={-138} c={p.c === '#FFFDF8' ? '#FFE0EE' : '#FFFFFF'} n={3} h={4} />
      </g>
    ),
  },
  {
    id: 'collar-blouse',
    name: 'Collar Blouse',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'puff',
    variants: v('sky', 'pink', 'yellow', 'mint', 'lilac', 'red'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="cb" kind="dots" fg="#FFFFFF" />
        <PeterPan c="#FFFFFF" />
        <Buttons ys={[-150, -136, -122, -108]} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'cosy-sweater',
    name: 'Cosy Sweater',
    cat: 'top',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('cream', 'red', 'green', 'navy', 'pink', 'mint'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="cs" kind="knit" bottom={-92} />
        <path d="M -30,-98 Q 0,-93 30,-98 L 30,-92 Q 0,-87 -30,-92 Z" fill={shade(p.c, -0.1)} {...ol(p.c, 1.4)} />
        <path d="M -11,-172 Q 0,-162 11,-172" stroke={shade(p.c, -0.12)} strokeWidth={5} fill="none" />
        <g transform="translate(0 -132)">
          {[0, 60, 120].map((r) => (
            <path key={r} d="M 0,-10 L 0,10 M -3,-7 L 0,-4 L 3,-7 M -3,7 L 0,4 L 3,7" stroke={p.a === '#FFF6D6' ? '#FFFFFF' : p.a} strokeWidth={2} transform={`rotate(${r})`} strokeLinecap="round" fill="none" />
          ))}
        </g>
      </g>
    ),
  },
  {
    id: 'hoodie',
    name: 'Comfy Hoodie',
    cat: 'top',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('lilac', 'grey', 'mint', 'pink', 'yellow', 'navy'),
    back: (p) => <path d="M -24,-186 C -34,-180 -36,-164 -26,-158 L 26,-158 C 36,-164 34,-180 24,-186 Z" fill={shade(p.c, -0.12)} {...ol(p.c)} />,
    torso: (p) => (
      <g>
        <Shirt p={p} k="hd" bottom={-90} />
        <path d="M -30,-97 Q 0,-92 30,-97 L 30,-90 Q 0,-85 -30,-90 Z" fill={shade(p.c, -0.1)} {...ol(p.c, 1.4)} />
        <path d="M -20,-128 L 20,-128 L 24,-104 Q 0,-100 -24,-104 Z" fill={shade(p.c, -0.05)} {...ol(p.c, 1.5)} />
        <path d="M -17,-176 C -20,-166 -12,-160 0,-160 C 12,-160 20,-166 17,-176" fill={shade(p.c, -0.18)} {...ol(p.c, 1.6)} />
        <path d="M -5,-161 L -6,-140 M 5,-161 L 6,-140" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
        <circle cx={-6} cy={-139} r={2} fill="#FFFFFF" />
        <circle cx={6} cy={-139} r={2} fill="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'polka-shirt',
    name: 'Polka Shirt',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'cuff',
    variants: v('red', 'navy', 'pink', 'teal', 'yellow', 'purple'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="ps" kind="dots" fg="#FFFFFF" neck="v" />
        <ShirtCollar c="#FFFFFF" />
        <Buttons ys={[-146, -132, -118, -104]} c="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'sun-tank',
    name: 'Sunny Tank',
    cat: 'top',
    sleeve: 'none',
    variants: v('yellow', 'coral', 'mint', 'sky', 'pink', 'white'),
    torso: (p) => (
      <g>
        <Fill p={p} k="tk" d="M -22,-168 L -14,-168 Q 0,-150 14,-168 L 22,-168 L 26,-150 L 28.5,-122 C 28,-112 30,-104 30,-94 Q 0,-90 -30,-94 C -30,-104 -28,-112 -28.5,-122 L -26,-150 Z" />
        <g transform="translate(0 -128)">
          <circle r={8} fill={p.c === '#FFD54F' ? '#FF9F43' : '#FFD54F'} stroke="#E5A12A" strokeWidth={1} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
            <path key={r} d="M 0,-11 L 0,-15" stroke={p.c === '#FFD54F' ? '#FF9F43' : '#FFD54F'} strokeWidth={2.4} strokeLinecap="round" transform={`rotate(${r})`} />
          ))}
          <path d="M -3,1 Q 0,4 3,1" stroke="#9A5A1E" strokeWidth={1.4} fill="none" strokeLinecap="round" />
          <circle cx={-3} cy={-2} r={1} fill="#9A5A1E" />
          <circle cx={3} cy={-2} r={1} fill="#9A5A1E" />
        </g>
      </g>
    ),
  },
  {
    id: 'sailor',
    name: 'Sailor Top',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'cuff',
    variants: [
      ['#FFFFFF', '#33427A'],
      ['#FFFFFF', '#E5484D'],
      ['#8CCBFF', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="sl" neck="v" />
        <path d="M -10,-171 L 0,-150 L 10,-171 L 30,-160 L 22,-146 L 0,-140 L -22,-146 L -30,-160 Z" fill={p.a} {...ol(p.a, 1.6)} />
        <path d="M -24,-156 L 0,-146 L 24,-156" stroke={p.c} strokeWidth={2} fill="none" />
        <Bow x={0} y={-142} c="#E5484D" s={0.8} />
      </g>
    ),
  },
  {
    id: 'rainbow-jumper',
    name: 'Rainbow Jumper',
    cat: 'top',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('white', 'lilac', 'navy', 'cream'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="rj" kind="knit" bottom={-92} />
        <g fill="none" strokeLinecap="round" strokeWidth={4.4}>
          {['#FF7B7B', '#FFB64D', '#FFE14D', '#7ED97E', '#6BB6FF', '#B795FF'].map((c, i) => (
            <path key={c} d={`M ${-22 + i * 3.6},-110 A ${22 - i * 3.6} ${22 - i * 3.6} 0 0 1 ${22 - i * 3.6},-110`} stroke={c} />
          ))}
        </g>
        <ellipse cx={-22} cy={-108} rx={7} ry={4.6} fill="#FFFFFF" stroke="#D9D9E8" />
        <ellipse cx={22} cy={-108} rx={7} ry={4.6} fill="#FFFFFF" stroke="#D9D9E8" />
        <path d="M -30,-98 Q 0,-93 30,-98 L 30,-92 Q 0,-87 -30,-92 Z" fill={shade(p.c, -0.1)} {...ol(p.c, 1.4)} />
      </g>
    ),
  },
  {
    id: 'sparkle-top',
    name: 'Sparkle Top',
    cat: 'top',
    sleeve: 'cap',
    sleeveStyle: 'puff',
    variants: v('gold', 'pink', 'purple', 'sky', 'mint', 'rose'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="sp" kind="sparkle" fg="#FFFFFF" neck="sweetheart" hem="scallop" />
        <Sparkles pts={[[-14, -140, 2], [12, -126, 2.4], [-6, -112, 1.6], [18, -150, 1.4]]} />
      </g>
    ),
  },
  {
    id: 'check-shirt',
    name: 'Check Shirt',
    cat: 'top',
    sleeve: 'elbow',
    sleeveStyle: 'cuff',
    variants: [
      ['#E5484D', '#33427A'],
      ['#5C86C4', '#FFFFFF'],
      ['#58B86A', '#FFE27A'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFA94D', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="ck" kind="check" />
        <ShirtCollar c={shade(p.c, -0.08)} />
        <Pocket x={-14} y={-150} c={shade(p.c, -0.06)} />
        <Pocket x={14} y={-150} c={shade(p.c, -0.06)} />
        <Buttons ys={[-150, -136, -122, -108]} c="#FFFFFF" r={1.8} />
      </g>
    ),
  },
  {
    id: 'sport-tee',
    name: 'Sporty Tee',
    cat: 'top',
    sleeve: 'short',
    sleeveStyle: 'stripe',
    variants: [
      ['#FFFFFF', '#4F7FE0'],
      ['#FFD54F', '#33427A'],
      ['#E5484D', '#FFFFFF'],
      ['#58B86A', '#FFFFFF'],
      ['#9562E0', '#FFD54F'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="sptee" />
        <path d="M -10,-171 Q 0,-163 10,-171" stroke={p.a} strokeWidth={3.2} fill="none" />
        <path d="M -28.5,-122 L -32,-156 L -26,-156 L -23,-122 Z M 28.5,-122 L 32,-156 L 26,-156 L 23,-122 Z" fill={p.a} />
        <text x={0} y={-118} textAnchor="middle" fontSize={26} fontWeight={800} fill={p.a} stroke={shade(p.a, -0.3)} strokeWidth={0.8} fontFamily="Fredoka Variable, Fredoka, sans-serif">
          7
        </text>
      </g>
    ),
  },
  {
    id: 'off-shoulder',
    name: 'Ruffle Top',
    cat: 'top',
    sleeve: 'none',
    variants: v('coral', 'white', 'sky', 'lemon', 'pink', 'lilac'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="os" neck="off" />
        <path d="M -33,-164 Q 0,-150 33,-164 L 34,-150 Q 0,-138 -34,-150 Z" fill={shade(p.c, 0.18)} {...ol(p.c, 1.6)} />
        <path d="M -33,-150 Q -28,-142 -22,-147 Q -16,-139 -10,-144 Q -4,-137 2,-143 Q 8,-137 14,-144 Q 20,-139 24,-147 Q 30,-142 34,-150" stroke={ol(p.c).stroke} strokeWidth={1.6} fill="none" />
      </g>
    ),
  },
  {
    id: 'flower-blouse',
    name: 'Garden Blouse',
    cat: 'top',
    sleeve: 'elbow',
    sleeveStyle: 'bell',
    variants: [
      ['#FFFDF8', '#F58BBE'],
      ['#FFF0A0', '#9562E0'],
      ['#9EE6C5', '#FFFFFF'],
      ['#8CCBFF', '#FFE27A'],
    ],
    torso: (p) => (
      <g>
        <Shirt p={p} k="fl" kind="flowers" neck="square" hem="round" />
        <path d="M -13,-171 L -13,-158 L 13,-158 L 13,-171" stroke={shade(p.c, -0.25)} strokeWidth={2} fill="none" />
      </g>
    ),
  },
  {
    id: 'star-sweatshirt',
    name: 'Star Sweatshirt',
    cat: 'top',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('navy', 'pink', 'grey', 'purple', 'teal'),
    torso: (p) => (
      <g>
        <Shirt p={p} k="ss" bottom={-92} />
        <path d="M -30,-98 Q 0,-93 30,-98 L 30,-92 Q 0,-87 -30,-92 Z" fill={shade(p.c, -0.12)} {...ol(p.c, 1.4)} />
        <Star x={0} y={-132} s={2.1} c="#FFD54F" />
        <Star x={-16} y={-150} s={0.7} c="#FFFFFF" rot={20} />
        <Star x={18} y={-114} s={0.6} c="#FFFFFF" rot={-10} />
        <Flower x={-18} y={-110} s={0.6} c="#FF8FC2" />
      </g>
    ),
  },
];
