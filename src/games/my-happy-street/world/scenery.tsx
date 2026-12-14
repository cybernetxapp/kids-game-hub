import { memo } from 'react';
import { STREET, STREET_MIN, STREET_W } from '../state/geometry';
import type { Season } from './exterior';

/** Sky, hills, lawn, pavement and weather for the street, in four looks. */

interface Look {
  sky: [string, string];
  far: string;
  near: string;
  grass: [string, string];
  tree: string;
  pave: string;
  paveLine: string;
  road: string;
}

const LOOKS: Record<Season, Look> = {
  summer: { sky: ['#6FC3FF', '#E2F6FF'], far: '#B4E4C0', near: '#97D88F', grass: ['#8FD97C', '#7CCB6E'], tree: '#6FC27C', pave: '#EFE8F4', paveLine: '#DDD3E8', road: '#8D88A6' },
  autumn: { sky: ['#8CC6EE', '#FFF0DA'], far: '#F2D59A', near: '#E3BE72', grass: ['#C3CC72', '#B0B95F'], tree: '#E8924A', pave: '#F2E9EC', paveLine: '#E0D2D8', road: '#948A9E' },
  winter: { sky: ['#A5D2F4', '#EFF8FF'], far: '#DCEBFA', near: '#EAF4FF', grass: ['#FFFFFF', '#EAF3FD'], tree: '#A9CDBF', pave: '#F4F8FF', paveLine: '#DCE6F4', road: '#9DA3C0' },
  night: { sky: ['#232B66', '#7E6BB4'], far: '#5C6CA6', near: '#4F7E92', grass: ['#8FD97C', '#7CCB6E'], tree: '#4C7F78', pave: '#EFE8F4', paveLine: '#DDD3E8', road: '#8D88A6' },
};

export const SEASONS: { id: Season; name: string; icon: 'sun' | 'leaf' | 'snow' | 'moon' }[] = [
  { id: 'summer', name: 'Sunny', icon: 'sun' },
  { id: 'autumn', name: 'Autumn', icon: 'leaf' },
  { id: 'winter', name: 'Snowy', icon: 'snow' },
  { id: 'night', name: 'Night time', icon: 'moon' },
];

const Cloud = () => (
  <g>
    <path d="M -70,22 C -96,22 -96,-12 -66,-12 C -62,-46 -18,-54 -4,-32 C 14,-56 56,-44 54,-12 C 86,-14 88,22 62,22 Z" fill="#fff" />
    <path d="M -70,22 C -90,22 -92,4 -80,-6 C -70,14 -30,2 -10,10 C 16,18 50,0 76,4 C 78,14 74,22 62,22 Z" fill="#CBE6FA" opacity={0.65} />
  </g>
);

const MiniTree = memo(function MiniTree({ x, y, c, s }: { x: number; y: number; c: string; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-3} y={-12} width={6} height={14} fill="#9C7A62" />
      <circle cy={-28} r={20} fill={c} />
      <circle cx={-5} cy={-34} r={11} fill="#fff" opacity={0.18} />
    </g>
  );
});

