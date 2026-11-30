import { shade } from '../color';
import { pat, shirtPath } from '../anatomy';
import { v } from '../palette';
import type { Garment, Paint } from '../types';
import { Buttons, Fill, Heart, ol, Pocket } from './kit';

/** Left front panel of an open jacket (mirrored for the right). */
const panel = (b: number, f = 0, inner = -6) =>
  `M -11,-173 C -22,-173 -33,-169 -34,-156 L -31,-122 C -31,-112 ${-31 - f * 0.6},-104 ${-32 - f},${b} Q ${(-32 - f + inner) / 2},${b + 2} ${inner},${b} L ${inner - 1},-150 Z`;

function Open({ p, k, b, f = 0, kind, inner = -6 }: { p: Paint; k: string; b: number; f?: number; kind?: 'denim' | 'knit' | 'check' | 'dots'; inner?: number }) {
  return (
    <g>
      <Fill p={p} k={k} d={panel(b, f, inner)} kind={kind} fg={p.a} />
      <g transform="scale(-1 1)">
        <Fill p={p} k={k} d={panel(b, f, inner)} kind={kind} fg={p.a} />
      </g>
    </g>
  );
}

const lapels = (c: string) => (
  <g>
    <path d="M -11,-173 L -18,-150 L -8,-146 L -6,-150 Z" fill={shade(c, -0.1)} {...ol(c, 1.4)} />
    <path d="M 11,-173 L 18,-150 L 8,-146 L 6,-150 Z" fill={shade(c, -0.1)} {...ol(c, 1.4)} />
  </g>
);

