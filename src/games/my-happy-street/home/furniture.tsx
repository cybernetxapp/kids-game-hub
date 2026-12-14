import type { ReactNode } from 'react';
import { ink, shade } from '../character/color';
import type { RoomId } from '../state/types';
import { Crown, Trunk } from '../world/exterior';
import { Circle, Ellipse, knob, leg, notes, o, Path, puff, Rect, SH, shine, Star, wood } from './art';
import { PLAYROOM, TREATS } from './playroom';

/**
 * Furniture and decorations. Drawn with the origin at the bottom-centre (where it touches
 * the floor, or the bottom of a wall item). Stage units: the room is 1200 × 700, the wall
 * ends at y = 440, a standing character is ~240 tall.
 */

export type Act =
  | 'sit'
  | 'lie'
  | 'bathe'
  | 'toggle'
  | 'open'
  | 'music'
  | 'water'
  | 'pet'
  | 'bounce'
  | 'swing'
  | 'slide'
  | 'shake'
  | 'cook'
  | 'jump'
  | 'paint'
  | 'dress'
  | 'eat';

export type Place = 'floor' | 'wall' | 'free' | 'rug';

export type FurnCat = 'seats' | 'tables' | 'beds' | 'storage' | 'lights' | 'fun' | 'kitchen' | 'bath' | 'plants' | 'wall' | 'rugs' | 'outdoor';

export const FURN_CATS: { id: FurnCat; name: string }[] = [
  { id: 'seats', name: 'Seats' },
  { id: 'tables', name: 'Tables' },
  { id: 'beds', name: 'Beds' },
  { id: 'storage', name: 'Storage' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'bath', name: 'Bathroom' },
  { id: 'lights', name: 'Lights' },
  { id: 'fun', name: 'Toys & fun' },
  { id: 'plants', name: 'Plants' },
  { id: 'wall', name: 'Wall' },
  { id: 'rugs', name: 'Rugs' },
  { id: 'outdoor', name: 'Garden' },
];

export interface Seat {
  x: number;
  /** where the character's feet go (sitting) or hips go (lying), relative to the item origin */
  y: number;
}

export interface FurnitureDef {
  id: string;
  name: string;
  rooms: RoomId[];
  cat: FurnCat;
  place: Place;
  w: number;
  h: number;
  colors: string[];
  draw: (c: string, on: boolean) => ReactNode;
  /** drawn in front of characters using it (blankets, bath water, armrests) */
  front?: (c: string, on: boolean) => ReactNode;
  act?: Act;
  seats?: Seat[];
  /** sound on interaction */
  sfx?: string;
  /** what a character says when they start using it (instead of the usual phrases) */
  say?: string[];
}

const SOFT = ['#F7A8C8', '#9FD0FF', '#B99BFF', '#9EE6C5', '#FFD27A', '#FF8A73', '#5C86C4', '#E9578A'];
const WOOD = ['#C98B5E', '#E8C39E', '#8B5A3C', '#FFFFFF', '#F7A8C8', '#9FD0FF', '#B8E0B0'];
const BRIGHT = ['#FF7FB0', '#7C5CFF', '#3FA9F5', '#FFC93D', '#4FB86A', '#FF8A4D'];
const METAL = ['#FFFFFF', '#F7A8C8', '#9FD0FF', '#FFE08A', '#B8E0B0', '#D9DCE6'];

const LEAF = ['#3F9A5C', '#3F9A5C', '#4FB069', '#4FB069', '#62C279', '#62C279', '#74CF88'];
const plantLeaves = (c: string, bloom: boolean) => (
  <g>
    {[-66, 66, -42, 42, -20, 20, 0].map((a, i) => (
      <g key={a} transform={`rotate(${a}) scale(${i < 2 ? 0.82 : i === 6 ? 1.1 : 1})`}>
        <Path d="M 0,4 C -20,-22 -16,-54 0,-72 C 16,-54 20,-22 0,4 Z" fill={LEAF[i]} {...o('#4FA66A', 2.5)} />
        <path d="M 0,-4 V -58 M 0,-22 l 7,-9 M 0,-22 l -7,-9 M 0,-40 l 5,-8 M 0,-40 l -5,-8" stroke="#E6FBDD" strokeWidth={1.8} opacity={0.55} fill="none" strokeLinecap="round" />
      </g>
    ))}
    {bloom &&
      [
        [-34, -50],
        [32, -54],
        [0, -78],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((r) => (
            <Ellipse key={r} cx={0} cy={-7} rx={5.6} ry={8} fill={c} {...o(c, 1.4)} transform={`rotate(${r})`} />
          ))}
          <circle r={4.6} fill="#FFE14D" />
        </g>
      ))}
  </g>
);

const pot = (c: string, w = 60, h = 54) => {
  const t = w / 2;
  const b = w / 2 - 7;
  const n = Math.round(w / 14);
  return (
    <g>
      <Path d={`M ${-t},${-h} H ${t} L ${b},-4 Q ${b - 1},0 ${b - 6},0 H ${6 - b} Q ${1 - b},0 ${-b},-4 Z`} fill={c} {...o(c)} />
      <path d={`M ${t * 0.3},${-h + 2} H ${t - 2} L ${b - 2},-4 Q ${b - 3},-1.5 ${b - 7},-1.5 H ${t * 0.15} Z`} fill={SH} opacity={0.12} />
      <path d={`M ${-t + 8},${-h * 0.46} ${Array.from({ length: n - 1 }, (_, i) => `q ${(w - 16) / (n - 1) / 2},${i % 2 ? 8 : -8} ${(w - 16) / (n - 1)},0`).join(' ')}`} stroke={c === '#FFFFFF' ? '#FFB8D6' : '#FFFFFF'} strokeWidth={3.4} fill="none" opacity={0.8} strokeLinecap="round" />
      <Rect x={-t - 6} y={-h - 11} width={w + 12} height={15} rx={6} fill={shade(c, 0.1)} {...o(c, 2.6)} />
    </g>
  );
};

