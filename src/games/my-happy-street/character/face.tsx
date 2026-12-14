import type { ReactNode } from 'react';
import { luminance, mix, shade, skinInk } from './color';
import { EYE_COLORS, swatchHex } from './palette';
import type { Appearance, BrowId, EyeShapeId, Expression, FaceShapeId, MouthId, NoseId } from './types';

/** Head space: origin at the neck, face centre (0,-56). Head top ≈ -106, sides ≈ ±50. */

export const FACE_SHAPES: { id: FaceShapeId; name: string; d: string }[] = [
  { id: 'round', name: 'Round', d: 'M 0,-106 C 30,-106 51,-86 51,-56 C 51,-26 30,-6 0,-6 C -30,-6 -51,-26 -51,-56 C -51,-86 -30,-106 0,-106 Z' },
  { id: 'oval', name: 'Oval', d: 'M 0,-107 C 29,-107 48,-86 48,-58 C 48,-26 28,-3 0,-3 C -28,-3 -48,-26 -48,-58 C -48,-86 -29,-107 0,-107 Z' },
  { id: 'heart', name: 'Heart', d: 'M 0,-106 C 31,-106 52,-88 52,-62 C 52,-36 30,-12 0,-4 C -30,-12 -52,-36 -52,-62 C -52,-88 -31,-106 0,-106 Z' },
  { id: 'soft-square', name: 'Square', d: 'M 0,-106 C 34,-106 50,-90 50,-62 L 49,-36 C 48,-16 30,-7 0,-7 C -30,-7 -48,-16 -49,-36 L -50,-62 C -50,-90 -34,-106 0,-106 Z' },
  { id: 'chubby', name: 'Chubby', d: 'M 0,-105 C 33,-105 54,-86 54,-54 C 54,-24 32,-8 0,-8 C -32,-8 -54,-24 -54,-54 C -54,-86 -33,-105 0,-105 Z' },
];

export const EYE_SHAPES: { id: EyeShapeId; name: string }[] = [
  { id: 'round', name: 'Round' },
  { id: 'sparkle', name: 'Sparkly' },
  { id: 'doe', name: 'Big' },
  { id: 'almond', name: 'Almond' },
  { id: 'wide', name: 'Wide' },
  { id: 'button', name: 'Button' },
  { id: 'happy', name: 'Smiley' },
  { id: 'sleepy', name: 'Dreamy' },
];

export const BROWS: { id: BrowId; name: string }[] = [
  { id: 'soft', name: 'Soft' },
  { id: 'arched', name: 'Arched' },
  { id: 'straight', name: 'Straight' },
  { id: 'thick', name: 'Thick' },
  { id: 'thin', name: 'Thin' },
  { id: 'none', name: 'None' },
];

export const NOSES: { id: NoseId; name: string }[] = [
  { id: 'button', name: 'Button' },
  { id: 'soft', name: 'Soft' },
  { id: 'dot', name: 'Dot' },
  { id: 'none', name: 'None' },
];

export const MOUTHS: { id: MouthId; name: string }[] = [
  { id: 'smile', name: 'Smile' },
  { id: 'grin', name: 'Grin' },
  { id: 'toothy', name: 'Toothy' },
  { id: 'open', name: 'Happy' },
  { id: 'small', name: 'Sweet' },
  { id: 'cat', name: 'Kitty' },
  { id: 'tongue', name: 'Silly' },
  { id: 'smirk', name: 'Cheeky' },
];

export function faceShapePath(id: FaceShapeId): string {
  return (FACE_SHAPES.find((f) => f.id === id) ?? FACE_SHAPES[0]).d;
}

// ---- Eyes ----------------------------------------------------------------------------

const EY = -52;
const EX = 19;

function closedEye(x: number, flip: boolean, color: string): ReactNode {
  // ^ shape (happy closed) or ‿ (sleeping)
  const d = flip ? `M ${x - 8},${EY - 1} Q ${x},${EY + 7} ${x + 8},${EY - 1}` : `M ${x - 8},${EY + 2} Q ${x},${EY - 8} ${x + 8},${EY + 2}`;
  return <path key={`c${x}`} d={d} stroke={color} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
}

