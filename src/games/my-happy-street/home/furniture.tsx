import type { ReactNode } from 'react';
import { ink, shade } from '../character/color';
import type { RoomId } from '../state/types';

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
  | 'jump';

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
}

const o = (c: string, w = 3) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });
const SOFT = ['#F7A8C8', '#9FD0FF', '#B99BFF', '#9EE6C5', '#FFD27A', '#FF8A73', '#5C86C4', '#E9578A'];
const WOOD = ['#C98B5E', '#E8C39E', '#8B5A3C', '#FFFFFF', '#F7A8C8', '#9FD0FF', '#B8E0B0'];
const BRIGHT = ['#FF7FB0', '#7C5CFF', '#3FA9F5', '#FFC93D', '#4FB86A', '#FF8A4D'];
const METAL = ['#FFFFFF', '#F7A8C8', '#9FD0FF', '#FFE08A', '#B8E0B0', '#D9DCE6'];

const leg = (x: number, y: number, h: number, c: string, w = 8) => <rect x={x - w / 2} y={y} width={w} height={h} rx={w / 2} fill={c} {...o(c, 2.5)} />;
const knob = (x: number, y: number, c = '#F2C14E') => <circle cx={x} cy={y} r={4.5} fill={c} {...o(c, 2)} />;
const shine = (d: string) => <path d={d} stroke="#FFFFFF" strokeWidth={5} opacity={0.4} fill="none" strokeLinecap="round" />;

/** a puffy cushion box */
const puff = (x: number, y: number, w: number, h: number, c: string, r = 16) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={c} {...o(c)} />
    <path d={`M ${x + 10},${y + 8} Q ${x + w / 2},${y + 2} ${x + w - 10},${y + 8}`} stroke="#FFFFFF" strokeWidth={4} opacity={0.35} fill="none" strokeLinecap="round" />
  </g>
);

const plantLeaves = (c: string, bloom: boolean) => (
  <g>
    {[-50, -25, 0, 25, 50].map((a, i) => (
      <path key={a} d="M 0,0 C -16,-26 -10,-56 0,-70 C 10,-56 16,-26 0,0 Z" fill={i % 2 ? '#5DBB6E' : '#4FA66A'} {...o('#4FA66A', 2.5)} transform={`rotate(${a})`} />
    ))}
    {bloom &&
      [
        [-34, -50],
        [30, -56],
        [0, -74],
      ].map(([x, y]) => (
        <g key={`${x}`} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx={0} cy={-6} rx={5} ry={7} fill={c} transform={`rotate(${r})`} />
          ))}
          <circle r={4} fill="#FFE14D" />
        </g>
      ))}
  </g>
);

const pot = (c: string, w = 60, h = 54) => (
  <g>
    <path d={`M ${-w / 2},${-h} L ${w / 2},${-h} L ${w / 2 - 8},0 L ${-w / 2 + 8},0 Z`} fill={c} {...o(c)} />
    <rect x={-w / 2 - 6} y={-h - 10} width={w + 12} height={14} rx={5} fill={shade(c, -0.08)} {...o(c, 2.5)} />
  </g>
);