export const FURNITURE: FurnitureDef[] = [
  // ======================= SEATS ==========================
  {
    id: 'sofa',
    name: 'Comfy Sofa',
    rooms: ['living'],
    cat: 'seats',
    place: 'floor',
    w: 300,
    h: 150,
    colors: SOFT,
    act: 'sit',
    seats: [
      { x: -70, y: -24 },
      { x: 0, y: -24 },
      { x: 70, y: -24 },
    ],
    draw: (c) => (
      <g>
        {leg(-120, -14, 14, '#A86F47', 13)}
        {leg(120, -14, 14, '#A86F47', 13)}
        {puff(-138, -152, 140, 96, shade(c, -0.05), 30)}
        {puff(-2, -152, 140, 96, shade(c, -0.05), 30)}
        <circle cx={-68} cy={-112} r={4.5} fill={shade(c, -0.2)} />
        <circle cx={68} cy={-112} r={4.5} fill={shade(c, -0.2)} />
        {puff(-150, -66, 300, 54, shade(c, -0.04), 18)}
        {puff(-124, -94, 124, 40, shade(c, 0.14), 16)}
        {puff(0, -94, 124, 40, shade(c, 0.14), 16)}
        <path d="M -110,-30 H 110" stroke={ink(c)} strokeWidth={2} strokeDasharray="7 7" opacity={0.35} />
        <g transform="translate(-88 -92) rotate(-12)">
          <rect x={-26} y={-44} width={52} height={48} rx={12} fill="#FFE08A" {...o('#FFD27A', 2.6)} />
          <Star x={0} y={-20} c="#FFFFFF" s={1.5} />
        </g>
        <path d="M 60,-154 Q 92,-160 116,-150 L 122,-84 Q 96,-76 66,-84 Z" fill="#FFF6EC" {...o('#E8D3BC', 2.4)} />
        <path d="M 62,-138 Q 92,-144 118,-134 M 64,-120 Q 92,-126 119,-117 M 65,-102 Q 92,-108 121,-100" stroke={c} strokeWidth={5} fill="none" />
        <path d="M 68,-84 l -2,8 M 80,-81 l -1,8 M 92,-80 l 0,8 M 104,-80 l 1,8 M 116,-82 l 2,8" stroke="#CDB59A" strokeWidth={2.6} strokeLinecap="round" />
      </g>
    ),
    front: (c) => (
      <g>
        {puff(-162, -120, 44, 108, c, 21)}
        {puff(118, -120, 44, 108, c, 21)}
      </g>
    ),
  },
  {
    id: 'loveseat',
    name: 'Heart Sofa',
    rooms: ['living', 'bedroom'],
    cat: 'seats',
    place: 'floor',
    w: 220,
    h: 170,
    colors: ['#FF7FB0', '#E9578A', '#B99BFF', '#FFFFFF', '#FFD27A'],
    act: 'sit',
    seats: [
      { x: -40, y: -26 },
      { x: 40, y: -26 },
    ],
    draw: (c) => (
      <g>
        {leg(-86, -16, 16, '#F2C14E', 11)}
        {leg(86, -16, 16, '#F2C14E', 11)}
        <Path d="M 0,-54 C -118,-124 -98,-192 -44,-184 C -20,-180 0,-164 0,-150 C 0,-164 20,-180 44,-184 C 98,-192 118,-124 0,-54 Z" fill={shade(c, -0.05)} {...o(c)} />
        <path d="M 0,-72 C -92,-128 -80,-174 -46,-170" stroke="#fff" strokeWidth={5} opacity={0.4} fill="none" strokeLinecap="round" />
        {[[-42, -132], [42, -132], [0, -104]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={4} fill={shade(c, -0.22)} />
        ))}
        {puff(-112, -50, 224, 38, shade(c, -0.06), 16)}
        {puff(-106, -82, 106, 40, shade(c, 0.12), 18)}
        {puff(0, -82, 106, 40, shade(c, 0.12), 18)}
      </g>
    ),
  },
  {
    id: 'armchair',
    name: 'Armchair',
    rooms: ['living', 'bedroom'],
    cat: 'seats',
    place: 'floor',
    w: 150,
    h: 150,
    colors: SOFT,
    act: 'sit',
    seats: [{ x: 0, y: -26 }],
    draw: (c) => (
      <g>
        {leg(-56, -16, 16, '#A86F47', 11)}
        {leg(56, -16, 16, '#A86F47', 11)}
        <Path d="M -62,-60 C -72,-168 72,-168 62,-60 Z" fill={shade(c, -0.05)} {...o(c)} />
        <path d="M -40,-128 Q -24,-144 0,-145" stroke="#fff" strokeWidth={5} opacity={0.45} fill="none" strokeLinecap="round" />
        {[[-24, -112], [24, -112], [0, -94]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3.8} fill={shade(c, -0.22)} />
        ))}
        {puff(-68, -52, 136, 40, shade(c, -0.05), 16)}
        {puff(-56, -84, 112, 40, shade(c, 0.13), 16)}
      </g>
    ),
    front: (c) => (
      <g>
        {puff(-84, -112, 34, 100, c, 17)}
        {puff(50, -112, 34, 100, c, 17)}
      </g>
    ),
  },
  {
    id: 'beanbag',
    name: 'Bean Bag',
    rooms: ['living', 'bedroom', 'playroom'],
    cat: 'seats',
    place: 'floor',
    w: 140,
    h: 100,
    colors: BRIGHT,
    act: 'sit',
    seats: [{ x: 0, y: 4 }],
    draw: (c) => (
      <g>
        <Path d="M -70,-8 C -86,-58 -46,-96 -10,-100 C -8,-108 8,-108 10,-100 C 46,-96 86,-58 70,-8 Q 0,10 -70,-8 Z" fill={c} {...o(c)} />
        <path d="M -8,-100 C -34,-76 -44,-40 -42,-3 M 8,-100 C 34,-76 44,-40 42,-3" stroke={shade(c, -0.22)} strokeWidth={2.4} fill="none" opacity={0.7} />
        <path d="M -56,-46 Q -50,-70 -32,-82" stroke="#FFFFFF" strokeWidth={6} opacity={0.45} fill="none" strokeLinecap="round" />
        <Star x={0} y={-36} c="#FFFFFF" s={1.9} />
      </g>
    ),
  },
  {
    id: 'chair',
    name: 'Chair',
    rooms: ['kitchen', 'living', 'bedroom'],
    cat: 'seats',
    place: 'floor',
    w: 80,
    h: 150,
    colors: WOOD,
    act: 'sit',
    seats: [{ x: 0, y: -26 }],
    draw: (c) => (
      <g>
        {leg(-30, -62, 62, shade(c, -0.12), 10)}
        {leg(30, -62, 62, shade(c, -0.12), 10)}
        {wood(-32, -32, 64, 8, shade(c, -0.1), 4, false)}
        <Path d="M -32,-70 V -134 Q -32,-152 -14,-152 H 14 Q 32,-152 32,-134 V -70 Z" fill={c} {...o(c)} />
        <path transform="translate(0 -112) scale(2)" d="M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z" fill={shade(c, -0.3)} />
        {wood(-42, -76, 84, 15, c, 7, false)}
        {puff(-36, -86, 72, 14, c === '#F7A8C8' ? '#FFFFFF' : '#FF9EC4', 7)}
      </g>
    ),
  },
  {
    id: 'stool',
    name: 'Tall Stool',
    rooms: ['kitchen'],
    cat: 'seats',
    place: 'floor',
    w: 70,
    h: 110,
    colors: BRIGHT,
    act: 'sit',
    seats: [{ x: 0, y: -50 }],
    draw: (c) => (
      <g>
        <path d="M -26,0 L -14,-96 M 26,0 L 14,-96 M -20,-40 L 20,-40" stroke="#8B8FA8" strokeWidth={6} strokeLinecap="round" />
        <Ellipse cx={0} cy={-100} rx={34} ry={12} fill={c} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'desk-chair',
    name: 'Desk Chair',
    rooms: ['bedroom'],
    cat: 'seats',
    place: 'floor',
    w: 90,
    h: 150,
    colors: BRIGHT,
    act: 'sit',
    seats: [{ x: 0, y: -24 }],
    draw: (c) => (
      <g>
        <path d="M -36,0 L 36,0 M 0,0 L 0,-60" stroke="#5A4E78" strokeWidth={7} strokeLinecap="round" />
        <circle cx={-36} cy={-4} r={6} fill="#5A4E78" />
        <circle cx={36} cy={-4} r={6} fill="#5A4E78" />
        {puff(-34, -150, 68, 70, c, 22)}
        {puff(-40, -76, 80, 20, shade(c, -0.08), 10)}
      </g>
    ),
  },
  // ======================= TABLES =========================
  {
    id: 'coffee-table',
    name: 'Coffee Table',
    rooms: ['living'],
    cat: 'tables',
    place: 'floor',
    w: 200,
    h: 70,
    colors: WOOD,
    draw: (c) => (
      <g>
        {leg(-80, -50, 50, shade(c, -0.1), 13)}
        {leg(80, -50, 50, shade(c, -0.1), 13)}
        {wood(-78, -26, 156, 11, shade(c, -0.06), 4, false)}
        {wood(-102, -68, 204, 21, c, 9)}
      </g>
    ),
  },
  {
    id: 'dining-table',
    name: 'Dining Table',
    rooms: ['kitchen', 'living'],
    cat: 'tables',
    place: 'floor',
    w: 260,
    h: 110,
    colors: WOOD,
    draw: (c) => (
      <g>
        {leg(-104, -94, 94, shade(c, -0.12), 15)}
        {leg(104, -94, 94, shade(c, -0.12), 15)}
        {wood(-132, -110, 264, 22, c, 9)}
        <path d="M -62,-112 H 62 L 70,-84 Q 58,-70 47,-82 Q 35,-70 23,-82 Q 12,-70 0,-82 Q -12,-70 -23,-82 Q -35,-70 -47,-82 Q -58,-70 -70,-84 Z" fill="#FFFDF8" {...o('#E8E0F0', 2.2)} />
        <path d="M -64,-96 H 64" stroke="#FF9EC4" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'round-table',
    name: 'Round Table',
    rooms: ['kitchen', 'living', 'garden'],
    cat: 'tables',
    place: 'floor',
    w: 160,
    h: 110,
    colors: METAL,
    draw: (c) => (
      <g>
        <Path d="M -40,0 L 40,0 L 10,-12 L 10,-96 L -10,-96 L -10,-12 Z" fill={shade(c, -0.12)} {...o(c, 2.5)} />
        <Ellipse cx={0} cy={-102} rx={80} ry={16} fill={c} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'desk',
    name: 'Desk',
    rooms: ['bedroom'],
    cat: 'tables',
    place: 'floor',
    w: 220,
    h: 120,
    colors: WOOD,
    draw: (c) => (
      <g>
        <Rect x={-110} y={-120} width={220} height={18} rx={6} fill={c} {...o(c)} />
        <Rect x={30} y={-102} width={74} height={102} rx={6} fill={shade(c, -0.06)} {...o(c)} />
        <path d="M 30,-68 L 104,-68 M 30,-34 L 104,-34" stroke={ink(c)} strokeWidth={2.5} />
        {knob(67, -85)}
        {knob(67, -51)}
        {leg(-100, -102, 102, shade(c, -0.15), 10)}
        <Rect x={-70} y={-160} width={40} height={40} rx={4} fill="#FFE08A" {...o('#FFE08A', 2)} />
        <rect x={-24} y={-150} width={10} height={30} rx={3} fill="#FF7FB0" />
        <rect x={-12} y={-146} width={10} height={26} rx={3} fill="#7EC8FF" />
      </g>
    ),
  },
  {
    id: 'bedside',
    name: 'Bedside Table',
    rooms: ['bedroom'],
    cat: 'tables',
    place: 'floor',
    w: 80,
    h: 90,
    colors: WOOD,
    act: 'open',
    sfx: 'drawer',
    draw: (c, on) => (
      <g>
        <Rect x={-40} y={-90} width={80} height={86} rx={8} fill={c} {...o(c)} />
        {leg(-30, -6, 6, shade(c, -0.2), 8)}
        {leg(30, -6, 6, shade(c, -0.2), 8)}
        {on ? (
          <g>
            <rect x={-38} y={-62} width={76} height={30} rx={4} fill="#5A3D6E" />
            <Rect x={-44} y={-58} width={88} height={26} rx={4} fill={shade(c, -0.06)} {...o(c, 2.5)} transform="translate(0 8)" />
            <circle cx={-14} cy={-58} r={7} fill="#FF7FB0" />
            <rect x={4} y={-66} width={14} height={12} rx={2} fill="#7EC8FF" />
          </g>
        ) : (
          <g>
            <path d="M -40,-56 L 40,-56 M -40,-28 L 40,-28" stroke={ink(c)} strokeWidth={2.5} />
            {knob(0, -42)}
          </g>
        )}
        {knob(0, -72)}
      </g>
    ),
  },
  {
    id: 'picnic-table',
    name: 'Picnic Table',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 260,
    h: 110,
    colors: ['#C98B5E', '#F7A8C8', '#9FD0FF', '#FFFFFF'],
    draw: (c) => (
      <g>
        <path d="M -90,0 L -60,-98 M 90,0 L 60,-98 M -60,0 L -90,-98 M 60,0 L 90,-98" stroke={shade(c, -0.15)} strokeWidth={10} strokeLinecap="round" />
        <Rect x={-130} y={-110} width={260} height={18} rx={6} fill={c} {...o(c)} />
        <Rect x={-130} y={-50} width={260} height={14} rx={6} fill={shade(c, -0.08)} {...o(c)} />
        <path d="M -126,-104 L 126,-104" stroke="#E5484D" strokeWidth={6} strokeDasharray="14 14" opacity={0.8} />
      </g>
    ),
  },
  // ======================= BEDS ===========================
  {
    id: 'bed',
    name: 'Cosy Bed',
    rooms: ['bedroom'],
    cat: 'beds',
    place: 'floor',
    w: 320,
    h: 170,
    colors: ['#9FD0FF', '#F7A8C8', '#B99BFF', '#9EE6C5', '#FFD27A', '#FF8A73'],
    act: 'lie',
    seats: [{ x: -10, y: -82 }],
    draw: (_c) => (
      <g>
        <Path d="M -162,0 V -150 Q -162,-174 -145,-174 Q -127,-174 -127,-150 V 0 Z" fill="#D39A6A" {...o('#C98B5E')} />
        <Path d="M 130,0 V -104 Q 130,-122 146,-122 Q 162,-122 162,-104 V 0 Z" fill="#D39A6A" {...o('#C98B5E')} />
        <circle cx={-145} cy={-178} r={9} fill="#F2C14E" {...o('#F2C14E', 2.4)} />
        <circle cx={146} cy={-126} r={8} fill="#F2C14E" {...o('#F2C14E', 2.4)} />
        {wood(-150, -68, 300, 48, '#E8C39E', 8)}
        {puff(-146, -92, 292, 34, '#FFFFFF', 15)}
        <g transform="rotate(-6 -100 -100)">{puff(-140, -122, 78, 36, '#FFFFFF', 17)}</g>
      </g>
    ),
    front: (c) => (
      <g>
        <Path d="M -62,-98 Q 40,-112 146,-96 L 151,-38 Q 118,-26 90,-36 Q 50,-26 14,-36 Q -30,-26 -69,-38 Z" fill={c} {...o(c)} />
        <path d="M -62,-98 Q 40,-112 146,-96 L 147,-78 Q 40,-92 -64,-80 Z" fill="#FFFFFF" {...o(shade(c, 0.4), 2)} />
        {[[-28, -58], [22, -62], [72, -60], [120, -62]].map(([x, y], i) => (
          <Star key={x} x={x} y={y} c={i % 2 ? '#FFFFFF' : '#FFE97A'} s={1.15} />
        ))}
      </g>
    ),
  },
  {
    id: 'princess-bed',
    name: 'Princess Bed',
    rooms: ['bedroom'],
    cat: 'beds',
    place: 'floor',
    w: 320,
    h: 300,
    colors: ['#F7A8C8', '#B99BFF', '#9FD0FF', '#FFD27A'],
    act: 'lie',
    seats: [{ x: -10, y: -82 }],
    draw: (c) => (
      <g>
        <Path d="M -150,-300 Q 0,-330 150,-300 L 150,-286 Q 0,-316 -150,-286 Z" fill={shade(c, -0.1)} {...o(c)} />
        <Path d="M -150,-290 C -170,-200 -160,-120 -150,-60 L -130,-60 C -140,-160 -120,-240 -110,-290 Z" fill={shade(c, 0.3)} {...o(c, 2.5)} opacity={0.95} />
        <Path d="M 150,-290 C 170,-200 160,-120 150,-60 L 130,-60 C 140,-160 120,-240 110,-290 Z" fill={shade(c, 0.3)} {...o(c, 2.5)} opacity={0.95} />
        <Rect x={-162} y={-180} width={30} height={180} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
        <path d="M -147,-180 m -16,0 a 16 16 0 0 1 32,0" fill="#F2C14E" />
        <Rect x={132} y={-120} width={28} height={120} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
        <Rect x={-150} y={-70} width={300} height={50} rx={10} fill="#FFFFFF" {...o('#E8E0F0')} />
        <Rect x={-146} y={-90} width={290} height={30} rx={14} fill="#FFF6FB" {...o('#E8E0F0')} />
        <Ellipse cx={-100} cy={-96} rx={36} ry={18} fill={shade(c, 0.4)} {...o(c, 2)} />
        <Path d="M -10,-318 L -4,-334 L 0,-322 L 4,-334 L 10,-318 Z" fill="#F2C14E" {...o('#F2C14E', 2)} />
      </g>
    ),
    front: (c) => (
      <g>
        <Path d="M -60,-96 Q 40,-108 144,-94 L 148,-36 Q 40,-26 -66,-36 Z" fill={c} {...o(c)} />
        <path d="M -66,-36 Q -52,-26 -38,-36 Q -24,-26 -10,-36 Q 4,-26 18,-36 Q 32,-26 46,-36 Q 60,-26 74,-36 Q 88,-26 102,-36 Q 116,-26 130,-36 Q 140,-28 148,-36" stroke="#FFFFFF" strokeWidth={4} fill="none" />
        <path d="M 30,-80 C 18,-88 20,-98 26,-97 C 28,-96.6 30,-95 30,-93 C 30,-95 32,-96.6 34,-97 C 40,-98 42,-88 30,-80 Z" fill="#FFFFFF" />
      </g>
    ),
  },
  {
    id: 'bunk-bed',
    name: 'Bunk Bed',
    rooms: ['bedroom'],
    cat: 'beds',
    place: 'floor',
    w: 300,
    h: 320,
    colors: ['#9FD0FF', '#FF8A73', '#9EE6C5', '#B99BFF'],
    act: 'lie',
    seats: [
      { x: -10, y: -82 },
      { x: -10, y: -232 },
    ],
    draw: (_c) => (
      <g>
        {[-146, 136].map((x) => (
          <Rect key={x} x={x} y={-320} width={14} height={320} rx={6} fill="#E8C39E" {...o('#E8C39E', 2.5)} />
        ))}
        {[0, -150].map((dy) => (
          <g key={dy} transform={`translate(0 ${dy})`}>
            <Rect x={-140} y={-66} width={280} height={40} rx={8} fill="#E8C39E" {...o('#E8C39E')} />
            <Rect x={-136} y={-86} width={272} height={26} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
            <Ellipse cx={-96} cy={-92} rx={32} ry={16} fill="#FFFFFF" {...o('#E8E0F0')} />
          </g>
        ))}
        <g stroke="#C98B5E" strokeWidth={6} strokeLinecap="round">
          <path d="M 100,-180 L 100,-30 M 130,-180 L 130,-30" />
          {[-60, -90, -120, -150].map((y) => (
            <path key={y} d={`M 100,${y} L 130,${y}`} />
          ))}
        </g>
      </g>
    ),
    front: (c) => (
      <g>
        {[0, -150].map((dy, i) => (
          <g key={dy} transform={`translate(0 ${dy})`}>
            <Path d="M -56,-92 Q 20,-102 96,-90 L 98,-38 Q 20,-30 -60,-38 Z" fill={i ? shade(c, 0.2) : c} {...o(c)} />
            <path d="M -56,-92 Q 20,-102 96,-90 L 96,-80 Q 20,-90 -56,-82 Z" fill="#FFFFFF" opacity={0.85} />
          </g>
        ))}
        <Rect x={-146} y={-232} width={290} height={14} rx={6} fill="#E8C39E" {...o('#E8C39E', 2.5)} />
      </g>
    ),
  },
  {
    id: 'pet-bed',
    name: 'Kitty & Bed',
    rooms: ['living', 'bedroom', 'kitchen'],
    cat: 'fun',
    place: 'floor',
    w: 120,
    h: 70,
    colors: ['#FFA94D', '#3B3440', '#FFFFFF', '#B9BCC8'],
    act: 'pet',
    sfx: 'meow',
    draw: (c, on) => (
      <g>
        <Ellipse cx={0} cy={-16} rx={60} ry={20} fill="#B99BFF" {...o('#B99BFF')} />
        <g className={on ? 'mhs-hop' : undefined}>
          <Ellipse cx={4} cy={-34} rx={34} ry={20} fill={c} {...o(c)} />
          <Circle cx={-26} cy={-46} r={18} fill={c} {...o(c)} />
          <Path d="M -40,-56 L -38,-74 L -28,-62 Z M -16,-60 L -14,-76 L -22,-62 Z" fill={c} {...o(c, 2.5)} />
          {on ? (
            <g stroke="#3A2230" strokeWidth={2.4} fill="none" strokeLinecap="round">
              <path d="M -34,-48 q 3,-4 6,0" />
              <path d="M -22,-48 q 3,-4 6,0" />
            </g>
          ) : (
            <g stroke="#3A2230" strokeWidth={2.4} fill="none" strokeLinecap="round">
              <path d="M -34,-46 q 3,3 6,0" />
              <path d="M -22,-46 q 3,3 6,0" />
            </g>
          )}
          <ellipse cx={-26} cy={-40} rx={3} ry={2} fill="#FF8FA6" />
          <path d="M 36,-30 C 56,-30 58,-50 48,-56" stroke={c} strokeWidth={9} fill="none" strokeLinecap="round" />
        </g>
        <Path d="M -60,-16 Q 0,8 60,-16 Q 60,0 0,4 Q -60,0 -60,-16 Z" fill="#9C7CE0" {...o('#9C7CE0', 2.5)} />
        {on && (
          <path className="mhs-float" d="M -40,-96 C -48,-102 -46,-110 -42,-109 C -41,-109 -40,-108 -40,-107 C -40,-108 -39,-109 -38,-109 C -34,-110 -32,-102 -40,-96 Z" fill="#FF5C93" />
        )}
      </g>
    ),
  },
  // ======================= STORAGE ========================
  {
    id: 'bookshelf',
    name: 'Bookshelf',
    rooms: ['living', 'bedroom', 'playroom'],
    cat: 'storage',
    place: 'floor',
    w: 160,
    h: 230,
    colors: WOOD,
    draw: (c) => (
      <g>
        <Rect x={-80} y={-230} width={160} height={230} rx={8} fill={c} {...o(c)} />
        {[-220, -150, -80].map((y, r) => (
          <g key={y}>
            <rect x={-68} y={y} width={136} height={60} fill={shade(c, -0.22)} />
            {Array.from({ length: 7 }, (_, i) => {
              const cols = ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E', '#B99BFF', '#FF8A73', '#FFFFFF'];
              const h = 40 + ((i * 7 + r * 3) % 4) * 5;
              return <Rect key={i} x={-64 + i * 18} y={y + 60 - h} width={15} height={h} rx={3} fill={cols[(i + r) % cols.length]} {...o(cols[(i + r) % cols.length], 1.6)} transform={i === 6 ? `rotate(12 ${-56 + i * 18} ${y + 60})` : undefined} />;
            })}
          </g>
        ))}
      </g>
    ),
  },
  {
    id: 'wardrobe',
    name: 'Wardrobe',
    rooms: ['bedroom'],
    cat: 'storage',
    place: 'floor',
    w: 180,
    h: 280,
    colors: ['#FFFFFF', '#F7A8C8', '#C9B6FF', '#9FD0FF', '#E8C39E'],
    act: 'open',
    sfx: 'door',
    draw: (c, on) => (
      <g>
        <Rect x={-90} y={-280} width={180} height={270} rx={12} fill={c} {...o(c)} />
        {leg(-74, -12, 12, shade(c, -0.25), 10)}
        {leg(74, -12, 12, shade(c, -0.25), 10)}
        {on ? (
          <g>
            <rect x={-80} y={-270} width={160} height={250} rx={6} fill="#6E4E8A" />
            <path d="M -76,-244 L 76,-244" stroke="#C9C4D6" strokeWidth={5} />
            {[
              ['#FF7FB0', -56],
              ['#7EC8FF', -20],
              ['#FFD54F', 16],
              ['#7ED97E', 50],
            ].map(([col, x]) => (
              <g key={String(x)} transform={`translate(${x} -244)`}>
                <path d="M 0,0 L 0,8" stroke="#C9C4D6" strokeWidth={2} />
                <Path d="M -16,8 L 16,8 L 20,30 L 14,30 L 16,90 L -16,90 L -14,30 L -20,30 Z" fill={String(col)} {...o(String(col), 2)} />
              </g>
            ))}
            <Path d="M -90,-276 L -150,-262 L -150,-26 L -90,-12 Z" fill={shade(c, -0.05)} {...o(c)} />
            <Path d="M 90,-276 L 150,-262 L 150,-26 L 90,-12 Z" fill={shade(c, -0.05)} {...o(c)} />
          </g>
        ) : (
          <g>
            <path d="M 0,-270 L 0,-20" stroke={ink(c)} strokeWidth={2.5} />
            <rect x={-74} y={-254} width={64} height={110} rx={10} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
            <rect x={10} y={-254} width={64} height={110} rx={10} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
            {knob(-12, -140)}
            {knob(12, -140)}
          </g>
        )}
        <path d="M -96,-282 L 96,-282" stroke={shade(c, -0.15)} strokeWidth={10} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'dresser',
    name: 'Mirror Dresser',
    rooms: ['bedroom', 'bathroom'],
    cat: 'storage',
    place: 'floor',
    w: 180,
    h: 240,
    colors: ['#FFFFFF', '#F7A8C8', '#C9B6FF', '#E8C39E'],
    act: 'open',
    sfx: 'drawer',
    draw: (c, on) => (
      <g>
        <Ellipse cx={0} cy={-180} rx={56} ry={62} fill="#F2C14E" {...o('#F2C14E')} />
        <ellipse cx={0} cy={-180} rx={46} ry={52} fill="#D6F1FF" />
        <path d="M -24,-206 L -6,-224 M -16,-190 L 10,-216" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
        <Rect x={-90} y={-120} width={180} height={110} rx={10} fill={c} {...o(c)} />
        {leg(-76, -12, 12, shade(c, -0.25), 10)}
        {leg(76, -12, 12, shade(c, -0.25), 10)}
        <path d="M -90,-84 L 90,-84 M -90,-48 L 90,-48" stroke={ink(c)} strokeWidth={2.5} />
        {knob(-40, -102)}
        {knob(40, -102)}
        {knob(-40, -66)}
        {knob(40, -66)}
        {on ? (
          <g>
            <rect x={-84} y={-44} width={168} height={28} fill="#6E4E8A" />
            <Rect x={-96} y={-40} width={192} height={30} rx={4} fill={shade(c, -0.04)} {...o(c, 2.5)} transform="translate(0 6)" />
            <circle cx={-40} cy={-46} r={8} fill="#FF7FB0" />
            <circle cx={-20} cy={-44} r={6} fill="#FFD54F" />
            <rect x={10} y={-52} width={30} height={10} rx={4} fill="#7EC8FF" />
          </g>
        ) : (
          <g>
            {knob(-40, -30)}
            {knob(40, -30)}
          </g>
        )}
        <Rect x={50} y={-140} width={14} height={20} rx={4} fill="#FF7FB0" {...o('#FF7FB0', 2)} />
        <Circle cx={-50} cy={-128} r={8} fill="#B99BFF" {...o('#B99BFF', 2)} />
      </g>
    ),
  },
  {
    id: 'toy-box',
    name: 'Toy Box',
    rooms: ['bedroom', 'living', 'playroom'],
    cat: 'fun',
    place: 'floor',
    w: 150,
    h: 120,
    colors: BRIGHT,
    act: 'open',
    sfx: 'pop',
    draw: (c, on) => (
      <g>
        {on && (
          <g className="mhs-pop-up">
            <Circle cx={-38} cy={-108} r={20} fill="#FF7FB0" {...o('#FF7FB0')} />
            <path d="M -56,-110 Q -38,-96 -20,-110" stroke="#FFFFFF" strokeWidth={5} fill="none" />
            <Rect x={-8} y={-130} width={36} height={36} rx={5} fill="#FFD54F" {...o('#FFD54F')} transform="rotate(-8 10 -110)" />
            <text x={9} y={-104} textAnchor="middle" fontSize={24} fontWeight={800} fill="#E5484D" fontFamily="Fredoka Variable, Fredoka, sans-serif">
              A
            </text>
            <Path d="M 40,-84 L 48,-136 L 66,-122 Z" fill="#7EC8FF" {...o('#7EC8FF', 2.5)} />
          </g>
        )}
        {puff(-75, -90, 150, 90, c, 12)}
        {[-42, 0, 42].map((x, i) => (
          <Star key={x} x={x} y={-42} c={i === 1 ? '#FFE97A' : '#FFFFFF'} s={1.7} />
        ))}
        {on ? <g transform="rotate(-24 -78 -92)">{puff(-78, -152, 156, 24, shade(c, 0.1), 9)}</g> : puff(-81, -104, 162, 25, shade(c, 0.1), 9)}
        {!on && <rect x={-11} y={-90} width={22} height={17} rx={5} fill="#F2C14E" {...o('#F2C14E', 2.2)} />}
      </g>
    ),
  },
  {
    id: 'drawers',
    name: 'Chest of Drawers',
    rooms: ['bedroom', 'living'],
    cat: 'storage',
    place: 'floor',
    w: 130,
    h: 150,
    colors: WOOD,
    act: 'open',
    sfx: 'drawer',
    draw: (c, on) => (
      <g>
        <Rect x={-65} y={-150} width={130} height={140} rx={8} fill={c} {...o(c)} />
        {leg(-52, -12, 12, shade(c, -0.25), 9)}
        {leg(52, -12, 12, shade(c, -0.25), 9)}
        {[-140, -96, -52].map((y, i) => (
          <g key={y} transform={on && i === 1 ? 'translate(0 6)' : undefined}>
            {on && i === 1 && <rect x={-58} y={y - 4} width={116} height={36} fill="#6E4E8A" />}
            <Rect x={on && i === 1 ? -70 : -58} y={y} width={on && i === 1 ? 140 : 116} height={38} rx={5} fill={shade(c, 0.06)} {...o(c, 2.5)} />
            {knob(0, y + 19)}
            {on && i === 1 && (
              <g>
                <path d="M -50,-100 Q -40,-110 -30,-100" stroke="#FF7FB0" strokeWidth={8} fill="none" strokeLinecap="round" />
                <path d="M 20,-102 Q 32,-112 44,-102" stroke="#7EC8FF" strokeWidth={8} fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        ))}
      </g>
    ),
  },
  // ======================= LIGHTS =========================
  {
    id: 'floor-lamp',
    name: 'Floor Lamp',
    rooms: ['living', 'bedroom'],
    cat: 'lights',
    place: 'floor',
    w: 90,
    h: 250,
    colors: ['#FFD27A', '#F7A8C8', '#9FD0FF', '#B99BFF', '#FFFFFF'],
    act: 'toggle',
    sfx: 'click',
    draw: (c, on) => (
      <g>
        {on && <ellipse cx={0} cy={-200} rx={120} ry={120} fill="url(#mhs-glow)" />}
        <path d="M -34,-4 Q 0,-22 34,-4 Q 0,6 -34,-4 Z" fill="#C98B5E" {...o('#C98B5E', 2.6)} />
        <path d="M -4,-12 L -3.2,-190 L 3.2,-190 L 4,-12 Z" fill="#D89F70" {...o('#C98B5E', 2.2)} />
        <path d="M 16,-178 L 16,-146" stroke="#8B5A3C" strokeWidth={2} />
        <circle cx={16} cy={-142} r={4.4} fill="#F2C14E" {...o('#F2C14E', 1.6)} />
        <Path d="M -50,-178 C -44,-206 -36,-234 -27,-248 Q 0,-256 27,-248 C 36,-234 44,-206 50,-178 Q 0,-164 -50,-178 Z" fill={on ? shade(c, 0.4) : c} {...o(c)} />
        <path d="M -28,-238 C -34,-222 -38,-206 -41,-190" stroke="#fff" strokeWidth={5} opacity={0.55} fill="none" strokeLinecap="round" />
        <path d="M -50,-178 Q 0,-164 50,-178" stroke="#fff" strokeWidth={5} fill="none" opacity={0.75} />
      </g>
    ),
  },
  {
    id: 'table-lamp',
    name: 'Little Lamp',
    rooms: ['living', 'bedroom'],
    cat: 'lights',
    place: 'free',
    w: 70,
    h: 90,
    colors: ['#F7A8C8', '#FFD27A', '#9FD0FF', '#B99BFF', '#9EE6C5'],
    act: 'toggle',
    sfx: 'click',
    draw: (c, on) => (
      <g>
        {on && <ellipse cx={0} cy={-64} rx={70} ry={70} fill="url(#mhs-glow)" />}
        <Path d="M -16,0 Q -24,-24 0,-36 Q 24,-24 16,0 Z" fill={shade(c, -0.15)} {...o(c, 2.5)} />
        <Path d="M -32,-40 L 32,-40 L 20,-86 L -20,-86 Z" fill={on ? shade(c, 0.4) : c} {...o(c, 2.5)} />
      </g>
    ),
  },
  {
    id: 'night-light',
    name: 'Moon Light',
    rooms: ['bedroom'],
    cat: 'lights',
    place: 'free',
    w: 70,
    h: 80,
    colors: ['#FFE97A', '#F7A8C8', '#9FD0FF'],
    act: 'toggle',
    sfx: 'sparkle',
    draw: (c, on) => (
      <g>
        {on && <ellipse cx={0} cy={-40} rx={80} ry={80} fill="url(#mhs-glow)" />}
        <Rect x={-30} y={-12} width={60} height={12} rx={5} fill="#B99BFF" {...o('#B99BFF', 2.5)} />
        <Path d="M 10,-78 A 34 34 0 1 0 22,-20 A 26 26 0 1 1 10,-78 Z" fill={on ? shade(c, 0.3) : shade(c, -0.15)} {...o(c, 2.5)} />
        {on && (
          <g fill="#FFFFFF" className="mhs-twinkle">
            <circle cx={30} cy={-70} r={3} />
            <circle cx={40} cy={-44} r={2} />
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'ceiling-lights',
    name: 'Fairy Lights',
    rooms: ['living', 'bedroom', 'garden', 'kitchen', 'playroom'],
    cat: 'lights',
    place: 'wall',
    w: 300,
    h: 60,
    colors: ['#FFE97A', '#FF7FB0', '#7EC8FF'],
    act: 'toggle',
    sfx: 'sparkle',
    draw: (c, on) => (
      <g>
        <path d="M -150,-60 Q -75,-10 0,-50 Q 75,-10 150,-60" stroke="#5A8A5A" strokeWidth={3} fill="none" />
        {Array.from({ length: 11 }, (_, i) => {
          const t = i / 10;
          const x = -150 + 300 * t;
          const y = -60 + Math.sin(t * Math.PI * 2) * -20 + 30 * Math.abs(Math.sin(t * Math.PI * 2)) - 4;
          const cols = [c, '#FFE97A', '#7EC8FF', '#FF7FB0', '#7ED97E'];
          return (
            <g key={i}>
              {on && <circle cx={x} cy={y + 8} r={14} fill={cols[i % 5]} opacity={0.35} />}
              <Ellipse cx={x} cy={y + 8} rx={6} ry={9} fill={on ? cols[i % 5] : shade(cols[i % 5], -0.3)} {...o(cols[i % 5], 1.6)} />
            </g>
          );
        })}
      </g>
    ),
  },
  // ======================= FUN ============================
  {
    id: 'tv',
    name: 'Television',
    rooms: ['living', 'bedroom'],
    cat: 'fun',
    place: 'floor',
    w: 220,
    h: 210,
    colors: ['#E8C39E', '#FFFFFF', '#F7A8C8', '#9FD0FF'],
    act: 'toggle',
    sfx: 'tv',
    draw: (c, on) => (
      <g>
        {leg(-88, -14, 14, '#8B5A3C', 12)}
        {leg(88, -14, 14, '#8B5A3C', 12)}
        {wood(-112, -82, 224, 70, c, 10, false)}
        {[-100, 4].map((x) => (
          <g key={x}>
            <rect x={x} y={-72} width={96} height={48} rx={7} fill={shade(c, 0.14)} {...o(c, 2)} />
            {knob(x + 48, -48)}
          </g>
        ))}
        <path d="M -34,-82 Q -30,-96 -14,-98 H 14 Q 30,-96 34,-82 Z" fill="#5A4E78" {...o('#5A4E78', 2.5)} />
        <Rect x={-98} y={-214} width={196} height={120} rx={17} fill="#4A4258" {...o('#3B3440')} />
        <rect x={-86} y={-203} width={172} height={98} rx={9} fill={on ? '#8FD3FF' : '#3A3550'} />
        {on ? (
          <g className="mhs-tv-show">
            <g className="mhs-tv-a">
              <circle cx={54} cy={-178} r={13} fill="#FFE14D" />
              <path d="M -86,-128 Q -50,-150 -14,-130 Q 30,-156 86,-126 V -114 Q 86,-105 77,-105 H -77 Q -86,-105 -86,-114 Z" fill="#7ED97E" />
              <g className="mhs-bob">
                <g transform="translate(-26 -138)">
                  <ellipse rx={19} ry={16} fill="#FF7FB0" {...o('#FF7FB0', 2)} />
                  <circle cx={-6} cy={-3} r={2.8} fill="#3A2230" />
                  <circle cx={6} cy={-3} r={2.8} fill="#3A2230" />
                  <path d="M -5,4 Q 0,8 5,4" stroke="#3A2230" strokeWidth={2} fill="none" strokeLinecap="round" />
                </g>
              </g>
            </g>
          </g>
        ) : (
          <circle cx={78} cy={-99} r={2.4} fill="#FF6B6B" />
        )}
        <path d="M -86,-160 L -30,-203 H -4 L -86,-138 Z" fill="#fff" opacity={on ? 0.25 : 0.12} />
      </g>
    ),
  },
  {
    id: 'piano',
    name: 'Piano',
    rooms: ['living', 'playroom'],
    cat: 'fun',
    place: 'floor',
    w: 200,
    h: 190,
    colors: ['#3B3440', '#FFFFFF', '#F7A8C8', '#9FD0FF', '#8B5A3C'],
    act: 'music',
    sfx: 'piano',
    draw: (c, on) => (
      <g>
        <Rect x={-100} y={-190} width={200} height={110} rx={10} fill={c} {...o(c)} />
        <Rect x={-100} y={-86} width={200} height={30} rx={4} fill="#FFFFFF" {...o('#D8D0EA', 2.5)} />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M ${-100 + i * 15.4},-86 L ${-100 + i * 15.4},-56`} stroke="#B8B0CC" strokeWidth={1.6} />
        ))}
        {[1, 2, 4, 5, 6, 8, 9, 11].map((i) => (
          <rect key={i} x={-100 + i * 15.4 - 4} y={-86} width={8} height={18} fill="#3B3440" />
        ))}
        <Rect x={-90} y={-56} width={180} height={56} fill={shade(c, -0.1)} {...o(c)} />
        <Rect x={-40} y={-176} width={80} height={50} rx={4} fill="#FFFDF2" {...o('#E8E0D0', 2)} />
        <path d="M -30,-160 L 30,-160 M -30,-150 L 30,-150 M -30,-140 L 30,-140" stroke="#B8B0CC" strokeWidth={1.4} />
        <g transform="translate(60 -196)">{notes(on)}</g>
      </g>
    ),
  },
  {
    id: 'radio',
    name: 'Radio',
    rooms: ['living', 'kitchen', 'bedroom', 'garden'],
    cat: 'fun',
    place: 'free',
    w: 100,
    h: 80,
    colors: ['#FF8A73', '#7EC8FF', '#FFD54F', '#B99BFF', '#9EE6C5'],
    act: 'toggle',
    sfx: 'radio',
    draw: (c, on) => (
      <g className={on ? 'mhs-groove' : undefined}>
        <path d="M -30,-70 L 20,-96" stroke="#5A4E78" strokeWidth={3} strokeLinecap="round" />
        <Rect x={-50} y={-70} width={100} height={70} rx={14} fill={c} {...o(c)} />
        <Circle cx={-18} cy={-34} r={20} fill={shade(c, -0.2)} {...o(c, 2)} />
        <circle cx={-18} cy={-34} r={10} fill={shade(c, -0.35)} />
        <rect x={10} y={-56} width={30} height={14} rx={4} fill="#FFF6D8" />
        {knob(18, -24, '#FFFFFF')}
        {knob(34, -24, '#FFFFFF')}
        <g transform="translate(40 -76)">{notes(on)}</g>
      </g>
    ),
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    rooms: ['living'],
    cat: 'fun',
    place: 'floor',
    w: 230,
    h: 200,
    colors: ['#D99A8A', '#FFFFFF', '#C9C4D6', '#F4E1C6'],
    act: 'toggle',
    sfx: 'whoosh',
    draw: (c, on) => (
      <g>
        <Rect x={-100} y={-184} width={200} height={184} rx={4} fill={c} {...o(c)} />
        {[[-92, -166], [-40, -166], [12, -166], [60, -166], [-94, -134], [66, -134], [-94, -102], [70, -102], [-94, -70], [70, -70], [-94, -38], [70, -38]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={i < 4 ? 34 : 24} height={22} rx={5} fill={shade(c, i % 3 ? 0.14 : -0.1)} stroke={shade(c, -0.22)} strokeWidth={1.6} />
        ))}
        <path d="M -60,0 L -60,-84 A 60 60 0 0 1 60,-84 L 60,0 Z" fill="#4A3048" {...o(c, 5)} />
        {on && (
          <g className="mhs-flicker">
            <ellipse cx={0} cy={-40} rx={58} ry={54} fill="#FF9F43" opacity={0.3} />
            <path d="M -40,-14 C -50,-50 -20,-60 -18,-90 C 0,-70 10,-60 8,-40 C 18,-50 20,-70 30,-76 C 46,-50 44,-20 34,-14 Z" fill="#FF9340" />
            <path d="M -28,-14 C -34,-40 -10,-50 -8,-72 C 8,-54 18,-40 20,-14 Z" fill="#FFC23D" />
            <path d="M -12,-14 C -16,-30 -2,-36 0,-48 C 8,-38 12,-28 10,-14 Z" fill="#FFF3B0" />
          </g>
        )}
        <path d="M -40,-10 L 40,-14 M -36,-15 L 34,-6" {...o('#8B5A3C', 12)} />
        <path d="M -40,-10 L 40,-14 M -36,-15 L 34,-6" stroke="#B07A50" strokeWidth={7} strokeLinecap="round" />
        {wood(-118, -204, 236, 23, shade(c, 0.25), 7, false)}
        <g transform="translate(-74 -204)">
          <path d="M -12,-30 H 12 L 8,0 H -8 Z" fill="#8CCBFF" {...o('#8CCBFF', 2.2)} />
          <path d="M 0,-30 V -44 M -3,-32 L -10,-42 M 3,-32 L 10,-42" stroke="#4FA66A" strokeWidth={3} strokeLinecap="round" />
          <circle cx={0} cy={-46} r={5} fill="#FF7FB0" />
          <circle cx={-11} cy={-44} r={4.4} fill="#FFD54F" />
          <circle cx={11} cy={-44} r={4.4} fill="#FFFFFF" />
        </g>
      </g>
    ),
  },
  {
    id: 'teddy',
    name: 'Teddy Bear',
    rooms: ['bedroom', 'living', 'garden', 'playroom'],
    cat: 'fun',
    place: 'free',
    w: 80,
    h: 90,
    colors: ['#C98B5E', '#F7A8C8', '#FFFFFF', '#B99BFF'],
    act: 'pet',
    sfx: 'squeak',
    draw: (c, on) => (
      <g className={on ? 'mhs-hop' : undefined}>
        {[-21, 21].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={-8} rx={12} ry={11} fill={c} {...o(c, 2.5)} />
            <ellipse cx={x} cy={-9} rx={6} ry={5.6} fill={shade(c, 0.45)} />
          </g>
        ))}
        <Ellipse cx={0} cy={-27} rx={25} ry={25} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-24} rx={14} ry={15} fill={shade(c, 0.42)} />
        <path d="M 0,-38 v 24" stroke={shade(c, -0.1)} strokeWidth={1.6} strokeDasharray="4 3" />
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M ${s * 19},-42 Q ${s * 37},-34 ${s * 33},-22 Q ${s * 25},-18 ${s * 20},-28 Z`} fill={c} {...o(c, 2.5)} />
            <circle cx={s * 18} cy={-84} r={10.5} fill={c} {...o(c, 2.5)} />
            <circle cx={s * 18} cy={-83} r={5.6} fill={shade(c, 0.4)} />
          </g>
        ))}
        <Circle cx={0} cy={-66} r={24} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-58} rx={12} ry={9.5} fill={shade(c, 0.45)} />
        <ellipse cx={0} cy={-62} rx={4.6} ry={3.2} fill="#3A2230" />
        <path d="M 0,-59 v 3 M -5,-54.5 Q 0,-50.5 5,-54.5" stroke="#3A2230" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        {[-9.5, 9.5].map((x) => (
          <g key={x}>
            <circle cx={x} cy={-69} r={3.6} fill="#3A2230" />
            <circle cx={x - 1.2} cy={-70.3} r={1.2} fill="#fff" />
          </g>
        ))}
        <path d="M 0,-43 C -6,-51 -17,-49 -15,-42 C -16,-35 -6,-35 0,-43 C 6,-51 17,-49 15,-42 C 16,-35 6,-35 0,-43 Z" fill="#FF5C93" {...o('#FF5C93', 2)} />
      </g>
    ),
  },
  {
    id: 'rocking-horse',
    name: 'Rocking Horse',
    rooms: ['bedroom', 'living', 'playroom'],
    cat: 'fun',
    place: 'floor',
    w: 170,
    h: 150,
    colors: ['#FFFFFF', '#F7A8C8', '#C98B5E', '#B99BFF'],
    act: 'bounce',
    sfx: 'boing',
    draw: (c, on) => (
      <g className={on ? 'mhs-rock' : undefined}>
        <path d="M -86,-14 Q 0,14 86,-14" {...o('#C98B5E', 14)} fill="none" />
        <path d="M -86,-14 Q 0,14 86,-14" stroke="#E0A878" strokeWidth={8} fill="none" strokeLinecap="round" />
        {leg(-42, -60, 56, shade(c, -0.1), 15)}
        {leg(40, -60, 56, shade(c, -0.1), 15)}
        <path d="M -56,-78 Q -88,-74 -80,-34 Q -70,-44 -66,-56" fill="#FF7FB0" {...o('#FF7FB0', 2.4)} />
        <Path d="M -60,-70 C -62,-100 -20,-98 10,-96 C 30,-96 36,-118 44,-134 C 50,-150 78,-148 88,-128 C 98,-118 96,-104 84,-104 C 74,-104 70,-108 66,-104 C 62,-80 60,-46 30,-44 H -36 C -54,-46 -60,-56 -60,-70 Z" fill={c} {...o(c)} />
        <path d="M 50,-146 C 30,-142 26,-116 14,-100 C 26,-98 38,-104 42,-118 C 46,-128 52,-134 58,-140 Z" fill="#FF7FB0" {...o('#FF7FB0', 2.4)} />
        <path d="M 56,-146 L 60,-160 L 68,-146 Z" fill={c} {...o(c, 2.4)} />
        <circle cx={72} cy={-128} r={3.6} fill="#3A2230" />
        <circle cx={70.8} cy={-129.4} r={1.2} fill="#fff" />
        <ellipse cx={76} cy={-115} rx={5} ry={3.4} fill="#FF8FA6" opacity={0.6} />
        {puff(-36, -104, 48, 18, '#E5484D', 8)}
        <path d="M -12,-88 V -58" stroke="#B0263F" strokeWidth={5} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'music-box',
    name: 'Music Box',
    rooms: ['bedroom', 'playroom'],
    cat: 'fun',
    place: 'free',
    w: 80,
    h: 100,
    colors: ['#F7A8C8', '#B99BFF', '#9FD0FF', '#FFD27A'],
    act: 'music',
    sfx: 'musicbox',
    draw: (c, on) => (
      <g>
        <Rect x={-40} y={-44} width={80} height={44} rx={8} fill={c} {...o(c)} />
        <path d="M -40,-30 L 40,-30" stroke="#F2C14E" strokeWidth={3} />
        <g className={on ? 'mhs-turn' : undefined} transform="translate(0 -46)">
          <ellipse cx={0} cy={0} rx={14} ry={4} fill="#F2C14E" />
          <Circle cx={0} cy={-34} r={7} fill="#FBD3BC" {...o('#FBD3BC', 1.6)} />
          <Path d="M -12,-4 L 0,-26 L 12,-4 Z" fill="#FF7FB0" {...o('#FF7FB0', 1.6)} />
          <path d="M -3,-26 L -14,-36 M 3,-26 L 14,-36" stroke="#FBD3BC" strokeWidth={3} strokeLinecap="round" />
        </g>
        <g transform="translate(36 -60)">{notes(on)}</g>
      </g>
    ),
  },
  {
    id: 'ball',
    name: 'Bouncy Ball',
    rooms: ['garden', 'living', 'bedroom', 'playroom'],
    cat: 'fun',
    place: 'free',
    w: 70,
    h: 70,
    colors: ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E'],
    act: 'bounce',
    sfx: 'boing',
    draw: (c, on) => (
      <g className={on ? 'mhs-ball-bounce' : undefined}>
        <Circle cx={0} cy={-34} r={34} fill={c} {...o(c)} />
        <path d="M -34,-34 Q 0,-10 34,-34" stroke="#FFFFFF" strokeWidth={8} fill="none" />
        <path d="M -10,-66 Q 10,-34 -6,0" stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.8} />
        <circle cx={-14} cy={-52} r={6} fill="#FFFFFF" opacity={0.6} />
      </g>
    ),
  },
  {
    id: 'fish-tank',
    name: 'Fish Tank',
    rooms: ['living', 'bedroom'],
    cat: 'fun',
    place: 'free',
    w: 140,
    h: 110,
    colors: ['#9FD0FF', '#9EE6C5', '#C9B6FF'],
    act: 'pet',
    sfx: 'bubble',
    draw: (c, on) => (
      <g>
        <Rect x={-70} y={-110} width={140} height={100} rx={12} fill={c} opacity={0.85} {...o(c)} />
        <path d="M -70,-22 Q -30,-36 0,-22 Q 30,-36 70,-22 L 70,-14 L -70,-14 Z" fill="#FFE08A" />
        <path d="M -40,-20 C -46,-50 -36,-60 -40,-80 M -30,-20 C -24,-46 -34,-56 -28,-70" stroke="#4FB86A" strokeWidth={5} fill="none" strokeLinecap="round" />
        <g className="mhs-swim">
          <Path d="M 0,-70 C 10,-80 30,-80 34,-70 C 30,-60 10,-60 0,-70 Z M 0,-70 L -10,-78 L -10,-62 Z" fill="#FF9F43" {...o('#FF9F43', 1.6)} />
          <circle cx={26} cy={-72} r={2} fill="#3A2230" />
        </g>
        <g className="mhs-swim mhs-swim2">
          <Path d="M 20,-40 C 28,-48 42,-48 46,-40 C 42,-32 28,-32 20,-40 Z M 20,-40 L 12,-46 L 12,-34 Z" fill="#FF7FB0" {...o('#FF7FB0', 1.6)} />
        </g>
        {on && (
          <g className="mhs-float" fill="none" stroke="#FFFFFF" strokeWidth={2}>
            <circle cx={30} cy={-90} r={5} />
            <circle cx={40} cy={-104} r={3.5} />
          </g>
        )}
        <rect x={-74} y={-14} width={148} height={14} rx={5} fill="#5A4E78" />
      </g>
    ),
  },
  {
    id: 'dollhouse',
    name: 'Tiny Dollhouse',
    rooms: ['bedroom', 'playroom'],
    cat: 'fun',
    place: 'floor',
    w: 140,
    h: 150,
    colors: ['#FFB8D6', '#C9B6FF', '#9FD0FF', '#FFE08A'],
    act: 'open',
    sfx: 'sparkle',
    draw: (c, on) => (
      <g>
        <Rect x={-60} y={-100} width={120} height={100} rx={4} fill={c} {...o(c)} />
        {on ? (
          <g>
            <rect x={-52} y={-94} width={104} height={86} rx={3} fill="#FFF6FB" />
            <rect x={-52} y={-94} width={50} height={42} fill="#E6DEFF" />
            <rect x={-52} y={-50} width={104} height={42} fill="#FFEFC9" />
            <path d="M -52,-51 L 52,-51 M -1,-94 V -51" stroke={ink(c)} strokeWidth={3.4} />
            {puff(-46, -68, 38, 16, '#FF7FB0', 6)}
            {puff(8, -28, 38, 20, '#7EC8FF', 7)}
            <circle cx={26} cy={-76} r={9} fill="#FFD54F" {...o('#FFD54F', 2)} />
            <path d="M -38,-9 V -24 H -18 V -9" stroke="#C98B5E" strokeWidth={4} fill="none" strokeLinejoin="round" />
          </g>
        ) : (
          <g>
            {[-40, 14].map((x) => (
              <g key={x}>
                <rect x={x} y={-84} width={26} height={26} rx={4} fill="#CDEBFF" stroke="#fff" strokeWidth={4} />
                <path d={`M ${x + 13},-84 v 26 M ${x},-71 h 26`} stroke="#fff" strokeWidth={2.6} />
                <path d={`M ${x - 4},-55 h 34`} stroke="#4FA66A" strokeWidth={6} strokeLinecap="round" />
                <circle cx={x + 5} cy={-58} r={3.4} fill="#FF7FB0" />
                <circle cx={x + 20} cy={-58} r={3.4} fill="#FFD54F" />
              </g>
            ))}
            <Path d="M -14,0 L -14,-32 A 14 14 0 0 1 14,-32 L 14,0 Z" fill="#FF7FB0" {...o('#FF7FB0', 2.4)} />
            <circle cx={8} cy={-18} r={2.4} fill="#FFE97A" />
          </g>
        )}
        <Path d="M -74,-96 L 0,-154 L 74,-96 Z" fill="#7C5CFF" {...o('#7C5CFF')} />
        <path d="M -50,-112 q 8,7 16,0 q 8,7 16,0 q 8,7 16,0 q 8,7 16,0 q 8,7 16,0 q 8,7 16,0 M -24,-130 q 8,7 16,0 q 8,7 16,0 q 8,7 16,0" stroke="#5A3DD6" strokeWidth={2.4} fill="none" />
        <path transform="translate(0 -158) scale(1.4)" d="M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z" fill="#FF7FB0" {...o('#FF7FB0', 1.4)} />
      </g>
    ),
  },
  // ======================= KITCHEN ========================
  {
    id: 'fridge',
    name: 'Fridge',
    rooms: ['kitchen'],
    cat: 'kitchen',
    place: 'floor',
    w: 130,
    h: 250,
    colors: METAL,
    act: 'open',
    sfx: 'fridge',
    draw: (c, on) => (
      <g>
        <Rect x={-65} y={-250} width={130} height={244} rx={20} fill={c} {...o(c)} />
        {leg(-48, -8, 8, '#8B8FA8', 12)}
        {leg(48, -8, 8, '#8B8FA8', 12)}
        {on ? (
          <g>
            <rect x={-56} y={-240} width={112} height={224} rx={12} fill="#E8F6FF" />
            {[-180, -122, -64].map((y) => (
              <path key={y} d={`M -56,${y} H 56`} stroke="#B8DDF2" strokeWidth={5} />
            ))}
            <Rect x={-46} y={-222} width={24} height={40} rx={5} fill="#FFFFFF" {...o('#C9DDF2', 2)} />
            <path d="M -46,-206 h 24" stroke="#7EC8FF" strokeWidth={8} />
            <Circle cx={6} cy={-197} r={15} fill="#EC4A52" {...o('#E5484D', 2)} />
            <Circle cx={36} cy={-195} r={13} fill="#8FE07E" {...o('#7ED97E', 2)} />
            <Path d="M -42,-125 H 30 L 24,-156 H -36 Z" fill="#FFD27A" {...o('#FFD27A', 2)} />
            <circle cx={-18} cy={-140} r={4} fill="#E8A83A" />
            <circle cx={2} cy={-144} r={3} fill="#E8A83A" />
            <Circle cx={-24} cy={-81} r={15} fill="#FF9F43" {...o('#FF9F43', 2)} />
            <Path d="M 2,-67 H 42 L 38,-98 H 6 Z" fill="#FF7FB0" {...o('#FF7FB0', 2)} />
            <path d="M -36,-22 q -6,-28 6,-30 q 12,2 6,30 Z M -10,-22 q -6,-28 6,-30 q 12,2 6,30 Z" fill="#FF9340" {...o('#FF8A3D', 2)} />
            <Path d="M -65,-246 L -120,-232 L -120,-14 L -65,-8 Z" fill={shade(c, -0.04)} {...o(c)} />
          </g>
        ) : (
          <g>
            <path d="M -65,-168 H 65" stroke={ink(c)} strokeWidth={2.6} />
            {[[-228, 42], [-150, 62]].map(([y, h]) => (
              <rect key={y} x={42} y={y} width={10} height={h} rx={5} fill="#E3E8F2" {...o('#B8C4D8', 2)} />
            ))}
            {shine('M -46,-230 L -46,-190')}
            {shine('M -46,-148 L -46,-128')}
            <path transform="translate(-26 -96) scale(2)" d="M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z" fill="#FF5C93" />
            <g transform="rotate(-7 8 -90)">
              <rect x={-8} y={-110} width={34} height={40} rx={2} fill="#FFFFFF" {...o('#D8D0EA', 1.8)} />
              <circle cx={18} cy={-101} r={4} fill="#FFD54F" />
              <path d="M -4,-76 q 7,-12 13,-2 q 6,-10 13,2 Z" fill="#7ED97E" />
              <circle cx={9} cy={-112} r={4} fill="#4F9DF2" />
            </g>
            <Star x={-28} y={-58} c="#FFD54F" s={1.4} />
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'oven',
    name: 'Oven',
    rooms: ['kitchen'],
    cat: 'kitchen',
    place: 'floor',
    w: 140,
    h: 160,
    colors: METAL,
    act: 'cook',
    sfx: 'ding',
    draw: (c, on) => (
      <g>
        <Rect x={-70} y={-150} width={140} height={150} rx={12} fill={c} {...o(c)} />
        <rect x={-70} y={-160} width={140} height={16} rx={6} fill="#5A4E78" />
        {[-44, -16, 16, 44].map((x) => (
          <circle key={x} cx={x} cy={-152} r={4} fill={on ? '#FF6B4A' : '#8B8FA8'} />
        ))}
        {[-40, -14, 14, 40].map((x) => knob(x, -132, '#FFFFFF'))}
        {on ? (
          <g>
            <rect x={-56} y={-116} width={112} height={92} rx={8} fill="#FFB84D" />
            <Rect x={-60} y={-24} width={120} height={60} rx={8} fill={shade(c, -0.05)} {...o(c)} transform="translate(0 4) skewX(-10)" />
            <g transform="translate(0 -66)">
              <Path d="M -30,10 L 30,10 L 26,-8 L -26,-8 Z" fill="#C98B5E" {...o('#C98B5E', 2)} />
              <Path d="M -26,-8 C -26,-24 26,-24 26,-8 Z" fill="#FFF6E6" {...o('#E8DCC4', 2)} />
              <circle cx={0} cy={-22} r={5} fill="#E5484D" />
            </g>
            <g className="mhs-float" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.7} strokeLinecap="round">
              <path d="M -20,-150 q 6,-10 0,-20 q -6,-10 0,-20" />
              <path d="M 10,-150 q 6,-10 0,-20 q -6,-10 0,-20" />
            </g>
          </g>
        ) : (
          <g>
            <Rect x={-56} y={-116} width={112} height={92} rx={8} fill="#3B3440" {...o('#3B3440', 2.5)} />
            <rect x={-40} y={-104} width={80} height={40} rx={6} fill="#5A5468" />
            <rect x={-44} y={-122} width={88} height={8} rx={4} fill={shade(c, -0.25)} />
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'counter',
    name: 'Counter',
    rooms: ['kitchen', 'bathroom'],
    cat: 'kitchen',
    place: 'floor',
    w: 180,
    h: 120,
    colors: ['#FFFFFF', '#9FD0FF', '#F7A8C8', '#B8E0B0', '#FFE08A', '#C9B6FF'],
    act: 'open',
    sfx: 'door',
    draw: (c, on) => (
      <g>
        <Rect x={-90} y={-110} width={180} height={110} rx={6} fill={c} {...o(c)} />
        <Rect x={-96} y={-124} width={192} height={18} rx={6} fill="#E8E2F2" {...o('#E8E2F2')} />
        {on ? (
          <g>
            <rect x={-80} y={-98} width={76} height={88} rx={6} fill="#6E4E8A" />
            <rect x={4} y={-98} width={76} height={88} rx={6} fill="#6E4E8A" />
            <path d="M -76,-56 L -8,-56 M 8,-56 L 76,-56" stroke="#C9C4D6" strokeWidth={4} />
            <rect x={-70} y={-86} width={22} height={28} rx={4} fill="#FFD27A" />
            <circle cx={-26} cy={-72} r={12} fill="#FF7FB0" />
            <rect x={20} y={-50} width={40} height={36} rx={4} fill="#7EC8FF" />
          </g>
        ) : (
          <g>
            <rect x={-80} y={-98} width={76} height={88} rx={6} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
            <rect x={4} y={-98} width={76} height={88} rx={6} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
            {knob(-14, -60)}
            {knob(14, -60)}
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'kitchen-sink',
    name: 'Kitchen Sink',
    rooms: ['kitchen'],
    cat: 'kitchen',
    place: 'floor',
    w: 180,
    h: 170,
    colors: ['#FFFFFF', '#9FD0FF', '#F7A8C8', '#B8E0B0', '#FFE08A'],
    act: 'toggle',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <Rect x={-90} y={-110} width={180} height={110} rx={6} fill={c} {...o(c)} />
        <Rect x={-96} y={-124} width={192} height={18} rx={6} fill="#E8E2F2" {...o('#E8E2F2')} />
        <rect x={-50} y={-126} width={100} height={10} rx={4} fill="#B8C4D8" />
        <path d="M 30,-124 L 30,-160 Q 30,-170 16,-170 L 4,-170" stroke="#B8C4D8" strokeWidth={8} fill="none" strokeLinecap="round" />
        {knob(44, -134, '#FFFFFF')}
        {on && <path className="mhs-pour" d="M 2,-166 L 2,-124" stroke="#7EC8FF" strokeWidth={7} strokeLinecap="round" />}
        <rect x={-80} y={-98} width={160} height={88} rx={6} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
        <path d="M 0,-98 L 0,-10" stroke={shade(c, -0.12)} strokeWidth={3} />
        <Rect x={-74} y={-144} width={30} height={20} rx={3} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
        <Ellipse cx={-59} cy={-150} rx={12} ry={6} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
      </g>
    ),
  },
  {
    id: 'toaster',
    name: 'Toaster',
    rooms: ['kitchen'],
    cat: 'kitchen',
    place: 'free',
    w: 90,
    h: 80,
    colors: ['#FF8A73', '#9FD0FF', '#FFE08A', '#F7A8C8', '#D9DCE6'],
    act: 'toggle',
    sfx: 'pop',
    draw: (c, on) => (
      <g>
        <g className={on ? 'mhs-toast-up' : undefined}>
          <Rect x={-30} y={on ? -96 : -70} width={24} height={40} rx={8} fill="#E8B46A" {...o('#E8B46A', 2)} />
          <Rect x={6} y={on ? -92 : -70} width={24} height={40} rx={8} fill="#E8B46A" {...o('#E8B46A', 2)} />
        </g>
        <Rect x={-45} y={-62} width={90} height={62} rx={18} fill={c} {...o(c)} />
        <rect x={36} y={-40} width={14} height={8} rx={3} fill="#5A4E78" />
        {shine('M -30,-48 L -30,-20')}
      </g>
    ),
  },
  {
    id: 'cake-stand',
    name: 'Cake Stand',
    rooms: ['kitchen', 'living', 'garden'],
    cat: 'kitchen',
    place: 'free',
    w: 100,
    h: 100,
    colors: ['#FFB8D6', '#FFE08A', '#C9B6FF', '#FFFFFF'],
    draw: (c) => (
      <g>
        <Path d="M -24,0 L 24,0 L 6,-10 L 6,-30 L -6,-30 L -6,-10 Z" fill="#E8E2F2" {...o('#E8E2F2', 2)} />
        <Ellipse cx={0} cy={-32} rx={50} ry={8} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
        <Rect x={-38} y={-80} width={76} height={46} rx={10} fill={c} {...o(c)} />
        <Path d="M -38,-70 Q -30,-60 -22,-70 Q -14,-60 -6,-70 Q 2,-60 10,-70 Q 18,-60 26,-70 Q 32,-62 38,-70 L 38,-80 L -38,-80 Z" fill="#FFFFFF" {...o('#E8E0F0', 1.6)} />
        <Circle cx={0} cy={-88} r={8} fill="#E5484D" {...o('#E5484D', 2)} />
        <path d="M 0,-96 Q 4,-104 10,-102" stroke="#4FA66A" strokeWidth={2} fill="none" />
      </g>
    ),
  },
  {
    id: 'fruit-bowl',
    name: 'Fruit Bowl',
    rooms: ['kitchen', 'living'],
    cat: 'kitchen',
    place: 'free',
    w: 100,
    h: 70,
    colors: ['#9FD0FF', '#FFFFFF', '#F7A8C8', '#FFE08A'],
    draw: (c) => (
      <g>
        <Circle cx={-20} cy={-40} r={16} fill="#E5484D" {...o('#E5484D', 2.5)} />
        <Circle cx={14} cy={-44} r={16} fill="#FF9F43" {...o('#FF9F43', 2.5)} />
        <Path d="M -10,-52 C 10,-80 40,-70 40,-50 C 30,-60 10,-62 -10,-52 Z" fill="#FFE14D" {...o('#FFE14D', 2.5)} />
        <Circle cx={-2} cy={-30} r={10} fill="#9C6BD6" {...o('#9C6BD6', 2)} />
        <Path d="M -50,-32 Q 0,-26 50,-32 Q 44,0 0,0 Q -44,0 -50,-32 Z" fill={c} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'kettle',
    name: 'Tea Pot',
    rooms: ['kitchen', 'living', 'garden'],
    cat: 'kitchen',
    place: 'free',
    w: 90,
    h: 80,
    colors: ['#FFFFFF', '#F7A8C8', '#9FD0FF', '#FFE08A'],
    act: 'toggle',
    sfx: 'whistle',
    draw: (c, on) => (
      <g>
        {on && (
          <g className="mhs-float" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.8} strokeLinecap="round">
            <path d="M 46,-62 q 6,-10 0,-20 q -6,-10 0,-20" />
          </g>
        )}
        <Path d="M 30,-34 L 50,-58 L 44,-30 Z" fill={c} {...o(c, 2.5)} />
        <path d="M -34,-40 C -54,-40 -54,-14 -34,-16" stroke={ink(c)} strokeWidth={7} fill="none" />
        <Path d="M -36,0 C -46,-40 -30,-62 0,-62 C 30,-62 46,-40 36,0 Z" fill={c} {...o(c)} />
        <Circle cx={0} cy={-66} r={7} fill={shade(c, -0.15)} {...o(c, 2)} />
        <g fill="#FF7FB0">
          <circle cx={-12} cy={-30} r={5} />
          <circle cx={10} cy={-22} r={5} />
        </g>
      </g>
    ),
  },
  // ======================= BATH ===========================
  {
    id: 'bathtub',
    name: 'Bubble Bath',
    rooms: ['bathroom'],
    cat: 'bath',
    place: 'floor',
    w: 300,
    h: 160,
    colors: ['#FFFFFF', '#F7A8C8', '#9FD0FF', '#B8E0B0', '#FFE08A'],
    act: 'bathe',
    sfx: 'splash',
    seats: [{ x: 10, y: -20 }],
    draw: (c) => (
      <g>
        <path d="M 120,-104 L 120,-158 Q 120,-172 106,-172 L 92,-172" {...o('#B8C4D8', 13)} fill="none" />
        <path d="M 120,-104 L 120,-158 Q 120,-172 106,-172 L 92,-172" stroke="#DCE4F0" strokeWidth={7.5} fill="none" strokeLinecap="round" />
        <path d="M -150,-104 L 150,-104 L 140,-20 Q 136,-4 120,-4 L -120,-4 Q -136,-4 -140,-20 Z" fill={shade(c, -0.12)} />
        <ellipse cx={0} cy={-104} rx={144} ry={12} fill="#9FD8FF" />
      </g>
    ),
    front: (c, on) => (
      <g>
        <g fill="#FFFFFF" className={on ? 'mhs-bubbles' : undefined}>
          {[-126, -100, -72, -44, -16, 12, 40, 68, 96, 122].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={-110 + (i % 2) * 7} r={19 - (i % 3) * 3} {...o('#C9DDF2', 2)} />
              <path d={`M ${x - 9},${-113 + (i % 2) * 7} q 2,-8 9,-8`} stroke="#E6F2FF" strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
        {[-116, 116].map((x) => (
          <path key={x} d={`M ${x - 13},-6 C ${x - 20},4 ${x - 16},15 ${x},15 C ${x + 16},15 ${x + 20},4 ${x + 13},-6 Z`} fill="#F2C14E" {...o('#F2C14E', 2.4)} />
        ))}
        <Path d="M -152,-98 C -152,-40 -136,0 -112,0 H 112 C 136,0 152,-40 152,-98 Z" fill={c} {...o(c)} />
        {puff(-162, -110, 324, 20, c, 10)}
        <path d="M -132,-74 C -128,-48 -120,-30 -110,-20" stroke="#fff" strokeWidth={7} opacity={0.7} fill="none" strokeLinecap="round" />
        {[-54, 0, 54].map((x, i) => (
          <Star key={x} x={x} y={-48} c={i === 1 ? '#FFD54F' : c === '#FFFFFF' ? '#B9DDF7' : '#FFFFFF'} s={1.4} />
        ))}
      </g>
    ),
  },
  {
    id: 'shower',
    name: 'Shower',
    rooms: ['bathroom'],
    cat: 'bath',
    place: 'floor',
    w: 170,
    h: 320,
    colors: ['#9FD0FF', '#F7A8C8', '#B8E0B0', '#FFE08A', '#C9B6FF'],
    act: 'toggle',
    sfx: 'water',
    draw: (_c, on) => (
      <g>
        <Rect x={-85} y={-320} width={170} height={320} rx={10} fill="#EAF6FF" opacity={0.6} {...o('#B8D8EC', 3)} />
        <path d="M 60,-320 L 60,-270 Q 60,-260 50,-260 L 20,-260" stroke="#B8C4D8" strokeWidth={7} fill="none" />
        <Ellipse cx={14} cy={-256} rx={24} ry={8} fill="#B8C4D8" {...o('#B8C4D8', 2)} />
        {on && (
          <g className="mhs-rain" stroke="#7EC8FF" strokeWidth={3} strokeLinecap="round" opacity={0.8}>
            {[-6, 4, 14, 24, 34].map((x, i) => (
              <path key={x} d={`M ${x - 4 + i * 2},-244 L ${x - 10 + i * 4},-20`} strokeDasharray="10 16" />
            ))}
          </g>
        )}
        <Rect x={-85} y={-14} width={170} height={14} rx={6} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
      </g>
    ),
    front: (c) => (
      <g>
        <Path d="M -85,-320 Q -60,-200 -80,-20 L -40,-20 Q -30,-200 -50,-320 Z" fill={c} opacity={0.85} {...o(c, 2.5)} />
        <path d="M -90,-322 L 90,-322" stroke="#B8C4D8" strokeWidth={6} strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'bath-sink',
    name: 'Basin',
    rooms: ['bathroom'],
    cat: 'bath',
    place: 'floor',
    w: 110,
    h: 140,
    colors: ['#FFFFFF', '#F7A8C8', '#9FD0FF', '#B8E0B0'],
    act: 'toggle',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <Path d="M -16,0 L -12,-80 L 12,-80 L 16,0 Z" fill={c} {...o(c)} />
        <Path d="M -55,-110 L 55,-110 Q 52,-74 0,-74 Q -52,-74 -55,-110 Z" fill={c} {...o(c)} />
        <path d="M 0,-110 L 0,-130 Q 0,-138 -10,-138" stroke="#B8C4D8" strokeWidth={7} fill="none" strokeLinecap="round" />
        {on && <path className="mhs-pour" d="M -12,-134 L -12,-108" stroke="#7EC8FF" strokeWidth={6} strokeLinecap="round" />}
        {knob(18, -116, '#FFFFFF')}
      </g>
    ),
  },
  {
    id: 'toilet',
    name: 'Toilet',
    rooms: ['bathroom'],
    cat: 'bath',
    place: 'floor',
    w: 100,
    h: 160,
    colors: ['#FFFFFF', '#F7A8C8', '#9FD0FF'],
    act: 'sit',
    seats: [{ x: 0, y: -18 }],
    sfx: 'flush',
    draw: (c) => (
      <g>
        <Rect x={-36} y={-160} width={72} height={70} rx={10} fill={c} {...o(c)} />
        <rect x={20} y={-150} width={14} height={8} rx={3} fill="#B8C4D8" />
        <Path d="M -24,0 L -20,-40 L 20,-40 L 24,0 Z" fill={c} {...o(c)} />
        <Ellipse cx={0} cy={-62} rx={48} ry={24} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-66} rx={36} ry={14} fill={shade(c, -0.1)} />
      </g>
    ),
  },
  {
    id: 'towel-rack',
    name: 'Towels',
    rooms: ['bathroom'],
    cat: 'bath',
    place: 'wall',
    w: 150,
    h: 110,
    colors: ['#F7A8C8', '#9FD0FF', '#FFE08A', '#B8E0B0', '#C9B6FF'],
    draw: (c) => (
      <g>
        <path d="M -76,-100 L 76,-100" stroke="#B8C4D8" strokeWidth={7} strokeLinecap="round" />
        <Path d="M -60,-100 L -10,-100 L -14,0 L -56,0 Z" fill={c} {...o(c)} />
        <path d="M -56,-20 L -14,-20" stroke="#FFFFFF" strokeWidth={5} />
        <Path d="M 8,-100 L 60,-100 L 58,-30 L 10,-30 Z" fill={shade(c, 0.3)} {...o(c)} />
        <path d="M 10,-46 L 58,-46" stroke={c} strokeWidth={5} />
      </g>
    ),
  },
  {
    id: 'mirror-cabinet',
    name: 'Mirror',
    rooms: ['bathroom', 'bedroom'],
    cat: 'wall',
    place: 'wall',
    w: 120,
    h: 140,
    colors: ['#FFFFFF', '#F2C14E', '#F7A8C8', '#9FD0FF'],
    draw: (c) => (
      <g>
        <Rect x={-60} y={-140} width={120} height={140} rx={60} fill={c} {...o(c)} />
        <rect x={-48} y={-128} width={96} height={116} rx={48} fill="#D6F1FF" />
        <path d="M -22,-96 L 4,-118 M -20,-74 L 18,-108" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" opacity={0.8} />
      </g>
    ),
  },
  {
    id: 'duck',
    name: 'Rubber Duck',
    rooms: ['bathroom', 'garden'],
    cat: 'bath',
    place: 'free',
    w: 60,
    h: 50,
    colors: ['#FFE14D', '#FF7FB0', '#7EC8FF'],
    act: 'pet',
    sfx: 'squeak',
    draw: (c, on) => (
      <g className={on ? 'mhs-hop' : undefined}>
        <Path d="M -28,-14 C -30,-34 0,-30 6,-26 C 6,-50 34,-52 34,-30 C 34,-22 28,-18 24,-16 C 30,-10 28,0 0,0 C -24,0 -28,-6 -28,-14 Z" fill={c} {...o(c, 2.5)} />
        <Path d="M 32,-34 L 44,-30 L 32,-26 Z" fill="#FF9F43" {...o('#FF9F43', 1.6)} />
        <circle cx={24} cy={-36} r={3} fill="#3A2230" />
        <path d="M -16,-16 Q -6,-6 6,-14" stroke={shade(c, -0.25)} strokeWidth={2.4} fill="none" />
      </g>
    ),
  },
  {
    id: 'laundry',
    name: 'Laundry Basket',
    rooms: ['bathroom', 'bedroom'],
    cat: 'bath',
    place: 'floor',
    w: 90,
    h: 90,
    colors: ['#E8C39E', '#FFFFFF', '#9FD0FF', '#F7A8C8'],
    draw: (c) => (
      <g>
        <Path d="M -30,-80 Q -20,-100 0,-86 Q 20,-104 34,-80" fill="#FF7FB0" {...o('#FF7FB0', 2.5)} />
        <Path d="M -44,-80 L 44,-80 L 36,0 L -36,0 Z" fill={c} {...o(c)} />
        {[-60, -40, -20].map((y) => (
          <path key={y} d={`M -40,${y} L 40,${y}`} stroke={shade(c, -0.15)} strokeWidth={3} />
        ))}
      </g>
    ),
  },
  // ======================= PLANTS =========================
  {
    id: 'plant',
    name: 'Flower Pot',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom', 'garden'],
    cat: 'plants',
    place: 'free',
    w: 90,
    h: 140,
    colors: ['#FF8A73', '#9FD0FF', '#F7A8C8', '#FFFFFF', '#FFD27A'],
    act: 'water',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <g transform="translate(0 -60)">{plantLeaves('#FF7FB0', on)}</g>
        {pot(c)}
      </g>
    ),
  },
  {
    id: 'big-plant',
    name: 'Big Leafy Plant',
    rooms: ['living', 'kitchen', 'bathroom', 'bedroom'],
    cat: 'plants',
    place: 'floor',
    w: 140,
    h: 220,
    colors: ['#FFFFFF', '#C98B5E', '#9FD0FF', '#F7A8C8'],
    act: 'water',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <g className={on ? 'mhs-grow' : undefined}>
          {[-60, -30, 0, 30, 60, -45, 45].map((a, i) => (
            <path key={i} d="M 0,0 C -40,-40 -40,-100 0,-140 C 40,-100 40,-40 0,0 Z" fill={i % 2 ? '#4FA66A' : '#5DBB6E'} {...o('#4FA66A', 2.5)} transform={`translate(0 -70) rotate(${a}) scale(${i > 4 ? 0.8 : 1})`} />
          ))}
        </g>
        {pot(c, 80, 72)}
      </g>
    ),
  },
  {
    id: 'cactus',
    name: 'Cactus',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'plants',
    place: 'free',
    w: 70,
    h: 110,
    colors: ['#F7A8C8', '#FFD27A', '#9FD0FF', '#FFFFFF'],
    act: 'water',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <path d="M -12,-62 H -24 Q -31,-62 -31,-70 V -86 M 12,-52 H 22 Q 29,-52 29,-60 V -78" {...o('#4FA66A', 17)} fill="none" />
        <path d="M -12,-62 H -24 Q -31,-62 -31,-70 V -86 M 12,-52 H 22 Q 29,-52 29,-60 V -78" stroke="#62C06D" strokeWidth={12} fill="none" strokeLinecap="round" />
        <Rect x={-16} y={-112} width={32} height={84} rx={16} fill="#62C06D" {...o('#4FA66A', 2.6)} />
        <path d="M -5,-100 V -44 M 5,-104 V -44" stroke="#4FA66A" strokeWidth={2} opacity={0.6} />
        <path d="M -10,-84 l -3,-3 M 10,-74 l 3,-3 M -10,-62 l -3,-3 M 0,-90 v -4 M 0,-66 v -4 M -31,-78 l -3,-3 M 29,-68 l 3,-3" stroke="#E6FBDD" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M -6,-72 q 1.5,2 3,0 M 3,-72 q 1.5,2 3,0 M -3,-66 q 3,3 6,0" stroke="#2F6E3E" strokeWidth={2} fill="none" strokeLinecap="round" />
        {on && (
          <g transform="translate(0 -114)">
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={0} cy={-7} rx={5.6} ry={8} fill="#FF7FB0" {...o('#FF7FB0', 1.4)} transform={`rotate(${r})`} />
            ))}
            <circle r={4.6} fill="#FFE14D" />
          </g>
        )}
        {pot(c, 50, 36)}
      </g>
    ),
  },
  // ======================= WALL ===========================
  {
    id: 'picture',
    name: 'Picture',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'wall',
    place: 'wall',
    w: 120,
    h: 100,
    colors: ['#F2C14E', '#FFFFFF', '#F7A8C8', '#8B5A3C', '#9FD0FF'],
    draw: (c) => (
      <g>
        <rect x={-55} y={-95} width={120} height={100} rx={8} fill={SH} opacity={0.13} />
        <Rect x={-60} y={-100} width={120} height={100} rx={9} fill={c} {...o(c)} />
        <rect x={-54} y={-94} width={108} height={88} rx={5} fill="none" stroke="#fff" strokeWidth={2.4} opacity={0.55} />
        <rect x={-47} y={-87} width={94} height={74} rx={3} fill="#BFE6FF" stroke={ink(c)} strokeWidth={2} />
        <circle cx={26} cy={-69} r={10} fill="#FFE14D" />
        <ellipse cx={-20} cy={-72} rx={15} ry={6} fill="#fff" />
        <path d="M -46,-36 Q -26,-60 -4,-40 Q 18,-62 46,-34 V -14 H -46 Z" fill="#A5E39B" />
        <path d="M -46,-24 Q -10,-40 46,-20 V -14 H -46 Z" fill="#6CC96F" />
        <path d="M -10,-26 v -10 l 9,-8 9,8 v 10 Z" fill="#FF9FC3" />
        <path d="M -13,-35 l 12,-11 12,11 Z" fill="#E5576F" />
      </g>
    ),
  },
  {
    id: 'portrait',
    name: 'Flower Painting',
    rooms: ['living', 'bedroom', 'kitchen'],
    cat: 'wall',
    place: 'wall',
    w: 90,
    h: 120,
    colors: ['#FFFFFF', '#F2C14E', '#F7A8C8', '#B99BFF'],
    draw: (c) => (
      <g>
        <rect x={-40} y={-115} width={90} height={120} rx={8} fill={SH} opacity={0.13} />
        <Rect x={-45} y={-120} width={90} height={120} rx={9} fill={c} {...o(c)} />
        <rect x={-34} y={-109} width={68} height={98} rx={3} fill="#FFF0F6" stroke={ink(c)} strokeWidth={2} />
        <path d="M -2,-38 Q 4,-56 0,-74 M -8,-38 Q -16,-50 -18,-60 M 6,-38 Q 14,-48 17,-56" stroke="#4FA66A" strokeWidth={4} fill="none" strokeLinecap="round" />
        {([[0, -82, '#FF7FB0', 1], [-19, -66, '#FFC23D', 0.7], [18, -62, '#B99BFF', 0.7]] as const).map(([x, y, col, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <ellipse key={r} cx={0} cy={-9} rx={6} ry={9} fill={col} stroke={ink(col)} strokeWidth={1.2} transform={`rotate(${r})`} />
            ))}
            <circle r={5.6} fill="#FFF3B0" />
          </g>
        ))}
        <Path d="M -14,-42 H 14 L 10,-17 H -10 Z" fill="#7EC8FF" {...o('#7EC8FF', 2.2)} />
      </g>
    ),
  },
  {
    id: 'clock',
    name: 'Clock',
    rooms: ['living', 'kitchen', 'bedroom'],
    cat: 'wall',
    place: 'wall',
    w: 90,
    h: 90,
    colors: ['#FF8A73', '#9FD0FF', '#F7A8C8', '#FFE08A', '#B99BFF'],
    draw: (c) => (
      <g transform="translate(0 -45)">
        <circle cx={4} cy={5} r={45} fill={SH} opacity={0.13} />
        {[-1, 1].map((s) => (
          <circle key={s} cx={s * 27} cy={-40} r={11} fill={shade(c, 0.15)} {...o(c, 2.5)} />
        ))}
        <Circle r={45} fill={c} {...o(c)} />
        <circle r={35} fill="#FFFDF8" stroke={ink(c)} strokeWidth={2} />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={Math.sin((i * Math.PI) / 6) * 28} cy={-Math.cos((i * Math.PI) / 6) * 28} r={i % 3 ? 1.6 : 3.2} fill={i % 3 ? '#B8B0CC' : c === '#FFE08A' ? '#F2A33A' : c} />
        ))}
        <g className="mhs-clock-hand">
          <path d="M 0,0 L 0,-24" stroke="#5A4E78" strokeWidth={3.4} strokeLinecap="round" />
        </g>
        <path d="M 0,0 L 14,6" stroke="#5A4E78" strokeWidth={4.4} strokeLinecap="round" />
        <circle r={4.4} fill="#FF5C93" />
      </g>
    ),
  },
  {
    id: 'window',
    name: 'Window',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'wall',
    place: 'wall',
    w: 180,
    h: 180,
    colors: ['#F7A8C8', '#9FD0FF', '#FFE08A', '#B8E0B0', '#C9B6FF', '#FFFFFF'],
    act: 'toggle',
    sfx: 'whoosh',
    draw: (c, on) => (
      <g>
        <rect x={-74} y={-176} width={148} height={158} rx={12} fill="#FFFFFF" {...o('#DCD2EC')} />
        <rect x={-61} y={-163} width={122} height={134} rx={5} fill="url(#mhs-day)" />
        <circle cx={34} cy={-134} r={22} fill="#FFF3A8" opacity={0.6} />
        <circle cx={34} cy={-134} r={14} fill="#FFE14D" />
        <path d="M -46,-118 q 2,-12 14,-10 q 8,-10 18,0 q 12,0 10,10 Z" fill="#fff" />
        <path d="M -61,-60 Q -24,-86 10,-62 Q 40,-80 61,-58 V -29 H -61 Z" fill="#A5E39B" />
        <path d="M -61,-44 Q -10,-64 61,-42 V -29 H -61 Z" fill="#6CC96F" />
        <path d="M 0,-164 V -28 M -62,-98 H 62" stroke="#DCD2EC" strokeWidth={9} />
        <path d="M 0,-164 V -28 M -62,-98 H 62" stroke="#fff" strokeWidth={5.5} />
        <path d="M -40,-163 L -61,-120 V -90 L -18,-163 Z" fill="#fff" opacity={0.3} />
        <rect x={-86} y={-27} width={172} height={15} rx={6} fill="#fff" {...o('#DCD2EC', 2.5)} />
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            {on ? (
              <g>
                <Path d="M 1,-180 H 88 C 90,-120 90,-60 88,-14 Q 74,-6 60,-14 Q 46,-6 31,-14 Q 16,-6 1,-14 Z" fill={c} {...o(c, 2.6)} />
                <path d="M 18,-176 V -14 M 38,-176 V -12 M 60,-176 V -18 M 76,-176 V -12" stroke={shade(c, -0.18)} strokeWidth={2.4} />
              </g>
            ) : (
              <g>
                <Path d="M 28,-180 C 34,-150 46,-126 66,-104 C 58,-82 55,-54 57,-14 Q 72,-6 88,-14 C 92,-70 90,-130 88,-180 Z" fill={c} {...o(c, 2.6)} />
                <path d="M 44,-176 C 52,-146 62,-124 74,-108 M 66,-176 C 70,-150 76,-126 82,-110 M 76,-92 C 72,-66 73,-40 74,-13" stroke={shade(c, -0.18)} strokeWidth={2.4} fill="none" strokeLinecap="round" />
                <path d="M 62,-107 Q 76,-97 90,-104" stroke="#FFE08A" strokeWidth={7} fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        ))}
        <path d="M -92,-182 H 92" {...o('#C98B5E', 10)} />
        <path d="M -92,-182 H 92" stroke="#E0A878" strokeWidth={5.5} strokeLinecap="round" />
        {[-96, 96].map((x) => (
          <circle key={x} cx={x} cy={-182} r={8} fill="#E0A878" {...o('#C98B5E', 2.5)} />
        ))}
      </g>
    ),
  },
  {
    id: 'shelf',
    name: 'Wall Shelf',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'wall',
    place: 'wall',
    w: 160,
    h: 80,
    colors: WOOD,
    draw: (c) => (
      <g>
        <Rect x={-80} y={-14} width={160} height={14} rx={5} fill={c} {...o(c)} />
        <path d="M -60,0 L -60,14 M 60,0 L 60,14" stroke={shade(c, -0.2)} strokeWidth={6} />
        <Rect x={-66} y={-54} width={24} height={40} rx={5} fill="#FFD27A" {...o('#FFD27A', 2)} />
        <Rect x={-38} y={-46} width={20} height={32} rx={5} fill="#FF7FB0" {...o('#FF7FB0', 2)} />
        <Circle cx={10} cy={-30} r={16} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
        <Path d="M 40,-14 L 40,-50 L 66,-14 Z" fill="#7ED97E" {...o('#7ED97E', 2)} />
      </g>
    ),
  },
  {
    id: 'star-garland',
    name: 'Star Garland',
    rooms: ['bedroom', 'living', 'playroom'],
    cat: 'wall',
    place: 'wall',
    w: 260,
    h: 70,
    colors: ['#FFE14D', '#FF7FB0', '#7EC8FF', '#FFFFFF'],
    draw: (c) => (
      <g>
        <path d="M -130,-70 Q 0,-10 130,-70" stroke="#C9B6FF" strokeWidth={3} fill="none" />
        {Array.from({ length: 7 }, (_, i) => {
          const t = (i + 0.5) / 7;
          const x = -130 + 260 * t;
          const y = -70 + Math.sin(t * Math.PI) * 30 + 14;
          const cols = [c, '#FF7FB0', '#7EC8FF', '#7ED97E'];
          return <Path key={i} transform={`translate(${x} ${y}) scale(1.6)`} d="M 0,-8 L 2.4,-2.6 L 8,-2.4 L 3.6,1.2 L 5,7 L 0,3.8 L -5,7 L -3.6,1.2 L -8,-2.4 L -2.4,-2.6 Z" fill={cols[i % 4]} {...o(cols[i % 4], 1.4)} />;
        })}
      </g>
    ),
  },
  {
    id: 'rainbow-art',
    name: 'Rainbow Art',
    rooms: ['bedroom', 'living', 'kitchen', 'playroom'],
    cat: 'wall',
    place: 'wall',
    w: 140,
    h: 90,
    colors: ['#FFFFFF', '#F2C14E', '#F7A8C8'],
    draw: (c) => (
      <g>
        <Rect x={-70} y={-90} width={140} height={90} rx={8} fill={c} {...o(c)} />
        {['#FF8A8A', '#FFC26B', '#FFE97A', '#8FE39B', '#7EC8FF'].map((col, i) => (
          <path key={col} d={`M ${-54 + i * 8},-12 A ${54 - i * 8} ${54 - i * 8} 0 0 1 ${54 - i * 8},-12`} stroke={col} strokeWidth={8} fill="none" />
        ))}
      </g>
    ),
  },
  // ======================= RUGS ===========================
  {
    id: 'round-rug',
    name: 'Round Rug',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom', 'playroom'],
    cat: 'rugs',
    place: 'rug',
    w: 300,
    h: 70,
    colors: ['#FFB8D6', '#C9B6FF', '#9FD0FF', '#FFE08A', '#B8E0B0', '#FF8A73'],
    draw: (c) => (
      <g>
        {Array.from({ length: 44 }, (_, i) => {
          const a = (i / 44) * Math.PI * 2;
          return <path key={i} d={`M ${(Math.cos(a) * 148).toFixed(1)},${(-35 + Math.sin(a) * 33).toFixed(1)} L ${(Math.cos(a) * 157).toFixed(1)},${(-35 + Math.sin(a) * 39).toFixed(1)}`} stroke={shade(c, -0.12)} strokeWidth={4} strokeLinecap="round" />;
        })}
        <ellipse cx={0} cy={-35} rx={150} ry={34} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-35} rx={131} ry={28.5} fill="none" stroke="#fff" strokeWidth={5} opacity={0.85} />
        <ellipse cx={0} cy={-35} rx={112} ry={23} fill={shade(c, 0.35)} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <ellipse key={i} cx={Math.cos(a) * 82} cy={-35 + Math.sin(a) * 15.5} rx={13} ry={4.6} fill={i % 2 ? '#FFE08A' : c} />;
        })}
        <ellipse cx={0} cy={-35} rx={44} ry={9} fill={c} />
      </g>
    ),
  },
  {
    id: 'stripe-rug',
    name: 'Stripy Rug',
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'rugs',
    place: 'rug',
    w: 320,
    h: 70,
    colors: ['#FF8A73', '#9FD0FF', '#B99BFF', '#58B86A', '#F7A8C8'],
    draw: (c) => (
      <g>
        <Path d="M -140,-70 L 140,-70 L 160,0 L -160,0 Z" fill={c} {...o(c)} />
        {[-56, -40, -24].map((y, i) => (
          <path key={y} d={`M ${-144 - i * 4},${y + 6} L ${144 + i * 4},${y + 6}`} stroke={i % 2 ? '#FFFFFF' : shade(c, -0.15)} strokeWidth={8} />
        ))}
        <path d="M -160,0 L -164,8 M -120,0 L -122,8 M -80,0 L -80,8 M -40,0 L -40,8 M 0,0 L 0,8 M 40,0 L 40,8 M 80,0 L 80,8 M 120,0 L 122,8 M 160,0 L 164,8" stroke={ink(c)} strokeWidth={3} />
      </g>
    ),
  },
  {
    id: 'heart-rug',
    name: 'Heart Rug',
    rooms: ['bedroom', 'living'],
    cat: 'rugs',
    place: 'rug',
    w: 220,
    h: 80,
    colors: ['#FF7FB0', '#E9578A', '#B99BFF', '#FFFFFF'],
    draw: (c) => (
      <g transform="scale(1 0.42)">
        <path d="M 0,0 C -150,-80 -120,-190 -50,-180 C -20,-176 0,-150 0,-130 C 0,-150 20,-176 50,-180 C 120,-190 150,-80 0,0 Z" fill={c} {...o(c, 6)} />
        <path d="M 0,-20 C -122,-88 -100,-168 -48,-163 C -18,-160 0,-132 0,-110 C 0,-132 18,-160 48,-163 C 100,-168 122,-88 0,-20 Z" fill="none" stroke={c === '#FFFFFF' ? '#FFB8D6' : '#FFFFFF'} strokeWidth={8} strokeDasharray="16 12" strokeLinecap="round" opacity={0.85} />
        <path d="M 0,-50 C -60,-84 -52,-128 -26,-126 C -10,-124 0,-110 0,-98 C 0,-110 10,-124 26,-126 C 52,-128 60,-84 0,-50 Z" fill={c === '#FFFFFF' ? '#FFD3E4' : shade(c, 0.35)} />
      </g>
    ),
  },
  {
    id: 'bath-mat',
    name: 'Bath Mat',
    rooms: ['bathroom'],
    cat: 'rugs',
    place: 'rug',
    w: 180,
    h: 50,
    colors: ['#9FD0FF', '#F7A8C8', '#B8E0B0', '#FFE08A'],
    draw: (c) => (
      <g>
        <Rect x={-90} y={-50} width={180} height={50} rx={24} fill={c} {...o(c)} />
        {[-60, -30, 0, 30, 60].map((x) => (
          <circle key={x} cx={x} cy={-25} r={8} fill="#FFFFFF" opacity={0.6} />
        ))}
      </g>
    ),
  },
  // ======================= GARDEN =========================
  {
    id: 'swing',
    name: 'Swing',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 220,
    h: 300,
    colors: ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E', '#B99BFF'],
    act: 'swing',
    sfx: 'whee',
    seats: [{ x: 0, y: -10 }],
    draw: (_c) => (
      <g>
        <path d="M -110,0 L -80,-300 L 80,-300 L 110,0" stroke="#C98B5E" strokeWidth={14} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M -126,0 L -80,-300 M 126,0 L 80,-300" stroke="#B97A4E" strokeWidth={10} strokeLinecap="round" />
      </g>
    ),
    front: (c) => (
      <g className="mhs-swing-seat">
        <path d="M -36,-296 L -36,-66 M 36,-296 L 36,-66" stroke="#8B8FA8" strokeWidth={4} />
        <Rect x={-46} y={-70} width={92} height={14} rx={6} fill={c} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'slide',
    name: 'Slide',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 300,
    h: 260,
    colors: ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E', '#B99BFF'],
    act: 'slide',
    sfx: 'whee',
    seats: [{ x: -100, y: -170 }],
    draw: (c) => (
      <g>
        <path d="M -132,0 V -232 M -78,0 V -232" {...o('#9C7CE0', 13)} />
        <path d="M -132,0 V -232 M -78,0 V -232" stroke="#B99BFF" strokeWidth={7.5} strokeLinecap="round" />
        {[-40, -80, -120, -160].map((y) => (
          <g key={y}>
            <path d={`M -130,${y} H -80`} {...o('#9C7CE0', 10)} />
            <path d={`M -130,${y} H -80`} stroke="#D8C9FF" strokeWidth={5} strokeLinecap="round" />
          </g>
        ))}
        <Path d="M -80,-206 C 2,-212 38,-20 152,-14 L 152,10 C 24,4 -14,-182 -80,-180 Z" fill={c} {...o(c)} />
        <path d="M -76,-204 C 4,-206 42,-16 150,-11" stroke="#FFFFFF" strokeWidth={6} fill="none" opacity={0.75} strokeLinecap="round" />
        {wood(-146, -212, 78, 18, '#9C7CE0', 7, false)}
      </g>
    ),
  },
  {
    id: 'trampoline',
    name: 'Trampoline',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 260,
    h: 90,
    colors: ['#7EC8FF', '#FF7FB0', '#7ED97E', '#B99BFF'],
    act: 'jump',
    sfx: 'boing',
    seats: [{ x: 0, y: -60 }],
    draw: (c) => (
      <g>
        <path d="M -110,0 L -100,-60 M 110,0 L 100,-60 M -40,0 L -36,-56 M 40,0 L 36,-56" stroke="#5A4E78" strokeWidth={8} strokeLinecap="round" />
        <Ellipse cx={0} cy={-62} rx={130} ry={24} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-62} rx={104} ry={16} fill="#3B3440" />
      </g>
    ),
  },
  {
    id: 'fountain',
    name: 'Fountain',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 200,
    h: 200,
    colors: ['#D8D4E4', '#FFFFFF', '#F7A8C8', '#9FD0FF'],
    act: 'toggle',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        <Path d="M -100,-50 L 100,-50 L 90,0 L -90,0 Z" fill={c} {...o(c)} />
        <Ellipse cx={0} cy={-50} rx={100} ry={14} fill="#9FD8FF" {...o(c, 2.5)} />
        <Rect x={-12} y={-130} width={24} height={80} fill={c} {...o(c)} />
        <Ellipse cx={0} cy={-130} rx={46} ry={10} fill={c} {...o(c)} />
        {on && (
          <g className="mhs-fountain" stroke="#7EC8FF" strokeWidth={5} fill="none" strokeLinecap="round">
            <path d="M 0,-140 C -10,-190 -40,-190 -50,-130" />
            <path d="M 0,-140 C 10,-190 40,-190 50,-130" />
            <path d="M 0,-140 L 0,-196" />
            <path d="M -50,-120 C -60,-90 -80,-80 -86,-56" />
            <path d="M 50,-120 C 60,-90 80,-80 86,-56" />
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'garden-tree',
    name: 'Apple Tree',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 240,
    h: 330,
    colors: ['#5DBB6E', '#FFB8D6', '#7FC98A', '#F6A75A'],
    act: 'shake',
    sfx: 'rustle',
    draw: (c, on) => (
      <g className={on ? 'mhs-shake' : undefined}>
        <g transform="scale(1.16)">
          <Trunk h={150} />
          <Crown c={c}>
            {[[-62, -168], [38, -196], [8, -140], [-18, -214], [70, -158], [-34, -132]].map(([x, y]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <path d="M 0,-7 Q 1,-13 4,-15" stroke="#6B4630" strokeWidth={2.2} fill="none" strokeLinecap="round" />
                <path d="M 2,-11 q 8,-6 11,-1 q -5,5 -11,1 Z" fill="#8FE07E" />
                <path d="M 0,-7 C 4,-12 12,-9 11,0 C 10,8 4,11 0,9 C -4,11 -10,8 -11,0 C -12,-9 -4,-12 0,-7 Z" fill="#EC4A52" {...o('#E5484D', 2)} />
                <ellipse cx={-5} cy={-3} rx={2} ry={3.4} fill="#fff" opacity={0.65} />
              </g>
            ))}
          </Crown>
        </g>
        {on && (
          <g className="mhs-fall" fill="#EC4A52" {...o('#E5484D', 2)}>
            <circle cx={-40} cy={-14} r={12} />
            <circle cx={62} cy={-12} r={12} />
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'garden-chair',
    name: 'Garden Chair',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 100,
    h: 140,
    colors: ['#FFFFFF', '#7EC8FF', '#FF7FB0', '#FFD54F', '#7ED97E'],
    act: 'sit',
    seats: [{ x: 0, y: -24 }],
    draw: (c) => (
      <g>
        <path d="M -40,0 L -30,-70 M 40,0 L 30,-70" stroke={shade(c, -0.15)} strokeWidth={8} strokeLinecap="round" />
        <Path d="M -40,-140 L 40,-140 L 36,-70 L -36,-70 Z" fill={c} {...o(c)} />
        {[-120, -100, -80].map((y) => (
          <path key={y} d={`M -36,${y} L 36,${y}`} stroke={shade(c, -0.12)} strokeWidth={3} />
        ))}
        <Rect x={-46} y={-76} width={92} height={16} rx={8} fill={shade(c, -0.06)} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'garden-bench',
    name: 'Garden Bench',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 220,
    h: 120,
    colors: ['#C98B5E', '#FFFFFF', '#7EC8FF', '#F7A8C8'],
    act: 'sit',
    seats: [
      { x: -50, y: -22 },
      { x: 50, y: -22 },
    ],
    draw: (c) => (
      <g>
        {[-92, 92].map((x) => (
          <path key={x} d={`M ${x},0 V -112 Q ${x},-122 ${x + (x > 0 ? 8 : -8)},-122`} {...o('#5A4E78', 8)} fill="none" />
        ))}
        {wood(-108, -122, 216, 15, c, 7)}
        {wood(-108, -101, 216, 15, c, 7)}
        {wood(-114, -74, 228, 17, shade(c, 0.06), 8)}
        {[-98, 98].map((x) => (
          <path key={x} d={`M ${x},-58 V 0 M ${x},-58 q ${x > 0 ? -22 : 22},2 ${x > 0 ? -22 : 22},18`} {...o('#5A4E78', 6)} fill="none" />
        ))}
      </g>
    ),
  },
  {
    id: 'sandpit',
    name: 'Sandpit',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'rug',
    w: 260,
    h: 80,
    colors: ['#FF7FB0', '#7EC8FF', '#7ED97E', '#FFD54F'],
    act: 'pet',
    sfx: 'pop',
    draw: (c, on) => (
      <g>
        <Path d="M -130,-60 L 130,-60 L 140,0 L -140,0 Z" fill={c} {...o(c)} />
        <path d="M -116,-56 L 116,-56 L 122,-12 L -122,-12 Z" fill="#FFE3A3" />
        <Path d={on ? 'M -30,-30 C -30,-60 10,-60 10,-30 Z' : 'M -40,-24 C -40,-40 -10,-40 -10,-24 Z'} fill="#F2C97A" {...o('#F2C97A', 2)} />
        <g transform="translate(60 -36)">
          <Path d="M -12,0 L 12,0 L 8,-20 L -8,-20 Z" fill="#E5484D" {...o('#E5484D', 2)} />
          <path d="M -8,-20 Q 0,-30 8,-20" stroke="#E5484D" strokeWidth={2} fill="none" />
        </g>
      </g>
    ),
  },
  {
    id: 'paddling-pool',
    name: 'Paddling Pool',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 280,
    h: 80,
    colors: ['#7EC8FF', '#FF7FB0', '#7ED97E', '#FFD54F'],
    act: 'bathe',
    sfx: 'splash',
    seats: [{ x: 0, y: 10 }],
    draw: () => (
      <g>
        <ellipse cx={0} cy={-46} rx={130} ry={22} fill="#9FD8FF" />
      </g>
    ),
    front: (c) => (
      <g>
        <Path d="M -140,-46 Q -140,0 0,0 Q 140,0 140,-46 Q 140,-30 0,-28 Q -140,-30 -140,-46 Z" fill={c} {...o(c)} />
        <path d="M -140,-46 Q 0,-26 140,-46" stroke="#FFFFFF" strokeWidth={10} fill="none" opacity={0.85} />
        <ellipse cx={-60} cy={-50} rx={30} ry={6} fill="#FFFFFF" opacity={0.6} />
      </g>
    ),
  },
  {
    id: 'bird-house',
    name: 'Bird House',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 80,
    h: 200,
    colors: ['#FFD54F', '#FF7FB0', '#7EC8FF', '#7ED97E'],
    act: 'pet',
    sfx: 'tweet',
    draw: (c, on) => (
      <g>
        <rect x={-5} y={-140} width={10} height={140} fill="#8B5A3C" />
        <Rect x={-30} y={-196} width={60} height={56} rx={4} fill={c} {...o(c)} />
        <Path d="M -40,-192 L 0,-222 L 40,-192 Z" fill="#E5576F" {...o('#E5576F')} />
        <circle cx={0} cy={-170} r={10} fill="#5A3D6E" />
        <g className={on ? 'mhs-hop' : undefined} transform="translate(26 -146)">
          <Ellipse rx={12} ry={9} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
          <Circle cx={8} cy={-8} r={7} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
          <path d="M 14,-8 L 20,-6 L 14,-4 Z" fill="#FFB64D" />
          <circle cx={9} cy={-10} r={1.6} fill="#3A2230" />
        </g>
      </g>
    ),
  },
  {
    id: 'flower-bed',
    name: 'Flower Bed',
    rooms: ['garden'],
    cat: 'plants',
    place: 'floor',
    w: 240,
    h: 90,
    colors: ['#C98B5E', '#FFFFFF', '#F7A8C8'],
    act: 'water',
    sfx: 'water',
    draw: (c, on) => (
      <g>
        {[-90, -60, -30, 0, 30, 60, 90].map((x, i) => {
          const cols = ['#FF7FB0', '#FFD54F', '#B99BFF', '#FF8A73', '#7EC8FF'];
          const h = (on ? 70 : 48) + (i % 3) * 8;
          return (
            <g key={x} transform={`translate(${x} -24)`}>
              <path d={`M 0,0 L 0,${-h}`} stroke="#4FA66A" strokeWidth={4} />
              <path d={`M 0,${-h * 0.5} q 12,-10 18,-2 q -10,8 -18,2`} fill="#5DBB6E" />
              <g transform={`translate(0 ${-h})`}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cx={0} cy={-6} rx={5} ry={8} fill={cols[i % 5]} transform={`rotate(${r})`} />
                ))}
                <circle r={4} fill="#FFF3B0" />
              </g>
            </g>
          );
        })}
        <Rect x={-120} y={-28} width={240} height={28} rx={8} fill={c} {...o(c)} />
      </g>
    ),
  },
  {
    id: 'bbq',
    name: 'Barbecue',
    rooms: ['garden'],
    cat: 'outdoor',
    place: 'floor',
    w: 120,
    h: 140,
    colors: ['#E5484D', '#3B3440', '#7EC8FF'],
    act: 'cook',
    sfx: 'sizzle',
    draw: (c, on) => (
      <g>
        <path d="M -40,0 L -20,-70 M 40,0 L 20,-70" stroke="#5A4E78" strokeWidth={7} strokeLinecap="round" />
        <Path d="M -60,-100 L 60,-100 Q 56,-60 0,-60 Q -56,-60 -60,-100 Z" fill={c} {...o(c)} />
        <path d="M -60,-102 L 60,-102" stroke="#5A4E78" strokeWidth={5} />
        {on && (
          <g>
            <Ellipse cx={-20} cy={-110} rx={16} ry={7} fill="#B0603A" {...o('#B0603A', 2)} />
            <Ellipse cx={18} cy={-110} rx={16} ry={7} fill="#E8A04A" {...o('#E8A04A', 2)} />
            <g className="mhs-float" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.7} strokeLinecap="round">
              <path d="M -10,-120 q 6,-10 0,-20 q -6,-10 0,-20" />
              <path d="M 20,-120 q 6,-10 0,-20 q -6,-10 0,-20" />
            </g>
          </g>
        )}
      </g>
    ),
  },
  {
    id: 'xylophone',
    name: 'Xylophone',
    rooms: ['garden', 'bedroom', 'living', 'playroom'],
    cat: 'fun',
    place: 'free',
    w: 140,
    h: 60,
    colors: ['#FFFFFF', '#FFD54F', '#7EC8FF'],
    act: 'music',
    sfx: 'xylo',
    draw: (c, on) => (
      <g>
        <Rect x={-70} y={-24} width={140} height={10} rx={4} fill={c} {...o(c, 2.5)} />
        {['#FF6B6B', '#FFA94D', '#FFE14D', '#7ED97E', '#4DA3FF', '#9C7CE0'].map((col, i) => (
          <Rect key={col} x={-62 + i * 21} y={-50 + i * 3} width={17} height={44 - i * 6} rx={4} fill={col} {...o(col, 2)} />
        ))}
        <g transform="translate(60 -60)">{notes(on)}</g>
        <path d="M -60,4 L -70,-10" stroke="#5A4E78" strokeWidth={3} />
        <circle cx={-70} cy={-12} r={5} fill="#E5484D" />
      </g>
    ),
  },
  ...PLAYROOM,
  ...TREATS,
];

const FURN_BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));
export function furn(id: string): FurnitureDef | undefined {
  return FURN_BY_ID.get(id);
}

/** Shared defs for furniture (glow for lamps). Render once per room SVG. */
export function FurnitureDefs() {
  return (
    <defs>
      <radialGradient id="mhs-glow">
        <stop offset={0} stopColor="#FFF6B0" stopOpacity={0.75} />
        <stop offset={1} stopColor="#FFF6B0" stopOpacity={0} />
      </radialGradient>
      {/* soft volume for every solid shape (see art.tsx) */}
      <linearGradient id="mhs-vol" x1={0} y1={0} x2={0.25} y2={1}>
        <stop offset={0} stopColor="#FFFFFF" stopOpacity={0.36} />
        <stop offset={0.36} stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset={0.58} stopColor="#3a1f5c" stopOpacity={0} />
        <stop offset={1} stopColor="#3a1f5c" stopOpacity={0.17} />
      </linearGradient>
      <linearGradient id="mhs-day" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#7CC7FA" />
        <stop offset={1} stopColor="#D8F1FF" />
      </linearGradient>
    </defs>
  );
}
