import type { ReactNode } from 'react';
import { shade } from '../color';
import { pat, shirtPath } from '../anatomy';
import type { Garment, Paint } from '../types';
import { Buttons, Fill, Flower, Hood, ol, Sparkles, Star } from './kit';

/** Special outfits / costumes: replace top, bottom and dress, keep shoes and accessories. */

const HIP = 'M -28.5,-118 Q 0,-115 28.5,-118 L 30,-100 C 30,-94 27,-89 22,-88 L 4,-88 Q 0,-92 -4,-88 L -22,-88 C -27,-89 -30,-94 -30,-100 Z';

function Onesie({ p, k, belly, kind }: { p: Paint; k: string; belly?: string; kind?: 'stars' | 'dots' | 'stripes' }) {
  return (
    <g>
      <Fill p={p} k={`${k}h`} d={HIP} kind={kind} />
      <Fill p={p} k={k} d={shirtPath({ bottom: -94, neck: 'crew' })} kind={kind} />
      {belly && <ellipse cx={0} cy={-122} rx={17} ry={22} fill={belly} {...ol(belly, 1.4)} />}
      <path d="M 0,-168 L 0,-96" stroke={shade(p.c, -0.18)} strokeWidth={1.4} />
    </g>
  );
}

const tail = (c: string, d: string): ReactNode => <path d={d} fill={c} {...ol(c, 2)} />;

