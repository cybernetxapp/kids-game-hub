import type { ReactNode } from 'react';
import { ink, mix, shade } from '../character/color';
import type { Exterior } from '../state/types';
import { Crown, Door, Lit, Tufts, Window, type Season } from './exterior';

/**
 * Houses that aren't a wall with a roof on top: the Cupcake Cottage, Treehouse and Rocket House.
 * They follow the same Exterior choices as every other house (wall, roof, door and window),
 * and share the plot's garden, fence, path and mailbox, which HouseArt draws around them.
 */

const SH = '#3a1f5c';
const o = (c: string, w = 3.5) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

interface LandmarkProps {
  ext: Exterior;
  doorOpen: boolean;
  faces: ReactNode[];
  season: Season;
}

const Plank = ({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={5} fill={c} {...o(c, 2.6)} />
    <path d={`M ${x + 8},${y + 4} h ${w - 16}`} stroke="#fff" strokeWidth={2.6} opacity={0.45} strokeLinecap="round" />
  </g>
);

const SPRINKLES: [number, number, number, string][] = [
  [-120, -206, 20, '#FFD54F'],
  [-64, -216, -30, '#7C5CFF'],
  [84, -216, 40, '#4FC3F7'],
  [136, -200, -20, '#FFD54F'],
  [-84, -262, 50, '#4FC3F7'],
  [30, -262, -40, '#FFD54F'],
  [88, -264, 15, '#58C777'],
  [-40, -316, 20, '#FFD54F'],
  [46, -316, -30, '#58C777'],
];

function Cupcake({ ext, doorOpen, faces, season }: LandmarkProps) {
  const wrap = 'M -150,-168 H 150 L 118,0 H -118 Z';
  const icing = season === 'winter' ? mix(ext.roof, '#FFFFFF', 0.88) : mix(ext.roof, '#FFFFFF', 0.28);
  const layers: [number, number, number, number][] = [
    [-172, 178, 84, 0],
    [-232, 138, 80, 0.16],
    [-290, 92, 72, 0.32],
  ];
  return (
    <g>
      <path d={wrap} fill={ext.wall} {...o(ext.wall)} />
      {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((x, i) => (
        <path key={x} d={`M ${x - 13},-166 H ${x + 2} L ${x * 0.79 + 2},-2 H ${x * 0.79 - 10} Z`} fill={i % 2 ? '#FFFFFF' : shade(ext.wall, -0.1)} opacity={i % 2 ? 0.5 : 0.35} />
      ))}
      <Lit d={wrap} />
      {layers.map(([y, w, h, light], i) => {
        const hem = Array.from({ length: 6 }, (_, k) => {
          const x2 = w - ((k + 1) * 2 * w) / 6;
          return `Q ${x2 + w / 6},${y + (i ? 16 : 26)} ${x2},${y}`;
        }).join(' ');
        const d = `M ${-w},${y} C ${-w - 26},${y - h * 0.8} ${-w * 0.5},${y - h} 0,${y - h} C ${w * 0.5},${y - h} ${w + 26},${y - h * 0.8} ${w},${y} ${hem} Z`;
        return (
          <g key={y}>
            <path d={d} fill={shade(icing, light)} {...o(season === 'winter' ? '#A9C4E4' : ext.roof)} />
            <Lit d={d} />
            <path d={`M ${-w * 0.86},${y - h * 0.34} Q ${-w * 0.72},${y - h * 0.6} ${-w * 0.45},${y - h * 0.7}`} stroke="#fff" strokeWidth={8} opacity={0.6} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
      {SPRINKLES.map(([x, y, a, c]) => (
        <rect key={x} x={-11} y={-4} width={22} height={8} rx={4} fill={c} {...o(c, 1.8)} transform={`translate(${x} ${y}) rotate(${a})`} />
      ))}
      <path d="M 0,-400 Q 10,-432 36,-438" stroke="#5FA04E" strokeWidth={6} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-378} r={30} fill="#EC4A52" {...o('#E5484D')} />
      <path d="M -15,-388 Q -12,-398 -2,-400" stroke="#fff" strokeWidth={7} opacity={0.7} fill="none" strokeLinecap="round" />
      {[-80, 80].map((x, i) => (
        <Window key={x} kind={ext.window} x={x} y={-88} trim="#FFFFFF" face={faces[i]} curtain={mix(ext.roof, '#FFFFFF', 0.62)} scale={ext.window === 'shutters' ? 0.6 : 0.78} />
      ))}
      <Door kind={ext.door} c={ext.doorColor} open={doorOpen} />
    </g>
  );
}

function Treehouse({ ext, doorOpen, faces, season }: LandmarkProps) {
  const roof = 'M -134,-318 L 0,-424 L 134,-318 Q 100,-330 68,-314 Q 34,-330 0,-314 Q -34,-330 -68,-314 Q -100,-330 -134,-318 Z';
  const leaf = ext.tree === 'blossom' ? '#FFB0D0' : season === 'autumn' ? '#F0A73C' : season === 'winter' ? '#7FBF9A' : '#62C06D';
  const trim = shade(ext.wall, -0.2);
  return (
    <g>
      <g transform="translate(0 26) scale(2.1 1.75)">
        <Crown c={leaf} />
        {season === 'winter' && <path d="M -92,-196 C -86,-236 -50,-246 -44,-250 C -34,-288 34,-288 44,-254 C 74,-254 96,-228 96,-194 Q 78,-210 64,-196 Q 46,-214 28,-200 Q 8,-222 -12,-202 Q -32,-216 -50,-198 Q -72,-212 -92,-196 Z" fill="#FFFFFF" stroke="#C9DDF2" strokeWidth={1.6} />}
      </g>
      {ext.tree === 'apple' &&
        season !== 'winter' &&
        [[-170, -250], [-150, -330], [164, -262], [140, -340], [-176, -180], [172, -188]].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <circle cx={x} cy={y} r={13} fill="#EC4A52" {...o('#E5484D', 2.4)} />
            <circle cx={x - 4} cy={y - 4} r={3.4} fill="#fff" opacity={0.6} />
          </g>
        ))}
      <path d="M -84,4 Q -52,-14 -46,-70 L -38,-178 H 40 L 48,-70 Q 54,-14 88,4 Q 50,-6 26,6 Q 0,-8 -26,6 Q -54,-6 -84,4 Z" fill="#A87450" {...o('#9C6B45')} />
      <path d="M 18,4 L 22,-178 H 40 L 48,-70 Q 54,-14 84,2 Q 50,-6 26,4 Z" fill={SH} opacity={0.15} />
      <path d="M 34,-40 Q 38,-70 33,-96 M 10,-20 Q 14,-44 10,-60" stroke="#7E5336" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <path d="M -38,-140 L -100,-188 M 40,-140 L 102,-188" {...o('#9C6B45', 18)} />
      <path d="M -38,-140 L -100,-188 M 40,-140 L 102,-188" stroke="#A87450" strokeWidth={11} strokeLinecap="round" />
      <rect x={-96} y={-322} width={192} height={130} rx={6} fill={ext.wall} {...o(ext.wall)} />
      <path d="M -94,-296 H 94 M -94,-270 H 94 M -94,-244 H 94 M -94,-218 H 94 M 66,-244 V -218 M 20,-218 V -194" stroke={trim} strokeWidth={2.6} />
      <Lit d="M -96,-322 H 96 V -192 H -96 Z" />
      <path d={roof} fill={ext.roof} {...o(ext.roof)} />
      <Lit d={roof} />
      <path d="M -84,-350 Q -50,-340 -30,-352 Q 0,-340 30,-352 Q 60,-340 84,-350 M -44,-382 Q 0,-370 44,-382" stroke={shade(ext.roof, -0.22)} strokeWidth={3} fill="none" />
      {season === 'winter' && <path d="M -78,-366 L 0,-430 L 78,-366 Q 62,-354 46,-368 Q 26,-346 4,-366 Q -18,-346 -40,-368 Q -60,-354 -78,-366 Z" fill="#FFFFFF" stroke="#C4D8EE" strokeWidth={3} strokeLinejoin="round" />}
      <Window kind={ext.window} x={50} y={-256} trim="#FFFFFF" face={faces[0]} curtain={mix(ext.roof, '#FFFFFF', 0.62)} scale={ext.window === 'shutters' ? 0.66 : 0.76} />
      <g transform="translate(-38 -196) scale(0.86)">
        <Door kind={ext.door} c={ext.doorColor} open={doorOpen} />
      </g>
      <Plank x={-128} y={-198} w={256} h={18} c="#C98B5E" />
      {[-118, -92, 78, 98, 118].map((x) => (
        <rect key={x} x={x - 4} y={-230} width={8} height={32} rx={3} fill="#E0A878" {...o('#C98B5E', 2)} />
      ))}
      <path d="M -124,-232 H -84 M 72,-232 H 124" {...o('#C98B5E', 9)} />
      <path d="M -124,-232 H -84 M 72,-232 H 124" stroke="#E0A878" strokeWidth={5} strokeLinecap="round" />
      {/* rope ladder */}
      <path d="M -62,-182 L -76,2 M -14,-182 L -14,2" stroke="#D9B77E" strokeWidth={6} strokeLinecap="round" />
      {[-160, -134, -108, -82, -56, -30, -8].map((y, i) => (
        <Plank key={y} x={-70 - i * 1.8} y={y} w={62 + i * 1.8} h={11} c="#E0A878" />
      ))}
      {/* swing */}
      <g className="mhs-tree-swing">
        <path d="M 92,-180 V -84 M 136,-180 V -84" stroke="#D9B77E" strokeWidth={4} />
        <Plank x={84} y={-88} w={60} h={11} c={ext.doorColor === '#FFFFFF' ? '#FF7FB0' : ext.doorColor} />
      </g>
      {[-112, -60, 60, 112].map((x, i) => (
        <g key={x} transform={`translate(${x} ${-316 + (i % 3 ? 6 : 0)})`}>
          <path d="M 0,-2 V 8" stroke="#5A4E78" strokeWidth={2} />
          <path d="M -7,8 H 7 L 5,24 H -5 Z" fill="#FFF3B0" {...o('#F2C14E', 2)} />
        </g>
      ))}
      {season !== 'winter' && <Tufts w={84} />}
    </g>
  );
}

function Rocket({ ext, doorOpen, faces, season }: LandmarkProps) {
  const b = 'M -92,-10 C -118,-130 -104,-270 0,-390 C 104,-270 118,-130 92,-10 Q 0,8 -92,-10 Z';
  const fin = mix(ext.roof, '#FF8A4D', 0.5);
  return (
    <g>
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M 84,-150 C 140,-124 158,-60 150,0 L 112,-18 Q 100,-30 84,-34 Z" fill={fin} {...o(fin)} />
          <path d="M 106,-120 C 130,-98 142,-60 140,-24" stroke="#fff" strokeWidth={6} opacity={0.45} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <defs>
        <clipPath id="mhs-rocket">
          <path d={b} />
        </clipPath>
      </defs>
      <path d={b} fill={ext.wall} />
      <g clipPath="url(#mhs-rocket)">
        <path d="M -120,-282 Q 0,-260 120,-282 V -400 H -120 Z" fill={ext.roof} />
        <path d="M -120,-282 Q 0,-260 120,-282 V -268 Q 0,-246 -120,-268 Z" fill="#FFD54F" />
        <path d="M -130,-44 Q 0,-22 130,-44 V 20 H -130 Z" fill={ext.roof} />
        <path d="M -130,-58 Q 0,-36 130,-58 V -44 Q 0,-22 -130,-44 Z" fill="#FFD54F" />
        {season === 'winter' && <path d="M -120,-320 Q -50,-300 -24,-322 Q 6,-296 34,-320 Q 70,-304 120,-324 V -420 H -120 Z" fill="#FFFFFF" />}
        <path d="M 0,-390 C 104,-270 118,-130 92,-10 L 50,0 C 80,-140 70,-280 0,-390 Z" fill={SH} opacity={0.13} />
        <path d="M -82,-76 C -94,-150 -82,-230 -38,-304" stroke="#fff" strokeWidth={12} opacity={0.6} fill="none" strokeLinecap="round" />
        {[-70, -50, 50, 70].flatMap((x) => [-120, -246].map((y) => <circle key={`${x}${y}`} cx={x * (y < -200 ? 0.95 : 1.15)} cy={y} r={3.4} fill={shade(ext.wall, -0.22)} />))}
      </g>
      <path d={b} fill="none" {...o(ext.wall, 4)} />
      <path d="M 0,-390 V -424" stroke="#8D82B0" strokeWidth={5} strokeLinecap="round" />
      <circle className="mhs-twinkle" cx={0} cy={-430} r={10} fill="#FF7FB0" {...o('#FF7FB0', 2.6)} />
      {season !== 'winter' && <path transform="translate(0 -322) scale(2.2)" d="M 0,-9 L 2.7,-3 9,-2.6 4,1.6 5.6,8 0,4.4 -5.6,8 -4,1.6 -9,-2.6 -2.7,-3 Z" fill="#FFD54F" />}
      <circle cx={0} cy={-188} r={44} fill={fin} {...o(fin)} />
      <Window kind="round" x={0} y={-188} trim="#FFFFFF" face={faces[0]} curtain={mix(ext.roof, '#FFFFFF', 0.72)} scale={0.88} />
      <Door kind={ext.door} c={ext.doorColor} open={doorOpen} />
    </g>
  );
}

export function Landmark({ id, ...p }: LandmarkProps & { id: string }) {
  if (id === 'cupcake') return <Cupcake {...p} />;
  if (id === 'treehouse') return <Treehouse {...p} />;
  return <Rocket {...p} />;
}