export const OUTER: Garment[] = [
  {
    id: 'denim-jacket',
    name: 'Denim Jacket',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: [
      ['#7DA2D8', '#F2E4C4'],
      ['#33427A', '#F2E4C4'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFFDF8', '#F2C14E'],
    ],
    torso: (p) => (
      <g>
        <Open p={p} k="dj" b={-102} kind="denim" />
        {lapels(p.c)}
        <Pocket x={-19} y={-150} w={11} h={10} c={shade(p.c, -0.06)} />
        <Pocket x={19} y={-150} w={11} h={10} c={shade(p.c, -0.06)} />
        <path d="M -32,-110 L -7,-110 M 32,-110 L 7,-110" stroke={p.a} strokeWidth={1.2} strokeDasharray="2 2" />
        <Buttons ys={[-136, -122]} x={-9} c="#E0B44A" r={1.6} />
        <Heart x={20} y={-128} s={0.7} c="#FF7FB0" />
      </g>
    ),
  },
  {
    id: 'cardigan',
    name: 'Cardigan',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('lilac', 'pink', 'yellow', 'mint', 'cream', 'red'),
    torso: (p) => (
      <g>
        <Open p={p} k="cd" b={-92} kind="knit" inner={-5} />
        <path d="M -5,-150 L -5,-92 M 5,-150 L 5,-92" stroke={shade(p.c, -0.12)} strokeWidth={3} />
        <Buttons ys={[-140, -126, -112, -98]} x={-7} c="#FFFFFF" r={2} />
        <Pocket x={-20} y={-112} w={12} h={10} c={shade(p.c, -0.05)} />
        <Pocket x={20} y={-112} w={12} h={10} c={shade(p.c, -0.05)} />
      </g>
    ),
  },
  {
    id: 'raincoat',
    name: 'Raincoat',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: [
      ['#FFD54F', '#FFFFFF'],
      ['#E5484D', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#33B6B0', '#FFFFFF'],
      ['#9562E0', '#FFFFFF'],
    ],
    back: (p) => <path d="M -26,-188 C -38,-180 -40,-164 -28,-156 L 28,-156 C 40,-164 38,-180 26,-188 Z" fill={shade(p.c, -0.1)} {...ol(p.c)} />,
    torso: (p) => (
      <g>
        <Fill p={p} k="rc" d={shirtPath({ bottom: -62, flare: 12, neck: 'high' })} />
        <path d="M 0,-176 L 0,-64" stroke={shade(p.c, -0.2)} strokeWidth={1.6} />
        {[-156, -136, -116, -96, -76].map((y) => (
          <rect key={y} x={-4} y={y - 2} width={8} height={4} rx={2} fill="#FFFFFF" stroke="#0000002a" />
        ))}
        <Pocket x={-20} y={-96} w={13} h={11} c={shade(p.c, -0.08)} />
        <Pocket x={20} y={-96} w={13} h={11} c={shade(p.c, -0.08)} />
        <path d="M -22,-150 Q -24,-120 -24,-80" stroke="#FFFFFF" strokeWidth={3} opacity={0.4} strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  {
    id: 'puffer',
    name: 'Puffer Jacket',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('pink', 'navy', 'mint', 'purple', 'yellow', 'red'),
    torso: (p) => (
      <g>
        <Fill p={p} k="pf" d={shirtPath({ bottom: -92, flare: 4, neck: 'high' })} />
        {[-158, -142, -126, -110].map((y) => (
          <path key={y} d={`M -31,${y} Q 0,${y + 5} 31,${y}`} stroke={shade(p.c, -0.18)} strokeWidth={1.8} fill="none" />
        ))}
        <path d="M 0,-176 L 0,-92" stroke={shade(p.c, -0.25)} strokeWidth={2} />
        <rect x={-1.6} y={-170} width={3.2} height={7} rx={1.4} fill="#D0D0DA" />
        <path d="M -12,-178 Q 0,-172 12,-178 L 12,-170 Q 0,-164 -12,-170 Z" fill={shade(p.c, -0.08)} {...ol(p.c, 1.4)} />
      </g>
    ),
  },
  {
    id: 'winter-coat',
    name: 'Snowy Coat',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#33427A', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFF1DA', '#C69C6D'],
      ['#58B86A', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Fill p={p} k="wc" d={shirtPath({ bottom: -48, flare: 16 })} />
        <path d="M 0,-166 L 0,-50" stroke={shade(p.c, -0.2)} strokeWidth={1.6} />
        <Buttons ys={[-150, -132, -114, -96]} x={-6} c="#F2C14E" r={2.4} />
        <Buttons ys={[-150, -132, -114, -96]} x={6} c="#F2C14E" r={2.4} />
        <path d="M -46,-52 Q 0,-42 46,-52 L 46,-46 Q 0,-36 -46,-46 Z" fill="#FFFFFF" stroke="#E4E0EC" />
        <path d="M -20,-176 C -30,-170 -32,-158 -22,-152 Q 0,-160 22,-152 C 32,-158 30,-170 20,-176 Q 0,-168 -20,-176 Z" fill="#FFFFFF" stroke="#E4E0EC" strokeWidth={1.4} />
      </g>
    ),
  },
  {
    id: 'blazer',
    name: 'Smart Blazer',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'plain',
    variants: v('navy', 'pink', 'red', 'black', 'cream', 'green'),
    torso: (p) => (
      <g>
        <Open p={p} k="bz" b={-98} inner={-4} />
        {lapels(p.c)}
        <path d="M -30,-128 L -18,-128 M 30,-128 L 18,-128" stroke={shade(p.c, -0.2)} strokeWidth={1.6} />
        <Buttons ys={[-120, -108]} x={-7} c="#F2C14E" r={1.8} />
        <path d="M 16,-152 L 24,-152 L 23,-146 L 17,-146 Z" fill="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'varsity',
    name: 'Team Jacket',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'stripe',
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#33427A', '#FFD54F'],
      ['#58B86A', '#FFFFFF'],
      ['#9562E0', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    torso: (p) => (
      <g>
        <Open p={p} k="vs" b={-98} inner={-5} />
        <path d="M -32,-104 Q -18,-100 -5,-102 L -5,-96 Q -18,-94 -32,-98 Z M 32,-104 Q 18,-100 5,-102 L 5,-96 Q 18,-94 32,-98 Z" fill={p.a} />
        <path d="M -11,-173 Q -6,-166 -5,-160 M 11,-173 Q 6,-166 5,-160" stroke={p.a} strokeWidth={3} fill="none" />
        <text x={-18} y={-128} textAnchor="middle" fontSize={18} fontWeight={800} fill={p.a} fontFamily="Fredoka Variable, Fredoka, sans-serif">
          H
        </text>
      </g>
    ),
  },
  {
    id: 'cape',
    name: 'Twirly Cape',
    cat: 'outer',
    sleeve: 'none',
    variants: [
      ['#E5484D', '#FFD54F'],
      ['#9562E0', '#FFE97A'],
      ['#33427A', '#F7A8C8'],
      ['#F7A8C8', '#FFFFFF'],
      ['#58B86A', '#FFD54F'],
    ],
    back: (p) => {
      const f = pat(p, 'stars', 'cpb', shade(p.c, -0.1), p.a);
      return (
        <g>
          {f.def}
          <path d="M -26,-170 C -50,-140 -70,-70 -70,-20 Q 0,-4 70,-20 C 70,-70 50,-140 26,-170 Z" fill={f.fill} {...ol(p.c, 2)} />
        </g>
      );
    },
    neck: (p) => (
      <g>
        <path d="M -30,-168 Q 0,-150 30,-168 L 32,-158 Q 0,-140 -32,-158 Z" fill={p.c} {...ol(p.c, 1.6)} />
        <circle cx={0} cy={-152} r={4.6} fill={p.a} stroke="#0000002a" />
      </g>
    ),
  },
  {
    id: 'teddy-jacket',
    name: 'Teddy Fleece',
    cat: 'outer',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    variants: v('cream', 'pink', 'lilac', 'brown', 'mint'),
    torso: (p) => (
      <g>
        <Open p={p} k="td" b={-96} kind="dots" inner={-6} />
        <path d="M -11,-173 C -16,-166 -12,-160 -6,-150 M 11,-173 C 16,-166 12,-160 6,-150" stroke={shade(p.c, -0.12)} strokeWidth={4} fill="none" strokeLinecap="round" />
        <Pocket x={-20} y={-118} w={12} h={11} c={shade(p.c, -0.1)} />
        <Pocket x={20} y={-118} w={12} h={11} c={shade(p.c, -0.1)} />
      </g>
    ),
  },
];

/** Teddy fleece uses a soft dot texture: give it a matching accent so dots look like fluff. */
for (const g of OUTER) if (g.id === 'teddy-jacket') g.variants = g.variants.map(([c]) => [c, shade(c, 0.35)]);
