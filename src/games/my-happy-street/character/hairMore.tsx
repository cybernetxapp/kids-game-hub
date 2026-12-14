import { Bow, Flower, Star } from './clothes/kit';
import type { HairPaint, HairStyle } from './hair';

const sw = (h: HairPaint, w = 2.2) => ({ stroke: h.line, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });
const CAP = 'M -57,-46 C -62,-92 -36,-119 0,-119 C 36,-119 62,-92 57,-46';
const loc = (h: HairPaint, x0: number, y0: number, x1: number, y1: number, k: string) => {
  const mx = (x0 + x1) / 2 + (x1 > 0 ? 5 : -5);
  const d = `M ${x0},${y0} Q ${mx},${(y0 + y1) / 2} ${x1},${y1}`;
  return (
    <g key={k}>
      <path d={d} stroke={h.line} strokeWidth={13} strokeLinecap="round" fill="none" /><path d={d} stroke={h.base} strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d={d} stroke={h.dark} strokeWidth={9} strokeDasharray="1.6 7" fill="none" opacity={0.6} /><path d={`M ${x1 - 4},${y1 - 7} h 8`} stroke="#F2C14E" strokeWidth={4.6} />
    </g>
  );
};
/** Extra hairstyles, in the same head space and layers as hair.tsx. */
export const MORE_HAIR: HairStyle[] = [
  {
    id: 'locs', name: 'Long Locs', kind: 'braids',
    back: (h) => <g><path d="M -60,-56 C -64,-108 -34,-124 0,-124 C 34,-124 64,-108 60,-56 L 58,0 H -58 Z" fill={h.fill} {...sw(h)} />{[-52, -38, -24, 24, 38, 52].map((x, i) => loc(h, x * 0.9, -30, x * 1.18, 62 + (i % 2) * 14, `b${x}`))}</g>,
    front: (h) => (
      <g>
        <path d={CAP + ' C 55,-60 47,-80 34,-90 C 20,-98 6,-98 -8,-90 C -28,-84 -50,-76 -57,-46 Z'} fill={h.fill} {...sw(h)} />
        <path d="M -8,-92 Q -10,-108 -2,-118 M 8,-97 Q 10,-110 18,-117 M 24,-94 Q 30,-104 36,-110 M -24,-87 Q -30,-100 -24,-112 M -40,-78 Q -46,-92 -42,-104 M 40,-84 Q 46,-92 50,-96" stroke={h.light} strokeWidth={2} fill="none" opacity={0.4} />
        {loc(h, -55, -56, -60, 26, 'f1')}{loc(h, 55, -56, 60, 26, 'f2')}<Bow x={36} y={-104} c={h.tie} s={1.25} />
      </g>
    ),
  },
  {
    id: 'braid-crown', name: 'Flower Braid Crown', kind: 'updo',
    back: (h) => <path d="M -60,-50 C -66,-104 -34,-122 0,-122 C 34,-122 66,-104 60,-50 C 62,-26 48,-10 36,-6 H -36 C -48,-10 -62,-26 -60,-50 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        <path d={CAP + ' C 54,-64 44,-82 24,-90 C 10,-95 -4,-95 -14,-92 C -34,-86 -52,-70 -57,-46 Z'} fill={h.fill} {...sw(h)} />
        <path d="M -54,-50 C -60,-34 -54,-22 -58,-10 Q -48,-18 -48,-32 Z M 54,-50 C 60,-34 54,-22 58,-10 Q 48,-18 48,-32 Z" fill={h.fill} {...sw(h, 1.8)} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = Math.PI * (1.06 + (i / 10) * 0.88);
          return (
            <g key={i} transform={`translate(${Math.cos(a) * 55} ${-60 + Math.sin(a) * 53}) rotate(${(a * 180) / Math.PI + 90 + (i % 2 ? 26 : -26)})`}>
              <ellipse rx={10.5} ry={8.2} fill={h.base} {...sw(h, 2)} /><path d="M -5,-1 Q 0,4 5,-1" stroke={h.dark} strokeWidth={1.6} fill="none" opacity={0.6} /><path d="M -5,-4 Q 0,-6 4,-4" stroke={h.light} strokeWidth={2} fill="none" opacity={0.7} />
            </g>
          );
        })}
        <Flower x={-46} y={-92} s={1.5} c="#FF9EC4" /><Flower x={-22} y={-110} s={1.25} c="#fff" /><Flower x={42} y={-96} s={1.35} c="#B99BFF" />
      </g>
    ),
  },
  {
    id: 'side-swoop', name: 'Bouncy Waves', kind: 'long',
    back: (h) => <path d="M -60,-60 C -66,-110 -34,-125 0,-125 C 34,-125 68,-110 64,-60 C 60,-40 80,-30 70,-8 C 62,8 78,18 64,34 C 48,46 30,34 18,36 L -18,36 C -30,34 -48,46 -64,34 C -78,18 -62,8 -70,-8 C -80,-30 -60,-40 -60,-60 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        <path d={CAP + ' C 56,-62 48,-72 34,-74 C 10,-74 -12,-82 -30,-100 C -42,-88 -52,-70 -57,-46 Z'} fill={h.fill} {...sw(h)} />
        <path d="M -26,-106 C -6,-92 22,-84 50,-74 M -14,-112 C 8,-100 34,-94 54,-82" stroke={h.dark} strokeWidth={1.8} fill="none" opacity={0.5} strokeLinecap="round" />
        <path d="M 2,-112 Q 22,-112 38,-100" stroke={h.light} strokeWidth={5} fill="none" opacity={0.55} strokeLinecap="round" />
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d="M 57,-54 C 70,-34 48,-20 60,0 C 68,14 54,28 44,20 C 54,14 44,0 46,-14 C 48,-26 54,-34 51,-58 Z" fill={h.fill} /><path d="M 57,-54 C 70,-34 48,-20 60,0 C 68,14 54,28 44,20 C 54,14 44,0 46,-14 C 48,-26 54,-34 51,-58" fill="none" {...sw(h)} />
          </g>
        ))}
        <Star x={-46} y={-80} s={1.1} c="#FFD75E" rot={-12} /><Star x={-40} y={-95} s={0.85} c="#FF9EC4" rot={14} />
      </g>
    ),
  },
];
