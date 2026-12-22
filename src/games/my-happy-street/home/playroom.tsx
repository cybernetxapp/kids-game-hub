import { mix, shade } from '../character/color';
import { knob, notes, o, puff, SH, Star, wood } from './art';
import type { FurnitureDef } from './furniture';

/** Playroom furniture. Same rules as furniture.tsx: origin at the bottom centre. */

const BALLS = ['#FF7FB0', '#FFD54F', '#4FB9F5', '#7ED97E', '#B99BFF', '#FF8A4D'];
const balls = (y: number, n: number, w: number, k: number) =>
  Array.from({ length: n }, (_, i) => {
    const x = -w + (i * 2 * w) / (n - 1);
    const c = BALLS[(i * 5 + k) % 6];
    return (
      <g key={`${y}${i}`} transform={`translate(${x} ${y + ((i + k) % 2) * 5})`}>
        <circle r={15} fill={c} {...o(c, 2.2)} />
        <path d="M -8,-4 Q -6,-10 0,-10" stroke="#fff" strokeWidth={3.4} opacity={0.75} fill="none" strokeLinecap="round" />
      </g>
    );
  });

const Wheel = ({ x, r = 9.5, c }: { x: number; r?: number; c: string }) => (
  <g>
    <circle cx={x} cy={-r} r={r} fill={c} {...o(c, 2.6)} />
    <circle cx={x} cy={-r} r={2.6} fill="#fff" />
  </g>
);

const DOORWAY = 'M -86,2 C -86,-130 -62,-232 0,-244 C 62,-232 86,-130 86,2 Z';

