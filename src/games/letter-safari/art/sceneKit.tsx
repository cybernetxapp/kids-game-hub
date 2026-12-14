import type { ReactNode } from 'react';

/** Shared pieces for the painted scenes: the 800 x 450 frame, skies, trees and plants. */

export const Frame = ({ children, label }: { children: ReactNode; label: string }) => (
  <svg className="lss" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>{children}</svg>
);
export const V = ({ id, s }: { id: string; s: [number, string, number?][] }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{s.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}</linearGradient>
);
export const Cloud = ({ x, y, s = 1, delay = 0, c = '#fff', c2 = '#FFE3C2' }: { x: number; y: number; s?: number; delay?: number; c?: string; c2?: string }) => (
  <g className="lss-drift" style={{ animationDelay: `${delay}s` }}><g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-52 10 C-60 -4 -42 -16 -30 -10 C-26 -28 4 -32 12 -16 C24 -26 46 -18 44 -4 C58 -4 60 10 48 12 H-44 Q-50 12 -52 10Z" fill={c} opacity={0.95} />
    <path d="M-52 8 C-30 2 -20 10 0 6 C20 2 40 8 53 6 C54 10 50 12 48 12 H-44 Q-50 12 -52 8Z" fill={c2} opacity={0.8} />
  </g></g>
);
/** A clump of tapered blades. */
export const Tuft = ({ x, y, s = 1, c = ['#B88A2C', '#D9AE48', '#EBC767'] }: { x: number; y: number; s?: number; c?: string[] }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y}px` }}><g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-14 0 Q-20 -18 -30 -26 Q-14 -18 -7 0Z M14 0 Q20 -20 32 -24 Q18 -16 7 0Z" fill={c[0]} />
    <path d="M-8 0 Q-12 -26 -18 -38 Q-5 -24 -1 0Z M8 0 Q12 -24 20 -36 Q8 -22 1 0Z" fill={c[1]} />
    <path d="M-4 0 Q-3 -28 1 -46 Q6 -28 5 0Z" fill={c[2]} />
  </g></g>
);
export const Flower = ({ x, y, c, s = 1, stem = '#4E8A2E' }: { x: number; y: number; c: string; s?: number; stem?: string }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y + 18 * s}px` }}><g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 18 Q2 8 0 0" stroke={stem} strokeWidth={2.4} fill="none" strokeLinecap="round" /><path d="M1 13 Q9 5 13 9 Q9 15 1 13Z" fill={stem} />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-6} rx={4.2} ry={6.2} fill={c} transform={`rotate(${a})`} />)}
    <circle r={3.2} fill="#FFE066" /><circle cx={-0.8} cy={-0.8} r={1.2} fill="#FFF8D0" />
  </g></g>
);
export const Butterfly = ({ x, y, c, c2, delay = 0 }: { x: number; y: number; c: string; c2: string; delay?: number }) => (
  <g className="lss-flutter" style={{ animationDelay: `${delay}s` }}><g transform={`translate(${x} ${y}) rotate(14)`}>
    <g className="lss-wings"><path d="M0 0 C-4 -16 -20 -16 -17 -4 C-16 2 -8 3 0 1 C-8 4 -13 8 -9 13 C-5 16 0 8 0 2 C0 8 5 16 9 13 C13 8 8 4 0 1 C8 3 16 2 17 -4 C20 -16 4 -16 0 0Z" fill={c} /><circle cx={-11} cy={-6} r={2.6} fill={c2} /><circle cx={11} cy={-6} r={2.6} fill={c2} /></g>
    <path d="M0 -6 V10 M0 -6 Q-2 -12 -6 -13 M0 -6 Q2 -12 6 -13" stroke="#3B2716" strokeWidth={1.8} strokeLinecap="round" fill="none" />
  </g></g>
);
export const Rock = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx={4} cy={2} rx={46} ry={7} fill="#000" opacity={0.12} /><path d="M-38 0 C-42 -18 -26 -34 -6 -32 C10 -36 28 -24 34 -10 Q42 -2 36 2 H-34 Q-38 2 -38 0Z" fill="#B59A7C" /><path d="M8 -33 C22 -32 32 -20 34 -10 Q42 -2 36 2 H6 C18 -8 18 -22 8 -33Z" fill="#957A5E" /><path d="M-30 -14 Q-24 -28 -8 -28 Q-18 -22 -22 -12Z" fill="#D3BC9E" /></g>
);
export const Acacia = ({ x, y, s = 1, hazy = false }: { x: number; y: number; s?: number; hazy?: boolean }) => {
  const [t, d, m, l] = hazy ? ['#A8743F', '#A79A4C', '#B8AB58', '#CDBE6C'] : ['#6B4423', '#5A7F2E', '#79A33C', '#9CC455'];
  return (<g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx={14} cy={2} rx={56} ry={7} fill="#7A4A12" opacity={0.2} />
    <path d="M-8 2 C-3 -22 -6 -40 -26 -66 L-20 -70 C-6 -54 0 -46 2 -36 C4 -52 10 -62 30 -74 L34 -69 C18 -56 12 -38 12 -20 Q12 -6 16 2Z" fill={t} />
    <g className="lss-sway" style={{ transformOrigin: '4px -70px' }}>
      <path d="M-84 -70 C-86 -86 -62 -92 -52 -90 C-46 -106 -16 -110 -4 -102 C10 -114 44 -110 48 -96 C66 -98 92 -86 86 -70 C60 -60 -54 -58 -84 -70Z" fill={d} />
      <path d="M-76 -76 C-74 -88 -56 -92 -48 -88 C-40 -104 -16 -106 -4 -99 C10 -110 40 -106 46 -93 C60 -95 76 -90 78 -80 C50 -72 -44 -70 -76 -76Z" fill={m} />
      <path d="M-62 -84 C-54 -90 -50 -86 -42 -87 C-36 -100 -18 -102 -6 -95 C6 -104 26 -104 36 -97 C10 -96 -30 -86 -62 -84Z" fill={l} />
    </g></g>);
};
export const Jeep = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={58} cy={50} rx={72} ry={7} fill="#000" opacity={0.14} />
    <path d="M18 -22 H72 M20 -22 V4 M46 -22 V4 M70 -22 L82 2" stroke="#3E5F26" strokeWidth={4} strokeLinecap="round" fill="none" /><path d="M12 -25 Q44 -33 78 -25 L76 -19 H14Z" fill="#EED9A4" /><path d="M72 -19 L83 2 H60 V-19Z" fill="#CBEBFA" opacity={0.85} />
    <path d="M-4 8 Q-4 2 4 2 H82 L110 8 Q120 10 120 20 V36 H-4Z" fill="#6A9C43" /><path d="M-4 22 H120 V36 H-4Z" fill="#527F32" /><path d="M2 5 H80 L98 9" stroke="#93C066" strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M24 4 V34 M54 4 V34" stroke="#456B29" strokeWidth={2} /><rect x={44} y={13} width={7} height={3} rx={1.5} fill="#2F4A1C" /><circle cx={115} cy={18} r={5} fill="#FFF3B8" stroke="#456B29" strokeWidth={2} /><rect x={106} y={32} width={20} height={6} rx={3} fill="#5B5F5A" /><circle cx={-6} cy={16} r={11} fill="#2F3230" /><circle cx={-6} cy={16} r={5} fill="#8F9794" />
    {[22, 92].map((c) => <g key={c}><path d={`M${c - 20} 34 a20 20 0 0 1 40 0Z`} fill="#3B5C24" /><circle cx={c} cy={38} r={15} fill="#2F3230" /><circle cx={c} cy={38} r={8} fill="#C6CDC8" /><circle cx={c} cy={38} r={3} fill="#6E7774" /></g>)}
  </g>
);