const notes = (on: boolean) =>
  on ? (
    <g className="mhs-notes" fill="#7C5CFF">
      <path d="M -20,-10 L -20,-40 L -6,-44 L -6,-14" stroke="#7C5CFF" strokeWidth={3} fill="none" />
      <circle cx={-24} cy={-10} r={5} />
      <circle cx={-10} cy={-14} r={5} />
    </g>
  ) : null;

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
        {leg(-120, -14, 14, '#8B5A3C', 10)}
        {leg(120, -14, 14, '#8B5A3C', 10)}
        {puff(-136, -150, 272, 90, shade(c, -0.06), 30)}
        {puff(-150, -86, 300, 74, c, 20)}
        {puff(-122, -100, 120, 40, shade(c, 0.12), 14)}
        {puff(2, -100, 120, 40, shade(c, 0.12), 14)}
      </g>
    ),
    front: (c) => (
      <g>
        {puff(-160, -118, 42, 104, c, 20)}
        {puff(118, -118, 42, 104, c, 20)}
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
        <path d="M 0,-60 C -110,-130 -90,-190 -40,-180 C -18,-176 0,-160 0,-148 C 0,-160 18,-176 40,-180 C 90,-190 110,-130 0,-60 Z" fill={shade(c, -0.06)} {...o(c)} />
        {puff(-110, -80, 220, 70, c, 24)}
        {leg(-86, -14, 14, '#F2C14E', 10)}
        {leg(86, -14, 14, '#F2C14E', 10)}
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
        {leg(-56, -14, 14, '#8B5A3C', 9)}
        {leg(56, -14, 14, '#8B5A3C', 9)}
        <path d="M -60,-70 C -64,-150 64,-150 60,-70 Z" fill={shade(c, -0.06)} {...o(c)} />
        {puff(-66, -84, 132, 70, c, 20)}
      </g>
    ),
    front: (c) => (
      <g>
        {puff(-82, -112, 32, 98, c, 16)}
        {puff(50, -112, 32, 98, c, 16)}
      </g>
    ),
  },
  {
    id: 'beanbag',
    name: 'Bean Bag',
    rooms: ['living', 'bedroom'],
    cat: 'seats',
    place: 'floor',
    w: 140,
    h: 100,
    colors: BRIGHT,
    act: 'sit',
    seats: [{ x: 0, y: 4 }],
    draw: (c) => (
      <g>
        <path d="M -70,-6 C -84,-70 -40,-104 0,-100 C 40,-104 84,-70 70,-6 Q 0,8 -70,-6 Z" fill={c} {...o(c)} />
        <path d="M -40,-70 Q 0,-90 40,-70" stroke="#FFFFFF" strokeWidth={5} opacity={0.35} fill="none" strokeLinecap="round" />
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
        {leg(-30, -60, 60, c, 8)}
        {leg(30, -60, 60, c, 8)}
        <rect x={-30} y={-150} width={60} height={70} rx={14} fill={c} {...o(c)} />
        <path d="M -16,-130 Q 0,-120 16,-130" stroke={shade(c, -0.2)} strokeWidth={3} fill="none" />
        <rect x={-40} y={-74} width={80} height={16} rx={8} fill={shade(c, -0.08)} {...o(c)} />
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
        <ellipse cx={0} cy={-100} rx={34} ry={12} fill={c} {...o(c)} />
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
        {leg(-80, -50, 50, shade(c, -0.15), 10)}
        {leg(80, -50, 50, shade(c, -0.15), 10)}
        <rect x={-100} y={-66} width={200} height={20} rx={8} fill={c} {...o(c)} />
        <rect x={-80} y={-26} width={160} height={10} rx={4} fill={shade(c, -0.1)} {...o(c, 2)} />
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
        {leg(-104, -94, 94, shade(c, -0.15), 12)}
        {leg(104, -94, 94, shade(c, -0.15), 12)}
        <rect x={-130} y={-110} width={260} height={22} rx={8} fill={c} {...o(c)} />
        <path d="M -110,-90 Q -90,-70 -70,-90 Q -50,-70 -30,-90 Q -10,-70 10,-90 Q 30,-70 50,-90 Q 70,-70 90,-90 Q 100,-80 110,-90" fill="#FFFFFF" stroke="#E8E0F0" strokeWidth={2} />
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
        <path d="M -40,0 L 40,0 L 10,-12 L 10,-96 L -10,-96 L -10,-12 Z" fill={shade(c, -0.12)} {...o(c, 2.5)} />
        <ellipse cx={0} cy={-102} rx={80} ry={16} fill={c} {...o(c)} />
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
        <rect x={-110} y={-120} width={220} height={18} rx={6} fill={c} {...o(c)} />
        <rect x={30} y={-102} width={74} height={102} rx={6} fill={shade(c, -0.06)} {...o(c)} />
        <path d="M 30,-68 L 104,-68 M 30,-34 L 104,-34" stroke={ink(c)} strokeWidth={2.5} />
        {knob(67, -85)}
        {knob(67, -51)}
        {leg(-100, -102, 102, shade(c, -0.15), 10)}
        <rect x={-70} y={-160} width={40} height={40} rx={4} fill="#FFE08A" {...o('#FFE08A', 2)} />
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
        <rect x={-40} y={-90} width={80} height={86} rx={8} fill={c} {...o(c)} />
        {leg(-30, -6, 6, shade(c, -0.2), 8)}
        {leg(30, -6, 6, shade(c, -0.2), 8)}
        {on ? (
          <g>
            <rect x={-38} y={-62} width={76} height={30} rx={4} fill="#5A3D6E" />
            <rect x={-44} y={-58} width={88} height={26} rx={4} fill={shade(c, -0.06)} {...o(c, 2.5)} transform="translate(0 8)" />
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
        <rect x={-130} y={-110} width={260} height={18} rx={6} fill={c} {...o(c)} />
        <rect x={-130} y={-50} width={260} height={14} rx={6} fill={shade(c, -0.08)} {...o(c)} />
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
        <rect x={-160} y={-170} width={34} height={170} rx={14} fill="#C98B5E" {...o('#C98B5E')} />
        <rect x={130} y={-120} width={30} height={120} rx={12} fill="#C98B5E" {...o('#C98B5E')} />
        <rect x={-150} y={-70} width={300} height={50} rx={10} fill="#E8C39E" {...o('#E8C39E')} />
        <rect x={-146} y={-90} width={290} height={30} rx={14} fill="#FFFFFF" {...o('#E8E0F0')} />
        <ellipse cx={-100} cy={-96} rx={36} ry={18} fill="#FFFFFF" {...o('#E8E0F0')} />
      </g>
    ),
    front: (c) => (
      <g>
        <path d="M -60,-96 Q 40,-108 144,-94 L 148,-40 Q 40,-30 -66,-40 Z" fill={c} {...o(c)} />
        <path d="M -60,-96 Q 40,-108 144,-94 L 144,-82 Q 40,-94 -60,-84 Z" fill="#FFFFFF" opacity={0.85} />
        <g fill={shade(c, 0.4)}>
          <circle cx={0} cy={-66} r={6} />
          <circle cx={50} cy={-60} r={6} />
          <circle cx={100} cy={-68} r={6} />
        </g>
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
        <path d="M -150,-300 Q 0,-330 150,-300 L 150,-286 Q 0,-316 -150,-286 Z" fill={shade(c, -0.1)} {...o(c)} />
        <path d="M -150,-290 C -170,-200 -160,-120 -150,-60 L -130,-60 C -140,-160 -120,-240 -110,-290 Z" fill={shade(c, 0.3)} {...o(c, 2.5)} opacity={0.95} />
        <path d="M 150,-290 C 170,-200 160,-120 150,-60 L 130,-60 C 140,-160 120,-240 110,-290 Z" fill={shade(c, 0.3)} {...o(c, 2.5)} opacity={0.95} />
        <rect x={-162} y={-180} width={30} height={180} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
        <path d="M -147,-180 m -16,0 a 16 16 0 0 1 32,0" fill="#F2C14E" />
        <rect x={132} y={-120} width={28} height={120} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
        <rect x={-150} y={-70} width={300} height={50} rx={10} fill="#FFFFFF" {...o('#E8E0F0')} />
        <rect x={-146} y={-90} width={290} height={30} rx={14} fill="#FFF6FB" {...o('#E8E0F0')} />
        <ellipse cx={-100} cy={-96} rx={36} ry={18} fill={shade(c, 0.4)} {...o(c, 2)} />
        <path d="M -10,-318 L -4,-334 L 0,-322 L 4,-334 L 10,-318 Z" fill="#F2C14E" {...o('#F2C14E', 2)} />
      </g>
    ),
    front: (c) => (
      <g>
        <path d="M -60,-96 Q 40,-108 144,-94 L 148,-36 Q 40,-26 -66,-36 Z" fill={c} {...o(c)} />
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
          <rect key={x} x={x} y={-320} width={14} height={320} rx={6} fill="#E8C39E" {...o('#E8C39E', 2.5)} />
        ))}
        {[0, -150].map((dy) => (
          <g key={dy} transform={`translate(0 ${dy})`}>
            <rect x={-140} y={-66} width={280} height={40} rx={8} fill="#E8C39E" {...o('#E8C39E')} />
            <rect x={-136} y={-86} width={272} height={26} rx={12} fill="#FFFFFF" {...o('#E8E0F0')} />
            <ellipse cx={-96} cy={-92} rx={32} ry={16} fill="#FFFFFF" {...o('#E8E0F0')} />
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
            <path d="M -56,-92 Q 20,-102 96,-90 L 98,-38 Q 20,-30 -60,-38 Z" fill={i ? shade(c, 0.2) : c} {...o(c)} />
            <path d="M -56,-92 Q 20,-102 96,-90 L 96,-80 Q 20,-90 -56,-82 Z" fill="#FFFFFF" opacity={0.85} />
          </g>
        ))}
        <rect x={-146} y={-232} width={290} height={14} rx={6} fill="#E8C39E" {...o('#E8C39E', 2.5)} />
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
        <ellipse cx={0} cy={-16} rx={60} ry={20} fill="#B99BFF" {...o('#B99BFF')} />
        <g className={on ? 'mhs-hop' : undefined}>
          <ellipse cx={4} cy={-34} rx={34} ry={20} fill={c} {...o(c)} />
          <circle cx={-26} cy={-46} r={18} fill={c} {...o(c)} />
          <path d="M -40,-56 L -38,-74 L -28,-62 Z M -16,-60 L -14,-76 L -22,-62 Z" fill={c} {...o(c, 2.5)} />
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
        <path d="M -60,-16 Q 0,8 60,-16 Q 60,0 0,4 Q -60,0 -60,-16 Z" fill="#9C7CE0" {...o('#9C7CE0', 2.5)} />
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
    rooms: ['living', 'bedroom'],
    cat: 'storage',
    place: 'floor',
    w: 160,
    h: 230,
    colors: WOOD,
    draw: (c) => (
      <g>
        <rect x={-80} y={-230} width={160} height={230} rx={8} fill={c} {...o(c)} />
        {[-220, -150, -80].map((y, r) => (
          <g key={y}>
            <rect x={-68} y={y} width={136} height={60} fill={shade(c, -0.22)} />
            {Array.from({ length: 7 }, (_, i) => {
              const cols = ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E', '#B99BFF', '#FF8A73', '#FFFFFF'];
              const h = 40 + ((i * 7 + r * 3) % 4) * 5;
              return <rect key={i} x={-64 + i * 18} y={y + 60 - h} width={15} height={h} rx={3} fill={cols[(i + r) % cols.length]} {...o(cols[(i + r) % cols.length], 1.6)} transform={i === 6 ? `rotate(12 ${-56 + i * 18} ${y + 60})` : undefined} />;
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
        <rect x={-90} y={-280} width={180} height={270} rx={12} fill={c} {...o(c)} />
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
                <path d="M -16,8 L 16,8 L 20,30 L 14,30 L 16,90 L -16,90 L -14,30 L -20,30 Z" fill={String(col)} {...o(String(col), 2)} />
              </g>
            ))}
            <path d="M -90,-276 L -150,-262 L -150,-26 L -90,-12 Z" fill={shade(c, -0.05)} {...o(c)} />
            <path d="M 90,-276 L 150,-262 L 150,-26 L 90,-12 Z" fill={shade(c, -0.05)} {...o(c)} />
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
        <ellipse cx={0} cy={-180} rx={56} ry={62} fill="#F2C14E" {...o('#F2C14E')} />
        <ellipse cx={0} cy={-180} rx={46} ry={52} fill="#D6F1FF" />
        <path d="M -24,-206 L -6,-224 M -16,-190 L 10,-216" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
        <rect x={-90} y={-120} width={180} height={110} rx={10} fill={c} {...o(c)} />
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
            <rect x={-96} y={-40} width={192} height={30} rx={4} fill={shade(c, -0.04)} {...o(c, 2.5)} transform="translate(0 6)" />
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
        <rect x={50} y={-140} width={14} height={20} rx={4} fill="#FF7FB0" {...o('#FF7FB0', 2)} />
        <circle cx={-50} cy={-128} r={8} fill="#B99BFF" {...o('#B99BFF', 2)} />
      </g>
    ),
  },
  {
    id: 'toy-box',
    name: 'Toy Box',
    rooms: ['bedroom', 'living'],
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
            <circle cx={-30} cy={-110} r={18} fill="#FF7FB0" {...o('#FF7FB0')} />
            <path d="M -40,-112 Q -30,-122 -20,-112" stroke="#FFFFFF" strokeWidth={4} fill="none" />
            <rect x={0} y={-126} width={34} height={34} rx={4} fill="#FFD54F" {...o('#FFD54F')} />
            <text x={17} y={-102} textAnchor="middle" fontSize={22} fontWeight={800} fill="#E5484D" fontFamily="Fredoka Variable, Fredoka, sans-serif">
              A
            </text>
            <path d="M 40,-90 L 46,-130 L 60,-120 Z" fill="#7EC8FF" {...o('#7EC8FF', 2.5)} />
          </g>
        )}
        <rect x={-75} y={-90} width={150} height={90} rx={10} fill={c} {...o(c)} />
        <path d="M -64,-60 L 64,-60" stroke="#FFFFFF" strokeWidth={6} opacity={0.6} />
        <circle cx={-40} cy={-34} r={10} fill="#FFFFFF" opacity={0.7} />
        <circle cx={0} cy={-34} r={10} fill="#FFE14D" opacity={0.9} />
        <circle cx={40} cy={-34} r={10} fill="#FFFFFF" opacity={0.7} />
        {on ? (
          <rect x={-78} y={-150} width={156} height={20} rx={8} fill={shade(c, -0.1)} {...o(c)} transform="rotate(-24 -78 -92)" />
        ) : (
          <rect x={-80} y={-100} width={160} height={20} rx={8} fill={shade(c, -0.1)} {...o(c)} />
        )}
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
        <rect x={-65} y={-150} width={130} height={140} rx={8} fill={c} {...o(c)} />
        {leg(-52, -12, 12, shade(c, -0.25), 9)}
        {leg(52, -12, 12, shade(c, -0.25), 9)}
        {[-140, -96, -52].map((y, i) => (
          <g key={y} transform={on && i === 1 ? 'translate(0 6)' : undefined}>
            {on && i === 1 && <rect x={-58} y={y - 4} width={116} height={36} fill="#6E4E8A" />}
            <rect x={on && i === 1 ? -70 : -58} y={y} width={on && i === 1 ? 140 : 116} height={38} rx={5} fill={shade(c, 0.06)} {...o(c, 2.5)} />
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
        {on && <ellipse cx={0} cy={-200} rx={110} ry={110} fill="url(#mhs-glow)" />}
        <ellipse cx={0} cy={-4} rx={34} ry={8} fill="#5A4E78" />
        <path d="M -3,-6 L -3,-196 L 3,-196 L 3,-6 Z" fill="#5A4E78" />
        <path d="M -44,-180 L 44,-180 L 28,-246 L -28,-246 Z" fill={on ? shade(c, 0.35) : c} {...o(c)} />
        <path d="M -44,-180 Q -36,-172 -28,-180 Q -20,-172 -12,-180 Q -4,-172 4,-180 Q 12,-172 20,-180 Q 28,-172 36,-180 Q 40,-176 44,-180" fill="none" stroke={ink(c)} strokeWidth={2} />
        <circle cx={14} cy={-150} r={3} fill="#5A4E78" />
        <path d="M 14,-178 L 14,-150" stroke="#5A4E78" strokeWidth={2} />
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
        <path d="M -16,0 Q -24,-24 0,-36 Q 24,-24 16,0 Z" fill={shade(c, -0.15)} {...o(c, 2.5)} />
        <path d="M -32,-40 L 32,-40 L 20,-86 L -20,-86 Z" fill={on ? shade(c, 0.4) : c} {...o(c, 2.5)} />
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
        <rect x={-30} y={-12} width={60} height={12} rx={5} fill="#B99BFF" {...o('#B99BFF', 2.5)} />
        <path d="M 10,-78 A 34 34 0 1 0 22,-20 A 26 26 0 1 1 10,-78 Z" fill={on ? shade(c, 0.3) : shade(c, -0.15)} {...o(c, 2.5)} />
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
    rooms: ['living', 'bedroom', 'garden', 'kitchen'],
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
              <ellipse cx={x} cy={y + 8} rx={6} ry={9} fill={on ? cols[i % 5] : shade(cols[i % 5], -0.3)} {...o(cols[i % 5], 1.6)} />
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
        <rect x={-110} y={-80} width={220} height={80} rx={10} fill={c} {...o(c)} />
        <path d="M -110,-40 L 110,-40" stroke={ink(c)} strokeWidth={2.5} />
        {knob(-50, -60)}
        {knob(50, -60)}
        <rect x={-30} y={-96} width={60} height={16} rx={4} fill="#5A4E78" />
        <rect x={-96} y={-210} width={192} height={118} rx={14} fill="#3B3440" {...o('#3B3440')} />
        <rect x={-86} y={-200} width={172} height={98} rx={8} fill={on ? '#8FD3FF' : '#4E5468'} />
        {on ? (
          <g className="mhs-tv-show">
            <g className="mhs-tv-a">
              <circle cx={50} cy={-176} r={14} fill="#FFE14D" />
              <path d="M -86,-118 Q -40,-150 0,-118 Q 40,-150 86,-118 L 86,-102 L -86,-102 Z" fill="#7ED97E" />
              <g className="mhs-bob" transform="translate(-30 -138)">
                <ellipse rx={18} ry={14} fill="#FF7FB0" />
                <circle cx={-6} cy={-4} r={3} fill="#3A2230" />
                <circle cx={6} cy={-4} r={3} fill="#3A2230" />
                <path d="M -6,4 Q 0,9 6,4" stroke="#3A2230" strokeWidth={2} fill="none" />
              </g>
            </g>
          </g>
        ) : (
          <path d="M -60,-190 L -30,-170" stroke="#FFFFFF" strokeWidth={6} opacity={0.2} strokeLinecap="round" />
        )}
      </g>
    ),
  },
  {
    id: 'piano',
    name: 'Piano',
    rooms: ['living'],
    cat: 'fun',
    place: 'floor',
    w: 200,
    h: 190,
    colors: ['#3B3440', '#FFFFFF', '#F7A8C8', '#9FD0FF', '#8B5A3C'],
    act: 'music',
    sfx: 'piano',
    draw: (c, on) => (
      <g>
        <rect x={-100} y={-190} width={200} height={110} rx={10} fill={c} {...o(c)} />
        <rect x={-100} y={-86} width={200} height={30} rx={4} fill="#FFFFFF" {...o('#D8D0EA', 2.5)} />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M ${-100 + i * 15.4},-86 L ${-100 + i * 15.4},-56`} stroke="#B8B0CC" strokeWidth={1.6} />
        ))}
        {[1, 2, 4, 5, 6, 8, 9, 11].map((i) => (
          <rect key={i} x={-100 + i * 15.4 - 4} y={-86} width={8} height={18} fill="#3B3440" />
        ))}
        <rect x={-90} y={-56} width={180} height={56} fill={shade(c, -0.1)} {...o(c)} />
        <rect x={-40} y={-176} width={80} height={50} rx={4} fill="#FFFDF2" {...o('#E8E0D0', 2)} />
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
        <rect x={-50} y={-70} width={100} height={70} rx={14} fill={c} {...o(c)} />
        <circle cx={-18} cy={-34} r={20} fill={shade(c, -0.2)} {...o(c, 2)} />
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
        <rect x={-115} y={-200} width={230} height={22} rx={6} fill={shade(c, -0.15)} {...o(c)} />
        <rect x={-100} y={-180} width={200} height={180} fill={c} {...o(c)} />
        <path d="M -60,0 L -60,-100 A 60 60 0 0 1 60,-100 L 60,0 Z" fill="#4A3048" />
        {on && (
          <g className="mhs-flicker">
            <ellipse cx={0} cy={-40} rx={70} ry={60} fill="#FF9F43" opacity={0.3} />
            <path d="M -40,-14 C -50,-50 -20,-60 -18,-90 C 0,-70 10,-60 8,-40 C 18,-50 20,-70 30,-76 C 46,-50 44,-20 34,-14 Z" fill="#FFB84D" />
            <path d="M -20,-14 C -26,-40 -6,-46 -4,-66 C 8,-50 14,-36 12,-14 Z" fill="#FFE97A" />
          </g>
        )}
        <path d="M -40,-10 L 40,-14 M -36,-14 L 34,-6" stroke="#8B5A3C" strokeWidth={9} strokeLinecap="round" />
        {[-80, -40, 0, 40, 80].map((x) => (
          <rect key={x} x={x - 16} y={-176} width={32} height={18} rx={3} fill="none" stroke={shade(c, -0.12)} strokeWidth={2} />
        ))}
      </g>
    ),
  },
  {
    id: 'teddy',
    name: 'Teddy Bear',
    rooms: ['bedroom', 'living', 'garden'],
    cat: 'fun',
    place: 'free',
    w: 80,
    h: 90,
    colors: ['#C98B5E', '#F7A8C8', '#FFFFFF', '#B99BFF'],
    act: 'pet',
    sfx: 'squeak',
    draw: (c, on) => (
      <g className={on ? 'mhs-hop' : undefined}>
        <ellipse cx={0} cy={-26} rx={26} ry={26} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-22} rx={14} ry={14} fill={shade(c, 0.35)} />
        <circle cx={-22} cy={-8} r={10} fill={c} {...o(c, 2.5)} />
        <circle cx={22} cy={-8} r={10} fill={c} {...o(c, 2.5)} />
        <circle cx={-18} cy={-80} r={10} fill={c} {...o(c, 2.5)} />
        <circle cx={18} cy={-80} r={10} fill={c} {...o(c, 2.5)} />
        <circle cx={0} cy={-64} r={22} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-58} rx={10} ry={8} fill={shade(c, 0.35)} />
        <circle cx={-8} cy={-68} r={2.6} fill="#3A2230" />
        <circle cx={8} cy={-68} r={2.6} fill="#3A2230" />
        <ellipse cx={0} cy={-60} rx={3.4} ry={2.4} fill="#3A2230" />
        <path d="M -10,-44 L 10,-44 L 0,-38 Z" fill="#FF5C93" />
      </g>
    ),
  },
  {
    id: 'rocking-horse',
    name: 'Rocking Horse',
    rooms: ['bedroom', 'living'],
    cat: 'fun',
    place: 'floor',
    w: 170,
    h: 150,
    colors: ['#FFFFFF', '#F7A8C8', '#C98B5E', '#B99BFF'],
    act: 'bounce',
    sfx: 'boing',
    draw: (c, on) => (
      <g className={on ? 'mhs-rock' : undefined}>
        <path d="M -84,-10 Q 0,14 84,-10" stroke="#C98B5E" strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d="M -50,-6 L -40,-60 M 50,-6 L 40,-60" stroke={shade(c, -0.15)} strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={0} cy={-70} rx={60} ry={26} fill={c} {...o(c)} />
        <path d="M 40,-80 L 56,-130 L 86,-126 L 84,-108 L 66,-104 L 58,-74 Z" fill={c} {...o(c)} />
        <path d="M 50,-130 Q 40,-110 44,-86 L 52,-90 Q 50,-110 58,-128 Z" fill="#FF7FB0" {...o('#FF7FB0', 2)} />
        <circle cx={70} cy={-118} r={3} fill="#3A2230" />
        <path d="M -60,-72 Q -80,-60 -76,-40" stroke="#FF7FB0" strokeWidth={8} fill="none" strokeLinecap="round" />
        <rect x={-24} y={-98} width={40} height={14} rx={6} fill="#E5484D" {...o('#E5484D', 2)} />
      </g>
    ),
  },
  {
    id: 'music-box',
    name: 'Music Box',
    rooms: ['bedroom'],
    cat: 'fun',
    place: 'free',
    w: 80,
    h: 100,
    colors: ['#F7A8C8', '#B99BFF', '#9FD0FF', '#FFD27A'],
    act: 'music',
    sfx: 'musicbox',
    draw: (c, on) => (
      <g>
        <rect x={-40} y={-44} width={80} height={44} rx={8} fill={c} {...o(c)} />
        <path d="M -40,-30 L 40,-30" stroke="#F2C14E" strokeWidth={3} />
        <g className={on ? 'mhs-turn' : undefined} transform="translate(0 -46)">
          <ellipse cx={0} cy={0} rx={14} ry={4} fill="#F2C14E" />
          <circle cx={0} cy={-34} r={7} fill="#FBD3BC" {...o('#FBD3BC', 1.6)} />
          <path d="M -12,-4 L 0,-26 L 12,-4 Z" fill="#FF7FB0" {...o('#FF7FB0', 1.6)} />
          <path d="M -3,-26 L -14,-36 M 3,-26 L 14,-36" stroke="#FBD3BC" strokeWidth={3} strokeLinecap="round" />
        </g>
        <g transform="translate(36 -60)">{notes(on)}</g>
      </g>
    ),
  },
  {
    id: 'ball',
    name: 'Bouncy Ball',
    rooms: ['garden', 'living', 'bedroom'],
    cat: 'fun',
    place: 'free',
    w: 70,
    h: 70,
    colors: ['#FF7FB0', '#7EC8FF', '#FFD54F', '#7ED97E'],
    act: 'bounce',
    sfx: 'boing',
    draw: (c, on) => (
      <g className={on ? 'mhs-ball-bounce' : undefined}>
        <circle cx={0} cy={-34} r={34} fill={c} {...o(c)} />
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
        <rect x={-70} y={-110} width={140} height={100} rx={12} fill={c} opacity={0.85} {...o(c)} />
        <path d="M -70,-22 Q -30,-36 0,-22 Q 30,-36 70,-22 L 70,-14 L -70,-14 Z" fill="#FFE08A" />
        <path d="M -40,-20 C -46,-50 -36,-60 -40,-80 M -30,-20 C -24,-46 -34,-56 -28,-70" stroke="#4FB86A" strokeWidth={5} fill="none" strokeLinecap="round" />
        <g className="mhs-swim">
          <path d="M 0,-70 C 10,-80 30,-80 34,-70 C 30,-60 10,-60 0,-70 Z M 0,-70 L -10,-78 L -10,-62 Z" fill="#FF9F43" {...o('#FF9F43', 1.6)} />
          <circle cx={26} cy={-72} r={2} fill="#3A2230" />
        </g>
        <g className="mhs-swim mhs-swim2">
          <path d="M 20,-40 C 28,-48 42,-48 46,-40 C 42,-32 28,-32 20,-40 Z M 20,-40 L 12,-46 L 12,-34 Z" fill="#FF7FB0" {...o('#FF7FB0', 1.6)} />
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
    rooms: ['bedroom'],
    cat: 'fun',
    place: 'floor',
    w: 140,
    h: 150,
    colors: ['#FFB8D6', '#C9B6FF', '#9FD0FF', '#FFE08A'],
    act: 'open',
    sfx: 'sparkle',
    draw: (c, on) => (
      <g>
        <rect x={-60} y={-100} width={120} height={100} fill={c} {...o(c)} />
        <path d="M -72,-96 L 0,-150 L 72,-96 Z" fill="#7C5CFF" {...o('#7C5CFF')} />
        {on ? (
          <g>
            <rect x={-52} y={-92} width={104} height={84} fill="#FFF6FB" />
            <path d="M -52,-50 L 52,-50" stroke={ink(c)} strokeWidth={3} />
            <rect x={-40} y={-76} width={26} height={20} rx={4} fill="#FF7FB0" />
            <rect x={10} y={-34} width={30} height={24} rx={4} fill="#7EC8FF" />
            <circle cx={22} cy={-72} r={8} fill="#FFD54F" />
          </g>
        ) : (
          <g>
            <rect x={-40} y={-84} width={26} height={26} rx={3} fill="#CDEBFF" {...o('#CDEBFF', 2)} />
            <rect x={14} y={-84} width={26} height={26} rx={3} fill="#CDEBFF" {...o('#CDEBFF', 2)} />
            <path d="M -14,0 L -14,-36 A 14 14 0 0 1 14,-36 L 14,0 Z" fill="#FF7FB0" {...o('#FF7FB0', 2)} />
          </g>
        )}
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
        <rect x={-65} y={-250} width={130} height={250} rx={18} fill={c} {...o(c)} />
        {on ? (
          <g>
            <rect x={-56} y={-240} width={112} height={230} rx={10} fill="#E8F6FF" />
            {[-180, -120, -60].map((y) => (
              <path key={y} d={`M -56,${y} L 56,${y}`} stroke="#B8DDF2" strokeWidth={4} />
            ))}
            <rect x={-44} y={-214} width={22} height={34} rx={4} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
            <circle cx={10} cy={-194} r={14} fill="#E5484D" {...o('#E5484D', 2)} />
            <circle cx={36} cy={-192} r={12} fill="#7ED97E" {...o('#7ED97E', 2)} />
            <path d="M -40,-122 L 40,-122 L 30,-150 L -30,-150 Z" fill="#FFD27A" {...o('#FFD27A', 2)} />
            <circle cx={-20} cy={-76} r={14} fill="#FF9F43" {...o('#FF9F43', 2)} />
            <path d="M 4,-62 L 40,-62 L 36,-90 L 8,-90 Z" fill="#FF7FB0" {...o('#FF7FB0', 2)} />
            <path d="M -65,-246 L -120,-232 L -120,-10 L -65,-4 Z" fill={shade(c, -0.05)} {...o(c)} />
          </g>
        ) : (
          <g>
            <path d="M -65,-170 L 65,-170" stroke={ink(c)} strokeWidth={2.5} />
            <rect x={44} y={-230} width={8} height={44} rx={4} fill={shade(c, -0.25)} />
            <rect x={44} y={-150} width={8} height={60} rx={4} fill={shade(c, -0.25)} />
            {shine('M -46,-230 L -46,-190')}
            <circle cx={-30} cy={-120} r={10} fill="#FF7FB0" />
            <rect x={-10} y={-110} width={22} height={28} fill="#FFFFFF" {...o('#D8D0EA', 1.6)} transform="rotate(-8 0 -96)" />
            <path d="M -38,-90 L -26,-82 L -38,-74" stroke="#7EC8FF" strokeWidth={5} fill="none" />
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
        <rect x={-70} y={-150} width={140} height={150} rx={12} fill={c} {...o(c)} />
        <rect x={-70} y={-160} width={140} height={16} rx={6} fill="#5A4E78" />
        {[-44, -16, 16, 44].map((x) => (
          <circle key={x} cx={x} cy={-152} r={4} fill={on ? '#FF6B4A' : '#8B8FA8'} />
        ))}
        {[-40, -14, 14, 40].map((x) => knob(x, -132, '#FFFFFF'))}
        {on ? (
          <g>
            <rect x={-56} y={-116} width={112} height={92} rx={8} fill="#FFB84D" />
            <rect x={-60} y={-24} width={120} height={60} rx={8} fill={shade(c, -0.05)} {...o(c)} transform="translate(0 4) skewX(-10)" />
            <g transform="translate(0 -66)">
              <path d="M -30,10 L 30,10 L 26,-8 L -26,-8 Z" fill="#C98B5E" {...o('#C98B5E', 2)} />
              <path d="M -26,-8 C -26,-24 26,-24 26,-8 Z" fill="#FFF6E6" {...o('#E8DCC4', 2)} />
              <circle cx={0} cy={-22} r={5} fill="#E5484D" />
            </g>
            <g className="mhs-float" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.7} strokeLinecap="round">
              <path d="M -20,-150 q 6,-10 0,-20 q -6,-10 0,-20" />
              <path d="M 10,-150 q 6,-10 0,-20 q -6,-10 0,-20" />
            </g>
          </g>
        ) : (
          <g>
            <rect x={-56} y={-116} width={112} height={92} rx={8} fill="#3B3440" {...o('#3B3440', 2.5)} />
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
        <rect x={-90} y={-110} width={180} height={110} rx={6} fill={c} {...o(c)} />
        <rect x={-96} y={-124} width={192} height={18} rx={6} fill="#E8E2F2" {...o('#E8E2F2')} />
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
        <rect x={-90} y={-110} width={180} height={110} rx={6} fill={c} {...o(c)} />
        <rect x={-96} y={-124} width={192} height={18} rx={6} fill="#E8E2F2" {...o('#E8E2F2')} />
        <rect x={-50} y={-126} width={100} height={10} rx={4} fill="#B8C4D8" />
        <path d="M 30,-124 L 30,-160 Q 30,-170 16,-170 L 4,-170" stroke="#B8C4D8" strokeWidth={8} fill="none" strokeLinecap="round" />
        {knob(44, -134, '#FFFFFF')}
        {on && <path className="mhs-pour" d="M 2,-166 L 2,-124" stroke="#7EC8FF" strokeWidth={7} strokeLinecap="round" />}
        <rect x={-80} y={-98} width={160} height={88} rx={6} fill="none" stroke={shade(c, -0.12)} strokeWidth={3} />
        <path d="M 0,-98 L 0,-10" stroke={shade(c, -0.12)} strokeWidth={3} />
        <rect x={-74} y={-144} width={30} height={20} rx={3} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
        <ellipse cx={-59} cy={-150} rx={12} ry={6} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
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
          <rect x={-30} y={on ? -96 : -70} width={24} height={40} rx={8} fill="#E8B46A" {...o('#E8B46A', 2)} />
          <rect x={6} y={on ? -92 : -70} width={24} height={40} rx={8} fill="#E8B46A" {...o('#E8B46A', 2)} />
        </g>
        <rect x={-45} y={-62} width={90} height={62} rx={18} fill={c} {...o(c)} />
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
        <path d="M -24,0 L 24,0 L 6,-10 L 6,-30 L -6,-30 L -6,-10 Z" fill="#E8E2F2" {...o('#E8E2F2', 2)} />
        <ellipse cx={0} cy={-32} rx={50} ry={8} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
        <rect x={-38} y={-80} width={76} height={46} rx={10} fill={c} {...o(c)} />
        <path d="M -38,-70 Q -30,-60 -22,-70 Q -14,-60 -6,-70 Q 2,-60 10,-70 Q 18,-60 26,-70 Q 32,-62 38,-70 L 38,-80 L -38,-80 Z" fill="#FFFFFF" {...o('#E8E0F0', 1.6)} />
        <circle cx={0} cy={-88} r={8} fill="#E5484D" {...o('#E5484D', 2)} />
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
        <circle cx={-20} cy={-40} r={16} fill="#E5484D" {...o('#E5484D', 2.5)} />
        <circle cx={14} cy={-44} r={16} fill="#FF9F43" {...o('#FF9F43', 2.5)} />
        <path d="M -10,-52 C 10,-80 40,-70 40,-50 C 30,-60 10,-62 -10,-52 Z" fill="#FFE14D" {...o('#FFE14D', 2.5)} />
        <circle cx={-2} cy={-30} r={10} fill="#9C6BD6" {...o('#9C6BD6', 2)} />
        <path d="M -50,-32 Q 0,-26 50,-32 Q 44,0 0,0 Q -44,0 -50,-32 Z" fill={c} {...o(c)} />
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
        <path d="M 30,-34 L 50,-58 L 44,-30 Z" fill={c} {...o(c, 2.5)} />
        <path d="M -34,-40 C -54,-40 -54,-14 -34,-16" stroke={ink(c)} strokeWidth={7} fill="none" />
        <path d="M -36,0 C -46,-40 -30,-62 0,-62 C 30,-62 46,-40 36,0 Z" fill={c} {...o(c)} />
        <circle cx={0} cy={-66} r={7} fill={shade(c, -0.15)} {...o(c, 2)} />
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
        <path d="M 120,-110 L 120,-160 Q 120,-172 106,-172 L 92,-172" stroke="#B8C4D8" strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M -150,-104 L 150,-104 L 140,-20 Q 136,-4 120,-4 L -120,-4 Q -136,-4 -140,-20 Z" fill={shade(c, -0.12)} />
        <ellipse cx={0} cy={-104} rx={140} ry={10} fill="#9FD8FF" />
      </g>
    ),
    front: (c, on) => (
      <g>
        <g fill="#FFFFFF" className={on ? 'mhs-bubbles' : undefined}>
          {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((x, i) => (
            <circle key={x} cx={x} cy={-108 + (i % 2) * 6} r={18 - (i % 3) * 3} {...o('#E0EAF6', 2)} />
          ))}
        </g>
        <path d="M -156,-106 L 156,-106 L 146,-18 Q 142,0 122,0 L -122,0 Q -142,0 -146,-18 Z" fill={c} {...o(c)} />
        {[-120, 120].map((x) => (
          <path key={x} d={`M ${x - 10},0 L ${x - 14},14 L ${x + 14},14 L ${x + 10},0`} fill="#F2C14E" {...o('#F2C14E', 2)} />
        ))}
        {shine('M -120,-80 L -110,-30')}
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
        <rect x={-85} y={-320} width={170} height={320} rx={10} fill="#EAF6FF" opacity={0.6} {...o('#B8D8EC', 3)} />
        <path d="M 60,-320 L 60,-270 Q 60,-260 50,-260 L 20,-260" stroke="#B8C4D8" strokeWidth={7} fill="none" />
        <ellipse cx={14} cy={-256} rx={24} ry={8} fill="#B8C4D8" {...o('#B8C4D8', 2)} />
        {on && (
          <g className="mhs-rain" stroke="#7EC8FF" strokeWidth={3} strokeLinecap="round" opacity={0.8}>
            {[-6, 4, 14, 24, 34].map((x, i) => (
              <path key={x} d={`M ${x - 4 + i * 2},-244 L ${x - 10 + i * 4},-20`} strokeDasharray="10 16" />
            ))}
          </g>
        )}
        <rect x={-85} y={-14} width={170} height={14} rx={6} fill="#FFFFFF" {...o('#D8D0EA', 2)} />
      </g>
    ),
    front: (c) => (
      <g>
        <path d="M -85,-320 Q -60,-200 -80,-20 L -40,-20 Q -30,-200 -50,-320 Z" fill={c} opacity={0.85} {...o(c, 2.5)} />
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
        <path d="M -16,0 L -12,-80 L 12,-80 L 16,0 Z" fill={c} {...o(c)} />
        <path d="M -55,-110 L 55,-110 Q 52,-74 0,-74 Q -52,-74 -55,-110 Z" fill={c} {...o(c)} />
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
        <rect x={-36} y={-160} width={72} height={70} rx={10} fill={c} {...o(c)} />
        <rect x={20} y={-150} width={14} height={8} rx={3} fill="#B8C4D8" />
        <path d="M -24,0 L -20,-40 L 20,-40 L 24,0 Z" fill={c} {...o(c)} />
        <ellipse cx={0} cy={-62} rx={48} ry={24} fill={c} {...o(c)} />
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
        <path d="M -60,-100 L -10,-100 L -14,0 L -56,0 Z" fill={c} {...o(c)} />
        <path d="M -56,-20 L -14,-20" stroke="#FFFFFF" strokeWidth={5} />
        <path d="M 8,-100 L 60,-100 L 58,-30 L 10,-30 Z" fill={shade(c, 0.3)} {...o(c)} />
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
        <rect x={-60} y={-140} width={120} height={140} rx={60} fill={c} {...o(c)} />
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
        <path d="M -28,-14 C -30,-34 0,-30 6,-26 C 6,-50 34,-52 34,-30 C 34,-22 28,-18 24,-16 C 30,-10 28,0 0,0 C -24,0 -28,-6 -28,-14 Z" fill={c} {...o(c, 2.5)} />
        <path d="M 32,-34 L 44,-30 L 32,-26 Z" fill="#FF9F43" {...o('#FF9F43', 1.6)} />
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
        <path d="M -30,-80 Q -20,-100 0,-86 Q 20,-104 34,-80" fill="#FF7FB0" {...o('#FF7FB0', 2.5)} />
        <path d="M -44,-80 L 44,-80 L 36,0 L -36,0 Z" fill={c} {...o(c)} />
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
        <g transform="translate(0 -60)">{plantLeaves(on ? '#FF7FB0' : '#FF7FB0', on)}</g>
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
        <rect x={-14} y={-110} width={28} height={80} rx={14} fill="#5DBB6E" {...o('#4FA66A', 2.5)} />
        <path d="M -14,-70 L -28,-70 Q -32,-70 -32,-76 L -32,-90" stroke="#4FA66A" strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M 14,-60 L 26,-60 L 26,-80" stroke="#4FA66A" strokeWidth={12} fill="none" strokeLinecap="round" />
        {on && (
          <g transform="translate(0 -112)">
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={0} cy={-6} rx={5} ry={7} fill="#FF7FB0" transform={`rotate(${r})`} />
            ))}
            <circle r={4} fill="#FFE14D" />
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
        <rect x={-60} y={-100} width={120} height={100} rx={6} fill={c} {...o(c)} />
        <rect x={-48} y={-88} width={96} height={76} fill="#BFE6FF" />
        <path d="M -48,-12 L -20,-50 L 0,-30 L 20,-56 L 48,-12 Z" fill="#7ED97E" />
        <circle cx={26} cy={-70} r={9} fill="#FFE14D" />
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
        <rect x={-45} y={-120} width={90} height={120} rx={6} fill={c} {...o(c)} />
        <rect x={-34} y={-108} width={68} height={96} fill="#FFF0F6" />
        <path d="M 0,-20 L 0,-70" stroke="#4FA66A" strokeWidth={4} />
        <path d="M 0,-40 q 14,-10 20,-2 q -10,8 -20,2" fill="#5DBB6E" />
        {[0, 60, 120, 180, 240, 300].map((r) => (
          <ellipse key={r} cx={0} cy={-80} rx={7} ry={12} fill="#FF7FB0" transform={`rotate(${r} 0 -80)`} />
        ))}
        <circle cx={0} cy={-80} r={7} fill="#FFE14D" />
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
        <circle r={45} fill={c} {...o(c)} />
        <circle r={36} fill="#FFFFFF" />
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x={-2} y={-32} width={4} height={8} fill="#5A4E78" transform={`rotate(${a})`} />
        ))}
        <g className="mhs-clock-hand">
          <path d="M 0,0 L 0,-26" stroke="#5A4E78" strokeWidth={3} strokeLinecap="round" />
        </g>
        <path d="M 0,0 L 14,6" stroke="#5A4E78" strokeWidth={4} strokeLinecap="round" />
        <circle r={4} fill="#E5484D" />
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
        <rect x={-70} y={-170} width={140} height={150} rx={10} fill="#FFFFFF" {...o('#E0D8EC')} />
        <rect x={-60} y={-160} width={120} height={130} rx={4} fill="#9FD8FF" />
        <circle cx={30} cy={-130} r={14} fill="#FFE97A" />
        <ellipse cx={-20} cy={-120} rx={24} ry={10} fill="#FFFFFF" />
        <path d="M -60,-50 Q -20,-70 20,-50 Q 40,-60 60,-50 L 60,-30 L -60,-30 Z" fill="#7ED97E" />
        <path d="M 0,-160 L 0,-30 M -60,-95 L 60,-95" stroke="#FFFFFF" strokeWidth={6} />
        <rect x={-80} y={-26} width={160} height={14} rx={6} fill="#FFFFFF" {...o('#E0D8EC', 2.5)} />
        <path d="M -90,-180 L 90,-180" stroke="#C98B5E" strokeWidth={6} strokeLinecap="round" />
        {!on ? (
          <g>
            <path d="M -88,-180 Q -60,-120 -88,-30 L -66,-30 Q -56,-110 -60,-180 Z" fill={c} {...o(c, 2.5)} />
            <path d="M 88,-180 Q 60,-120 88,-30 L 66,-30 Q 56,-110 60,-180 Z" fill={c} {...o(c, 2.5)} />
          </g>
        ) : (
          <g>
            <path d="M -88,-180 L -2,-180 L -2,-30 Q -30,-40 -88,-30 Z" fill={c} {...o(c, 2.5)} />
            <path d="M 88,-180 L 2,-180 L 2,-30 Q 30,-40 88,-30 Z" fill={c} {...o(c, 2.5)} />
            <path d="M -60,-170 L -60,-40 M -30,-170 L -30,-36 M 30,-170 L 30,-36 M 60,-170 L 60,-40" stroke={shade(c, -0.12)} strokeWidth={2} />
          </g>
        )}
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
        <rect x={-80} y={-14} width={160} height={14} rx={5} fill={c} {...o(c)} />
        <path d="M -60,0 L -60,14 M 60,0 L 60,14" stroke={shade(c, -0.2)} strokeWidth={6} />
        <rect x={-66} y={-54} width={24} height={40} rx={5} fill="#FFD27A" {...o('#FFD27A', 2)} />
        <rect x={-38} y={-46} width={20} height={32} rx={5} fill="#FF7FB0" {...o('#FF7FB0', 2)} />
        <circle cx={10} cy={-30} r={16} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
        <path d="M 40,-14 L 40,-50 L 66,-14 Z" fill="#7ED97E" {...o('#7ED97E', 2)} />
      </g>
    ),
  },
  {
    id: 'star-garland',
    name: 'Star Garland',
    rooms: ['bedroom', 'living'],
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
          return <path key={i} transform={`translate(${x} ${y}) scale(1.6)`} d="M 0,-8 L 2.4,-2.6 L 8,-2.4 L 3.6,1.2 L 5,7 L 0,3.8 L -5,7 L -3.6,1.2 L -8,-2.4 L -2.4,-2.6 Z" fill={cols[i % 4]} {...o(cols[i % 4], 1.4)} />;
        })}
      </g>
    ),
  },
  {
    id: 'rainbow-art',
    name: 'Rainbow Art',
    rooms: ['bedroom', 'living', 'kitchen'],
    cat: 'wall',
    place: 'wall',
    w: 140,
    h: 90,
    colors: ['#FFFFFF', '#F2C14E', '#F7A8C8'],
    draw: (c) => (
      <g>
        <rect x={-70} y={-90} width={140} height={90} rx={8} fill={c} {...o(c)} />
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
    rooms: ['living', 'bedroom', 'kitchen', 'bathroom'],
    cat: 'rugs',
    place: 'rug',
    w: 300,
    h: 70,
    colors: ['#FFB8D6', '#C9B6FF', '#9FD0FF', '#FFE08A', '#B8E0B0', '#FF8A73'],
    draw: (c) => (
      <g>
        <ellipse cx={0} cy={-35} rx={150} ry={35} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-35} rx={110} ry={24} fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={0.7} />
        <ellipse cx={0} cy={-35} rx={60} ry={12} fill={shade(c, -0.08)} />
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
        <path d="M -140,-70 L 140,-70 L 160,0 L -160,0 Z" fill={c} {...o(c)} />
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
        <path d="M 0,0 C -150,-80 -120,-190 -50,-180 C -20,-176 0,-150 0,-130 C 0,-150 20,-176 50,-180 C 120,-190 150,-80 0,0 Z" fill={c} {...o(c, 5)} />
        <path d="M 0,-34 C -90,-90 -76,-156 -40,-150 C -22,-148 0,-130 0,-112" stroke="#FFFFFF" strokeWidth={10} fill="none" opacity={0.5} />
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
        <rect x={-90} y={-50} width={180} height={50} rx={24} fill={c} {...o(c)} />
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
        <rect x={-46} y={-70} width={92} height={14} rx={6} fill={c} {...o(c)} />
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
        <path d="M -130,0 L -130,-200 M -80,0 L -80,-200" stroke="#9C7CE0" strokeWidth={10} strokeLinecap="round" />
        {[-40, -80, -120, -160].map((y) => (
          <path key={y} d={`M -130,${y} L -80,${y}`} stroke="#9C7CE0" strokeWidth={7} strokeLinecap="round" />
        ))}
        <rect x={-140} y={-210} width={70} height={16} rx={6} fill="#9C7CE0" {...o('#9C7CE0')} />
        <path d="M -76,-210 C 0,-210 40,-20 150,-10 L 150,10 C 30,0 -10,-180 -76,-186 Z" fill={c} {...o(c)} />
        <path d="M -70,-202 C 0,-200 40,-14 146,-2" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6} />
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
        <ellipse cx={0} cy={-62} rx={130} ry={24} fill={c} {...o(c)} />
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
        <path d="M -100,-50 L 100,-50 L 90,0 L -90,0 Z" fill={c} {...o(c)} />
        <ellipse cx={0} cy={-50} rx={100} ry={14} fill="#9FD8FF" {...o(c, 2.5)} />
        <rect x={-12} y={-130} width={24} height={80} fill={c} {...o(c)} />
        <ellipse cx={0} cy={-130} rx={46} ry={10} fill={c} {...o(c)} />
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
        <path d="M -16,0 L -12,-170 L 12,-170 L 16,0 Z" fill="#9C6B45" {...o('#9C6B45')} />
        {[
          [-60, -200, 70],
          [60, -200, 70],
          [0, -260, 80],
          [-30, -160, 60],
          [40, -150, 56],
        ].map(([cx, cy, r]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill={c} {...o(c)} />
        ))}
        {[
          [-60, -200, 60],
          [60, -200, 60],
          [0, -260, 70],
          [-30, -160, 50],
          [40, -150, 46],
        ].map(([cx, cy, r]) => (
          <circle key={`i${cx}${cy}`} cx={cx} cy={cy} r={r} fill={c} />
        ))}
        {[
          [-70, -190],
          [50, -230],
          [10, -170],
          [-20, -260],
          [76, -170],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={11} fill="#E5484D" {...o('#E5484D', 2)} />
        ))}
        {on && (
          <g className="mhs-fall" fill="#E5484D">
            <circle cx={-40} cy={-60} r={11} />
            <circle cx={60} cy={-40} r={11} />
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
        <path d="M -40,-140 L 40,-140 L 36,-70 L -36,-70 Z" fill={c} {...o(c)} />
        {[-120, -100, -80].map((y) => (
          <path key={y} d={`M -36,${y} L 36,${y}`} stroke={shade(c, -0.12)} strokeWidth={3} />
        ))}
        <rect x={-46} y={-76} width={92} height={16} rx={8} fill={shade(c, -0.06)} {...o(c)} />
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
        <rect x={-110} y={-120} width={220} height={14} rx={6} fill={c} {...o(c)} />
        <rect x={-110} y={-98} width={220} height={14} rx={6} fill={c} {...o(c)} />
        <rect x={-116} y={-72} width={232} height={16} rx={6} fill={shade(c, -0.08)} {...o(c)} />
        <path d="M -96,-56 L -96,0 M 96,-56 L 96,0" stroke="#5A4E78" strokeWidth={8} strokeLinecap="round" />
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
        <path d="M -130,-60 L 130,-60 L 140,0 L -140,0 Z" fill={c} {...o(c)} />
        <path d="M -116,-56 L 116,-56 L 122,-12 L -122,-12 Z" fill="#FFE3A3" />
        <path d={on ? 'M -30,-30 C -30,-60 10,-60 10,-30 Z' : 'M -40,-24 C -40,-40 -10,-40 -10,-24 Z'} fill="#F2C97A" {...o('#F2C97A', 2)} />
        <g transform="translate(60 -36)">
          <path d="M -12,0 L 12,0 L 8,-20 L -8,-20 Z" fill="#E5484D" {...o('#E5484D', 2)} />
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
        <path d="M -140,-46 Q -140,0 0,0 Q 140,0 140,-46 Q 140,-30 0,-28 Q -140,-30 -140,-46 Z" fill={c} {...o(c)} />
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
        <rect x={-30} y={-196} width={60} height={56} rx={4} fill={c} {...o(c)} />
        <path d="M -40,-192 L 0,-222 L 40,-192 Z" fill="#E5576F" {...o('#E5576F')} />
        <circle cx={0} cy={-170} r={10} fill="#5A3D6E" />
        <g className={on ? 'mhs-hop' : undefined} transform="translate(26 -146)">
          <ellipse rx={12} ry={9} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
          <circle cx={8} cy={-8} r={7} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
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
        <rect x={-120} y={-28} width={240} height={28} rx={8} fill={c} {...o(c)} />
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
        <path d="M -60,-100 L 60,-100 Q 56,-60 0,-60 Q -56,-60 -60,-100 Z" fill={c} {...o(c)} />
        <path d="M -60,-102 L 60,-102" stroke="#5A4E78" strokeWidth={5} />
        {on && (
          <g>
            <ellipse cx={-20} cy={-110} rx={16} ry={7} fill="#B0603A" {...o('#B0603A', 2)} />
            <ellipse cx={18} cy={-110} rx={16} ry={7} fill="#E8A04A" {...o('#E8A04A', 2)} />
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
    rooms: ['garden', 'bedroom', 'living'],
    cat: 'fun',
    place: 'free',
    w: 140,
    h: 60,
    colors: ['#FFFFFF', '#FFD54F', '#7EC8FF'],
    act: 'music',
    sfx: 'xylo',
    draw: (c, on) => (
      <g>
        <rect x={-70} y={-24} width={140} height={10} rx={4} fill={c} {...o(c, 2.5)} />
        {['#FF6B6B', '#FFA94D', '#FFE14D', '#7ED97E', '#4DA3FF', '#9C7CE0'].map((col, i) => (
          <rect key={col} x={-62 + i * 21} y={-50 + i * 3} width={17} height={44 - i * 6} rx={4} fill={col} {...o(col, 2)} />
        ))}
        <g transform="translate(60 -60)">{notes(on)}</g>
        <path d="M -60,4 L -70,-10" stroke="#5A4E78" strokeWidth={3} />
        <circle cx={-70} cy={-12} r={5} fill="#E5484D" />
      </g>
    ),
  },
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
    </defs>
  );
}
