import type { ReactNode } from 'react';
import { AnimalArt } from './animals';

/** Safari camp treasures, each in a 100 x 100 box standing on y = 96. */
const C: Record<string, () => ReactNode> = {
  tent: () => (
    <>
      <path d="M8 94 L50 22 L92 94 Z" fill="#E8B85A" />
      <path d="M50 22 L70 94 H92 Z" fill="#C9963E" />
      <path d="M38 94 L50 56 L62 94 Z" fill="#6D4C41" />
      <path d="M50 22 V8 l14 5 -14 5" fill="#EF5350" stroke="#5D4037" strokeWidth={2} />
    </>
  ),
  campfire: () => (
    <>
      <path d="M22 92 L78 80 M22 80 L78 92" stroke="#6D4C41" strokeWidth={9} strokeLinecap="round" />
      <g className="lsc-flicker" style={{ transformOrigin: '50px 84px' }}>
        <path d="M50 30 Q74 56 66 78 Q60 90 50 90 Q40 90 34 78 Q26 56 50 30 Z" fill="#FF7043" />
        <path d="M50 50 Q64 66 58 80 Q54 86 50 86 Q46 86 42 80 Q36 66 50 50 Z" fill="#FFCA28" />
      </g>
      {[16, 32, 68, 84].map((x) => <circle key={x} cx={x} cy={94} r={6} fill="#9E9E9E" />)}
    </>
  ),
  flag: () => (
    <>
      <rect x={30} y={10} width={5} height={86} fill="#6D4C41" />
      <path className="lsc-wave" d="M35 12 Q55 4 75 14 Q65 24 75 34 Q55 26 35 34 Z" fill="#43A047" />
      <circle cx={52} cy={22} r={5} fill="#FFCA28" />
      <ellipse cx={32} cy={96} rx={12} ry={3} fill="#000" opacity={0.15} />
    </>
  ),
  flowers: () => (
    <>
      <ellipse cx={50} cy={92} rx={42} ry={8} fill="#7CB342" />
      {[[22, 70, '#EF5350'], [40, 62, '#FFCA28'], [58, 68, '#AB47BC'], [76, 64, '#42A5F5'], [32, 80, '#FF7043'], [66, 80, '#EC407A']].map(([x, y, c], i) => (
        <g key={i} className="lss-sway" style={{ transformOrigin: `${x}px 92px` }}>
          <path d={`M${x} 92 V${y}`} stroke="#558B2F" strokeWidth={3} />
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x as number} cy={(y as number) - 6} rx={4} ry={6} fill={c as string} transform={`rotate(${a} ${x} ${y})`} />)}
          <circle cx={x as number} cy={y as number} r={3} fill="#FFF59D" />
        </g>
      ))}
    </>
  ),
  sign: () => (
    <>
      <rect x={46} y={40} width={8} height={56} fill="#6D4C41" />
      <rect x={12} y={18} width={76} height={34} rx={6} fill="#C9A063" stroke="#8D6E63" strokeWidth={3} />
      <text x={50} y={42} textAnchor="middle" fontSize={18} fontWeight={700} fill="#4E342E" fontFamily="inherit">Aa Bb</text>
    </>
  ),
  lantern: () => (
    <>
      <path d="M50 6 V18" stroke="#5D4037" strokeWidth={3} />
      <path d="M38 18 H62 L66 28 H34 Z" fill="#455A64" />
      <rect x={36} y={28} width={28} height={40} rx={4} fill="#FFE082" stroke="#455A64" strokeWidth={3} />
      <circle className="lss-glow" cx={50} cy={48} r={10} fill="#FFB300" />
      <rect x={34} y={68} width={32} height={8} rx={2} fill="#455A64" />
      <rect x={48} y={76} width={4} height={20} fill="#5D4037" />
    </>
  ),
  palm: () => (
    <>
      <path d="M48 96 Q44 60 54 26" stroke="#8D6E63" strokeWidth={9} fill="none" strokeLinecap="round" />
      <g className="lss-sway" style={{ transformOrigin: '54px 26px' }}>
        {[-60, -20, 20, 60, 160, 200].map((a) => (
          <path key={a} d="M54 26 Q74 18 92 32 Q74 26 54 30 Z" fill="#43A047" transform={`rotate(${a} 54 26)`} />
        ))}
        <circle cx={50} cy={32} r={4} fill="#795548" />
        <circle cx={57} cy={33} r={4} fill="#795548" />
      </g>
    </>
  ),
  binoculars: () => (
    <>
      <path d="M50 60 L30 96 M50 60 L70 96 M50 60 V96" stroke="#6D4C41" strokeWidth={4} />
      <rect x={28} y={30} width={18} height={30} rx={7} fill="#37474F" />
      <rect x={54} y={30} width={18} height={30} rx={7} fill="#37474F" />
      <rect x={44} y={38} width={12} height={10} fill="#546E7A" />
      <circle cx={37} cy={32} r={7} fill="#90CAF9" />
      <circle cx={63} cy={32} r={7} fill="#90CAF9" />
    </>
  ),
  hammock: () => (
    <>
      <rect x={6} y={20} width={8} height={76} fill="#8D6E63" />
      <rect x={86} y={20} width={8} height={76} fill="#8D6E63" />
      <path d="M10 34 Q50 90 90 34" stroke="#EF5350" strokeWidth={10} fill="none" />
      <path d="M10 34 Q50 82 90 34" stroke="#FFCA28" strokeWidth={4} fill="none" />
    </>
  ),
  jeep: () => (
    <>
      <rect x={6} y={50} width={88} height={30} rx={8} fill="#5E8C3A" />
      <rect x={50} y={30} width={36} height={24} rx={5} fill="#5E8C3A" />
      <rect x={55} y={34} width={26} height={14} rx={3} fill="#BDE3F8" />
      <rect x={10} y={42} width={36} height={10} rx={3} fill="#E8D7A9" />
      <circle cx={26} cy={82} r={12} fill="#37474F" />
      <circle cx={74} cy={82} r={12} fill="#37474F" />
      <circle cx={26} cy={82} r={5} fill="#B0BEC5" />
      <circle cx={74} cy={82} r={5} fill="#B0BEC5" />
    </>
  ),
  telescope: () => (
    <>
      <path d="M50 58 L32 96 M50 58 L68 96 M50 58 V96" stroke="#6D4C41" strokeWidth={4} />
      <rect x={20} y={36} width={64} height={16} rx={6} fill="#5C6BC0" transform="rotate(-25 52 44)" />
      <rect x={72} y={14} width={14} height={20} rx={3} fill="#3949AB" transform="rotate(-25 79 24)" />
      <path d="M78 6 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFCA28" />
    </>
  ),
  'big-tent': () => (
    <>
      <path d="M4 96 L50 14 L96 96 Z" fill="#EF5350" />
      {[0, 1, 2].map((i) => <path key={i} d={`M50 14 L${24 + i * 26} 96 L${34 + i * 26} 96 Z`} fill="#FFF3E0" />)}
      <path d="M40 96 Q50 60 60 96 Z" fill="#6D4C41" />
      <path d="M50 14 V2 l12 4 -12 4" fill="#FFCA28" stroke="#5D4037" strokeWidth={2} />
    </>
  ),
  fountain: () => (
    <>
      <ellipse cx={50} cy={86} rx={42} ry={12} fill="#90A4AE" />
      <ellipse cx={50} cy={82} rx={36} ry={8} fill="#4FC3F7" />
      <rect x={44} y={46} width={12} height={36} fill="#B0BEC5" />
      <ellipse cx={50} cy={46} rx={20} ry={6} fill="#90A4AE" />
      <g className="lsc-spray">
        <path d="M50 44 Q40 20 30 40 M50 44 Q60 20 70 40 M50 44 V14" stroke="#81D4FA" strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>
    </>
  ),
  balloon: () => (
    <g className="lsc-float">
      <path d="M50 4 Q86 4 84 38 Q82 58 58 70 H42 Q18 58 16 38 Q14 4 50 4 Z" fill="#FF7043" />
      <path d="M50 4 Q64 30 58 70 H42 Q36 30 50 4 Z" fill="#FFCA28" />
      <path d="M42 70 L40 80 M58 70 L60 80" stroke="#6D4C41" strokeWidth={2} />
      <rect x={38} y={80} width={24} height={14} rx={3} fill="#8D6E63" />
    </g>
  ),
};

const STATUE: Record<string, string> = {
  'statue-elephant': 'elephant',
  'statue-monkey': 'monkey',
  'statue-octopus': 'octopus',
  'statue-wolf': 'wolf',
};

export function CampItemArt({ id, size = 80 }: { id: string; size?: number | string }) {
  const statue = STATUE[id];
  if (statue) {
    // A golden statue: the animal artwork tinted with a CSS filter, on a stone plinth.
    return (
      <span className="lsc-statue" style={{ width: size, height: size }} aria-hidden="true">
        <span className="lsc-statue__animal">
          <AnimalArt id={statue} behaviour="still" />
        </span>
        <span className="lsc-statue__plinth" />
      </span>
    );
  }
  const draw = C[id];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {draw ? draw() : null}
    </svg>
  );
}