/** A leafy crown: overlapping scalloped layers, lit from the top left. */
export const Crown = ({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: [string, string, string] }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><g className="lss-sway" style={{ transformOrigin: '0px 40px' }}>
    <path d="M-92 22 C-108 -4 -88 -30 -66 -30 C-64 -62 -24 -78 0 -62 C26 -82 66 -62 66 -32 C92 -32 106 0 88 24 C76 46 40 46 26 34 C8 50 -24 48 -34 34 C-52 48 -82 44 -92 22Z" fill={c[0]} />
    <path d="M-82 6 C-90 -14 -74 -28 -58 -26 C-58 -54 -22 -68 0 -54 C22 -70 56 -54 56 -28 C74 -28 82 -10 74 2 C60 14 44 6 34 2 C20 16 -10 14 -18 2 C-36 18 -70 20 -82 6Z" fill={c[1]} />
    <path d="M-72 -12 C-70 -24 -58 -24 -50 -22 C-50 -46 -22 -58 -2 -46 C10 -54 26 -52 36 -44 C18 -42 12 -30 0 -32 C-14 -36 -24 -18 -36 -18 C-48 -20 -58 -10 -72 -12Z" fill={c[2]} />
  </g></g>
);
export const Trunk = ({ x, y, h, w = 16, c = '#7A5230', d = '#5A3A20' }: { x: number; y: number; h: number; w?: number; c?: string; d?: string }) => (<>
  <path d={`M${x - w * 1.7} ${y} Q${x - w * 0.5} ${y - 12} ${x - w * 0.45} ${y - h} H${x + w * 0.45} Q${x + w * 0.5} ${y - 12} ${x + w * 1.7} ${y} Q${x + w * 0.6} ${y - 6} ${x} ${y + 3} Q${x - w * 0.6} ${y - 6} ${x - w * 1.7} ${y}Z`} fill={c} />
  <path d={`M${x + w * 0.1} ${y - h} H${x + w * 0.45} Q${x + w * 0.5} ${y - 12} ${x + w * 1.7} ${y} Q${x + w * 0.6} ${y - 6} ${x + w * 0.2} ${y}Z`} fill={d} />
</>);
export const BigLeaf = ({ x, y, r, s = 1, c = ['#2F8F4C', '#56BF68'] }: { x: number; y: number; r: number; s?: number; c?: string[] }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M0 0 C-34 -30 -34 -86 0 -130 C34 -86 34 -30 0 0Z" fill={c[0]} /><path d="M0 0 C-34 -30 -34 -86 0 -130Z" fill={c[1]} /><path d="M0 0 V-118 M0 -30 L-18 -48 M0 -30 L18 -48 M0 -56 L-19 -76 M0 -56 L19 -76 M0 -82 L-14 -98 M0 -82 L14 -98" stroke="#1F6B38" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.55} /></g>
);
export const Fern = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y}px` }}><g transform={`translate(${x} ${y}) scale(${s})`}>{[-68, -38, -8, 24, 56].map((a, i) => <path key={a} transform={`rotate(${a})`} d="M0 0 C-9 -16 -9 -34 0 -54 C9 -34 9 -16 0 0Z M0 -6 V-46" fill={['#3FA35B', '#56BF68', '#74D27C', '#56BF68', '#3FA35B'][i]} stroke="#2B7A42" strokeWidth={1} />)}</g></g>
);

/** The hiding place: something is peeking out. The eyes are the same for every animal. */
export const HidingBush = () => (
  <svg viewBox="0 0 120 90" aria-hidden="true"><ellipse cx={60} cy={86} rx={54} ry={5} fill="#000" opacity={0.14} />
    <path d="M8 84 C-8 62 8 42 24 44 C24 16 52 2 68 12 C90 2 106 22 100 42 C118 44 122 70 110 84Z" fill="#2F8A48" /><path d="M14 66 C8 52 18 46 28 48 C28 22 52 8 68 17 C84 10 98 22 95 36 C84 30 78 40 70 34 C56 30 50 46 38 46 C30 56 22 54 14 66Z" fill="#5DBB62" /><path d="M34 38 C36 24 50 14 64 20 C54 22 50 32 34 38Z" fill="#8FDB82" />
    <ellipse cx={60} cy={56} rx={26} ry={15} fill="#17402A" /><g className="lsa-eye" style={{ transformOrigin: '60px 55px' }}><ellipse cx={50} cy={55} rx={8} ry={9} fill="#fff" /><ellipse cx={70} cy={55} rx={8} ry={9} fill="#fff" /><circle cx={52} cy={56} r={4.8} fill="#24170E" /><circle cx={72} cy={56} r={4.8} fill="#24170E" /><circle cx={53.5} cy={54} r={1.6} fill="#fff" /><circle cx={73.5} cy={54} r={1.6} fill="#fff" /></g>
    <path d="M10 84 C6 72 18 62 28 68 C34 58 50 60 54 70 C62 60 80 60 84 70 C94 62 112 70 110 84Z" fill="#43A558" /><path d="M16 80 C16 72 24 68 31 73 M42 78 C42 70 48 68 53 74 M72 78 C73 70 80 68 85 74" stroke="#8FDB82" strokeWidth={3} fill="none" strokeLinecap="round" />
    <g fill="#FF7BA3"><circle cx={28} cy={54} r={4} /><circle cx={92} cy={52} r={4} /><circle cx={78} cy={24} r={3.5} /></g><g fill="#FFE9A0"><circle cx={28} cy={54} r={1.5} /><circle cx={92} cy={52} r={1.5} /><circle cx={78} cy={24} r={1.4} /></g>
  </svg>
);
