import type { ReactNode } from 'react';
import { MORE_HAIR } from './hairMore';

/**
 * Hairstyles, drawn in head space (origin at the neck; face centre (0,-56), head top ≈ -106).
 *
 * Each style has up to three parts:
 *  - back:  behind the body and head (long lengths, pigtails)
 *  - top:   buns/puffs on top of the head; hidden when a hat is worn
 *  - front: the hairline/fringe over the forehead, and any locks in front of the shoulders
 */
export interface HairPaint {
  fill: string;
  base: string;
  dark: string;
  light: string;
  line: string;
  tie: string;
}

export interface HairStyle {
  id: string;
  name: string;
  kind: 'long' | 'short' | 'curly' | 'updo' | 'braids' | 'fantasy';
  back?: (h: HairPaint) => ReactNode;
  top?: (h: HairPaint) => ReactNode;
  front: (h: HairPaint) => ReactNode;
}

const sw = (h: HairPaint, w = 2.2) => ({ stroke: h.line, strokeWidth: w, strokeLinejoin: 'round' as const });

const CAP = 'M -57,-46 C -62,-92 -36,-119 0,-119 C 36,-119 62,-92 57,-46';
const CAP_TIGHT = 'M -54,-50 C -58,-92 -34,-115 0,-115 C 34,-115 58,-92 54,-50';

const F_SIDE = ' C 55,-60 51,-72 42,-77 C 28,-82 12,-80 -2,-84 C -14,-88 -21,-94 -25,-97 C -37,-90 -47,-79 -51,-62 L -57,-46 Z';
const F_BANGS =
  ' C 55,-58 53,-70 48,-77 Q 41,-80 37,-75 Q 31,-83 25,-77 Q 18,-84 12,-77 Q 6,-84 0,-77 Q -6,-84 -12,-77 Q -18,-84 -25,-77 Q -31,-83 -37,-75 Q -41,-80 -48,-77 C -53,-70 -55,-58 -57,-46 Z';
const F_MIDDLE = ' C 55,-58 49,-76 37,-86 C 25,-95 11,-99 0,-99 C -11,-99 -25,-95 -37,-86 C -49,-76 -55,-58 -57,-46 Z';
const F_SWOOP = ' C 55,-62 52,-76 44,-82 C 30,-94 10,-90 -10,-82 C -26,-76 -38,-74 -47,-68 C -52,-62 -55,-54 -57,-46 Z';
const F_SHORT =
  ' C 55,-62 53,-76 47,-83 Q 39,-87 33,-82 Q 25,-91 15,-85 Q 6,-93 -4,-86 Q -14,-93 -22,-85 Q -32,-91 -39,-83 Q -46,-85 -50,-75 C -53,-66 -54,-58 -54,-50 Z';

/**
 * The crown + hairline. Only the hairline gets the full outline; the outer arc sits on the
 * back hair, so a soft line there avoids the "helmet band" look.
 */
const cap = (h: HairPaint, c: string, f: string) => (
  <g>
    <path d={c + f} fill={h.fill} />
    <path d={c} stroke={h.dark} strokeWidth={1.5} fill="none" opacity={0.35} />
    <path d={`M ${c === CAP ? '57,-46' : '54,-50'}${f.replace(/Z\s*$/, '')}`} fill="none" {...sw(h)} strokeLinecap="round" />
  </g>
);

/** A little shine streak on the crown. */
const shine = (h: HairPaint, d = 'M -30,-104 Q -10,-114 14,-110') => (
  <g stroke={h.light} fill="none" strokeLinecap="round">
    <path d={d} strokeWidth={4.6} opacity={0.55} />
    <path d={d} strokeWidth={2.4} opacity={0.3} transform="translate(1 8)" />
  </g>
);

/** Strand lines for texture. */
const strands = (h: HairPaint, ds: string[]) => (
  <g stroke={h.dark} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.55}>
    {ds.map((d) => (
      <path key={d} d={d} />
    ))}
  </g>
);

/** Circles along an arc, for curls. */
function bumps(h: HairPaint, cx: number, cy: number, R: number, a0: number, a1: number, n: number, r: number, key: string) {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180;
    out.push(<circle key={`${key}${i}`} cx={cx + Math.cos(a) * R} cy={cy + Math.sin(a) * R} r={r} fill={h.fill} {...sw(h, 2)} />);
  }
  return out;
}

