/** Storybook costumes, the Strawberry Dress and the Head Scarf. Body space unless noted (see kit.tsx). */
import { shirtPath, skirtPath } from '../anatomy';
import { shade } from '../color';
import { Buttons, Fill, Flower, Heart, ol, Pocket, Ruffle, Shirt, Skirt, Sparkles } from './kit';
import type { Garment } from '../types';

const HIP = 'M -28.5,-118 Q 0,-115 28.5,-118 L 30,-100 C 30,-94 27,-89 22,-88 L 4,-88 Q 0,-92 -4,-88 L -22,-88 C -27,-89 -30,-94 -30,-100 Z';
const Paw = ({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}>
    <path d="M 0,-1 C 4,-1 7,3 6,6 C 5,8.5 2,7.5 0,7.5 C -2,7.5 -5,8.5 -6,6 C -7,3 -4,-1 0,-1 Z" />
    <ellipse cx={-6.4} cy={-2} rx={2} ry={2.8} /><ellipse cx={-2.4} cy={-5.4} rx={2} ry={3} /><ellipse cx={2.4} cy={-5.4} rx={2} ry={3} /><ellipse cx={6.4} cy={-2} rx={2} ry={2.8} />
  </g>
);

export const STORY_SPECIALS: Garment[] = [
  {
    id: 'vet', name: 'Pet Doctor', cat: 'special', sleeve: 'short', leg: { len: 1 }, variants: [['#6FCFC4', '#FF7FB0'], ['#F7A8C8', '#7C5CFF']],
    hip: (p) => <Fill p={p} k="vh" d={HIP} />,
    torso: (p) => (
      <g>
        <Shirt p={p} k="v" neck="v" bottom={-92} />
        <path d="M -11,-171 L 0,-152 L 11,-171" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinejoin="round" />
        <Pocket x={15} y={-116} w={17} h={14} c={shade(p.c, 0.18)} />
        <Paw x={15} y={-111} s={0.62} c="#fff" />
      </g>
    ),
    neck: (p) => (
      <g>
        <path d="M -15,-167 C -20,-146 -13,-134 2,-130" fill="none" stroke="#4A4258" strokeWidth={3.4} strokeLinecap="round" />
        <path d="M 15,-167 C 19,-150 12,-138 2,-130 L 3,-122" fill="none" stroke="#4A4258" strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={3} cy={-117} r={6} fill="#D9DCE6" {...ol('#AEB4C6', 2)} /><circle cx={3} cy={-117} r={2.6} fill={p.a} />
      </g>
    ),
    hand: (p) => (
      <g transform="translate(2 72)">
        <path d="M -9,6 V 0 Q -9,-4 -4,-4 H 4 Q 9,-4 9,0 V 6" fill="none" stroke="#B0263F" strokeWidth={3} />
        <rect x={-19} y={5} width={38} height={27} rx={7} fill={p.a} {...ol(p.a, 2)} /><path d="M -18,15 H 18" stroke={shade(p.a, -0.2)} strokeWidth={2} />
        <circle cx={0} cy={19} r={8.6} fill="#fff" /><Paw x={0} y={18} s={0.72} c={p.a} />
      </g>
    ),
  },
  {
    id: 'firefighter', name: 'Firefighter', cat: 'special', sleeve: 'long', sleeveStyle: 'stripe', leg: { len: 0.86 }, hides: ['hairTop'], variants: [['#FFC23D', '#F4F7FF'], ['#E5484D', '#FFE97A']],
    hip: (p) => <Fill p={p} k="fh" d={HIP} />,
    torso: (p) => (
      <g>
        <Shirt p={p} k="f" bottom={-84} flare={4} />
        <path d="M -32,-131 Q 0,-127 32,-131 L 31,-122 Q 0,-118 -31,-122 Z M -33,-98 Q 0,-94 33,-98 L 33.5,-90 Q 0,-86 -33.5,-90 Z" fill={p.a} {...ol('#AEB4C6', 1.4)} />
        <path d="M 0,-164 V -84" stroke={shade(p.c, -0.35)} strokeWidth={2} />
        {[-146, -112].map((y) => <rect key={y} x={-7} y={y - 3} width={14} height={6} rx={3} fill="#4A4258" />)}
        <path d="M -14,-168 Q 0,-156 14,-168 L 17,-160 Q 0,-146 -17,-160 Z" fill="#4A4258" {...ol('#4A4258', 1.4)} />
      </g>
    ),
    head: (p) => {
      const h = p.c === '#E5484D' ? '#FFC23D' : '#E5484D';
      return (
        <g>
          <path d="M -50,-88 C -56,-140 -26,-152 0,-152 C 26,-152 56,-140 50,-88 Q 0,-104 -50,-88 Z" fill={h} {...ol(h, 2.2)} />
          <path d="M 0,-152 C 26,-152 56,-140 50,-88 Q 36,-94 24,-96 C 30,-126 18,-146 0,-152 Z" fill="#3a1f5c" opacity={0.13} />
          <path d="M -5,-153 Q 0,-158 5,-153 L 6,-104 H -6 Z" fill={shade(h, 0.2)} {...ol(h, 1.6)} />
          <path d="M -68,-82 Q 0,-112 68,-82 Q 62,-74 50,-78 Q 0,-96 -50,-78 Q -62,-74 -68,-82 Z" fill={shade(h, -0.08)} {...ol(h, 2.2)} />
          <path d="M -15,-132 Q 0,-140 15,-132 V -116 Q 12,-104 0,-99 Q -12,-104 -15,-116 Z" fill="#FFE08A" {...ol('#F2C14E', 1.8)} />
          <path d="M 0,-130 C 7,-122 8,-116 5,-111 Q 0,-106 -5,-111 C -8,-116 -3,-119 0,-130 Z" fill="#FF8A3D" />
          <path d="M -38,-128 Q -32,-140 -20,-145" stroke="#fff" strokeWidth={4} opacity={0.5} fill="none" strokeLinecap="round" />
        </g>
      );
    },
  },
  {
    id: 'bee', name: 'Bumble Bee', cat: 'special', sleeve: 'cap', sleeveStyle: 'puff', variants: [['#FFD23D', '#4A3A4E'], ['#FFB3D1', '#7C5CFF']],
    back: () => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 8,-146 C 34,-198 92,-196 88,-158 C 86,-132 40,-128 8,-138 Z" fill="#DDF3FF" fillOpacity={0.9} {...ol('#A9D8F5', 2)} />
            <path d="M 8,-136 C 38,-134 70,-118 62,-100 C 52,-86 22,-106 8,-128 Z" fill="#EEF9FF" fillOpacity={0.9} {...ol('#A9D8F5', 1.8)} />
            <path d="M 20,-146 C 40,-168 62,-176 76,-166 M 22,-140 C 44,-150 62,-154 76,-150" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
    ),
    torso: (p) => {
      const d = 'M -27,-118 C -54,-112 -56,-66 -38,-56 Q 0,-46 38,-56 C 56,-66 54,-112 27,-118 Z';
      return (
        <g>
          <defs><clipPath id={`${p.uid}b`}><path d={d} /></clipPath></defs>
          <Ruffle x0={-38} x1={38} y={-54} c={p.a} n={8} h={5} />
          <path d={d} fill={p.c} {...ol(p.c)} />
          <g clipPath={`url(#${p.uid}b)`}>
            <path d="M -60,-100 Q 0,-90 60,-100 M -60,-74 Q 0,-62 60,-74" stroke={p.a} strokeWidth={12} fill="none" />
            <path d="M 18,-120 C 40,-100 40,-70 24,-48 H 60 V -120 Z" fill="#3a1f5c" opacity={0.13} />
            <path d="M -38,-106 Q -46,-90 -42,-72" stroke="#fff" strokeWidth={5} opacity={0.5} fill="none" strokeLinecap="round" />
          </g>
          <Fill p={p} k="bb" d={shirtPath({ neck: 'scoop', bottom: -112 })} color={p.a} />
          <Heart x={0} y={-132} s={1.2} c={p.c} />
        </g>
      );
    },
    head: (p) => (
      <g>
        <path d="M -20,-112 C -24,-132 -32,-142 -40,-146 M 20,-112 C 24,-132 32,-142 40,-146" stroke={p.a} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        {[-42, 42].map((x) => <g key={x}><circle cx={x} cy={-149} r={8} fill={p.c} {...ol(p.c, 2)} /><circle cx={x - 2.6} cy={-152} r={2.2} fill="#fff" opacity={0.8} /></g>)}
        <path d="M -55,-78 C -54,-104 -32,-118 0,-118 C 32,-118 54,-104 55,-78" stroke={p.a} strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'butterfly', name: 'Butterfly Queen', cat: 'special', sleeve: 'none', variants: [['#8E7BFF', '#FF9ED2'], ['#3DB7C9', '#FFD66B']],
    back: (p) => (
      <g>
        <defs><linearGradient id={`${p.uid}w`} x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor={p.a} /><stop offset={1} stopColor={p.c} /></linearGradient></defs>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 4,-146 C 22,-232 112,-250 116,-196 C 120,-150 60,-124 4,-134 Z" fill={`url(#${p.uid}w)`} {...ol(p.c, 3)} />
            <path d="M 4,-132 C 62,-130 104,-96 88,-62 C 70,-34 26,-76 4,-122 Z" fill={`url(#${p.uid}w)`} {...ol(p.c, 3)} />
            <path d="M 18,-152 C 36,-196 84,-222 98,-196 C 100,-170 60,-146 18,-146 Z" fill="#fff" opacity={0.28} />
            {[[86, -196, 9], [64, -206, 5.5], [98, -174, 5], [74, -76, 7], [56, -94, 4.4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity={0.9} />)}
          </g>
        ))}
      </g>
    ),
    torso: (p) => (
      <g>
        <Skirt p={p} k="bq" top={-114} bottom={-10} w={56} hem="wave" folds={6} />
        <path d={skirtPath({ top: -114, bottom: -44, w: 46, hem: 'zigzag' })} fill={p.a} fillOpacity={0.75} {...ol(p.a, 1.6)} />
        <Sparkles pts={[[-30, -28, 2.2], [26, -24, 2], [2, -34, 1.6], [-16, -70, 1.6], [18, -74, 1.8]]} />
        <Fill p={p} k="bqb" kind="sparkle" fg="#fff" d={shirtPath({ neck: 'sweetheart', bottom: -110 })} />
        <path d="M -28.5,-116 Q 0,-109 28.5,-116 L 28,-109 Q 0,-102 -28,-109 Z" fill="#FFE08A" {...ol('#F2C14E', 1.4)} />
      </g>
    ),
    head: (p) => (
      <g>
        <path d="M -40,-108 Q 0,-128 40,-108 L 36,-128 22,-120 12,-140 0,-122 -12,-140 -22,-120 -36,-128 Z" fill="#FFD75E" {...ol('#F2C14E', 2)} />
        <circle cx={0} cy={-125} r={4} fill={p.a} /><circle cx={-12} cy={-141} r={3.4} fill={p.c} /><circle cx={12} cy={-141} r={3.4} fill={p.c} />
      </g>
    ),
  },
  {
    id: 'explorer', name: 'Jungle Explorer', cat: 'special', sleeve: 'short', sleeveStyle: 'cuff', leg: { len: 0.42 }, hides: ['hairTop'], variants: [['#D9B77E', '#58B86A'], ['#A9C48A', '#FF8A4D']],
    hip: (p) => <Fill p={p} k="eh" d={HIP} color={shade(p.c, -0.08)} />,
    torso: (p) => (
      <g>
        <Shirt p={p} k="e" bottom={-104} />
        <path d="M 0,-164 V -106" stroke={shade(p.c, -0.3)} strokeWidth={1.8} /><Buttons ys={[-152, -138, -124]} c="#8B5A3C" />
        <Pocket x={-16} y={-140} w={17} h={13} c={shade(p.c, 0.12)} /><Pocket x={16} y={-140} w={17} h={13} c={shade(p.c, 0.12)} />
        <path d="M -29,-112 Q 0,-108 29,-112 V -103 Q 0,-99 -29,-103 Z" fill="#8B5A3C" {...ol('#8B5A3C', 1.4)} /><rect x={-6} y={-113} width={12} height={12} rx={3} fill="#F2C14E" {...ol('#F2C14E', 1.6)} />
      </g>
    ),
    neck: (p) => <path d="M -19,-171 Q 0,-156 19,-171 L 14,-158 5,-156 9,-140 0,-149 -9,-140 -5,-156 -14,-158 Z" fill={p.a} {...ol(p.a, 1.6)} />,
    hand: () => (
      <g transform="translate(1 80)">
        <path d="M 0,-13 V -20" stroke="#8B5A3C" strokeWidth={5} strokeLinecap="round" />
        <circle r={13} fill="#BFE9FF" fillOpacity={0.85} stroke="#8B5A3C" strokeWidth={4} /><path d="M -6,-5 Q -2,-9 4,-8" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      </g>
    ),
    head: (p) => (
      <g>
        <path d="M -44,-92 C -46,-140 -24,-150 0,-150 C 24,-150 46,-140 44,-92 Z" fill={p.c} {...ol(p.c, 2.2)} />
        <path d="M 0,-150 C 24,-150 46,-140 44,-92 H 22 C 26,-124 14,-144 0,-150 Z" fill="#3a1f5c" opacity={0.12} />
        <path d="M -45,-112 Q 0,-122 45,-112 L 46,-96 Q 0,-106 -46,-96 Z" fill={p.a} {...ol(p.a, 1.6)} />
        <path d="M -74,-84 C -50,-108 50,-108 74,-84 C 60,-74 40,-84 0,-86 C -40,-84 -60,-74 -74,-84 Z" fill={shade(p.c, 0.08)} {...ol(p.c, 2.2)} />
        <path d="M -28,-134 Q -20,-142 -8,-143" stroke="#fff" strokeWidth={4} opacity={0.5} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
];

export const STORY_DRESSES: Garment[] = [
  {
    id: 'strawberry', name: 'Strawberry Dress', cat: 'dress', sleeve: 'cap', sleeveStyle: 'puff', variants: [['#F2505D', '#FFE9A8'], ['#FF9EC4', '#FFFFFF']],
    torso: (p) => (
      <g>
        <Ruffle x0={-50} x1={50} y={-54} c="#FFFDF8" n={10} h={6} />
        <Skirt p={p} k="sb" top={-114} bottom={-56} w={52} hem="round" folds={5} />
        {[[-34, -68], [-14, -64], [8, -66], [30, -68], [-24, -84], [-2, -84], [20, -84], [-12, -100], [12, -100]].map(([x, y]) => <path key={`${x}${y}`} d={`M ${x},${y - 3.6} q 3.2,3.6 0,7 q -3.2,-3.4 0,-7 Z`} fill={p.a} />)}
        <Fill p={p} k="sbt" d={shirtPath({ neck: 'scoop', bottom: -110 })} />
        <path d="M -29,-118 L -20,-108 -14,-119 -7,-106 0,-118 7,-106 14,-119 20,-108 29,-118 28,-122 Q 0,-117 -28,-122 Z" fill="#5FC06B" {...ol('#4FA66A', 1.6)} />
        {[[-11, -134], [10, -138], [0, -126]].map(([x, y]) => <path key={x} d={`M ${x},${y - 3} q 2.8,3 0,6 q -2.8,-3 0,-6 Z`} fill={p.a} />)}
      </g>
    ),
    head: () => (
      <g transform="translate(0 -114)">
        <path d="M 0,-8 Q 2,-22 12,-26" stroke="#4FA66A" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M 0,-12 C 12,-20 28,-14 42,2 C 30,2 26,4 22,10 C 14,4 8,4 0,12 C -8,4 -14,4 -22,10 C -26,4 -30,2 -42,2 C -28,-14 -12,-20 0,-12 Z" fill="#5FC06B" {...ol('#4FA66A', 2)} />
        <path d="M -26,-4 Q -14,-10 -4,-6" stroke="#fff" strokeWidth={3} opacity={0.5} fill="none" strokeLinecap="round" />
      </g>
    ),
  },
];

export const HEAD_SCARF: Garment = {
  id: 'head-scarf', name: 'Head Scarf', cat: 'acc', slot: 'head', hides: ['hairTop', 'hairBack', 'hairFront'], variants: [['#8E7BFF', '#FFD75E'], ['#FF9EC4', '#fff'], ['#3DB7C9', '#fff']],
  headBack: (p) => <path d="M 0,-120 C 46,-120 64,-92 62,-52 C 62,-20 56,6 46,22 Q 0,34 -46,22 C -56,6 -62,-20 -62,-52 C -64,-92 -46,-120 0,-120 Z" fill={shade(p.c, -0.14)} {...ol(p.c, 2.2)} />,
  head: (p) => (
    <g>
      <path fillRule="evenodd" d="M 0,-120 C 46,-120 64,-92 62,-52 C 61,-22 52,0 34,10 Q 0,22 -34,10 C -52,0 -61,-22 -62,-52 C -64,-92 -46,-120 0,-120 Z M 0,-93 C -32,-93 -46,-76 -46,-54 C -46,-28 -28,-9 0,-9 C 28,-9 46,-28 46,-54 C 46,-76 32,-93 0,-93 Z" fill={p.c} {...ol(p.c, 2.2)} />
      <path d="M -50,-84 C -36,-106 -14,-108 6,-106 M -54,-40 C -50,-14 -36,0 -14,6 M 52,-70 C 58,-40 46,-10 22,4" stroke={shade(p.c, -0.2)} strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d="M -30,6 C -14,20 30,20 44,2 C 50,22 40,44 22,50 C 2,46 -20,32 -30,6 Z" fill={shade(p.c, 0.1)} {...ol(p.c, 2)} />
      <path d="M -16,14 C 0,30 18,34 32,32 M -4,12 C 12,20 28,20 40,14" stroke={shade(p.c, -0.18)} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Flower x={36} y={4} s={1.5} c={p.a} />
    </g>
  ),
};
