import { memo } from 'react';
import { ink, shade } from '../character/color';
import { Door } from './exterior';

/** The shops at the start of the street: the bakery and the ice cream van. Origin: bottom centre. */

const o = (c: string, w = 3) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

export const FLAVOURS: { id: string; name: string; c: string; top: string }[] = [
  { id: 'strawberry', name: 'Strawberry', c: '#FFB3D1', top: '#E5484D' },
  { id: 'vanilla', name: 'Vanilla', c: '#FFF3CF', top: '#FFD54F' },
  { id: 'chocolate', name: 'Chocolate', c: '#A9714B', top: '#FFF3CF' },
  { id: 'mint', name: 'Mint', c: '#A9E8C9', top: '#5A3A28' },
  { id: 'blueberry', name: 'Blueberry', c: '#A9B4FF', top: '#4F5BD5' },
  { id: 'mango', name: 'Mango', c: '#FFC15C', top: '#FF8A3D' },
  { id: 'bubblegum', name: 'Bubblegum', c: '#8FDCFF', top: '#FF7FB0' },
  { id: 'rainbow', name: 'Rainbow', c: '#FFB3D1', top: '#B99BFF' },
];

/** A cone standing on its tip at (0,0), about 70 tall. */
export function Cone({ id }: { id: string }) {
  const f = FLAVOURS.find((x) => x.id === id) ?? FLAVOURS[0];
  const rainbow = f.id === 'rainbow';
  return (
    <g>
      <path d="M -14,-34 L 0,2 L 14,-34 Z" fill="#E8A860" {...o('#C98B5E', 2.2)} />
      <path d="M -10,-28 L 4,-8 M 10,-28 L -4,-8" stroke="#B9763E" strokeWidth={1.8} />
      <path d="M -17,-34 C -20,-58 20,-58 17,-34 Q 12,-27 6,-33 Q 0,-26 -6,-33 Q -12,-27 -17,-34 Z" fill={f.c} {...o(f.c, 2.2)} />
      {rainbow && <path d="M -15,-42 Q 0,-49 15,-42" stroke="#FFE97A" strokeWidth={4} fill="none" />}
      <path d="M -12,-50 C -13,-68 13,-68 12,-50 Q 6,-45 0,-50 Q -6,-45 -12,-50 Z" fill={rainbow ? '#A9E8C9' : shade(f.c, 0.25)} {...o(f.c, 2)} />
      <circle cx={0} cy={-66} r={4.6} fill={f.top} {...o(f.top, 1.6)} />
      <path d="M -10,-43 Q -8,-49 -3,-50" stroke="#fff" strokeWidth={3} opacity={0.75} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Awning({ x0, x1, y, c, n = 8 }: { x0: number; x1: number; y: number; c: string; n?: number }) {
  const w = (x1 - x0) / n;
  const tw = (x1 - x0 - 28) / n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = x0 + i * w;
        const t = x0 + 14 + i * tw;
        return <path key={i} d={`M ${t},${y - 44} H ${t + tw} L ${a + w},${y} Q ${a + w},${y + 18} ${a + w / 2},${y + 18} Q ${a},${y + 18} ${a},${y} Z`} fill={i % 2 ? '#FFFDFA' : c} {...o(c, 2.4)} />;
      })}
      <path d={`M ${x0 + 14},${y - 44} H ${x1 - 14} L ${x1},${y} H ${x0} Z`} fill="url(#mhs-lit)" />
    </g>
  );
}