export const PLAYROOM: FurnitureDef[] = [
  {
    id: 'play-tent',
    name: 'Play Tent',
    rooms: ['playroom', 'bedroom'],
    cat: 'fun',
    place: 'floor',
    w: 320,
    h: 400,
    colors: ['#FF9EC4', '#8CCBFF', '#B99BFF', '#7FD6B0'],
    act: 'sit',
    say: ['Secret den!', 'Come in!', 'Shhh!'],
    seats: [{ x: 0, y: 6 }],
    draw: (c) => (
      <g>
        <path d="M -30,-398 L 152,0 M 30,-398 L -152,0" {...o('#C98B5E', 12)} />
        <path d="M -30,-398 L 152,0 M 30,-398 L -152,0" stroke="#E0A878" strokeWidth={7} strokeLinecap="round" />
        <path d="M 0,-350 L 162,0 Q 0,12 -162,0 Z" fill="#FFF6EC" {...o(c, 3.5)} />
        <path d="M 0,-350 L 162,0 Q 128,8 96,8 Z" fill={SH} opacity={0.09} />
        {[[0, -300, '#FFD54F'], [-34, -258, c], [36, -252, '#8CCBFF'], [-88, -118, '#FFD54F'], [94, -128, c], [-120, -40, '#B99BFF'], [124, -48, '#FFD54F'], [-72, -190, '#8CCBFF'], [76, -196, '#B99BFF']].map(([x, y, col]) => (
          <Star key={`${x}`} x={x as number} y={y as number} c={col as string} s={1.3} />
        ))}
        <path d={DOORWAY} fill="#7A5CA6" />
        <path d="M -70,-96 C -50,-190 50,-190 70,-96" stroke="#FFE97A" strokeWidth={2} fill="none" opacity={0.7} />
        {[-56, -30, 0, 30, 56].map((x, i) => (
          <circle key={x} className={i % 2 ? 'mhs-twinkle' : undefined} cx={x} cy={-160 + Math.abs(x) * 0.72 - (x ? 6 : 8)} r={5} fill="#FFF3B0" />
        ))}
        {puff(-70, -26, 66, 28, '#8CCBFF', 12)}
        {puff(0, -24, 66, 26, '#FFE08A', 12)}
      </g>
    ),
    front: (c) => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 0,-244 C 38,-236 66,-196 78,-118 C 92,-92 104,-82 112,-66 C 108,-38 100,-16 92,6 L 86,4 C 88,-120 60,-228 0,-244 Z" fill={mix(c, '#FFFFFF', 0.2)} {...o(c, 2.6)} />
            <path d="M 76,-106 Q 92,-96 106,-82" stroke="#FFD54F" strokeWidth={6} strokeLinecap="round" fill="none" />
          </g>
        ))}
      </g>
    ),
  },
  {
    id: 'easel',
    name: 'Art Easel',
    rooms: ['playroom', 'bedroom', 'living'],
    cat: 'fun',
    place: 'floor',
    w: 150,
    h: 225,
    colors: ['#E0A878', '#FF9EC4', '#8CCBFF', '#FFFFFF'],
    act: 'paint',
    sfx: 'sparkle',
    draw: (c, on) => (
      <g>
        <path d="M -52,0 L -6,-222 M 52,0 L 6,-222" {...o(c, 11)} />
        <path d="M -52,0 L -6,-222 M 52,0 L 6,-222" stroke={c} strokeWidth={6.5} strokeLinecap="round" />
        <rect x={-66} y={-202} width={132} height={114} rx={5} fill="#fff" {...o('#DCD2EC')} />
        {on ? (
          <g className="mhs-pop-up">
            <rect x={-58} y={-194} width={116} height={98} rx={3} fill="#E6DEFF" />
            <circle cx={0} cy={-140} r={32} fill="#FFB45E" {...o('#F2A65A', 2.4)} />
            <path d="M -30,-156 L -26,-184 L -8,-170 Z M 30,-156 L 26,-184 L 8,-170 Z" fill="#FFB45E" {...o('#F2A65A', 2.4)} />
            <circle cx={-11} cy={-144} r={3.6} fill="#3A2230" />
            <circle cx={11} cy={-144} r={3.6} fill="#3A2230" />
            <path d="M -7,-130 Q -3,-124 0,-130 Q 3,-124 7,-130" stroke="#3A2230" strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <path d="M -20,-134 l -16,-3 M -20,-129 l -15,3 M 20,-134 l 16,-3 M 20,-129 l 15,3" stroke="#3A2230" strokeWidth={1.8} strokeLinecap="round" />
            <Star x={-44} y={-182} c="#FF7FB0" />
            <Star x={46} y={-112} c="#4FB9F5" />
          </g>
        ) : (
          <g>
            <path d="M -58,-114 Q -22,-142 10,-118 Q 32,-134 58,-114 V -96 H -58 Z" fill="#7ED97E" />
            <circle cx={38} cy={-178} r={11} fill="#FFD54F" />
            {([[34, '#FF7FB0'], [27, '#FFD54F'], [20, '#8CCBFF']] as const).map(([r, col]) => (
              <path key={r} d={`M ${-12 - r},-128 A ${r} ${r} 0 0 1 ${-12 + r},-128`} stroke={col} strokeWidth={6.5} fill="none" />
            ))}
          </g>
        )}
        {wood(-72, -90, 144, 14, c, 5, false)}
        {['#FF7FB0', '#FFD54F', '#4F9DF2', '#58C777'].map((p, i) => (
          <g key={p} transform={`translate(${-45 + i * 30} -90)`}>
            <rect x={-10} y={-16} width={20} height={16} rx={3} fill="#fff" {...o('#DCD2EC', 2)} />
            <ellipse cy={-16} rx={10} ry={4} fill={p} {...o(p, 1.6)} />
          </g>
        ))}
      </g>
    ),
  },
  {
    id: 'ball-pit',
    name: 'Ball Pit',
    rooms: ['playroom', 'garden'],
    cat: 'fun',
    place: 'floor',
    w: 330,
    h: 100,
    colors: ['#A9D8FF', '#FFB8D8', '#C9B6FF', '#FFE08A'],
    act: 'bathe',
    sfx: 'bubble',
    say: ['Ball pit!', 'Find me!', 'So many balls!'],
    seats: [
      { x: -62, y: -8 },
      { x: 62, y: -8 },
    ],
    draw: (c) => (
      <g>
        {puff(-156, -96, 312, 62, shade(c, -0.12), 26)}
        {balls(-72, 12, 130, 1)}
      </g>
    ),
    front: (c, on) => (
      <g>
        <g className={on ? 'mhs-balls' : undefined}>
          {balls(-58, 12, 128, 3)}
          {balls(-45, 12, 136, 2)}
        </g>
        {puff(-164, -46, 328, 48, c, 22)}
        {[-116, -58, 0, 58, 116].map((x, i) => (
          <Star key={x} x={x} y={-22} s={1.25} c={i % 2 ? '#FFFFFF' : i === 2 ? '#FF7FB0' : '#FFD54F'} />
        ))}
      </g>
    ),
  },
  {
    id: 'puppet-theatre',
    name: 'Puppet Theatre',
    rooms: ['playroom', 'bedroom'],
    cat: 'fun',
    place: 'floor',
    w: 240,
    h: 275,
    colors: ['#7C5CFF', '#4F9DF2', '#FF7FB0', '#4FB9AE'],
    act: 'music',
    sfx: 'musicbox',
    draw: (c, on) => (
      <g>
        {puff(-108, -100, 216, 100, c, 8)}
        {[-78, -39, 0, 39, 78].map((x) => (
          <Star key={x} x={x} y={-46} s={1.5} c="#FFD54F" />
        ))}
        <rect x={-108} y={-246} width={216} height={148} fill="#4B3A78" {...o(c)} />
        <g className={on ? 'mhs-puppet' : undefined}>
          <g transform="translate(-30 -100)">
            <path d="M -18,0 Q -20,-34 0,-36 Q 20,-34 18,0 Z" fill="#58C777" {...o('#4FA66A', 2.6)} />
            <circle cy={-50} r={22} fill="#7ED97E" {...o('#4FA66A', 2.6)} />
            {[-11, 11].map((x) => (
              <g key={x}>
                <circle cx={x} cy={-68} r={8} fill="#fff" {...o('#4FA66A', 2.4)} />
                <circle cx={x + 1} cy={-67} r={3.4} fill="#3A2230" />
              </g>
            ))}
            <path d="M -11,-46 Q 0,-36 11,-46" stroke="#2F6E3E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </g>
        </g>
        <g className={on ? 'mhs-puppet mhs-puppet2' : undefined}>
          <g transform="translate(34 -100)">
            <path d="M -18,0 Q -18,-30 0,-34 Q 18,-30 18,0 Z" fill="#FF9EC4" {...o('#FF7FB0', 2.6)} />
            <circle cy={-48} r={20} fill="#D79A6C" {...o('#B9764A', 2.6)} />
            <path d="M -21,-46 C -22,-74 22,-74 21,-46 Q 10,-60 0,-58 Q -10,-60 -21,-46 Z" fill="#5A3226" {...o('#4A2E22', 2.4)} />
            <path d="M -11,-66 L -11,-82 -5,-75 0,-84 5,-75 11,-82 11,-66 Z" fill="#FFD54F" {...o('#D89A1E', 2.2)} />
            <circle cx={-7} cy={-46} r={2.6} fill="#3A2230" />
            <circle cx={7} cy={-46} r={2.6} fill="#3A2230" />
            <path d="M -5,-38 Q 0,-34 5,-38" stroke="#8A2F42" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          </g>
        </g>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 54,-246 C 58,-198 70,-176 90,-164 C 84,-142 84,-122 86,-100 H 108 V -246 Z" fill="#E5576F" {...o('#E5576F')} />
            <path d="M 73,-244 C 75,-210 85,-188 98,-174 M 92,-244 C 94,-216 98,-198 104,-186 M 98,-152 V -104" stroke="#B83A52" strokeWidth={2.6} fill="none" />
          </g>
        ))}
        <path d="M -108,-240 Q -81,-216 -54,-240 Q -27,-216 0,-240 Q 27,-216 54,-240 Q 81,-216 108,-240 Z" fill="#E5576F" {...o('#E5576F', 2.6)} />
        {puff(-118, -273, 236, 35, '#FFD54F', 12)}
        {wood(-116, -106, 232, 14, '#E0A878', 5, false)}
        <g transform="translate(96 -280)">{notes(on)}</g>
      </g>
    ),
  },
  {
    id: 'dress-up-rail',
    name: 'Dress-up Rail',
    rooms: ['playroom', 'bedroom'],
    cat: 'fun',
    place: 'floor',
    w: 220,
    h: 215,
    colors: ['#FFE08A', '#FFFFFF', '#FF9EC4'],
    act: 'dress',
    sfx: 'sparkle',
    draw: (c) => (
      <g>
        <path d="M -88,0 V -200 H 88 V 0 M -106,0 H -70 M 70,0 H 106" fill="none" {...o(c, 11.5)} />
        <path d="M -88,0 V -200 H 88 V 0 M -106,0 H -70 M 70,0 H 106" fill="none" stroke={c} strokeWidth={7} strokeLinecap="round" />
        {([[-57, '#FF9EC4', 0], [-19, '#8E7BFF', 1], [19, '#FFD54F', 2], [57, '#6FCFC4', 0]] as const).map(([x, col, k]) => (
          <g key={x} transform={`translate(${x} -196) scale(1.08)`}>
            <path d="M 0,-8 V 2 L -13,12 H 13 L 0,2" stroke="#8D88A6" strokeWidth={2.6} fill="none" strokeLinejoin="round" />
            <path d={k === 1 ? 'M -13,12 H 13 C 18,40 24,80 28,112 Q 0,122 -28,112 C -24,80 -18,40 -13,12 Z' : 'M -12,12 H 12 L 11,46 L 26,96 Q 0,106 -26,96 L -11,46 Z'} fill={col} {...o(col, 2.8)} />
            <path d={k === 1 ? 'M -6,24 C -10,60 -12,84 -14,110 M 6,24 C 10,60 12,84 14,110' : 'M -11,46 H 11 M -5,52 L -11,96 M 5,52 L 11,96'} stroke={shade(col, -0.25)} strokeWidth={2.2} fill="none" />
            {k === 2 && <Star x={0} y={30} c="#fff" />}
          </g>
        ))}
        {puff(-64, -38, 128, 36, '#C98B5E', 8)}
        <path d="M -64,-22 H 64" stroke="#8B5A3C" strokeWidth={3} />
        {knob(0, -22)}
      </g>
    ),
  },
  {
    id: 'train-set',
    name: 'Toy Train',
    rooms: ['playroom', 'bedroom', 'living'],
    cat: 'fun',
    place: 'floor',
    w: 370,
    h: 110,
    colors: ['#E5484D', '#4FB9AE', '#7C5CFF'],
    act: 'bounce',
    sfx: 'whistle',
    draw: (c, on) => (
      <g>
        <path d="M -180,-2 H 180" stroke="#C98B5E" strokeWidth={11} strokeDasharray="10 11" />
        <path d="M -186,-5 H 186" stroke="#8D88A6" strokeWidth={4} strokeLinecap="round" />
        <g className={on ? 'mhs-train' : undefined}>
          <g transform="translate(-30 -6)">
            <path d="M -120,-14 H 60" stroke="#5A4E78" strokeWidth={5} />
            <g transform="translate(-114 0)">
              {[-9, 9].map((x) => (
                <circle key={x} cx={x} cy={-72} r={6} fill="#C98B5E" {...o('#C98B5E', 2)} />
              ))}
              <circle cx={0} cy={-60} r={14} fill="#C98B5E" {...o('#C98B5E', 2.4)} />
              <ellipse cx={0} cy={-56} rx={6} ry={4.6} fill="#F3D2B0" />
              <circle cx={-5} cy={-63} r={1.9} fill="#3A2230" />
              <circle cx={5} cy={-63} r={1.9} fill="#3A2230" />
              <circle cx={0} cy={-58} r={1.8} fill="#3A2230" />
              {puff(-32, -48, 64, 34, '#FFD54F', 8)}
              <Wheel x={-16} c="#7C5CFF" />
              <Wheel x={16} c="#7C5CFF" />
            </g>
            <g transform="translate(-34 0)">
              {([[-18, '#FF7FB0'], [2, '#B99BFF'], [20, '#7ED97E']] as const).map(([x, col]) => (
                <rect key={x} x={x - 9} y={-60} width={18} height={18} rx={3} fill={col} {...o(col, 2)} />
              ))}
              {puff(-32, -48, 64, 34, '#FF8A4D', 8)}
              <Wheel x={-16} c="#4FB9F5" />
              <Wheel x={16} c="#4FB9F5" />
            </g>
            <g transform="translate(74 0)">
              <path d="M 46,-52 L 41,-76 H 63 L 58,-52 Z" fill="#FFD54F" {...o('#F2C14E', 2.6)} />
              {puff(-4, -54, 78, 40, c, 14)}
              {puff(-40, -84, 44, 72, '#4F9DF2', 7)}
              <rect x={-31} y={-74} width={26} height={22} rx={4} fill="#CDEBFF" {...o('#8CCBFF', 2)} />
              <path d="M -46,-86 H 10" {...o(c, 11)} />
              <path d="M -46,-86 H 10" stroke={shade(c, 0.25)} strokeWidth={5} strokeLinecap="round" />
              {on && (
                <g className="mhs-float">
                  <circle cx={56} cy={-90} r={8} fill="#fff" />
                  <circle cx={68} cy={-104} r={12} fill="#fff" opacity={0.85} />
                </g>
              )}
              <circle cx={70} cy={-34} r={6} fill="#FFF3B0" {...o('#F2C14E', 2)} />
              <Wheel x={-22} r={13} c="#FFD54F" />
              <Wheel x={18} c="#FFD54F" />
              <Wheel x={46} c="#FFD54F" />
            </g>
          </g>
        </g>
      </g>
    ),
  },
  {
    id: 'bunting',
    name: 'Bunting',
    rooms: ['playroom', 'bedroom', 'garden', 'living'],
    cat: 'wall',
    place: 'wall',
    w: 420,
    h: 70,
    colors: ['#FF7FB0', '#4FB9F5', '#7ED97E'],
    draw: (c) => {
      const cols = [c, '#FFD54F', '#B99BFF', '#FF8A73', '#8CCBFF'];
      return (
        <g>
          <path d="M -210,-68 Q 0,-28 210,-68" stroke="#fff" strokeWidth={5} fill="none" />
          <path d="M -210,-68 Q 0,-28 210,-68" stroke="#C9B6E6" strokeWidth={2} fill="none" />
          {Array.from({ length: 9 }, (_, i) => {
            const t = (i + 0.5) / 9;
            const x = -210 + 420 * t;
            const y = -68 + 80 * t * (1 - t);
            return <path key={i} transform={`translate(${x} ${y}) rotate(${(0.5 - t) * 16})`} d="M -17,0 H 17 L 0,30 Z" fill={cols[i % 5]} stroke="#fff" strokeWidth={2.6} strokeLinejoin="round" />;
          })}
        </g>
      );
    },
  },
];