/** A plaited braid from (x0,y0) to (x1,y1). */
function braid(h: HairPaint, x0: number, y0: number, x1: number, y1: number, w: number, n: number, key: string, tie = true) {
  const parts: ReactNode[] = [];
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI - 90;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const s = 1 - t * 0.25;
    parts.push(
      <g key={`${key}${i}`} transform={`translate(${x} ${y}) rotate(${ang + (i % 2 ? 14 : -14)})`}>
        <ellipse rx={w * s} ry={((y1 - y0) / n) * 0.72} fill={h.fill} {...sw(h, 1.8)} />
        <path d={`M ${-w * s * 0.5},${-2} Q 0,${3} ${w * s * 0.5},${-2}`} stroke={h.dark} strokeWidth={1.4} fill="none" opacity={0.5} />
      </g>,
    );
  }
  if (tie) {
    parts.push(<ellipse key={`${key}t`} cx={x1} cy={y1} rx={w * 0.6} ry={3.2} fill={h.tie} stroke="#00000022" />);
    parts.push(<path key={`${key}e`} d={`M ${x1 - w * 0.5},${y1 + 2} Q ${x1},${y1 + 16} ${x1 + w * 0.5},${y1 + 2} Z`} fill={h.fill} {...sw(h, 1.6)} />);
  }
  return parts;
}

/** Wavy vertical edge path helper (from top to bottom on one side). */
function wave(x: number, y0: number, y1: number, amp: number, n: number, dir: 1 | -1): string {
  let d = '';
  const step = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const ya = y0 + step * i;
    d += ` Q ${x + amp * dir * (i % 2 ? -1 : 1)},${ya + step / 2} ${x},${ya + step}`;
  }
  return d;
}

const sideLock = (h: HairPaint, s: -1 | 1, bottom: number, wavy = false) => {
  // the top tucks under the crown with no outline, so the lock grows out of the fringe
  const b = bottom;
  const outer = wavy
    ? `M ${s * 58},-52 C ${s * 61},-24 ${s * 65},0 ${s * 58},${b * 0.4} Q ${s * 52},${b * 0.7} ${s * 58},${b}`
    : `M ${s * 58},-52 C ${s * 60},-16 ${s * 61},${b * 0.5} ${s * 56},${b}`;
  const tip = `Q ${s * 50},${b + 12} ${s * 45},${b - 6}`;
  const inner = wavy ? `Q ${s * 52},${b * 0.7} ${s * 47},${b * 0.4} C ${s * 45},4 ${s * 47},-26 ${s * 53},-58` : `C ${s * 43},${b * 0.4} ${s * 46},-24 ${s * 53},-58`;
  return (
    <g key={`lock${s}`}>
      <path d={`${outer} ${tip} ${inner} Z`} fill={h.fill} />
      <path d={`${outer} ${tip} ${inner}`} fill="none" {...sw(h)} strokeLinecap="round" />
      <path d={`M ${s * 55},-30 C ${s * 55},0 ${s * 55},${b * 0.4} ${s * 52},${b * 0.8}`} stroke={h.dark} strokeWidth={1.4} fill="none" opacity={0.45} strokeLinecap="round" />
    </g>
  );
};