export const Bakery = memo(function Bakery() {
  return (
    <g>
      <rect x={-180} y={-260} width={360} height={260} rx={8} fill="#FFE3C2" {...o('#E8B98A', 3.5)} />
      <path d="M -180,-260 H 180 V 0 H -180 Z" fill="url(#mhs-lit)" />
      <rect x={-196} y={-296} width={392} height={44} rx={14} fill="#FF9EC4" {...o('#FF9EC4', 3.5)} />
      <path d="M -182,-286 H 182" stroke="#fff" strokeWidth={5} opacity={0.5} strokeLinecap="round" />
      <g transform="translate(0 -274)">
        <rect x={-84} y={-27} width={168} height={52} rx={16} fill="#E5576F" {...o('#E5576F', 3.5)} />
        <rect x={-78} y={-21} width={156} height={40} rx={11} fill="none" stroke="#fff" strokeWidth={2} opacity={0.6} />
        <text y={11} textAnchor="middle" fontSize={32} fontWeight={700} fill="#fff" fontFamily="Fredoka Variable, Fredoka, sans-serif">
          Bakery
        </text>
      </g>
      <g transform="translate(0 -354)">
        <path d="M -50,24 H 50 L 40,54 H -40 Z" fill="#C98B5E" {...o('#C98B5E')} />
        <path d="M -24,26 L -20,50 M 0,26 V 50 M 24,26 L 20,50" stroke="#A86F47" strokeWidth={3} />
        <path d="M -60,26 C -72,-2 -44,-18 -34,-14 C -30,-44 30,-44 34,-14 C 48,-18 72,-2 60,26 Q 0,38 -60,26 Z" fill="#FFB8D8" {...o('#FF9EC4', 3.5)} />
        <path d="M -42,8 Q -38,-6 -22,-8" stroke="#fff" strokeWidth={7} opacity={0.7} fill="none" strokeLinecap="round" />
        <circle cx={0} cy={-46} r={13} fill="#EC4A52" {...o('#E5484D')} />
      </g>
      <rect x={-160} y={-158} width={196} height={118} rx={8} fill="#fff" {...o('#E8B98A')} />
      <rect x={-150} y={-150} width={176} height={100} rx={4} fill="#FFF3DC" />
      <path d="M -150,-96 H 26" stroke="#E8B98A" strokeWidth={5} />
      {(
        [
          [-126, '#F7A8C8'],
          [-85, '#B99BFF'],
          [-44, '#FFE08A'],
          [-2, '#9EE6C5'],
        ] as const
      ).map(([x, c]) => (
        <g key={x} transform={`translate(${x} -98)`}>
          <path d="M -10,-14 H 10 L 7,0 H -7 Z" fill="#C98B5E" {...o('#C98B5E', 2)} />
          <path d="M -13,-13 Q -14,-27 0,-29 Q 14,-27 13,-13 Z" fill={c} {...o(c, 2)} />
          <circle cy={-30} r={3.6} fill="#EC4A52" />
        </g>
      ))}
      <g transform="translate(-110 -50)">
        <path d="M -26,0 Q -30,-24 0,-26 Q 30,-24 26,0 Z" fill="#E0A05C" {...o('#C98B5E', 2.4)} />
        <path d="M -12,-21 l 5,9 M 0,-24 l 4,10 M 12,-21 l 4,9" stroke="#FFE3B0" strokeWidth={3} strokeLinecap="round" />
      </g>
      <g transform="translate(-24 -50)">
        <rect x={-32} y={-22} width={64} height={22} rx={6} fill="#FFB8D8" {...o('#FF9EC4', 2.4)} />
        <path d="M -30,-12 H 30" stroke="#fff" strokeWidth={4} />
        {[-18, 0, 18].map((x) => (
          <circle key={x} cx={x} cy={-26} r={5} fill="#EC4A52" {...o('#E5484D', 1.6)} />
        ))}
      </g>
      <Awning x0={-176} x1={50} y={-166} c="#E5576F" />
      <rect x={-184} y={-20} width={368} height={20} rx={4} fill="#CFC6D8" {...o('#BDB2CC', 2.5)} />
      <g transform="translate(112 0)">
        <Door kind="glass" c="#7C5CFF" open={false} />
      </g>
      <Awning x0={58} x1={168} y={-166} c="#E5576F" n={4} />
      <g transform="translate(-206 12)">
        <path d="M -26,0 L -20,-66 H 20 L 26,0 Z" fill="#8B5A3C" {...o('#8B5A3C')} />
        <path d="M -20,-6 L -15,-58 H 15 L 20,-6 Z" fill="#4B5B52" />
        <path d="M -10,-28 Q -11,-42 0,-44 Q 11,-42 10,-28 Z M -8,-26 H 8 L 6,-15 H -6 Z" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinejoin="round" />
      </g>
    </g>
  );
});

export const IceCreamVan = memo(function IceCreamVan() {
  const b = 'M -160,-30 V -150 Q -160,-172 -138,-172 H 74 Q 88,-172 96,-160 L 136,-104 Q 162,-98 164,-74 V -30 Z';
  return (
    <g>
      <ellipse cx={4} cy={4} rx={176} ry={12} fill="#3a1f5c" opacity={0.16} />
      <g transform="translate(-74 -160) rotate(-8) scale(1.5)" className="mhs-bob">
        <Cone id="strawberry" />
      </g>
      <path d={b} fill="#FFF8EE" {...o('#F0C9A0', 4)} />
      <path d="M -158,-72 H 162 V -32 H -158 Z" fill="#FF9EC4" />
      <path d={`M -158,-76 ${Array.from({ length: 10 }, (_, i) => `Q ${-142 + i * 32},-52 ${-126 + i * 32},-72`).join(' ')} V -78 H -158 Z`} fill="#FFF8EE" />
      <path d={b} fill="url(#mhs-lit)" />
      <path d="M 62,-154 H 80 L 116,-104 H 62 Z" fill="#BFE9FF" {...o('#8CCBFF')} />
      <path d="M 70,-116 L 82,-140" stroke="#fff" strokeWidth={6} opacity={0.7} strokeLinecap="round" />
      <rect x={-138} y={-136} width={176} height={58} rx={6} fill="#7B4A6E" {...o('#7B4A6E')} />
      {(
        [
          [-112, '#FFB8D8'],
          [-74, '#FFF0C0'],
          [-36, '#A9E8C9'],
          [2, '#C9B6FF'],
        ] as const
      ).map(([x, c]) => (
        <g key={x} transform={`translate(${x} -84)`}>
          <path d="M -9,-14 H 9 L 6,0 H -6 Z" fill="#fff" {...o('#DCD2EC', 2)} />
          <circle cy={-20} r={11} fill={c} {...o(c, 2)} />
        </g>
      ))}
      <rect x={-146} y={-84} width={192} height={11} rx={5} fill="#E0A878" {...o('#E0A878')} />
      <Awning x0={-148} x1={48} y={-132} c="#4FB9AE" />
      {[-98, 98].map((x) => (
        <g key={x} transform={`translate(${x} -24)`}>
          <circle r={30} fill="#4A4258" {...o('#4A4258', 3.5)} />
          <circle r={17} fill="#FFE08A" {...o('#F2C14E', 2.5)} />
          <circle r={6} fill="#fff" />
        </g>
      ))}
      <rect x={142} y={-76} width={20} height={16} rx={7} fill="#FFF3B0" {...o('#F2C14E', 2.4)} />
      <rect x={134} y={-36} width={38} height={12} rx={6} fill="#D9DCE6" {...o('#AEB4C6', 2.4)} />
    </g>
  );
});