const Plate = ({ w = 46 }: { w?: number }) => (
  <g>
    <ellipse cx={0} cy={-6} rx={w} ry={7} fill="#FFFFFF" {...o('#D8D0EA', 2.4)} />
    <ellipse cx={0} cy={-8} rx={w - 9} ry={4} fill="#F1ECF8" />
  </g>
);

/** Bites until a treat is all gone. */
export const TREAT_BITES = 3;

/** What the bakery sells. They arrive on the kitchen table, and are in the Kitchen list too. */
export const TREATS: FurnitureDef[] = [
  {
    id: 'treat-cake',
    name: 'Celebration Cake',
    draw: (c: string) => (
      <g>
        <Plate w={52} />
        {puff(-40, -44, 80, 38, c, 9)}
        {puff(-28, -74, 56, 32, mix(c, '#FFFFFF', 0.45), 9)}
        <path d="M -40,-32 q 8,12 16,0 t 16,0 t 16,0 t 16,0 t 16,0" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M -28,-64 q 7,10 14,0 t 14,0 t 14,0 t 14,0" stroke="#fff" strokeWidth={4.4} fill="none" strokeLinecap="round" />
        {[-14, 0, 14].map((x, i) => (
          <g key={x}>
            <rect x={x - 2.4} y={-90} width={4.8} height={17} rx={2} fill={['#4FB9F5', '#FFD54F', '#FF7FB0'][i]} />
            <path className="mhs-flicker" d={`M ${x},-101 q 5,6 0,10 q -5,-4 0,-10 Z`} fill="#FF9F43" />
          </g>
        ))}
      </g>
    ),
    colors: ['#FF9EC4', '#8CCBFF', '#C9956B', '#C9B6FF'],
    h: 100,
  },
  {
    id: 'treat-donuts',
    name: 'Doughnuts',
    draw: (c: string) => (
      <g>
        <Plate w={54} />
        {([[-28, -18, c], [26, -18, '#8CCBFF'], [0, -40, '#A9714B']] as const).map(([x, y, col]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <ellipse rx={23} ry={15} fill="#E8B46A" {...o('#C98B5E', 2.4)} />
            <path d="M -21,-3 C -20,-18 20,-18 21,-3 Q 14,5 7,0 Q 0,7 -7,1 Q -15,6 -21,-3 Z" fill={col} />
            <ellipse cy={-4} rx={6} ry={3.4} fill="#B9763E" />
            <path d="M -13,-8 l 4,2 M 10,-10 l 4,3 M -4,-13 l 4,0 M 13,-3 l 3,-2" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
          </g>
        ))}
      </g>
    ),
    colors: ['#FF9EC4', '#FFE08A', '#C9B6FF'],
    h: 62,
  },
  {
    id: 'treat-cookies',
    name: 'Cookies',
    draw: (c: string) => (
      <g>
        <Plate w={50} />
        {([[-24, -16], [22, -16], [-2, -24], [8, -40]] as const).map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${i * 17 - 20})`}>
            <ellipse rx={20} ry={12} fill={c} {...o('#C98B5E', 2.4)} />
            {[[-9, -2], [2, -5], [9, 1], [-2, 4]].map(([a, b]) => (
              <circle key={a} cx={a} cy={b} r={2.5} fill="#6B4630" />
            ))}
          </g>
        ))}
      </g>
    ),
    colors: ['#E8B46A', '#F3D2A0', '#A9714B'],
    h: 58,
  },
  {
    id: 'treat-croissants',
    name: 'Croissants',
    draw: (c: string) => (
      <g>
        {([[-20, -26, -8], [22, -26, 10], [0, -42, 0]] as const).map(([x, y, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d="M -26,8 Q -28,-10 -8,-14 Q 0,-17 8,-14 Q 28,-10 26,8 Q 20,10 16,2 Q 0,-4 -16,2 Q -20,10 -26,8 Z" fill="#EBB05E" {...o('#C98B5E', 2.4)} />
            <path d="M -14,-11 l 3,11 M -4,-15 l 1,12 M 6,-15 l -1,12 M 15,-11 l -4,11" stroke="#FFE3B0" strokeWidth={2.6} strokeLinecap="round" />
          </g>
        ))}
        <path d="M -50,-24 H 50 L 40,0 H -40 Z" fill={c} {...o(c, 2.6)} />
        <path d="M -46,-14 H 46 M -30,-23 l 6,22 M -8,-23 l 2,22 M 14,-23 l -2,22 M 34,-23 l -7,22" stroke={shade(c, -0.18)} strokeWidth={2.4} />
      </g>
    ),
    colors: ['#D9A66E', '#FFB8D6', '#9FD0FF'],
    h: 64,
  },
  {
    id: 'treat-tart',
    name: 'Berry Tart',
    draw: (c: string) => (
      <g>
        <Plate w={52} />
        <path d="M -42,-24 H 42 L 34,-6 H -34 Z" fill="#E8B46A" {...o('#C98B5E', 2.6)} />
        <path d="M -42,-24 q 7,7 14,0 t 14,0 t 14,0 t 14,0 t 14,0 t 14,0" stroke="#C98B5E" strokeWidth={2.6} fill="none" />
        <ellipse cy={-26} rx={39} ry={9} fill="#FFF3CF" />
        {[-28, -10, 9, 27].map((x, i) => (
          <circle key={x} cx={x} cy={-30 - (i % 2) * 3} r={9} fill={i % 2 ? '#6F7BE0' : c} {...o(i % 2 ? '#6F7BE0' : c, 2)} />
        ))}
        <circle cx={0} cy={-40} r={9} fill={c} {...o(c, 2)} />
        <path d="M 0,-49 q 8,-8 14,-3 q -5,7 -14,3" fill="#7ED97E" {...o('#58B86A', 1.6)} />
      </g>
    ),
    colors: ['#F2505D', '#FF7FB0', '#8B55D9'],
    h: 58,
  },
  {
    id: 'treat-cupcakes',
    name: 'Cupcakes',
    draw: (c: string) => (
      <g>
        <Plate w={54} />
        {([[-30, c], [0, '#8CCBFF'], [30, '#FFE08A']] as const).map(([x, col]) => (
          <g key={x} transform={`translate(${x} -8)`}>
            <path d="M -13,-20 H 13 L 9,0 H -9 Z" fill="#fff" {...o('#E0A0BC', 2.2)} />
            <path d="M -5,-19 l 1,18 M 5,-19 l -1,18" stroke="#F3C6D8" strokeWidth={2} />
            <path d="M -17,-19 C -20,-32 -8,-34 -7,-34 C -5,-46 5,-46 7,-34 C 8,-34 20,-32 17,-19 Q 0,-12 -17,-19 Z" fill={col} {...o(col, 2.4)} />
            <path d="M -11,-25 Q -10,-30 -5,-30" stroke="#fff" strokeWidth={3.4} opacity={0.7} fill="none" strokeLinecap="round" />
            <circle cy={-44} r={4.6} fill="#EC4A52" {...o('#E5484D', 1.6)} />
          </g>
        ))}
      </g>
    ),
    colors: ['#FF9EC4', '#C9B6FF', '#A9E8C9'],
    h: 62,
  },
].map((t) => ({ ...t, rooms: ['kitchen', 'living', 'garden'], cat: 'kitchen' as const, place: 'free' as const, w: 110, act: 'eat' as const, sfx: 'munch' }) as FurnitureDef);