function heartEye(x: number): ReactNode {
  return (
    <path
      key={`h${x}`}
      d={`M ${x},${EY + 8} C ${x - 13},${EY} ${x - 9},${EY - 11} ${x - 3},${EY - 8} C ${x - 1},${EY - 7} ${x},${EY - 5} ${x},${EY - 4} C ${x},${EY - 5} ${x + 1},${EY - 7} ${x + 3},${EY - 8} C ${x + 9},${EY - 11} ${x + 13},${EY} ${x},${EY + 8} Z`}
      fill="#FF5C93"
      stroke="#C2306A"
      strokeWidth={1.5}
    />
  );
}

function openEye(shape: EyeShapeId, x: number, side: -1 | 1, iris: string, skin: string, lashes: boolean, uid: string, scale = 1): ReactNode {
  const lineCol = '#3A2230';
  const lashes_ = lashes ? (
    <g stroke={lineCol} strokeWidth={2.2} strokeLinecap="round">
      <path d={`M ${x + side * 8},${EY - 8} L ${x + side * 12},${EY - 12}`} />
      <path d={`M ${x + side * 9.5},${EY - 4} L ${x + side * 14},${EY - 6}`} />
    </g>
  ) : null;
  const t = (n: ReactNode) => (scale === 1 ? n : <g key={`s${x}`} transform={`translate(${x} ${EY}) scale(${scale}) translate(${-x} ${-EY})`}>{n}</g>);
  switch (shape) {
    case 'button':
      return t(
        <g key={x}>
          <ellipse cx={x} cy={EY} rx={6} ry={8} fill={mix(iris, '#20131a', 0.55)} />
          <circle cx={x - 2} cy={EY - 3} r={2.4} fill="#fff" />
          {lashes_}
        </g>,
      );
    case 'happy':
      return <g key={x}>{closedEye(x, false, lineCol)}{lashes_}</g>;
    case 'sleepy':
      return t(
        <g key={x}>
          <ellipse cx={x} cy={EY + 1} rx={9} ry={9} fill="#fff" />
          <ellipse cx={x} cy={EY + 3} rx={6.5} ry={7} fill={iris} />
          <ellipse cx={x} cy={EY + 4} rx={3.6} ry={4.2} fill="#24151d" />
          <circle cx={x - 2} cy={EY + 1} r={1.8} fill="#fff" />
          <path d={`M ${x - 10},${EY - 9} L ${x + 10},${EY - 9} L ${x + 10},${EY - 1} Q ${x},${EY + 2} ${x - 10},${EY - 1} Z`} fill={shade(skin, -0.06)} />
          <path d={`M ${x - 10},${EY - 1} Q ${x},${EY + 2} ${x + 10},${EY - 1}`} stroke={lineCol} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          {lashes_}
        </g>,
      );
    case 'almond': {
      const id = `${uid}-alm${side}`;
      const d = `M ${x - 11},${EY + 1} Q ${x - 2},${EY - 11} ${x + 11},${EY - 1} Q ${x + 2},${EY + 9} ${x - 11},${EY + 1} Z`;
      const dd = side === 1 ? d : `M ${x + 11},${EY + 1} Q ${x + 2},${EY - 11} ${x - 11},${EY - 1} Q ${x - 2},${EY + 9} ${x + 11},${EY + 1} Z`;
      return t(
        <g key={x}>
          <defs>
            <clipPath id={id}>
              <path d={dd} />
            </clipPath>
          </defs>
          <path d={dd} fill="#fff" />
          <g clipPath={`url(#${id})`}>
            <circle cx={x} cy={EY} r={7.2} fill={iris} />
            <circle cx={x} cy={EY} r={3.8} fill="#24151d" />
            <circle cx={x - 2.4} cy={EY - 2.6} r={2} fill="#fff" />
          </g>
          <path d={dd} fill="none" stroke={lineCol} strokeWidth={1.4} />
          <path d={side === 1 ? `M ${x - 11},${EY + 1} Q ${x - 2},${EY - 11} ${x + 11},${EY - 1}` : `M ${x + 11},${EY + 1} Q ${x + 2},${EY - 11} ${x - 11},${EY - 1}`} stroke={lineCol} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          {lashes_}
        </g>,
      );
    }
    default: {
      const rx = shape === 'doe' ? 11.4 : shape === 'wide' ? 11 : 10.4;
      const ry = shape === 'doe' ? 13.4 : shape === 'wide' ? 12.2 : 12;
      const ir = shape === 'wide' ? 6.6 : shape === 'doe' ? 9.6 : 8.6;
      const id = `${uid}-eye${side}`;
      const lid = `M ${x - rx - 1},${EY} C ${x - rx},${EY - ry * 1.38} ${x + rx},${EY - ry * 1.38} ${x + rx + 1},${EY} C ${x + rx - 2.4},${EY - ry * 1.14} ${x - rx + 2.4},${EY - ry * 1.14} ${x - rx - 1},${EY} Z`;
      return t(
        <g key={x}>
          <defs>
            <clipPath id={id}>
              <ellipse cx={x} cy={EY} rx={rx} ry={ry} />
            </clipPath>
            <linearGradient id={`${id}g`} x1={0} y1={0} x2={0} y2={1}>
              <stop offset={0} stopColor={shade(iris, -0.42)} />
              <stop offset={0.55} stopColor={iris} />
              <stop offset={1} stopColor={shade(iris, 0.42)} />
            </linearGradient>
          </defs>
          <ellipse cx={x} cy={EY} rx={rx} ry={ry} fill="#fff" />
          <g clipPath={`url(#${id})`}>
            <ellipse cx={x - side * 0.8} cy={EY + 1} rx={ir} ry={ir * 1.16} fill={`url(#${id}g)`} stroke={shade(iris, -0.5)} strokeWidth={1.3} />
            <ellipse cx={x - side * 0.8} cy={EY + 0.6} rx={ir * 0.5} ry={ir * 0.6} fill="#20121c" />
            <path d={`M ${x - rx},${EY - ry} L ${x + rx},${EY - ry} L ${x + rx},${EY - ry * 0.5} Q ${x},${EY - ry * 0.85} ${x - rx},${EY - ry * 0.5} Z`} fill="#4a3566" opacity={0.2} />
          </g>
          {shape === 'sparkle' ? (
            <path d={`M ${x - 3},${EY - 9} L ${x - 1.7},${EY - 5.2} L ${x + 2},${EY - 4} L ${x - 1.7},${EY - 2.8} L ${x - 3},${EY + 1} L ${x - 4.3},${EY - 2.8} L ${x - 8},${EY - 4} L ${x - 4.3},${EY - 5.2} Z`} fill="#fff" />
          ) : (
            <ellipse cx={x - 3.4} cy={EY - 4} rx={3} ry={3.5} fill="#fff" />
          )}
          <circle cx={x + 3.2} cy={EY + 5} r={1.7} fill="#fff" opacity={0.9} />
          <path d={lid} fill={lineCol} stroke={lineCol} strokeWidth={1.5} strokeLinejoin="round" />
          {lashes && (
            <g fill={lineCol}>
              <path d={`M ${x + side * (rx - 2)},${EY - 7.5} Q ${x + side * (rx + 3)},${EY - 9} ${x + side * (rx + 5)},${EY - 13} Q ${x + side * (rx + 5)},${EY - 6} ${x + side * rx},${EY - 3} Z`} />
              <path d={`M ${x + side * (rx - 0.6)},${EY - 4} Q ${x + side * (rx + 4)},${EY - 4} ${x + side * (rx + 6.4)},${EY - 6.5} Q ${x + side * (rx + 5)},${EY - 0.6} ${x + side * (rx + 0.6)},${EY + 0.6} Z`} />
            </g>
          )}
        </g>,
      );
    }
  }
}