export const SPECIALS: Garment[] = [
  {
    id: 'fairy',
    name: 'Flower Fairy',
    cat: 'special',
    sleeve: 'none',
    tag: 'fairy',
    variants: [
      ['#F7A8C8', '#BDEBFF'],
      ['#9EE6C5', '#FFF0A0'],
      ['#CDB4F6', '#FFD6EC'],
      ['#8CCBFF', '#FFFFFF'],
    ],
    back: (p) => (
      <g opacity={0.9}>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 6,-150 C 40,-210 96,-196 84,-150 C 76,-124 40,-130 6,-140 Z" fill={p.a} fillOpacity={0.75} {...ol(p.a, 1.8)} />
            <path d="M 6,-136 C 40,-130 76,-110 64,-90 C 52,-74 24,-100 6,-126 Z" fill={p.a} fillOpacity={0.7} {...ol(p.a, 1.6)} />
            <path d="M 14,-148 C 40,-170 64,-176 74,-160" stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.8} />
            <circle cx={60} cy={-166} r={3} fill="#FFFFFF" />
          </g>
        ))}
      </g>
    ),
    torso: (p) => (
      <g>
        {[-48, -24, 0, 24, 48].map((x, i) => (
          <path key={x} d={`M ${x * 0.4},-112 C ${x * 0.7 - 14},-90 ${x - 14},-66 ${x},-50 C ${x + 14},-66 ${x * 0.7 + 14},-90 ${x * 0.4},-112 Z`} fill={i % 2 ? shade(p.c, 0.18) : p.c} {...ol(p.c, 1.6)} />
        ))}
        <Fill p={p} k="fyb" d="M -22,-166 L -14,-166 Q 0,-148 14,-166 L 22,-166 L 26,-150 L 28.5,-122 L 28,-108 Q 0,-104 -28,-108 L -28.5,-122 L -26,-150 Z" kind="leaf" fg={shade(p.c, -0.12)} />
        <Flower x={0} y={-110} s={1.2} c="#FFFFFF" />
      </g>
    ),
    hand: () => (
      <g>
        <path d="M 0,70 L 0,40" stroke="#F2C14E" strokeWidth={3} strokeLinecap="round" />
        <Star x={0} y={36} s={1.4} c="#FFE14D" />
        <Sparkles pts={[[10, 28, 1.2], [-9, 32, 1]]} c="#FFF6B0" />
      </g>
    ),
  },
  {
    id: 'bunny-suit',
    name: 'Bunny Onesie',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#FFFFFF', '#FFB6D0'],
      ['#F7A8C8', '#FFFFFF'],
      ['#CDB4F6', '#FFFFFF'],
      ['#B9BCC8', '#FFB6D0'],
    ],
    back: (p) => <circle cx={30} cy={-96} r={10} fill={p.a === '#FFFFFF' ? '#FFFFFF' : shade(p.c, 0.5)} {...ol(p.c, 1.6)} />,
    hip: (p) => <Fill p={p} k="bnh" d={HIP} />,
    torso: (p) => <Onesie p={p} k="bn" belly={p.a} />,
    headBack: (p) => (
      <g>
        <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />
        <ellipse cx={-24} cy={-150} rx={12} ry={34} fill={p.c} {...ol(p.c, 2)} transform="rotate(-14 -24 -150)" />
        <ellipse cx={24} cy={-150} rx={12} ry={34} fill={p.c} {...ol(p.c, 2)} transform="rotate(14 24 -150)" />
        <ellipse cx={-24} cy={-148} rx={6} ry={24} fill={p.a} transform="rotate(-14 -24 -148)" />
        <ellipse cx={24} cy={-148} rx={6} ry={24} fill={p.a} transform="rotate(14 24 -148)" />
      </g>
    ),
    head: (p) => <Hood c={p.c} uid={p.uid} />,
  },
  {
    id: 'kitty-suit',
    name: 'Kitty Costume',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#3B3440', '#F7A8C8'],
      ['#FFA94D', '#FFF1DA'],
      ['#B9BCC8', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    back: (p) => tail(p.c, 'M 26,-98 C 60,-96 70,-130 58,-150 C 54,-156 48,-152 52,-146 C 60,-130 50,-110 24,-108 Z'),
    hip: (p) => <Fill p={p} k="kth" d={HIP} />,
    torso: (p) => <Onesie p={p} k="kt" belly={p.a} />,
    headBack: (p) => <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />,
    head: (p) => (
      <Hood
        c={p.c}
        uid={p.uid}
        ears={
          <g>
            {[-1, 1].map((s) => (
              <g key={s}>
                <path d={`M ${s * 22},-122 L ${s * 46},-156 L ${s * 58},-104 Z`} fill={p.c} {...ol(p.c, 2)} />
                <path d={`M ${s * 28},-120 L ${s * 45},-144 L ${s * 52},-110 Z`} fill={p.a} />
              </g>
            ))}
          </g>
        }
      />
    ),
  },
  {
    id: 'bear-suit',
    name: 'Teddy Bear',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#A9744F', '#FFE3C2'],
      ['#FFFDF8', '#F7A8C8'],
      ['#F7A8C8', '#FFFFFF'],
      ['#8CCBFF', '#FFFFFF'],
    ],
    hip: (p) => <Fill p={p} k="brh" d={HIP} />,
    torso: (p) => <Onesie p={p} k="br" belly={p.a} />,
    headBack: (p) => <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />,
    head: (p) => (
      <Hood
        c={p.c}
        uid={p.uid}
        ears={
          <g>
            {[-1, 1].map((s) => (
              <g key={s}>
                <circle cx={s * 46} cy={-120} r={18} fill={p.c} {...ol(p.c, 2)} />
                <circle cx={s * 46} cy={-120} r={9} fill={p.a} />
              </g>
            ))}
          </g>
        }
      />
    ),
  },
  {
    id: 'dino-suit',
    name: 'Dino Costume',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#58B86A', '#FFE27A'],
      ['#9562E0', '#9EE6C5'],
      ['#33B6B0', '#FF8A73'],
      ['#FF8A73', '#FFE27A'],
    ],
    back: (p) => (
      <g>
        {tail(p.c, 'M 20,-110 C 60,-104 84,-60 96,-20 C 70,-40 46,-70 18,-92 Z')}
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${44 + i * 16},${-96 + i * 22} l 10,-12 l 2,14 Z`} fill={p.a} {...ol(p.a, 1.2)} />
        ))}
      </g>
    ),
    hip: (p) => <Fill p={p} k="dnh" d={HIP} />,
    torso: (p) => (
      <g>
        <Onesie p={p} k="dn" />
        <path d="M -16,-150 Q 0,-156 16,-150 L 18,-98 Q 0,-92 -18,-98 Z" fill={p.a} {...ol(p.a, 1.4)} />
        {[-140, -128, -116, -104].map((y) => (
          <path key={y} d={`M -16,${y} Q 0,${y + 4} 16,${y}`} stroke={shade(p.a, -0.2)} strokeWidth={1.4} fill="none" />
        ))}
      </g>
    ),
    headBack: (p) => <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />,
    head: (p) => (
      <Hood
        c={p.c}
        uid={p.uid}
        ears={
          <g>
            {[-48, -30, -10, 10, 30, 48].map((x) => {
              const y = -122 + (x / 48) ** 2 * 26;
              return <path key={x} d={`M ${x - 8},${y + 6} L ${x},${y - 14} L ${x + 8},${y + 6} Z`} fill={p.a} {...ol(p.a, 1.6)} />;
            })}
          </g>
        }
      />
    ),
  },
  {
    id: 'unicorn-suit',
    name: 'Unicorn Dream',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#FFFFFF', '#F58BBE'],
      ['#FFD6EC', '#B99BFF'],
      ['#E3D6FF', '#8CCBFF'],
    ],
    back: () => (
      <g>
        {['#FF8A8A', '#FFC26B', '#FFE97A', '#8FE39B', '#7EC8FF', '#B99BFF'].map((c, i) => (
          <path key={c} d={`M 24,-104 C ${50 + i * 4},${-110 + i * 6} ${66 + i * 3},${-80 + i * 8} ${54 + i * 2},${-40 + i * 4}`} stroke={c} strokeWidth={6} fill="none" strokeLinecap="round" />
        ))}
      </g>
    ),
    hip: (p) => <Fill p={p} k="unh" d={HIP} />,
    torso: (p) => (
      <g>
        <Onesie p={p} k="un" />
        <Sparkles pts={[[-14, -140, 2], [12, -124, 2.2], [-10, -110, 1.6], [16, -152, 1.4]]} c={p.a} />
      </g>
    ),
    headBack: (p) => <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />,
    head: (p) => (
      <g>
        <Hood
          c={p.c}
          uid={p.uid}
          ears={
            <g>
              {[-1, 1].map((s) => (
                <path key={s} d={`M ${s * 30},-118 L ${s * 46},-146 L ${s * 54},-108 Z`} fill={p.c} {...ol(p.c, 2)} />
              ))}
            </g>
          }
        />
        <path d="M -8,-124 L 0,-170 L 8,-124 Z" fill="#FFE27A" {...ol('#FFE27A', 1.8)} />
        <path d="M -6,-134 L 6,-140 M -4,-146 L 4,-150 M -2,-156 L 3,-159" stroke="#E0A21A" strokeWidth={1.4} />
        {['#FF8A8A', '#FFC26B', '#8FE39B', '#7EC8FF', '#B99BFF'].map((c, i) => (
          <circle key={c} cx={18 + i * 9} cy={-120 + i * 12} r={8} fill={c} stroke="#0000001f" />
        ))}
        <Flower x={-26} y={-118} s={1.2} c={p.a} />
      </g>
    ),
  },
  {
    id: 'pyjamas',
    name: 'Starry Pyjamas',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1, style: 'stars' },
    variants: [
      ['#8CCBFF', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#33427A', '#FFD54F'],
      ['#CDB4F6', '#FFE97A'],
    ],
    hip: (p) => <Fill p={p} k="pjh" d={HIP} kind="stars" />,
    torso: (p) => (
      <g>
        <Fill p={p} k="pj" d={shirtPath({ bottom: -92, neck: 'v' })} kind="stars" />
        <path d="M -1,-163 L -12,-174 L -20,-162 L -8,-158 Z M 1,-163 L 12,-174 L 20,-162 L 8,-158 Z" fill={p.a} {...ol(p.a, 1.4)} />
        <Buttons ys={[-144, -128, -112]} c={p.a} r={2.2} />
        <path d="M -30,-96 Q 0,-90 30,-96" stroke={p.a} strokeWidth={3} fill="none" />
      </g>
    ),
  },
  {
    id: 'football-kit',
    name: 'Football Kit',
    cat: 'special',
    sleeve: 'short',
    sleeveStyle: 'stripe',
    leg: { len: 0.3 },
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#4F7FE0', '#FFFFFF'],
      ['#FFD54F', '#33427A'],
      ['#58B86A', '#FFFFFF'],
      ['#F58BBE', '#FFFFFF'],
    ],
    hip: (p) => <Fill p={p} k="fkh" d={HIP} color={p.a} />,
    torso: (p) => (
      <g>
        <Fill p={p} k="fk" d={shirtPath({ bottom: -96, neck: 'v' })} kind="vstripes" fg={shade(p.c, 0.18)} />
        <path d="M -11,-171 L 0,-152 L 11,-171" stroke={p.a} strokeWidth={3} fill="none" />
        <text x={0} y={-112} textAnchor="middle" fontSize={24} fontWeight={800} fill={p.a} stroke={shade(p.c, -0.3)} strokeWidth={0.8} fontFamily="Fredoka Variable, Fredoka, sans-serif">
          10
        </text>
      </g>
    ),
  },
  {
    id: 'superhero',
    name: 'Super Hero',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    variants: [
      ['#4F7FE0', '#E5484D'],
      ['#9562E0', '#FFD54F'],
      ['#E5484D', '#FFD54F'],
      ['#F58BBE', '#8CCBFF'],
    ],
    back: (p) => <path d="M -28,-170 C -52,-130 -66,-60 -64,-12 Q 0,4 64,-12 C 66,-60 52,-130 28,-170 Z" fill={p.a} {...ol(p.a, 2)} />,
    hip: (p) => <Fill p={p} k="shh" d={HIP} />,
    torso: (p) => (
      <g>
        <Fill p={p} k="sh" d={shirtPath({ bottom: -94, neck: 'crew' })} />
        <path d="M -29,-120 Q 0,-114 29,-120 L 29.5,-110 Q 0,-104 -29.5,-110 Z" fill="#FFD54F" {...ol('#FFD54F', 1.4)} />
        <path d="M -16,-156 L 16,-156 L 18,-148 L 0,-130 L -18,-148 Z" fill="#FFD54F" {...ol('#FFD54F', 1.6)} />
        <Star x={0} y={-146} s={1} c={p.a} />
        <path d="M -30,-168 Q 0,-160 30,-168" stroke={p.a} strokeWidth={4} fill="none" />
      </g>
    ),
  },
  {
    id: 'wizard',
    name: 'Little Wizard',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'bell',
    hides: ['hairTop'],
    variants: [
      ['#33427A', '#FFD54F'],
      ['#9562E0', '#FFE97A'],
      ['#2F6B4F', '#FFD54F'],
      ['#E9578A', '#FFFFFF'],
    ],
    torso: (p) => {
      const f = pat(p, 'stars', 'wzr', p.c, p.a);
      return (
        <g>
          {f.def}
          <path d={shirtPath({ bottom: -16, flare: 26, neck: 'v' })} fill={f.fill} {...ol(p.c, 2)} />
          <path d="M -11,-171 L 0,-150 L 11,-171" stroke={p.a} strokeWidth={3} fill="none" />
          <path d="M -54,-18 Q 0,-8 54,-18" stroke={p.a} strokeWidth={4} fill="none" />
          <path d="M -29,-116 Q 0,-110 29,-116" stroke={p.a} strokeWidth={4} fill="none" />
        </g>
      );
    },
    head: (p) => (
      <g>
        <path d="M -40,-108 C -20,-140 -6,-170 14,-196 C 18,-176 26,-140 40,-108 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M -72,-104 C -72,-90 72,-90 72,-104 C 52,-114 -52,-114 -72,-104 Z" fill={p.c} {...ol(p.c, 2)} />
        <Star x={4} y={-140} s={1.2} c={p.a} />
        <Star x={-14} y={-118} s={0.7} c={p.a} />
        <Star x={20} y={-120} s={0.6} c={p.a} />
      </g>
    ),
    hand: () => (
      <g>
        <path d="M 0,74 L 4,30" stroke="#8B5A2B" strokeWidth={3.4} strokeLinecap="round" />
        <Sparkles pts={[[5, 24, 2], [12, 16, 1.2], [-2, 18, 1]]} c="#FFE97A" />
      </g>
    ),
  },
  {
    id: 'space-suit',
    name: 'Space Explorer',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    variants: [
      ['#F4F4FA', '#FF8A73'],
      ['#FFF0A0', '#4F7FE0'],
      ['#FFD6EC', '#9562E0'],
    ],
    back: (p) => <rect x={-36} y={-168} width={72} height={64} rx={14} fill={shade(p.c, -0.1)} {...ol(p.c, 2)} />,
    hip: (p) => <Fill p={p} k="ssh" d={HIP} />,
    torso: (p) => (
      <g>
        <Fill p={p} k="ss" d={shirtPath({ bottom: -94, neck: 'high' })} />
        <rect x={-14} y={-150} width={28} height={20} rx={4} fill="#3B3440" stroke="#00000044" />
        <circle cx={-7} cy={-140} r={3} fill="#FF5C5C" />
        <circle cx={1} cy={-140} r={3} fill="#7ED97E" />
        <circle cx={9} cy={-140} r={3} fill="#FFD54F" />
        <path d="M -30,-110 Q 0,-104 30,-110" stroke={p.a} strokeWidth={4} fill="none" />
        <circle cx={18} cy={-160} r={5} fill={p.a} />
        <Star x={18} y={-160} s={0.45} c="#FFFFFF" />
      </g>
    ),
    head: (p) => (
      <g>
        <path d="M -54,-84 C -52,-118 -24,-126 0,-126 C 24,-126 52,-118 54,-84" stroke={p.a} strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M 30,-118 L 40,-146" stroke="#B9BCC8" strokeWidth={3} />
        <circle cx={40} cy={-148} r={5} fill={p.a} />
      </g>
    ),
  },
  {
    id: 'snowsuit',
    name: 'Snow Suit',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1 },
    hides: ['hairTop', 'hairBack'],
    variants: [
      ['#F58BBE', '#FFFFFF'],
      ['#4F7FE0', '#FFFFFF'],
      ['#9562E0', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
    ],
    hip: (p) => <Fill p={p} k="snh" d={HIP} />,
    torso: (p) => (
      <g>
        <Onesie p={p} k="sn" />
        {[-150, -134, -118, -102].map((y) => (
          <path key={y} d={`M -31,${y} Q 0,${y + 5} 31,${y}`} stroke={shade(p.c, -0.15)} strokeWidth={1.6} fill="none" />
        ))}
        <path d="M 0,-170 L 0,-96" stroke={shade(p.c, -0.3)} strokeWidth={2} />
      </g>
    ),
    headBack: (p) => <path d="M 0,-128 C 46,-128 70,-96 68,-56 C 66,-22 50,2 30,8 L -30,8 C -50,2 -66,-22 -68,-56 C -70,-96 -46,-128 0,-128 Z" fill={shade(p.c, -0.08)} />,
    head: (p) => (
      <g>
        <Hood c={p.c} uid={p.uid} />
        <path d="M 0,-116 C -38,-116 -56,-92 -56,-58 C -56,-26 -36,-4 0,-4 C 36,-4 56,-26 56,-58 C 56,-92 38,-116 0,-116 Z" fill="none" stroke="#FFFFFF" strokeWidth={9} />
        <path d="M 0,-116 C -38,-116 -56,-92 -56,-58 C -56,-26 -36,-4 0,-4 C 36,-4 56,-26 56,-58 C 56,-92 38,-116 0,-116 Z" fill="none" stroke="#E4E0EC" strokeWidth={2} strokeDasharray="3 5" />
      </g>
    ),
  },
  {
    id: 'elf',
    name: 'Festive Elf',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1, style: 'stripe' },
    hides: ['hairTop'],
    variants: [
      ['#3FA35B', '#E5484D'],
      ['#E5484D', '#FFFFFF'],
      ['#F58BBE', '#FFFFFF'],
    ],
    hip: (p) => <Fill p={p} k="elh" d={HIP} color={p.a} />,
    torso: (p) => (
      <g>
        <Fill p={p} k="el" d={shirtPath({ bottom: -90, flare: 8 })} />
        <path d="M -38,-90 L -30,-78 L -22,-90 L -14,-78 L -6,-90 L 2,-78 L 10,-90 L 18,-78 L 26,-90 L 34,-78 L 38,-90 Q 0,-96 -38,-90 Z" fill={p.c} {...ol(p.c, 1.6)} />
        <path d="M -29,-120 Q 0,-114 29,-120 L 29.5,-110 Q 0,-104 -29.5,-110 Z" fill="#3B3440" />
        <rect x={-6} y={-121} width={12} height={12} rx={2} fill="none" stroke="#F2C14E" strokeWidth={2.4} />
        <path d="M -12,-171 L -6,-160 L 0,-171 L 6,-160 L 12,-171" stroke={p.a} strokeWidth={3} fill="none" />
      </g>
    ),
    head: (p) => (
      <g>
        <path d="M -54,-100 C -30,-150 20,-170 70,-140 C 50,-150 30,-128 54,-100 Z" fill={p.c} {...ol(p.c, 2)} />
        <circle cx={72} cy={-138} r={8} fill="#FFFFFF" stroke="#E4E0EC" />
        <path d="M -58,-104 Q 0,-118 58,-104 L 58,-94 Q 0,-108 -58,-94 Z" fill={p.a} {...ol(p.a, 1.6)} />
      </g>
    ),
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin Pal',
    cat: 'special',
    sleeve: 'long',
    sleeveStyle: 'cuff',
    leg: { len: 1, style: 'stripe' },
    variants: [
      ['#FF9F43', '#3B3440'],
      ['#F7A8C8', '#9562E0'],
      ['#9EE6C5', '#FF9F43'],
    ],
    hip: (p) => <Fill p={p} k="pkh" d={HIP} color={p.a} />,
    torso: (p) => (
      <g>
        <path d="M 0,-170 C 40,-172 52,-140 50,-112 C 48,-86 30,-76 0,-76 C -30,-76 -48,-86 -50,-112 C -52,-140 -40,-172 0,-170 Z" fill={p.c} {...ol(p.c, 2)} />
        <path d="M 0,-168 C -18,-150 -18,-100 0,-78 M 0,-168 C 18,-150 18,-100 0,-78 M -24,-162 C -40,-140 -38,-100 -24,-82 M 24,-162 C 40,-140 38,-100 24,-82" stroke={shade(p.c, -0.18)} strokeWidth={2} fill="none" />
        <path d="M -14,-128 L -8,-138 L -2,-128 Z M 2,-128 L 8,-138 L 14,-128 Z M -16,-114 Q 0,-100 16,-114 Q 0,-106 -16,-114 Z" fill={p.a} />
      </g>
    ),
    head: () => (
      <g>
        <path d="M -4,-110 Q -6,-126 4,-132" stroke="#58B86A" strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M 2,-124 C 16,-134 26,-124 20,-116 C 14,-120 8,-120 2,-124 Z" fill="#7BC67E" stroke="#3E8A4F" strokeWidth={1.4} />
      </g>
    ),
  },
  {
    id: 'chef',
    name: 'Little Chef',
    cat: 'special',
    sleeve: 'elbow',
    sleeveStyle: 'cuff',
    leg: { len: 1, style: 'check' },
    hides: ['hairTop'],
    variants: [
      ['#FFFFFF', '#E5484D'],
      ['#FFFFFF', '#4F7FE0'],
      ['#FFF1DA', '#58B86A'],
    ],
    hip: (p) => <Fill p={p} k="chh" d={HIP} kind="check" color="#3B3440" fg="#FFFFFF" />,
    torso: (p) => (
      <g>
        <Fill p={p} k="ch" d={shirtPath({ bottom: -94, neck: 'high' })} />
        <Buttons ys={[-158, -146, -134]} x={-8} c={p.a} r={2.2} />
        <Buttons ys={[-158, -146, -134]} x={8} c={p.a} r={2.2} />
        <path d="M -24,-128 L 24,-128 L 28,-60 Q 0,-54 -28,-60 Z" fill={p.a} {...ol(p.a, 1.6)} />
        <path d="M -12,-104 L 12,-104 L 12,-92 L -12,-92 Z" fill={shade(p.a, 0.2)} {...ol(p.a, 1.2)} />
        <path d="M -24,-128 L -18,-170 M 24,-128 L 18,-170" stroke={p.a} strokeWidth={3} />
      </g>
    ),
    neck: (p) => <path d="M -14,-172 L 0,-160 L 14,-172 L 8,-156 L 0,-162 L -8,-156 Z" fill={p.a} {...ol(p.a, 1.4)} />,
    head: () => (
      <g>
        <path d="M -40,-112 L -38,-130 L 38,-130 L 40,-112 Q 0,-106 -40,-112 Z" fill="#FFFFFF" stroke="#D8D6E4" strokeWidth={2} />
        <circle cx={-26} cy={-146} r={20} fill="#FFFFFF" stroke="#D8D6E4" strokeWidth={2} />
        <circle cx={26} cy={-146} r={20} fill="#FFFFFF" stroke="#D8D6E4" strokeWidth={2} />
        <circle cx={0} cy={-158} r={24} fill="#FFFFFF" stroke="#D8D6E4" strokeWidth={2} />
        <path d="M -38,-130 L 38,-130" stroke="#FFFFFF" strokeWidth={6} />
      </g>
    ),
  },
];