export const HAIRSTYLES: HairStyle[] = [
  {
    id: 'long-sleek',
    name: 'Long & Sleek',
    kind: 'long',
    back: (h) => (
      <g>
        <path d="M -62,-60 C -68,-112 -34,-126 0,-126 C 34,-126 68,-112 62,-60 L 66,88 Q 34,100 0,96 Q -34,100 -66,88 Z" fill={h.fill} {...sw(h)} />
        {strands(h, ['M -40,-10 L -44,80', 'M 40,-10 L 44,80', 'M -20,20 L -22,90', 'M 20,20 L 22,90'])}
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_MIDDLE)}
        {sideLock(h, -1, 46)}
        {sideLock(h, 1, 46)}
        {strands(h, ['M -4,-112 C -24,-108 -44,-94 -52,-70', 'M 4,-112 C 24,-108 44,-94 52,-70', 'M -2,-106 C -18,-103 -36,-94 -46,-78', 'M 2,-106 C 18,-103 36,-94 46,-78'])}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'long-wavy',
    name: 'Mermaid Waves',
    kind: 'long',
    back: (h) => (
      <g>
        <path d={`M -62,-60 C -70,-114 -34,-126 0,-126 C 34,-126 70,-114 62,-60 ${wave(66, -60, 84, 10, 6, 1).trim()} Q 36,98 0,92 Q -36,98 -66,84 ${wave(-66, 84, -60, 10, 6, -1).trim()} Z`} fill={h.fill} {...sw(h)} />
        {strands(h, ['M -44,0 Q -52,30 -44,60 Q -38,80 -46,90', 'M 44,0 Q 52,30 44,60 Q 38,80 46,90', 'M -16,30 Q -24,60 -14,90', 'M 16,30 Q 24,60 14,90'])}
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_SIDE)}
        {sideLock(h, -1, 56, true)}
        {sideLock(h, 1, 56, true)}
        {strands(h, ['M -22,-104 C -4,-95 22,-92 46,-80', 'M -18,-110 C 4,-102 30,-100 50,-86', 'M -28,-104 C -42,-96 -50,-82 -54,-66'])}
        {shine(h, 'M -6,-110 Q 14,-114 32,-104')}
      </g>
    ),
  },
  {
    id: 'curly-cloud',
    name: 'Curly Cloud',
    kind: 'curly',
    back: (h) => (
      <g>
        <circle cx={0} cy={-62} r={76} fill={h.fill} {...sw(h)} />
        {bumps(h, 0, -62, 72, 100, 440, 16, 16, 'cb')}
        <circle cx={0} cy={-62} r={66} fill={h.fill} />
      </g>
    ),
    front: (h) => (
      <g>
        <path d="M -60,-40 C -66,-100 -30,-126 0,-126 C 30,-126 66,-100 60,-40 C 54,-60 46,-74 36,-80 C 20,-86 -20,-86 -36,-80 C -46,-74 -54,-60 -60,-40 Z" fill={h.fill} {...sw(h)} />
        {bumps(h, 0, -70, 44, 195, 345, 9, 11, 'cf')}
        <g fill="none" stroke={h.dark} strokeWidth={1.6} opacity={0.5} strokeLinecap="round">
          <path d="M -30,-110 q 6,-6 10,0 q 4,6 10,0" />
          <path d="M 10,-114 q 6,-6 10,0 q 4,6 10,0" />
          <path d="M -50,-80 q 6,-6 10,0" />
          <path d="M 42,-84 q 6,-6 10,0" />
        </g>
        {shine(h, 'M -26,-118 Q -6,-124 14,-120')}
      </g>
    ),
  },
  {
    id: 'pixie',
    name: 'Pixie',
    kind: 'short',
    back: (h) => <path d="M -58,-50 C -62,-102 -34,-121 0,-121 C 34,-121 62,-102 58,-50 L 52,-26 Q 0,-14 -52,-26 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP_TIGHT, ' C 54,-66 50,-80 40,-86 C 22,-92 0,-86 -18,-76 C -30,-70 -40,-68 -48,-72 C -52,-64 -54,-58 -54,-50 Z')}
        <path d="M -48,-72 Q -54,-64 -60,-70 Q -54,-76 -46,-80 Z" fill={h.fill} {...sw(h, 1.6)} />
        {strands(h, ['M 34,-104 C 20,-98 0,-90 -20,-80', 'M 44,-92 C 30,-90 18,-86 6,-82'])}
        {shine(h, 'M 10,-112 Q 28,-110 40,-98')}
      </g>
    ),
  },
  {
    id: 'bob',
    name: 'Bob Cut',
    kind: 'short',
    back: (h) => <path d="M -64,-60 C -68,-112 -34,-125 0,-125 C 34,-125 68,-112 64,-60 L 64,-10 Q 62,0 52,-1 L -52,-1 Q -62,0 -64,-10 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_BANGS)}
        <path d="M -58,-52 L -61,-6 Q -54,2 -45,-3 L -52,-56 Z" fill={h.fill} />
        <path d="M -58,-52 L -61,-6 Q -54,2 -45,-3 L -52,-56" fill="none" {...sw(h)} strokeLinecap="round" />
        <path d="M 58,-52 L 61,-6 Q 54,2 45,-3 L 52,-56 Z" fill={h.fill} />
        <path d="M 58,-52 L 61,-6 Q 54,2 45,-3 L 52,-56" fill="none" {...sw(h)} strokeLinecap="round" />
        {strands(h, ['M -20,-112 L -18,-84', 'M 20,-112 L 18,-84', 'M 0,-116 L 0,-84'])}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'ponytail',
    name: 'High Ponytail',
    kind: 'updo',
    back: (h) => (
      <g>
        <path d="M 34,-106 C 76,-124 98,-90 88,-48 C 80,-10 96,22 76,46 C 72,14 60,-14 58,-46 C 56,-80 48,-96 34,-106 Z" fill={h.fill} {...sw(h)} />
        {strands(h, ['M 62,-96 C 80,-80 76,-30 76,20', 'M 74,-100 C 90,-80 86,-40 84,-10'])}
        <path d="M -58,-50 C -62,-100 -34,-120 0,-120 C 34,-120 62,-100 58,-50 L 50,-40 L -50,-40 Z" fill={h.fill} {...sw(h)} />
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_MIDDLE)}
        <ellipse cx={42} cy={-104} rx={9} ry={7} fill={h.tie} stroke="#0000002a" strokeWidth={1.5} transform="rotate(-30 42 -104)" />
        {strands(h, ['M 0,-99 C 14,-104 28,-106 38,-104', 'M -36,-86 C -20,-100 10,-110 36,-106'])}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'pigtails',
    name: 'Pigtails',
    kind: 'updo',
    back: (h) => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M ${s * 50},-82 C ${s * 86},-88 ${s * 104},-52 ${s * 96},-14 C ${s * 92},8 ${s * 80},22 ${s * 70},12 C ${s * 80},-16 ${s * 72},-48 ${s * 54},-60 Z`} fill={h.fill} {...sw(h)} />
            {strands(h, [`M ${s * 62},-74 C ${s * 86},-60 ${s * 90},-30 ${s * 80},0`])}
          </g>
        ))}
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_BANGS)}
        {[-1, 1].map((s) => (
          <g key={s}>
            <circle cx={s * 56} cy={-78} r={7} fill={h.tie} stroke="#0000002a" strokeWidth={1.5} />
            <circle cx={s * 56} cy={-78} r={2.6} fill="#fff" opacity={0.6} />
          </g>
        ))}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'braids',
    name: 'Two Braids',
    kind: 'braids',
    back: (h) => <path d="M -58,-50 C -62,-100 -34,-120 0,-120 C 34,-120 62,-100 58,-50 L 52,-34 L -52,-34 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {braid(h, -50, -44, -48, 64, 10, 8, 'bl')}
        {braid(h, 50, -44, 48, 64, 10, 8, 'br')}
        {cap(h, CAP, F_MIDDLE)}
        {strands(h, ['M 0,-100 C -20,-96 -40,-80 -50,-56', 'M 0,-100 C 20,-96 40,-80 50,-56'])}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'top-bun',
    name: 'Top Bun',
    kind: 'updo',
    top: (h) => (
      <g>
        <circle cx={0} cy={-126} r={24} fill={h.fill} {...sw(h)} />
        <path d="M -16,-136 Q 0,-150 16,-136 M -20,-124 Q 0,-140 20,-124" stroke={h.dark} strokeWidth={1.6} fill="none" opacity={0.5} />
        <path d="M -20,-110 Q 0,-102 20,-110 L 18,-104 Q 0,-96 -18,-104 Z" fill={h.tie} stroke="#0000002a" strokeWidth={1.4} />
      </g>
    ),
    back: (h) => <path d="M -58,-50 C -62,-100 -34,-120 0,-120 C 34,-120 62,-100 58,-50 L 50,-36 L -50,-36 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_MIDDLE)}
        {strands(h, ['M 0,-99 C -14,-104 -30,-100 -42,-86', 'M 0,-99 C 14,-104 30,-100 42,-86'])}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'space-buns',
    name: 'Space Buns',
    kind: 'updo',
    top: (h) => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s}>
            <circle cx={s * 42} cy={-110} r={21} fill={h.fill} {...sw(h)} />
            <path d={`M ${s * 30},-118 Q ${s * 42},-130 ${s * 54},-118`} stroke={h.dark} strokeWidth={1.6} fill="none" opacity={0.5} />
            <path d={`M ${s * 28},-98 Q ${s * 40},-92 ${s * 56},-100`} stroke={h.tie} strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
    ),
    back: (h) => <path d="M -58,-50 C -62,-100 -34,-120 0,-120 C 34,-120 62,-100 58,-50 L 54,-24 L -54,-24 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_BANGS)}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'side-braid',
    name: 'Side Braid',
    kind: 'braids',
    back: (h) => <path d="M -60,-56 C -64,-108 -34,-122 0,-122 C 34,-122 64,-108 60,-56 L 56,-20 L -56,-20 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {braid(h, 48, -40, 56, 72, 11, 8, 'sb')}
        {cap(h, CAP, F_SWOOP)}
        {strands(h, ['M 44,-82 C 24,-92 0,-88 -24,-78', 'M 50,-70 C 30,-84 4,-82 -14,-80'])}
        {shine(h, 'M -20,-110 Q 4,-116 26,-108')}
      </g>
    ),
  },
  {
    id: 'short-curls',
    name: 'Short Curls',
    kind: 'curly',
    back: (h) => (
      <g>
        <path d="M -60,-50 C -64,-104 -34,-124 0,-124 C 34,-124 64,-104 60,-50 L 56,-30 L -56,-30 Z" fill={h.fill} {...sw(h)} />
        {bumps(h, 0, -62, 60, 150, 390, 12, 11, 'scb')}
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP_TIGHT, F_SHORT)}
        {bumps(h, 0, -66, 50, 190, 350, 10, 10, 'scf')}
        {bumps(h, 0, -66, 36, 220, 320, 5, 9, 'scg')}
        {shine(h, 'M -18,-114 Q 0,-118 18,-114')}
      </g>
    ),
  },
  {
    id: 'neat-short',
    name: 'Short & Neat',
    kind: 'short',
    back: (h) => <path d="M -56,-50 C -60,-100 -32,-118 0,-118 C 32,-118 60,-100 56,-50 L 50,-36 L -50,-36 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP_TIGHT, F_SHORT)}
        {strands(h, ['M -20,-112 C -14,-100 -10,-94 -8,-88', 'M 10,-112 C 14,-102 16,-94 16,-88', 'M 32,-106 C 36,-98 38,-92 40,-86'])}
        {shine(h, 'M -24,-108 Q -4,-114 18,-110')}
      </g>
    ),
  },
  {
    id: 'spiky',
    name: 'Fluffy Spikes',
    kind: 'short',
    back: (h) => <path d="M -56,-50 C -60,-100 -32,-118 0,-118 C 32,-118 60,-100 56,-50 L 50,-36 L -50,-36 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        <path
          d="M -55,-48 C -60,-70 -62,-86 -54,-98 L -64,-106 L -44,-110 L -46,-124 L -26,-118 L -20,-134 L -6,-120 L 6,-138 L 14,-120 L 30,-132 L 32,-114 L 50,-118 L 46,-102 L 62,-96 L 52,-86 C 58,-70 56,-58 55,-48 C 52,-62 48,-74 40,-80 Q 30,-74 24,-82 Q 12,-74 4,-84 Q -6,-74 -14,-84 Q -24,-74 -32,-82 Q -44,-76 -48,-66 Z"
          fill={h.fill}
          {...sw(h)}
        />
        {shine(h, 'M -24,-112 Q -4,-120 18,-114')}
      </g>
    ),
  },
  {
    id: 'twists',
    name: 'Beaded Braids',
    kind: 'braids',
    back: (h) => (
      <g>
        <path d="M -60,-56 C -64,-108 -34,-124 0,-124 C 34,-124 64,-108 60,-56 L 60,-30 L -60,-30 Z" fill={h.fill} {...sw(h)} />
        {[-54, -40, -26, -12, 12, 26, 40, 54].map((x) => (
          <g key={x}>
            <path d={`M ${x},-50 Q ${x + (x > 0 ? 4 : -4)},20 ${x * 1.1},70`} stroke={h.line} strokeWidth={9.5} fill="none" strokeLinecap="round" />
            <path d={`M ${x},-50 Q ${x + (x > 0 ? 4 : -4)},20 ${x * 1.1},70`} stroke={h.fill} strokeWidth={6.5} fill="none" strokeLinecap="round" />
            <circle cx={x * 1.1} cy={76} r={4.2} fill={h.tie} stroke="#0000002a" />
          </g>
        ))}
      </g>
    ),
    front: (h) => (
      <g>
        {[-50, -42, 42, 50].map((x) => (
          <g key={x}>
            <path d={`M ${x},-50 Q ${x * 1.06},0 ${x * 1.04},44`} stroke={h.line} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d={`M ${x},-50 Q ${x * 1.06},0 ${x * 1.04},44`} stroke={h.fill} strokeWidth={6} fill="none" strokeLinecap="round" />
            <g stroke={h.dark} strokeWidth={1.2} opacity={0.6}>
              {[-30, -14, 2, 18, 32].map((y) => (
                <path key={y} d={`M ${x * 1.04 - 3},${y} l 6,3`} />
              ))}
            </g>
            <circle cx={x * 1.04} cy={50} r={4.4} fill={h.tie} stroke="#0000002a" />
          </g>
        ))}
        {cap(h, CAP, F_MIDDLE)}
        <g stroke={h.dark} strokeWidth={1.4} fill="none" opacity={0.5}>
          <path d="M 0,-100 L 0,-118" />
          <path d="M -24,-94 L -30,-112" />
          <path d="M 24,-94 L 30,-112" />
        </g>
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'lob',
    name: 'Shoulder Waves',
    kind: 'long',
    back: (h) => <path d={`M -62,-60 C -68,-112 -34,-125 0,-125 C 34,-125 68,-112 62,-60 ${wave(66, -60, 18, 8, 4, 1).trim()} Q 34,28 0,24 Q -34,28 -66,18 ${wave(-66, 18, -60, 8, 4, -1).trim()} Z`} fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_SIDE)}
        {sideLock(h, -1, 12, true)}
        {sideLock(h, 1, 12, true)}
        {strands(h, ['M -24,-96 C -6,-90 20,-86 38,-78'])}
        {shine(h, 'M -6,-110 Q 14,-114 32,-104')}
      </g>
    ),
  },
  {
    id: 'half-up',
    name: 'Half-Up Bow',
    kind: 'long',
    back: (h) => (
      <g>
        <path d="M -62,-60 C -68,-112 -34,-126 0,-126 C 34,-126 68,-112 62,-60 L 64,70 Q 34,82 0,78 Q -34,82 -64,70 Z" fill={h.fill} {...sw(h)} />
        {strands(h, ['M -40,-10 L -44,64', 'M 40,-10 L 44,64'])}
      </g>
    ),
    top: (h) => (
      <g transform="translate(0 -118)">
        <path d="M 0,0 C -10,-14 -30,-16 -32,-2 C -32,10 -12,8 0,0 Z" fill={h.tie} stroke="#0000003a" strokeWidth={1.6} />
        <path d="M 0,0 C 10,-14 30,-16 32,-2 C 32,10 12,8 0,0 Z" fill={h.tie} stroke="#0000003a" strokeWidth={1.6} />
        <circle r={6} fill={h.tie} stroke="#0000003a" strokeWidth={1.6} />
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_BANGS)}
        {sideLock(h, -1, 40)}
        {sideLock(h, 1, 40)}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'buzz',
    name: 'Buzz Cut',
    kind: 'short',
    front: (h) => (
      <g>
        <path d="M -52,-56 C -56,-94 -32,-112 0,-112 C 32,-112 56,-94 52,-56 C 50,-70 44,-82 36,-88 Q 0,-96 -36,-88 C -44,-82 -50,-70 -52,-56 Z" fill={h.fill} stroke={h.line} strokeWidth={1.6} />
        <path d="M -52,-56 C -56,-94 -32,-112 0,-112 C 32,-112 56,-94 52,-56" stroke={h.dark} strokeWidth={1.2} fill="none" strokeDasharray="1 3" opacity={0.6} />
        {shine(h, 'M -20,-106 Q 0,-110 20,-106')}
      </g>
    ),
  },
  {
    id: 'princess',
    name: 'Fairy Princess',
    kind: 'fantasy',
    back: (h) => (
      <g>
        <path d={`M -64,-60 C -72,-116 -34,-128 0,-128 C 34,-128 72,-116 64,-60 ${wave(70, -60, 124, 12, 8, 1).trim()} Q 36,140 0,132 Q -36,140 -70,124 ${wave(-70, 124, -60, 12, 8, -1).trim()} Z`} fill={h.fill} {...sw(h)} />
        {strands(h, ['M -46,0 Q -56,40 -46,80 Q -38,110 -50,126', 'M 46,0 Q 56,40 46,80 Q 38,110 50,126', 'M -14,40 Q -24,80 -12,128', 'M 14,40 Q 24,80 12,128'])}
      </g>
    ),
    front: (h) => (
      <g>
        {cap(h, CAP, F_SIDE)}
        {sideLock(h, -1, 70, true)}
        {sideLock(h, 1, 70, true)}
        <g>
          {[-40, -24, -6, 12, 30].map((x, i) => (
            <g key={x} transform={`translate(${x} ${-108 + Math.abs(x) * 0.18 + (i % 2) * 2})`}>
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse key={r} cx={0} cy={-3.6} rx={2.8} ry={3.8} fill={i % 2 ? '#FFFFFF' : '#FFB6D9'} transform={`rotate(${r})`} stroke="#0000001a" />
              ))}
              <circle r={2.2} fill="#FFD54F" />
            </g>
          ))}
        </g>
        {shine(h, 'M -6,-110 Q 14,-114 32,-104')}
      </g>
    ),
  },
  {
    id: 'heart-buns',
    name: 'Heart Buns',
    kind: 'fantasy',
    top: (h) => (
      <g>
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${s * 40} -114) rotate(${s * 18})`}>
            <path d="M 0,18 C -30,0 -24,-22 -10,-20 C -5,-19 -1,-15 0,-11 C 1,-15 5,-19 10,-20 C 24,-22 30,0 0,18 Z" fill={h.fill} {...sw(h)} />
            <path d="M -12,-12 Q -16,-4 -10,4" stroke={h.light} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7} />
          </g>
        ))}
      </g>
    ),
    back: (h) => <path d="M -60,-56 C -64,-108 -34,-122 0,-122 C 34,-122 64,-108 60,-56 L 60,6 Q 0,16 -60,6 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_BANGS)}
        {shine(h)}
      </g>
    ),
  },
  {
    id: 'cloud-puffs',
    name: 'Cloud Puffs',
    kind: 'fantasy',
    top: (h) => (
      <g>
        {[
          [-48, -100, 22],
          [0, -128, 26],
          [48, -100, 22],
        ].map(([x, y, r]) => (
          <g key={x}>
            {bumps(h, x, y, r * 0.55, 0, 330, 8, r * 0.5, `cp${x}`)}
            <circle cx={x} cy={y} r={r * 0.62} fill={h.fill} />
            <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.18} fill={h.light} opacity={0.7} />
          </g>
        ))}
      </g>
    ),
    back: (h) => <path d="M -58,-50 C -62,-100 -34,-120 0,-120 C 34,-120 62,-100 58,-50 L 54,-30 L -54,-30 Z" fill={h.fill} {...sw(h)} />,
    front: (h) => (
      <g>
        {cap(h, CAP, F_SIDE)}
        {shine(h, 'M -6,-110 Q 14,-114 32,-104')}
      </g>
    ),
  },
  {
    id: 'rock-star',
    name: 'Rock Star',
    kind: 'fantasy',
    back: (h) => <path d="M -56,-50 C -60,-100 -32,-118 0,-118 C 32,-118 60,-100 56,-50 L 50,-36 L -50,-36 Z" fill={h.fill} {...sw(h)} />,
    top: (h) => (
      <path d="M -22,-108 L -30,-132 L -12,-124 L -10,-150 L 4,-128 L 14,-154 L 18,-126 L 34,-140 L 26,-108 Z" fill={h.fill} {...sw(h)} />
    ),
    front: (h) => (
      <g>
        {cap(h, CAP_TIGHT, ' C 54,-66 50,-80 40,-86 C 22,-92 0,-86 -18,-76 C -30,-70 -40,-68 -48,-72 C -52,-64 -54,-58 -54,-50 Z')}
        <path d="M -16,-112 Q 0,-104 20,-112" stroke={h.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} />
      </g>
    ),
  },
  ...MORE_HAIR,
];

export function hairStyle(id: string): HairStyle {
  return HAIRSTYLES.find((h) => h.id === id) ?? HAIRSTYLES[0];
}