function brow(id: BrowId, x: number, side: -1 | 1, color: string, raise: number): ReactNode {
  const y = -72.5 - raise;
  const o = side; // outer direction
  switch (id) {
    case 'none':
      return null;
    case 'arched':
      return <path key={x} d={`M ${x - o * 8},${y + 2} Q ${x + o * 1},${y - 6} ${x + o * 10},${y + 1}`} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case 'straight':
      return <path key={x} d={`M ${x - o * 8},${y} L ${x + o * 9},${y - 1}`} stroke={color} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
    case 'thick':
      return <path key={x} d={`M ${x - o * 9},${y + 1} Q ${x},${y - 5} ${x + o * 9},${y} L ${x + o * 8},${y + 3} Q ${x},${y - 1} ${x - o * 8},${y + 4} Z`} fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'thin':
      return <path key={x} d={`M ${x - o * 7},${y + 1} Q ${x},${y - 3} ${x + o * 8},${y}`} stroke={color} strokeWidth={1.7} fill="none" strokeLinecap="round" />;
    default:
      return <path key={x} d={`M ${x - o * 8},${y + 1} Q ${x},${y - 4} ${x + o * 9},${y}`} stroke={color} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
  }
}

function mouth(id: MouthId, skin: string, uid: string): ReactNode {
  // deep skin tones get a rosy line so the smile stays readable
  const lip = luminance(skin) < 0.36 ? '#D77480' : '#8A2F42';
  const inside = '#8E2F45';
  const tongue = '#FF8FA6';
  const y = -30;
  switch (id) {
    case 'grin':
      return (
        <g>
          <path d={`M -11,${y - 2} Q 0,${y - 3} 11,${y - 2} Q 9,${y + 10} 0,${y + 10} Q -9,${y + 10} -11,${y - 2} Z`} fill={inside} stroke={lip} strokeWidth={1.8} strokeLinejoin="round" />
          <path d={`M -9,${y - 1.5} Q 0,${y - 2.5} 9,${y - 1.5} L 8,${y + 2} Q 0,${y + 2.5} -8,${y + 2} Z`} fill="#fff" />
          <ellipse cx={0} cy={y + 7} rx={5} ry={2.6} fill={tongue} />
        </g>
      );
    case 'toothy':
      return (
        <g>
          <path d={`M -13,${y - 3} Q 0,${y + 14} 13,${y - 3} Z`} fill={inside} stroke={lip} strokeWidth={1.8} strokeLinejoin="round" />
          <path d={`M -11,${y - 2.4} L 11,${y - 2.4} L 9,${y + 1.5} L -9,${y + 1.5} Z`} fill="#fff" />
          <path d={`M -4,${y + 5.5} Q 0,${y + 3} 4,${y + 5.5} Q 2,${y + 7.4} 0,${y + 7.4} Q -2,${y + 7.4} -4,${y + 5.5} Z`} fill={tongue} />
        </g>
      );
    case 'open':
      return (
        <g>
          <path d={`M -8,${y - 1} Q 0,${y + 12} 8,${y - 1} Q 0,${y + 1} -8,${y - 1} Z`} fill={inside} stroke={lip} strokeWidth={1.8} strokeLinejoin="round" />
          <path d={`M -4,${y + 5} Q 0,${y + 2.6} 4,${y + 5} Q 0,${y + 8} -4,${y + 5} Z`} fill={tongue} />
        </g>
      );
    case 'small':
      return <path d={`M -5,${y} Q 0,${y + 4.5} 5,${y}`} stroke={lip} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    case 'cat':
      return <path d={`M -9,${y - 2} Q -4.5,${y + 4} 0,${y - 1} Q 4.5,${y + 4} 9,${y - 2}`} stroke={lip} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'tongue':
      return (
        <g>
          <path d={`M -4,${y + 1} Q 0,${y + 12} 4,${y + 1} Z`} fill={tongue} stroke="#D9627B" strokeWidth={1.3} />
          <path d={`M -10,${y - 1} Q 0,${y + 6} 10,${y - 1}`} stroke={lip} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'smirk':
      return <path d={`M -8,${y + 1} Q 2,${y + 5} 9,${y - 3}`} stroke={lip} strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    case 'smile':
    default:
      void uid;
      return <path d={`M -9,${y - 1} Q 0,${y + 8} 9,${y - 1}`} stroke={lip} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
  }
}

function exprMouth(expr: Expression, base: MouthId): MouthId | 'o' | 'O' | 'wobble' {
  switch (expr) {
    case 'laugh':
      return 'toothy';
    case 'surprised':
      return 'o';
    case 'sing':
      return 'O';
    case 'love':
    case 'proud':
      return 'grin';
    case 'sleepy':
      return 'small';
    case 'shy':
      return 'wobble';
    default:
      return base;
  }
}

export interface FaceProps {
  a: Appearance;
  skin: string;
  hairHex: string;
  expression: Expression;
  /** closes eyes for a blink (CSS-driven via the .mhs-lid class) */
  uid: string;
}

/** Draws everything on the face (not the head shape itself). Head space. */
export function Face({ a, skin, hairHex, expression, uid }: FaceProps) {
  const iris = swatchHex(EYE_COLORS, a.eyeColor);
  const browCol = mix(shade(hairHex, -0.35), '#3a2a2a', 0.35);
  const raise = expression === 'surprised' ? 4 : expression === 'proud' ? 2 : expression === 'sleepy' ? -1 : 0;
  let eyes: ReactNode;
  if (expression === 'laugh' || expression === 'sing') eyes = [closedEye(-EX, false, '#3A2230'), closedEye(EX, false, '#3A2230')];
  else if (expression === 'sleepy') eyes = [closedEye(-EX, true, '#3A2230'), closedEye(EX, true, '#3A2230')];
  else if (expression === 'love') eyes = [heartEye(-EX), heartEye(EX)];
  else if (expression === 'wink')
    eyes = [openEye(a.eyes === 'happy' ? 'round' : a.eyes, -EX, -1, iris, skin, a.lashes, uid), closedEye(EX, false, '#3A2230')];
  else {
    const sc = expression === 'surprised' ? 1.15 : expression === 'shy' ? 0.92 : 1;
    eyes = [openEye(a.eyes, -EX, -1, iris, skin, a.lashes, uid, sc), openEye(a.eyes, EX, 1, iris, skin, a.lashes, uid, sc)];
  }
  const blushLevel = Math.max(a.blush, expression === 'shy' || expression === 'love' ? 2 : 0);
  const m = exprMouth(expression, a.mouth);
  const cheek = mix(skin, '#FF5F7E', luminance(skin) < 0.4 ? 0.55 : 0.62);

  return (
    <g className="mhs-face">
      {/* blush */}
      {blushLevel > 0 && (
        <g opacity={blushLevel === 1 ? 0.7 : 1}>
          <defs>
            <radialGradient id={`${uid}-blush`}>
              <stop offset={0} stopColor={cheek} stopOpacity={0.62} />
              <stop offset={1} stopColor={cheek} stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse cx={-31} cy={-34} rx={13} ry={9} fill={`url(#${uid}-blush)`} />
          <ellipse cx={31} cy={-34} rx={13} ry={9} fill={`url(#${uid}-blush)`} />
        </g>
      )}
      {a.freckles && (
        <g fill={shade(skin, -0.32)} opacity={0.75}>
          {[
            [-34, -40],
            [-28, -36],
            [-36, -33],
            [-25, -41],
            [34, -40],
            [28, -36],
            [36, -33],
            [25, -41],
            [-4, -43],
            [4, -43],
          ].map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={1.3} />
          ))}
        </g>
      )}
      {a.beautyMark !== 'none' && (
        <circle
          cx={a.beautyMark === 'cheek' ? 30 : a.beautyMark === 'chin' ? -10 : 30}
          cy={a.beautyMark === 'cheek' ? -27 : a.beautyMark === 'chin' ? -19 : -42}
          r={1.7}
          fill={shade(skin, -0.55)}
        />
      )}
      <FaceArt id={a.faceArt} skin={skin} />
      {/* eyes (blink lids are animated by CSS) */}
      <g className="mhs-eyes">{eyes}</g>
      {expression !== 'laugh' && expression !== 'sleepy' && expression !== 'love' && expression !== 'sing' && a.eyes !== 'happy' && (
        <g className="mhs-lids" fill={skin} opacity={0}>
          <ellipse cx={-EX} cy={EY} rx={13.5} ry={14.5} />
          <ellipse cx={EX} cy={EY} rx={13.5} ry={14.5} />
          <path d={`M ${-EX - 9},${EY + 2} Q ${-EX},${EY + 7} ${-EX + 9},${EY + 2}`} stroke="#3A2230" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <path d={`M ${EX - 9},${EY + 2} Q ${EX},${EY + 7} ${EX + 9},${EY + 2}`} stroke="#3A2230" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </g>
      )}
      {brow(a.brows, -EX, -1, browCol, raise)}
      {brow(a.brows, EX, 1, browCol, raise)}
      {/* nose */}
      {a.nose === 'button' && (
        <g>
          <ellipse cx={0} cy={-38.6} rx={4.2} ry={2.8} fill={mix(shade(skin, -0.2), '#e0604a', 0.18)} />
          <ellipse cx={-0.6} cy={-40.4} rx={2.3} ry={1.3} fill={shade(skin, 0.4)} opacity={0.75} />
        </g>
      )}
      {a.nose === 'dot' && <circle cx={0} cy={-40} r={1.8} fill={shade(skin, -0.35)} />}
      {a.nose === 'soft' && <path d="M -3,-38 Q 0,-35.5 3,-38" stroke={shade(skin, -0.35)} strokeWidth={2} fill="none" strokeLinecap="round" />}
      {/* mouth */}
      {m === 'o' ? (
        <ellipse cx={0} cy={-27} rx={5} ry={6} fill="#8E2F45" stroke="#8A2F42" strokeWidth={1.8} />
      ) : m === 'O' ? (
        <g>
          <ellipse cx={0} cy={-27} rx={6.5} ry={7.5} fill="#8E2F45" stroke="#8A2F42" strokeWidth={1.8} />
          <ellipse cx={0} cy={-23.5} rx={3.6} ry={2.4} fill="#FF8FA6" />
        </g>
      ) : m === 'wobble' ? (
        <path d="M -7,-29 Q -3.5,-26 0,-29 Q 3.5,-26 7,-29" stroke={luminance(skin) < 0.36 ? '#D77480' : '#8A2F42'} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      ) : (
        mouth(m, skin, uid)
      )}
    </g>
  );
}