/** Everything behind the houses. Sun, clouds and hills move slower than the street (parallax). */
export function Backdrop({ season, camX, top, w, h }: { season: Season; camX: number; top: number; w: number; h: number }) {
  const l = LOOKS[season];
  const g = STREET.ground;
  const night = season === 'night';
  const tile = 1200;
  const shift = camX * 0.6;
  const first = Math.floor((camX - shift) / tile) - 1;
  return (
    <g>
      <defs>
        <linearGradient id={`mhs-sky-${season}`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={l.sky[0]} />
          <stop offset={0.8} stopColor={l.sky[1]} />
        </linearGradient>
        <linearGradient id={`mhs-lawn-${season}`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={l.grass[0]} />
          <stop offset={1} stopColor={l.grass[1]} />
        </linearGradient>
        <radialGradient id="mhs-lamp-glow">
          <stop offset={0} stopColor="#FFE48A" stopOpacity={0.75} />
          <stop offset={1} stopColor="#FFE48A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={camX - 10} y={top - 10} width={w + 20} height={h + 20} fill={`url(#mhs-sky-${season})`} />
      <g transform={`translate(${camX + w - 160} ${Math.max(top + 130, 130)})`}>
        {night ? (
          <g>
            <circle cx={4} r={76} fill="#FFF3B0" opacity={0.16} />
            <path d="M 12,-46 A 46 46 0 1 0 36,30 A 38 38 0 1 1 12,-46 Z" fill="#FFF3B0" />
          </g>
        ) : (
          <g>
            <circle r={80} fill="#FFF3A8" opacity={0.4} />
            <circle r={62} fill="#FFF3A8" opacity={0.55} />
            <circle r={46} fill="#FFE14D" />
          </g>
        )}
      </g>
      {night ? (
        <g fill="#fff" transform={`translate(${camX} ${top})`}>
          {Array.from({ length: 34 }, (_, i) => (
            <circle key={i} className={i % 4 ? undefined : 'mhs-twinkle'} cx={(i * 197) % Math.max(w, 1)} cy={16 + ((i * 89) % 230)} r={1.8 + (i % 3)} opacity={0.9} />
          ))}
        </g>
      ) : (
        <g transform={`translate(${camX * 0.85} 0)`}>
          {Array.from({ length: 13 }, (_, i) => (
            <g key={i} className="mhs-cloud" style={{ animationDelay: `${-i * 3}s` }}>
              <g transform={`translate(${(i - 1) * 640 + (i % 3) * 120} ${110 + (i % 3) * 70}) scale(${0.8 + (i % 3) * 0.14})`}>
                <Cloud />
              </g>
            </g>
          ))}
        </g>
      )}
      {season === 'summer' && (
        <g className="mhs-birds" transform={`translate(${camX * 0.9 + 300} 220)`}>
          <path d="M 0,0 q 10,-10 20,0 q 10,-10 20,0" stroke="#5A4E78" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M 60,30 q 8,-8 16,0 q 8,-8 16,0" stroke="#5A4E78" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        </g>
      )}
      <g transform={`translate(${shift} 0)`}>
        {Array.from({ length: Math.ceil(w / tile) + 3 }, (_, i) => first + i).map((i) => (
          <g key={i} transform={`translate(${i * tile} 0)`}>
            <path d={`M 0,${g} V 404 Q 150,330 330,396 Q 520,320 700,392 Q 900,310 1202,404 V ${g} Z`} fill={l.far} />
            {[[560, 366], [590, 362], [622, 366], [1060, 372], [1090, 376]].map(([x, y]) => (
              <MiniTree key={x} x={x} y={y} c={l.tree} s={0.62} />
            ))}
            <path d={`M 0,${g} V 446 Q 260,396 520,444 Q 800,392 1202,446 V ${g} Z`} fill={l.near} />
            {[[500, 446], [544, 444], [60, 440]].map(([x, y]) => (
              <MiniTree key={x} x={x} y={y} c={l.tree} s={1} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
}

const CHUNK = 400;

/** One 400-wide stretch of grass, flowers, leaves or snow ripples; only what's on screen is drawn. */
const Stretch = memo(function Stretch({ i, season }: { i: number; season: Season }) {
  const g = STREET.ground;
  return (
    <g transform={`translate(${i * CHUNK} 0)`}>
      {Array.from({ length: 11 }, (_, k) => {
        const n = Math.abs(i) * 11 + k;
        const x = (k * 139 + Math.abs(i) * 53) % CHUNK;
        const y = g - 34 + ((n * 47) % 92);
        if (season === 'winter') return <path key={k} d={`M ${x},${y} q 12,-5 24,0`} stroke="#CFE0F3" strokeWidth={3} fill="none" strokeLinecap="round" />;
        if (season === 'autumn') return <path key={k} transform={`translate(${x} ${y}) rotate(${n * 50})`} d="M 0,0 q 7,-9 15,0 q -8,8 -15,0 Z" fill={['#E5703A', '#F2A83A', '#D9533F'][n % 3]} />;
        if (n % 4) return <path key={k} d={`M ${x - 4},${y} l -2,-8 M ${x},${y} l 0,-11 M ${x + 4},${y} l 3,-8`} stroke="#66B85C" strokeWidth={2.6} strokeLinecap="round" />;
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={4 * Math.cos(a / 57.3)} cy={4 * Math.sin(a / 57.3)} r={2.8} fill={n % 8 ? '#fff' : '#FFC0DA'} />
            ))}
            <circle r={2.2} fill="#FFD54F" />
          </g>
        );
      })}
    </g>
  );
});

/** The lawn (drawn behind the houses). */
export function Lawn({ season, camX, w }: { season: Season; camX: number; w: number }) {
  const a = Math.floor(camX / CHUNK);
  const b = Math.floor((camX + w) / CHUNK);
  return (
    <g>
      <rect x={STREET_MIN - 60} y={STREET.ground - 50} width={STREET_W - STREET_MIN + 120} height={120} fill={`url(#mhs-lawn-${season})`} />
      {Array.from({ length: b - a + 1 }, (_, i) => (
        <Stretch key={a + i} i={a + i} season={season} />
      ))}
    </g>
  );
}

/** Pavement and road (drawn in front of the houses' gardens). */
export function Pavement({ season, camX, w }: { season: Season; camX: number; w: number }) {
  const l = LOOKS[season];
  const g = STREET.ground;
  const x = STREET_MIN - 60;
  const W = STREET_W - STREET_MIN + 120;
  const a = Math.floor(camX / 80);
  const b = Math.ceil((camX + w) / 80);
  return (
    <g>
      <rect x={x} y={g + 64} width={W} height={84} fill={l.pave} />
      <rect x={x} y={g + 64} width={W} height={7} fill="#fff" opacity={0.7} />
      {Array.from({ length: b - a + 1 }, (_, i) => (
        <path key={a + i} d={`M ${(a + i) * 80 + 16},${g + 72} L ${(a + i) * 80},${g + 146}`} stroke={l.paveLine} strokeWidth={3} />
      ))}
      <rect x={x} y={g + 146} width={W} height={16} fill="#C6BBD6" />
      <rect x={x} y={g + 146} width={W} height={4} fill="#DDD4E8" />
      <rect x={x} y={g + 162} width={W} height={200} fill={l.road} />
      <path d={`M ${x + 10},${g + 220} H ${x + W}`} stroke="#FFF3B0" strokeWidth={8} strokeDasharray="50 40" strokeLinecap="round" />
    </g>
  );
}

/** Falling leaves or snow, drawn over the scene in screen space. */
export function Weather({ season }: { season: Season }) {
  if (season !== 'autumn' && season !== 'winter') return null;
  const n = season === 'winter' ? 34 : 14;
  return (
    <div className={`mhs-weather mhs-weather--${season}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 61.8) % 100}%`,
            top: `${(i * 37) % 100}%`,
            animationDuration: `${(season === 'winter' ? 7 : 9) + (i % 5) * 1.3}s`,
            animationDelay: `${-((i * 1.7) % 12)}s`,
            ['--s' as string]: 0.7 + (i % 4) * 0.25,
            ...(season === 'autumn' ? { background: ['#E5703A', '#F2A83A', '#D9533F'][i % 3] } : null),
          }}
        />
      ))}
    </div>
  );
}
