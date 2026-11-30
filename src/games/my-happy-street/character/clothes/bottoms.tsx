import { shade } from '../color';
import { pat } from '../anatomy';
import { v } from '../palette';
import type { Garment, Paint } from '../types';
import { Buttons, Fill, Flower, ol, Pocket, Ruffle, Skirt, Tulle, Waistband } from './kit';

/** Hip part of trousers/shorts; the legs themselves are drawn per leg from `leg`. */
const HIP = 'M -28.5,-118 Q 0,-115 28.5,-118 L 30,-100 C 30,-94 27,-89 22,-88 L 4,-88 Q 0,-92 -4,-88 L -22,-88 C -27,-89 -30,-94 -30,-100 Z';

const TrouserHip = ({ p, kind, k }: { p: Paint; kind?: 'denim' | 'check' | 'stripes' | 'stars' | 'dots'; k: string }) => (
  <g>
    <Fill p={p} k={k} d={HIP} kind={kind} fg={p.a} />
    <Waistband c={shade(p.c, -0.08)} />
  </g>
);

const flyStitch = (c: string) => <path d="M 2,-110 L 2,-96 Q 2,-92 -2,-92" stroke={c} strokeWidth={1.2} fill="none" strokeDasharray="2 2" />;

export const BOTTOMS: Garment[] = [
  {
    id: 'jeans',
    name: 'Blue Jeans',
    cat: 'bottom',
    leg: { len: 1, style: 'denim' },
    variants: [
      ['#5C86C4', '#F2E4C4'],
      ['#33427A', '#F2E4C4'],
      ['#9DBBE6', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#3B3440', '#F2C14E'],
    ],
    hip: (p) => (
      <g>
        <TrouserHip p={p} kind="denim" k="jn" />
        {flyStitch(p.a)}
        <path d="M -24,-110 Q -16,-106 -12,-112 M 24,-110 Q 16,-106 12,-112" stroke={p.a} strokeWidth={1.2} fill="none" strokeDasharray="2 2" />
        <circle cx={0} cy={-113.5} r={2} fill="#E0B44A" />
      </g>
    ),
  },
  {
    id: 'flares',
    name: 'Flare Jeans',
    cat: 'bottom',
    leg: { len: 1, flare: true, style: 'denim' },
    variants: [
      ['#7DA2D8', '#F2E4C4'],
      ['#5C86C4', '#FFD54F'],
      ['#CDB4F6', '#FFFFFF'],
      ['#FFFDF8', '#F7A8C8'],
    ],
    hip: (p) => (
      <g>
        <TrouserHip p={p} kind="denim" k="fl" />
        {flyStitch(p.a)}
        <Flower x={-18} y={-104} s={0.7} c="#FF8FC2" />
      </g>
    ),
  },
  {
    id: 'leggings',
    name: 'Leggings',
    cat: 'bottom',
    leg: { len: 1, style: 'plain' },
    variants: v('black', 'pink', 'purple', 'navy', 'teal', 'grey'),
    hip: (p) => <Fill p={p} k="lg" d={HIP} />,
  },
  {
    id: 'star-leggings',
    name: 'Star Leggings',
    cat: 'bottom',
    leg: { len: 1, style: 'stars' },
    variants: [
      ['#33427A', '#FFD54F'],
      ['#F7A8C8', '#FFFFFF'],
      ['#9562E0', '#FFE97A'],
      ['#3B3440', '#F58BBE'],
    ],
    hip: (p) => <Fill p={p} k="sl" d={HIP} kind="stars" />,
  },
  {
    id: 'shorts',
    name: 'Play Shorts',
    cat: 'bottom',
    leg: { len: 0.3 },
    variants: v('coral', 'mint', 'sky', 'yellow', 'navy', 'green'),
    hip: (p) => (
      <g>
        <TrouserHip p={p} k="sh" />
        <path d="M -28,-117 Q 0,-114 28,-117" stroke={p.a} strokeWidth={2} strokeDasharray="3 3" fill="none" />
      </g>
    ),
  },
  {
    id: 'denim-shorts',
    name: 'Denim Shorts',
    cat: 'bottom',
    leg: { len: 0.24, style: 'denim' },
    variants: [
      ['#7DA2D8', '#F2E4C4'],
      ['#33427A', '#F2E4C4'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    hip: (p) => (
      <g>
        <TrouserHip p={p} kind="denim" k="ds" />
        {flyStitch(p.a)}
      </g>
    ),
  },
  {
    id: 'tutu',
    name: 'Tutu Skirt',
    cat: 'bottom',
    variants: v('pink', 'lilac', 'mint', 'white', 'yellow', 'sky'),
    hip: (p) => (
      <g>
        <Tulle p={p} top={-116} bottom={-70} w={50} c={p.c} layers={3} />
        <Waistband c={shade(p.c, -0.15)} h={6} />
      </g>
    ),
  },
  {
    id: 'pleated',
    name: 'Pleated Skirt',
    cat: 'bottom',
    variants: [
      ['#33427A', '#E5484D'],
      ['#E5484D', '#33427A'],
      ['#CDB4F6', '#FFFFFF'],
      ['#58B86A', '#FFE27A'],
      ['#B9BCC8', '#F7A8C8'],
    ],
    hip: (p) => (
      <g>
        <Skirt p={p} k="pl" bottom={-66} w={42} hem="straight" kind="check" folds={7} />
        <Waistband c={shade(p.c, -0.1)} />
      </g>
    ),
  },
  {
    id: 'flower-skirt',
    name: 'Flower Skirt',
    cat: 'bottom',
    variants: [
      ['#FFF0A0', '#F58BBE'],
      ['#F7A8C8', '#FFFFFF'],
      ['#8CCBFF', '#FFFFFF'],
      ['#9EE6C5', '#FF8FB1'],
    ],
    hip: (p) => (
      <g>
        <Skirt p={p} k="fs" bottom={-58} w={44} hem="scallop" kind="flowers" />
        <Waistband c={shade(p.c, -0.18)} />
      </g>
    ),
  },
  {
    id: 'denim-skirt',
    name: 'Denim Skirt',
    cat: 'bottom',
    variants: [
      ['#5C86C4', '#F2E4C4'],
      ['#9DBBE6', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
    ],
    hip: (p) => (
      <g>
        <Skirt p={p} k="dsk" bottom={-74} w={36} hem="straight" kind="denim" folds={0} />
        <Waistband c={shade(p.c, -0.08)} />
        <Buttons ys={[-104, -92, -80]} c="#E0B44A" r={2} />
        <Pocket x={-16} y={-108} c={shade(p.c, -0.05)} w={10} h={9} />
        <Pocket x={16} y={-108} c={shade(p.c, -0.05)} w={10} h={9} />
      </g>
    ),
  },
  {
    id: 'dungarees',
    name: 'Dungarees',
    cat: 'bottom',
    leg: { len: 0.34, style: 'denim' },
    variants: [
      ['#5C86C4', '#FFD54F'],
      ['#F7A8C8', '#FFFFFF'],
      ['#FFD54F', '#FFFFFF'],
      ['#9EE6C5', '#FFFFFF'],
    ],
    hip: (p) => <TrouserHip p={p} kind="denim" k="dg" />,
    over: (p) => {
      const f = pat(p, 'denim', 'dgo', p.c, p.a);
      return (
        <g>
          {f.def}
          <path d="M -20,-146 L 20,-146 L 22,-114 L -22,-114 Z" fill={f.fill} {...ol(p.c, 1.8)} />
          <path d="M -20,-146 L -24,-168 L -17,-170 L -13,-146 Z M 20,-146 L 24,-168 L 17,-170 L 13,-146 Z" fill={shade(p.c, -0.05)} {...ol(p.c, 1.6)} />
          <circle cx={-16} cy={-146} r={2.6} fill={p.a} stroke="#0000003a" />
          <circle cx={16} cy={-146} r={2.6} fill={p.a} stroke="#0000003a" />
          <Pocket x={0} y={-140} w={16} h={12} c={shade(p.c, -0.06)} />
          <path d="M -5,-134 C -9,-137 -8,-141 -5,-141 C -4,-141 -3,-140 -3,-139 C -3,-140 -2,-141 -1,-141 C 2,-141 3,-137 -3,-133 Z" fill="#FF7FB0" transform="translate(3 0)" />
        </g>
      );
    },
  },
  {
    id: 'joggers',
    name: 'Joggers',
    cat: 'bottom',
    leg: { len: 1, style: 'side' },
    variants: [
      ['#B9BCC8', '#FFFFFF'],
      ['#33427A', '#FFFFFF'],
      ['#F7A8C8', '#FFFFFF'],
      ['#58B86A', '#FFFFFF'],
      ['#3B3440', '#FFD54F'],
    ],
    hip: (p) => (
      <g>
        <Fill p={p} k="jg" d={HIP} />
        <Waistband c={shade(p.c, -0.1)} h={8} />
        <path d="M -4,-111 L -6,-102 M 4,-111 L 6,-102" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'maxi-skirt',
    name: 'Tiered Maxi',
    cat: 'bottom',
    variants: v('coral', 'lilac', 'mint', 'yellow', 'sky', 'cream'),
    hip: (p) => (
      <g>
        <Skirt p={p} k="mx3" bottom={-14} w={46} hem="wave" folds={5} />
        <Skirt p={p} k="mx2" bottom={-46} w={40} hem="wave" color={shade(p.c, 0.12)} folds={4} />
        <Skirt p={p} k="mx1" bottom={-80} w={34} hem="wave" color={shade(p.c, 0.22)} folds={3} />
        <Waistband c={shade(p.c, -0.12)} />
      </g>
    ),
  },
  {
    id: 'check-trousers',
    name: 'Check Trousers',
    cat: 'bottom',
    leg: { len: 0.78, style: 'check' },
    variants: [
      ['#E5484D', '#FFFFFF'],
      ['#B9BCC8', '#33427A'],
      ['#FFD54F', '#FFFFFF'],
      ['#CDB4F6', '#FFFFFF'],
    ],
    hip: (p) => (
      <g>
        <TrouserHip p={p} kind="check" k="ct" />
        <Ruffle x0={-28} x1={28} y={-117} c={shade(p.c, -0.08)} n={8} h={3} />
      </g>
    ),
  },
];