function FaceArt({ id, skin }: { id: Appearance['faceArt']; skin: string }) {
  switch (id) {
    case 'heart':
      return <path d="M 33,-26 C 27,-30 28,-35 31,-34.5 C 32.2,-34.3 33,-33.3 33,-32.6 C 33,-33.3 33.8,-34.3 35,-34.5 C 38,-35 39,-30 33,-26 Z" fill="#FF5C93" />;
    case 'star':
      return <path d="M 33,-38 L 34.8,-33.6 L 39.4,-33.3 L 35.9,-30.4 L 37,-25.9 L 33,-28.4 L 29,-25.9 L 30.1,-30.4 L 26.6,-33.3 L 31.2,-33.6 Z" fill="#FFC93D" stroke="#E0A21A" strokeWidth={0.8} />;
    case 'rainbow':
      return (
        <g fill="none" strokeLinecap="round" strokeWidth={2}>
          {['#FF6B6B', '#FFB84D', '#FFE14D', '#6BD36B', '#5BA8FF'].map((c, i) => (
            <path key={c} d={`M ${24 + i * 1.6},-27 A ${10 - i * 1.6} ${10 - i * 1.6} 0 0 1 ${44 - i * 1.6},-27`} stroke={c} />
          ))}
        </g>
      );
    case 'glitter':
      return (
        <g fill="#fff" opacity={0.95}>
          {[
            [-38, -44, 1.6],
            [-33, -48, 1],
            [-42, -38, 1.1],
            [38, -44, 1.6],
            [33, -48, 1],
            [42, -38, 1.1],
          ].map(([x, y, r]) => (
            <path key={`${x}${y}`} d={`M ${x},${y - r * 2.4} L ${x + r * 0.6},${y - r * 0.6} L ${x + r * 2.4},${y} L ${x + r * 0.6},${y + r * 0.6} L ${x},${y + r * 2.4} L ${x - r * 0.6},${y + r * 0.6} L ${x - r * 2.4},${y} L ${x - r * 0.6},${y - r * 0.6} Z`} fill="#FFE9A8" />
          ))}
        </g>
      );
    case 'flower':
      return (
        <g transform="translate(-33,-30)">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx={0} cy={-3.6} rx={2.4} ry={3.4} fill="#FF8FC2" transform={`rotate(${r})`} />
          ))}
          <circle r={2} fill="#FFD54F" />
        </g>
      );
    case 'whiskers':
      return (
        <g stroke={shade(skin, -0.5)} strokeWidth={1.6} strokeLinecap="round">
          <path d="M -26,-36 L -42,-39 M -26,-32 L -42,-31 M 26,-36 L 42,-39 M 26,-32 L 42,-31" />
          <ellipse cx={0} cy={-41} rx={3.5} ry={2.6} fill="#FF8FA6" stroke="none" />
        </g>
      );
    default:
      return null;
  }
}

export const FACE_ART: { id: Appearance['faceArt']; name: string }[] = [
  { id: 'none', name: 'None' },
  { id: 'heart', name: 'Heart' },
  { id: 'star', name: 'Star' },
  { id: 'flower', name: 'Flower' },
  { id: 'rainbow', name: 'Rainbow' },
  { id: 'glitter', name: 'Glitter' },
  { id: 'whiskers', name: 'Kitty' },
];

/** Ears, in head space. */
export function Ears({ skin }: { skin: string }) {
  const o = skinInk(skin);
  return (
    <g>
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 49} cy={-52} rx={8} ry={10.5} fill={skin} stroke={o} strokeWidth={1.8} />
          <path d={`M ${s * 50},-58 Q ${s * 54},-52 ${s * 50},-46`} stroke={shade(skin, -0.2)} strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}
