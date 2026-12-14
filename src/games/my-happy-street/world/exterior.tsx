import { memo, type ReactNode } from 'react';
import { ink, mix, shade } from '../character/color';
import type { Exterior } from '../state/types';
import { Landmark } from './landmarks';

/**
 * House exteriors. Drawn with the origin at the bottom-centre of the house front (ground).
 * A plot is 600 wide: the house sits in the middle, garden decorations either side,
 * the fence along the front edge (y ≈ 34) and the mailbox by the path.
 */

export type Season = 'summer' | 'autumn' | 'winter' | 'night';

export interface Option {
  id: string;
  name: string;
}

export const WALL_COLORS = ['#FFB8D6', '#C9B6FF', '#9FD8FF', '#FFE08A', '#A8E6B8', '#FFC29E', '#FFFFFF', '#F4E1C6', '#FF8FA3', '#8FD3D0', '#E8D5FF', '#D9E7A8', '#B8C4E8', '#F6C7A0'];
export const ROOF_COLORS = ['#E5576F', '#7C5CFF', '#3F7FD8', '#F2A33A', '#4FA66A', '#8B5A3C', '#5A4E78', '#FF7FB0', '#2BB7B0', '#C04A3A', '#FFD54F', '#9CA3B8'];
export const TRIM_COLORS = ['#FFFFFF', '#FF7FB0', '#7C5CFF', '#3F7FD8', '#E5484D', '#FFD54F', '#58B86A', '#8B5A3C', '#33427A', '#FFA94D'];

interface StyleDef extends Option {
  W: number;
  H: number;
  roofH: number;
  roof: 'gable' | 'flat' | 'hip' | 'steep' | 'gambrel' | 'round' | 'castle' | 'landmark';
  windows: [number, number][];
  chimney?: number;
  /** window size (1 = full) */
  ws?: number;
  /** name plate height above the ground (default: just under the roof) */
  plate?: number;
}

export const HOUSE_STYLES: StyleDef[] = [
  { id: 'cottage', name: 'Cottage', W: 300, H: 190, roofH: 120, roof: 'gable', windows: [[-92, -110], [92, -110]], chimney: 70 },
  { id: 'townhouse', name: 'Town House', W: 260, H: 300, roofH: 40, roof: 'flat', windows: [[-88, -112], [88, -112], [-88, -214], [88, -214], [0, -214]], ws: 0.74, plate: -320 },
  { id: 'bungalow', name: 'Bungalow', W: 350, H: 170, roofH: 90, roof: 'hip', windows: [[-112, -95], [112, -95]], chimney: -100 },
  { id: 'tower', name: 'Tall House', W: 240, H: 280, roofH: 160, roof: 'steep', windows: [[-80, -112], [80, -112], [0, -206]], ws: 0.82 },
  { id: 'barn', name: 'Farm House', W: 310, H: 200, roofH: 120, roof: 'gambrel', windows: [[-96, -110], [96, -110], [0, -250]] },
  { id: 'mushroom', name: 'Mushroom House', W: 270, H: 180, roofH: 140, roof: 'round', windows: [[-80, -100], [80, -100]] },
  { id: 'castle', name: 'Little Castle', W: 290, H: 230, roofH: 30, roof: 'castle', windows: [[-92, -112], [92, -112], [0, -172]], ws: 0.78 },
  { id: 'cupcake', name: 'Cupcake Cottage', W: 300, H: 170, roofH: 240, roof: 'landmark', windows: [[-80, -88], [80, -88]], ws: 0.78, plate: -196 },
  { id: 'treehouse', name: 'Treehouse', W: 260, H: 320, roofH: 110, roof: 'landmark', windows: [[50, -256]], ws: 0.76, plate: -172 },
  { id: 'rocket', name: 'Rocket House', W: 280, H: 290, roofH: 110, roof: 'landmark', windows: [[0, -188]], ws: 0.88, plate: -256 },
];

export const DOORS: Option[] = [
  { id: 'arch', name: 'Arched' },
  { id: 'panel', name: 'Classic' },
  { id: 'round', name: 'Round' },
  { id: 'glass', name: 'Glass' },
  { id: 'heart', name: 'Heart' },
  { id: 'double', name: 'Double' },
];
export const WINDOWS: Option[] = [
  { id: 'four', name: 'Four pane' },
  { id: 'round', name: 'Round' },
  { id: 'arch', name: 'Arched' },
  { id: 'shutters', name: 'Shutters' },
  { id: 'flowerbox', name: 'Flower box' },
  { id: 'heart', name: 'Heart' },
];
export const FENCES: Option[] = [
  { id: 'picket', name: 'Picket' },
  { id: 'rail', name: 'Rail' },
  { id: 'hedge', name: 'Hedge' },
  { id: 'scallop', name: 'Wavy' },
  { id: 'none', name: 'None' },
];
export const FLOWERS: Option[] = [
  { id: 'tulips', name: 'Tulips' },
  { id: 'daisies', name: 'Daisies' },
  { id: 'roses', name: 'Roses' },
  { id: 'sunflowers', name: 'Sunflowers' },
  { id: 'lavender', name: 'Lavender' },
  { id: 'none', name: 'None' },
];
export const DECOS: Option[] = [
  { id: 'gnome', name: 'Gnome' },
  { id: 'birdbath', name: 'Bird Bath' },
  { id: 'bench', name: 'Bench' },
  { id: 'lamp', name: 'Lamp Post' },
  { id: 'bunny', name: 'Bunny Statue' },
  { id: 'mushrooms', name: 'Mushrooms' },
  { id: 'pond', name: 'Duck Pond' },
  { id: 'well', name: 'Wishing Well' },
  { id: 'playhouse', name: 'Playhouse' },
  { id: 'none', name: 'None' },
];
export const MAILBOXES: Option[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'heart', name: 'Heart' },
  { id: 'birdhouse', name: 'Birdhouse' },
  { id: 'cat', name: 'Kitty' },
  { id: 'none', name: 'None' },
];
export const TREES: Option[] = [
  { id: 'round', name: 'Leafy Tree' },
  { id: 'apple', name: 'Apple Tree' },
  { id: 'blossom', name: 'Blossom Tree' },
  { id: 'pine', name: 'Pine Tree' },
  { id: 'palm', name: 'Palm Tree' },
  { id: 'none', name: 'None' },
];

export function styleDef(id: string): StyleDef {
  return HOUSE_STYLES.find((s) => s.id === id) ?? HOUSE_STYLES[0];
}

const o = (c: string, w = 3) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

// ---- Roofs -------------------------------------------------------------------------------

/** Light from the top left, soft shade to the right: the same overlay on every surface. */
export const Lit = ({ d, op = 1 }: { d: string; op?: number }) => <path d={d} fill="url(#mhs-lit)" opacity={op} />;

/** Roof outline per style, shared by the fill and its shading. */
function roofPath(s: StyleDef): string | null {
  const hw = s.W / 2;
  const { H, roofH } = s;
  if (s.roof === 'gable') return `M ${-hw - 26},${-H + 4} L 0,${-H - roofH} L ${hw + 26},${-H + 4} Z`;
  if (s.roof === 'steep') return `M ${-hw - 22},${-H + 4} L 0,${-H - roofH} L ${hw + 22},${-H + 4} Z`;
  if (s.roof === 'hip') return `M ${-hw - 30},${-H + 4} L ${-hw + 60},${-H - roofH} L ${hw - 60},${-H - roofH} L ${hw + 30},${-H + 4} Z`;
  if (s.roof === 'gambrel') return `M ${-hw - 24},${-H + 4} L ${-hw + 10},${-H - roofH * 0.6} L ${-hw * 0.4},${-H - roofH} L ${hw * 0.4},${-H - roofH} L ${hw - 10},${-H - roofH * 0.6} L ${hw + 24},${-H + 4} Z`;
  if (s.roof === 'round') return `M ${-hw - 40},${-H + 10} C ${-hw - 50},${-H - roofH * 1.2} ${hw + 50},${-H - roofH * 1.2} ${hw + 40},${-H + 10} Q 0,${-H + 30} ${-hw - 40},${-H + 10} Z`;
  return null;
}

/** Rows of rounded shingles, with a few lighter ones, clipped to the roof. */
function Shingles({ s, c }: { s: StyleDef; c: string }) {
  const d = roofPath(s);
  if (!d || s.roof === 'round') return null;
  const id = `shg-${s.id}`;
  const rows: ReactNode[] = [];
  const hw = s.W / 2 + 34;
  let r = 0;
  for (let y = -s.H - s.roofH + 16; y < -s.H + 6; y += 19, r++) {
    let line = '';
    for (let x = -hw - (r % 2 ? 14 : 0); x < hw; x += 28) {
      line += `M ${x},${y - 12} L ${x},${y - 5} Q ${x},${y + 5} ${x + 14},${y + 5} Q ${x + 28},${y + 5} ${x + 28},${y - 5} L ${x + 28},${y - 12} `;
      const k = Math.abs(Math.round(x * 7 + r * 31)) % 9;
      if (k < 2) rows.push(<path key={`t${r}${x}`} d={`M ${x},${y - 14} L ${x},${y - 5} Q ${x},${y + 5} ${x + 14},${y + 5} Q ${x + 28},${y + 5} ${x + 28},${y - 5} L ${x + 28},${y - 14} Z`} fill={shade(c, k ? 0.12 : -0.08)} />);
    }
    rows.push(<path key={`l${r}`} d={line} stroke={shade(c, -0.2)} strokeWidth={2} fill="none" />);
  }
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={d} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>{rows}</g>
    </g>
  );
}

function Roof({ s, c, wall }: { s: StyleDef; c: string; wall: string }) {
  const { W, H, roofH } = s;
  const hw = W / 2;
  const face = roofPath(s);
  const shaded = face && (
    <>
      <Shingles s={s} c={c} />
      <Lit d={face} />
    </>
  );
  switch (s.roof) {
    case 'gable':
      return (
        <g>
          <path d={`M ${-hw - 26},${-H + 4} L 0,${-H - roofH} L ${hw + 26},${-H + 4} Z`} fill={c} {...o(c)} />
          {shaded}
          <path d={`M ${-hw - 30},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 30},${-H + 6}`} stroke={ink(c)} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M ${-hw - 30},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 30},${-H + 6}`} stroke="#FFFDFA" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={0} cy={-H - roofH * 0.45} r={18} fill="#FFF6D8" {...o('#FFF6D8', 3)} />
          <path d={`M -18,${-H - roofH * 0.45} L 18,${-H - roofH * 0.45} M 0,${-H - roofH * 0.45 - 18} L 0,${-H - roofH * 0.45 + 18}`} stroke={ink('#FFF6D8')} strokeWidth={3} />
        </g>
      );
    case 'steep':
      return (
        <g>
          <path d={`M ${-hw - 22},${-H + 4} L 0,${-H - roofH} L ${hw + 22},${-H + 4} Z`} fill={c} {...o(c)} />
          {shaded}
          <path d={`M ${-hw - 26},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 26},${-H + 6}`} stroke={ink(c)} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M ${-hw - 26},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 26},${-H + 6}`} stroke="#FFFDFA" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M 0,${-H - roofH - 4} L 0,${-H - roofH - 34}`} stroke="#8B5A3C" strokeWidth={4} />
          <path d={`M 0,${-H - roofH - 34} L 22,${-H - roofH - 27} L 0,${-H - roofH - 20} Z`} fill="#FF7FB0" stroke="#C2306A" strokeWidth={2} />
        </g>
      );
    case 'hip':
      return (
        <g>
          <path d={`M ${-hw - 30},${-H + 4} L ${-hw + 60},${-H - roofH} L ${hw - 60},${-H - roofH} L ${hw + 30},${-H + 4} Z`} fill={c} {...o(c)} />
          {shaded}
          <path d={`M ${-hw - 34},${-H + 6} L ${hw + 34},${-H + 6}`} stroke={ink(c)} strokeWidth={13} strokeLinecap="round" />
          <path d={`M ${-hw - 34},${-H + 6} L ${hw + 34},${-H + 6}`} stroke="#FFFDFA" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    case 'flat':
      return (
        <g>
          <rect x={-hw - 14} y={-H - roofH} width={W + 28} height={roofH} rx={8} fill={c} {...o(c)} />
          <path d={`M ${-hw - 14},${-H - roofH + 14} L ${hw + 14},${-H - roofH + 14}`} stroke={shade(c, 0.25)} strokeWidth={4} />
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={-hw + 4 + (i * (W - 8)) / 8} cy={-H - 6} r={5} fill={shade(c, -0.1)} />
          ))}
        </g>
      );
    case 'gambrel':
      return (
        <g>
          <path d={`M ${-hw - 24},${-H + 4} L ${-hw + 10},${-H - roofH * 0.6} L ${-hw * 0.4},${-H - roofH} L ${hw * 0.4},${-H - roofH} L ${hw - 10},${-H - roofH * 0.6} L ${hw + 24},${-H + 4} Z`} fill={c} {...o(c)} />
          {shaded}
          <path d={`M ${-hw - 28},${-H + 6} L ${hw + 28},${-H + 6}`} stroke={ink(c)} strokeWidth={13} strokeLinecap="round" />
          <path d={`M ${-hw - 28},${-H + 6} L ${hw + 28},${-H + 6}`} stroke="#FFFDFA" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    case 'round':
      return (
        <g>
          <path d={`M ${-hw - 40},${-H + 10} C ${-hw - 50},${-H - roofH * 1.2} ${hw + 50},${-H - roofH * 1.2} ${hw + 40},${-H + 10} Q 0,${-H + 30} ${-hw - 40},${-H + 10} Z`} fill={c} {...o(c)} />
          <defs>
            <clipPath id="mhs-mush">
              <path d={face!} />
            </clipPath>
          </defs>
          <g clipPath="url(#mhs-mush)" fill="#FFF8F0" stroke={shade(c, -0.18)} strokeWidth={2.5}>
            {[
              [-104, -H - 50, 25, 21],
              [-34, -H - 106, 27, 19],
              [84, -H - 74, 25, 21],
              [28, -H - 38, 17, 14],
              [-58, -H - 8, 14, 11],
              [154, -H - 16, 18, 20],
              [-164, -H - 2, 13, 16],
              [48, -H - 128, 16, 8],
              [98, -H + 2, 12, 9],
            ].map(([x, y, rx, ry]) => (
              <ellipse key={`${x}`} cx={x} cy={y} rx={rx} ry={ry} />
            ))}
          </g>
          <Lit d={face!} />
          <path d={`M ${-hw - 22},${-H - 30} C ${-hw - 6},${-H - 88} ${-hw + 50},${-H - 116} ${-hw + 92},${-H - 122}`} stroke="#fff" strokeWidth={7} opacity={0.3} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'castle': {
      const merlons = [];
      for (let x = -hw; x < hw - 10; x += 40) merlons.push(<rect key={x} x={x} y={-H - 28} width={24} height={30} fill={mix(c, '#FFFFFF', 0)} {...o(c, 2.5)} />);
      return (
        <g>
          {merlons}
          {[-1, 1].map((sd) => (
            <g key={sd} transform={`translate(${sd * (hw + 8)} 0)`}>
              <rect x={-30} y={-H - 70} width={60} height={H + 70} rx={6} fill={wall} {...o(wall, 3)} />
              <rect x={-30} y={-H - 70} width={60} height={H + 70} rx={6} fill="url(#mhs-lit)" />
              <path d={`M -30,${-18} L 30,${-18}`} stroke={shade(wall, -0.16)} strokeWidth={3} />
              <path d={`M -38,${-H - 66} L 0,${-H - 150} L 38,${-H - 66} Z`} fill={c} {...o(c)} />
              <Lit d={`M -38,${-H - 66} L 0,${-H - 150} L 38,${-H - 66} Z`} />
              <path d={`M -28,${-H - 82} Q 0,${-H - 74} 28,${-H - 82} M -18,${-H - 104} Q 0,${-H - 97} 18,${-H - 104}`} stroke={shade(c, -0.2)} strokeWidth={2} fill="none" />
              <path d={`M 0,${-H - 150} L 0,${-H - 178}`} stroke="#8B5A3C" strokeWidth={3} />
              <path d={`M 0,${-H - 178} L 20,${-H - 171} L 0,${-H - 164} Z`} fill="#FFD54F" stroke="#C99A1A" strokeWidth={2} />
              <rect x={-10} y={-H - 40} width={20} height={30} rx={10} fill="#5A4E78" {...o('#5A4E78', 2)} />
            </g>
          ))}
        </g>
      );
    }
  }
}

// ---- Doors & windows ----------------------------------------------------------------------------

export function Door({ kind, c, open }: { kind: string; c: string; open: boolean }) {
  const frame = '#FFFFFF';
  const w = kind === 'double' ? 92 : 66;
  const h = 116;
  const shape =
    kind === 'arch' || kind === 'heart'
      ? `M ${-w / 2},0 L ${-w / 2},${-h + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${w / 2},${-h + w / 2} L ${w / 2},0 Z`
      : kind === 'round'
        ? `M ${-w / 2},0 L ${-w / 2},${-h + 30} Q ${-w / 2},${-h} 0,${-h} Q ${w / 2},${-h} ${w / 2},${-h + 30} L ${w / 2},0 Z`
        : `M ${-w / 2},0 L ${-w / 2},${-h} L ${w / 2},${-h} L ${w / 2},0 Z`;
  return (
    <g className="mhs-door">
      <path d={shape} transform="scale(1.14 1.06)" fill={frame} {...o('#D8D0EA', 3)} />
      <path d={shape} fill="#5A3D6E" />
      <g className={open ? 'mhs-door-leaf mhs-door-open' : 'mhs-door-leaf'}>
        <path d={shape} fill={c} {...o(c)} />
        <path d={shape} fill="url(#mhs-lit)" opacity={0.8} />
        {(kind === 'arch' || kind === 'heart' || kind === 'round') && <path d={`M ${-w / 6},-52 L ${-w / 6},-4 M ${w / 6},-52 L ${w / 6},-4`} stroke={shade(c, -0.18)} strokeWidth={2.4} strokeLinecap="round" />}
        {kind === 'panel' && (
          <g fill="none" stroke={shade(c, -0.2)} strokeWidth={3}>
            <rect x={-22} y={-102} width={44} height={36} rx={4} />
            <rect x={-22} y={-56} width={44} height={44} rx={4} />
          </g>
        )}
        {kind === 'glass' && <rect x={-20} y={-100} width={40} height={60} rx={8} fill="#BFE6FF" {...o('#BFE6FF', 2)} />}
        {kind === 'arch' && <path d={`M -18,-70 L -18,-86 A 18 18 0 0 1 18,-86 L 18,-70 Z`} fill="#BFE6FF" {...o('#BFE6FF', 2)} />}
        {kind === 'round' && <circle cx={0} cy={-80} r={14} fill="#BFE6FF" {...o('#BFE6FF', 2)} />}
        {kind === 'heart' && <path d="M 0,-62 C -22,-76 -18,-98 -6,-96 C -2,-95 0,-91 0,-88 C 0,-91 2,-95 6,-96 C 18,-98 22,-76 0,-62 Z" fill="#FFB8D6" {...o('#FFB8D6', 2)} />}
        {kind === 'double' && (
          <g>
            <path d="M 0,0 L 0,-116" stroke={shade(c, -0.3)} strokeWidth={3} />
            <rect x={-38} y={-100} width={30} height={46} rx={4} fill="#BFE6FF" {...o('#BFE6FF', 2)} />
            <rect x={8} y={-100} width={30} height={46} rx={4} fill="#BFE6FF" {...o('#BFE6FF', 2)} />
          </g>
        )}
        <circle cx={kind === 'double' ? -8 : 22} cy={-54} r={5} fill="#F2C14E" {...o('#F2C14E', 2)} />
      </g>
      <rect x={-w / 2 - 14} y={-4} width={w + 28} height={11} rx={4} fill="#E2DACF" {...o('#D8CFC4', 2.5)} />
      <rect x={-w / 2 - 12} y={-2.6} width={w + 24} height={3.6} rx={2} fill="#fff" opacity={0.6} />
    </g>
  );
}

export function Window({ kind, x, y, trim, face, curtain = '#FFFFFF', scale = 1 }: { kind: string; x: number; y: number; trim: string; face?: ReactNode; curtain?: string; scale?: number }) {
  const glass = '#CDEBFF';
  const r = 34;
  const clipId = `win${Math.round(x)}${Math.round(y)}${kind}`;
  let shape: string;
  switch (kind) {
    case 'round':
      shape = `M ${-r},0 A ${r} ${r} 0 1 1 ${r},0 A ${r} ${r} 0 1 1 ${-r},0 Z`;
      break;
    case 'arch':
      shape = `M ${-r},${r} L ${-r},0 A ${r} ${r} 0 0 1 ${r},0 L ${r},${r} Z`;
      break;
    case 'heart':
      shape = 'M 0,34 C -48,6 -40,-36 -14,-34 C -6,-33 0,-26 0,-18 C 0,-26 6,-33 14,-34 C 40,-36 48,6 0,34 Z';
      break;
    default:
      shape = `M ${-r},${-r} L ${r},${-r} L ${r},${r} L ${-r},${r} Z`;
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {kind === 'shutters' && (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              <rect x={s === -1 ? -r - 26 : r + 2} y={-r} width={24} height={r * 2} rx={3} fill={trim} {...o(trim, 2.5)} />
              {[-20, -8, 4, 16].map((yy) => (
                <path key={yy} d={`M ${s === -1 ? -r - 22 : r + 6},${yy} l 16,0`} stroke={shade(trim, -0.2)} strokeWidth={2} />
              ))}
            </g>
          ))}
        </g>
      )}
      <path d={shape} transform="translate(3 5) scale(1.2)" fill="#3a1f5c" opacity={0.14} />
      <path d={shape} transform="scale(1.18)" fill={trim === '#FFFFFF' ? '#FFFFFF' : trim} {...o(trim, 3)} />
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={glass} />
      <g clipPath={`url(#${clipId})`}>
        <path d={shape} fill="url(#mhs-glass)" />
        {face}
        {/* curtains tied to each side */}
        {[-1, 1].map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d={`M ${r + 4},${-r - 4} L 2,${-r - 4} C 6,-14 16,-2 ${r - 7},5 C ${r - 12},14 ${r - 10},26 ${r - 12},${r + 4} L ${r + 4},${r + 4} Z`} fill={curtain} stroke={shade(curtain, -0.22)} strokeWidth={1.6} />
            <path d={`M 14,${-r} C 18,-14 22,-6 ${r - 4},2 M ${r - 4},10 L ${r - 5},${r}`} stroke={shade(curtain, -0.16)} strokeWidth={1.6} fill="none" />
          </g>
        ))}
        <path d={`M ${-r},2 L -2,${-r} L 10,${-r} L ${-r},14 Z`} fill="#FFFFFF" opacity={0.28} />
        <path d={shape} fill="none" stroke="#3a1f5c" strokeWidth={5} opacity={0.14} />
      </g>
      {kind !== 'heart' && kind !== 'round' && <path d={`M 0,${-r} L 0,${r} M ${-r},0 L ${r},0`} stroke={trim === '#FFFFFF' ? '#FFFFFF' : trim} strokeWidth={5} />}
      {kind === 'round' && <path d={`M 0,${-r} L 0,${r} M ${-r},0 L ${r},0`} stroke={trim === '#FFFFFF' ? '#FFFFFF' : trim} strokeWidth={4} />}
      {kind !== 'flowerbox' && kind !== 'heart' && kind !== 'round' && <rect x={-r - 11} y={r + 5} width={r * 2 + 22} height={8} rx={3} fill="#FFFFFF" {...o('#E8E0F4', 2.5)} />}
      {kind === 'flowerbox' && (
        <g>
          <rect x={-r - 8} y={r + 4} width={r * 2 + 16} height={16} rx={4} fill="#B97A4E" {...o('#B97A4E', 2.5)} />
          {[-34, -24, -12, 0, 12, 24, 34].map((lx, i) => (
            <ellipse key={`l${lx}`} cx={lx} cy={r + 5 + (i % 2) * 3} rx={9} ry={6} fill={i % 2 ? '#4FA66A' : '#6CC77A'} />
          ))}
          {[-28, -14, 0, 14, 28].map((fx, i) => (
            <g key={fx} transform={`translate(${fx} ${r + (i % 2 ? 2 : -3)})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx={0} cy={-4} rx={3.6} ry={5} fill={['#FF7FB0', '#FFD54F', '#B99BFF', '#FF8A73', '#8CCBFF'][i]} transform={`rotate(${a})`} />
              ))}
              <circle r={2.6} fill="#FFF3B0" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

// ---- Garden -----------------------------------------------------------------------------------

/** Leafy crown: overlapping blobs with one clean outline, shaded below and lit from the top left. */
export function Crown({ c, children }: { c: string; children?: ReactNode }) {
  const B: [number, number, number][] = [
    [-60, -158, 42],
    [-44, -202, 42],
    [0, -232, 50],
    [46, -204, 43],
    [62, -160, 42],
    [24, -134, 40],
    [-24, -132, 40],
    [0, -180, 60],
  ];
  const tuft = (x: number, y: number, r: number, k: number) => (
    <path key={`${x}${y}`} d={`M ${x - r},${y} q ${r * 0.12},${-r * 0.75} ${r * 0.7},${-r * 0.55} q ${r * 0.55},${-r * 0.5} ${r * 0.85},${r * 0.12} q ${r * 0.5},${r * 0.05} ${r * 0.45},${r * 0.45}`} stroke={shade(c, k)} strokeWidth={3} fill="none" strokeLinecap="round" />
  );
  return (
    <g>
      {B.map(([x, y, r]) => (
        <circle key={`o${x}${y}`} cx={x} cy={y} r={r} fill={c} stroke={ink(c)} strokeWidth={6} />
      ))}
      {B.map(([x, y, r]) => (
        <circle key={`b${x}${y}`} cx={x} cy={y} r={r} fill={shade(c, -0.13)} />
      ))}
      {B.map(([x, y, r]) => (
        <circle key={`m${x}${y}`} cx={x - 5} cy={y - 9} r={r - 8} fill={c} />
      ))}
      {[
        [-52, -214, 24],
        [-8, -250, 28],
        [34, -222, 20],
        [-68, -170, 18],
      ].map(([x, y, r]) => (
        <circle key={`h${x}`} cx={x} cy={y} r={r} fill={shade(c, 0.2)} />
      ))}
      {tuft(-34, -178, 18, -0.2)}
      {tuft(30, -184, 18, -0.2)}
      {tuft(0, -146, 17, -0.22)}
      {tuft(62, -150, 14, -0.22)}
      {tuft(-62, -142, 14, -0.22)}
      {tuft(4, -220, 17, -0.14)}
      {children}
    </g>
  );
}

export const Trunk = ({ h }: { h: number }) => (
  <g>
    <path d={`M -22,2 Q -12,-8 -11,-30 L -9,${-h} L 10,${-h} L 12,-30 Q 13,-8 24,2 Q 10,-3 2,3 Q -8,-3 -22,2 Z`} fill="#A87450" {...o('#9C6B45', 3)} />
    <path d={`M 3,-6 L 5,${-h} L 10,${-h} L 12,-30 Q 13,-12 18,-2 Q 8,-4 3,-6 Z`} fill="#3a1f5c" opacity={0.16} />
    <path d="M -5,-22 Q -3,-34 -5,-46 M 3,-40 Q 5,-52 3,-64" stroke="#7E5336" strokeWidth={2.4} fill="none" strokeLinecap="round" />
  </g>
);

/** A little grass where things meet the lawn, so nothing looks pasted on. */
export const Tufts = ({ x = 0, w = 30 }: { x?: number; w?: number }) => (
  <g stroke="#5FB35A" strokeWidth={3} fill="none" strokeLinecap="round">
    {[-1, -0.55, 0.5, 1].map((k) => (
      <path key={k} d={`M ${x + k * w - 4},3 q 0,-8 -3,-11 M ${x + k * w},3 q 0,-10 1,-14 M ${x + k * w + 4},3 q 1,-7 5,-10`} />
    ))}
  </g>
);

export const Tree = memo(function Tree({ kind, x, sway = true, season = 'summer' }: { kind: string; x: number; sway?: boolean; season?: Season }) {
  if (kind === 'none') return null;
  const snow = season === 'winter';
  let art: ReactNode;
  if (kind === 'pine') {
    const c = '#3E9B5E';
    art = (
      <g>
        <Trunk h={60} />
        {[0, 1, 2].map((i) => {
          const w = 82 - i * 17;
          const y = -46 - i * 62;
          const top = y - 104;
          const d = `M 0,${top} C ${w * 0.3},${top + 40} ${w * 0.7},${y - 24} ${w},${y - 4} Q ${w * 0.86},${y + 9} ${w * 0.62},${y - 2} Q ${w * 0.45},${y + 13} ${w * 0.22},${y + 1} Q 0,${y + 15} ${-w * 0.22},${y + 1} Q ${-w * 0.45},${y + 13} ${-w * 0.62},${y - 2} Q ${-w * 0.86},${y + 9} ${-w},${y - 4} C ${-w * 0.7},${y - 24} ${-w * 0.3},${top + 40} 0,${top} Z`;
          const f = shade(c, i * 0.09);
          return (
            <g key={i}>
              <path d={d} fill={f} {...o(c)} />
              <path d={`M 0,${top + 4} C ${w * 0.3},${top + 40} ${w * 0.7},${y - 24} ${w - 2},${y - 4} Q ${w * 0.86},${y + 8} ${w * 0.62},${y - 3} Q ${w * 0.45},${y + 11} ${w * 0.26},${y} C ${w * 0.3},${y - 40} ${w * 0.1},${top + 40} 0,${top + 4} Z`} fill="#1f4a5c" opacity={0.17} />
              <path d={`M ${-w * 0.2},${y - 52} Q ${-w * 0.36},${y - 34} ${-w * 0.56},${y - 22}`} stroke={shade(f, 0.3)} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} />
              {snow && <path d={`M 0,${top - 3} C ${w * 0.22},${top + 30} ${w * 0.4},${y - 44} ${w * 0.5},${y - 34} Q ${w * 0.3},${y - 46} ${w * 0.16},${y - 34} Q 0,${y - 48} ${-w * 0.16},${y - 34} Q ${-w * 0.3},${y - 46} ${-w * 0.5},${y - 34} C ${-w * 0.4},${y - 44} ${-w * 0.22},${top + 30} 0,${top - 3} Z`} fill="#FFFFFF" stroke="#C9DDF2" strokeWidth={2} />}
            </g>
          );
        })}
      </g>
    );
  } else if (kind === 'palm') {
    const c = '#4FB86A';
    const frond = (a: number, k: number) => (
      <g key={a} transform={`translate(13 -222) rotate(${a}) scale(${k})`}>
        <path d="M 0,0 C 26,-34 78,-36 116,6 L 102,2 L 98,14 L 86,2 L 78,14 L 66,0 L 56,12 L 46,0 L 34,10 L 26,2 Z" fill={c} {...o(c, 2.5)} />
        <path d="M 4,-4 C 34,-24 74,-22 106,2" stroke={shade(c, 0.35)} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      </g>
    );
    art = (
      <g>
        <path d="M -14,2 C -4,-80 10,-160 4,-222 L 22,-222 C 28,-160 14,-80 14,2 Z" fill="#C79A64" {...o('#B98A55', 3)} />
        <path d="M -10,-26 Q 2,-18 14,-28 M -6,-62 Q 4,-54 17,-64 M -1,-98 Q 8,-90 20,-100 M 3,-134 Q 12,-126 23,-136 M 5,-170 Q 13,-162 24,-172" stroke="#8F6739" strokeWidth={2.6} fill="none" />
        {frond(-150, 0.92)}
        {frond(-30, 0.92)}
        {frond(-108, 0.8)}
        {frond(-70, 0.8)}
        {frond(160, 0.95)}
        {frond(18, 0.95)}
        {[[4, -210], [22, -208], [13, -200]].map(([cx, cy]) => (
          <g key={cx}>
            <circle cx={cx} cy={cy} r={9.5} fill="#8B5A3C" {...o('#8B5A3C', 2.4)} />
            <circle cx={cx - 3} cy={cy - 3} r={2.4} fill="#fff" opacity={0.4} />
          </g>
        ))}
      </g>
    );
  } else {
    const c = kind === 'blossom' ? (season === 'autumn' ? '#E4693F' : snow ? '#E9C6DA' : '#FFB0D0') : season === 'autumn' ? (kind === 'apple' ? '#E9803F' : '#F0A73C') : snow ? '#7FBF9A' : '#62C06D';
    art = (
      <g>
        <Trunk h={150} />
        <path d="M 4,-84 Q 22,-96 30,-118" stroke={ink('#9C6B45')} strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d="M 4,-84 Q 22,-96 30,-118" stroke="#A87450" strokeWidth={5} fill="none" strokeLinecap="round" />
        <Crown c={c}>
          {kind === 'apple' && !snow &&
            [[-62, -168], [38, -196], [8, -140], [-18, -214], [70, -158], [-34, -132]].map(([ax, ay]) => (
              <g key={`${ax}${ay}`} transform={`translate(${ax} ${ay})`}>
                <path d="M 0,-7 Q 1,-13 4,-15" stroke="#6B4630" strokeWidth={2.2} fill="none" strokeLinecap="round" />
                <path d="M 2,-11 q 8,-6 11,-1 q -5,5 -11,1 Z" fill="#8FE07E" stroke="#3B7F48" strokeWidth={1.2} />
                <path d="M 0,-7 C 4,-12 12,-9 11,0 C 10,8 4,11 0,9 C -4,11 -10,8 -11,0 C -12,-9 -4,-12 0,-7 Z" fill="#EC4A52" {...o('#E5484D', 2)} />
                <ellipse cx={-5} cy={-3} rx={2} ry={3.4} fill="#fff" opacity={0.65} transform="rotate(20 -5 -3)" />
              </g>
            ))}
          {kind === 'blossom' && !snow && season !== 'autumn' &&
            [[-62, -172, 1], [42, -204, 1.1], [8, -152, 1], [-18, -236, 1.15], [66, -156, 0.9], [-38, -134, 0.9], [26, -250, 0.8], [-42, -206, 0.8], [30, -122, 0.85]].map(([ax, ay, k]) => (
              <g key={`${ax}${ay}`} transform={`translate(${ax} ${ay}) scale(${k})`}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cx={0} cy={-5.4} rx={4} ry={5.4} fill="#FFF7FB" stroke="#E98BB4" strokeWidth={1} transform={`rotate(${r})`} />
                ))}
                <circle r={2.8} fill="#FFC93D" />
              </g>
            ))}
          {snow && <path d="M -92,-196 C -86,-236 -50,-246 -44,-250 C -34,-288 34,-288 44,-254 C 74,-254 96,-228 96,-194 Q 78,-210 64,-196 Q 46,-214 28,-200 Q 8,-222 -12,-202 Q -32,-216 -50,-198 Q -72,-212 -92,-196 Z" fill="#FFFFFF" stroke="#C9DDF2" strokeWidth={2.5} />}
        </Crown>
      </g>
    );
  }
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx={6} cy={4} rx={58} ry={9} fill="#2b5a2e" opacity={0.18} />
      <g className={sway ? 'mhs-sway' : undefined}>{art}</g>
      {!snow && <Tufts w={26} />}
    </g>
  );
});

function FlowerBed({ kind, W }: { kind: string; W: number }) {
  if (kind === 'none') return null;
  const out: ReactNode[] = [];
  const n = Math.floor(W / 30);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + 15 + i * 30;
    if (Math.abs(x) < 50) continue;
    const colors = ['#FF7FB0', '#FFD54F', '#B99BFF', '#FF8A73', '#8CCBFF'];
    const c = kind === 'roses' ? '#E5484D' : kind === 'sunflowers' ? '#FFC93D' : kind === 'lavender' ? '#9C7CE0' : colors[i % colors.length];
    const h = kind === 'sunflowers' ? 60 : 30 + (i % 3) * 6;
    let head: ReactNode;
    if (kind === 'tulips') head = <path d="M -7,-4 L -7,6 Q 0,12 7,6 L 7,-4 L 3,0 L 0,-6 L -3,0 Z" fill={c} {...o(c, 1.6)} />;
    else if (kind === 'lavender') head = <g>{[0, 1, 2, 3].map((k) => <ellipse key={k} cx={0} cy={-k * 6} rx={3.6} ry={4} fill={c} />)}</g>;
    else if (kind === 'roses')
      head = (
        <g>
          <circle r={8} fill={c} {...o(c, 1.6)} />
          <path d="M -4,0 Q 0,-6 4,0 Q 0,4 -4,0" stroke={shade(c, -0.3)} strokeWidth={1.4} fill="none" />
        </g>
      );
    else
      head = (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx={0} cy={kind === 'sunflowers' ? -10 : -6} rx={kind === 'sunflowers' ? 5 : 3.4} ry={kind === 'sunflowers' ? 10 : 6} fill={kind === 'daisies' ? '#FFFFFF' : c} transform={`rotate(${a})`} />
          ))}
          <circle r={kind === 'sunflowers' ? 9 : 4} fill={kind === 'sunflowers' ? '#8B5A3C' : '#FFD54F'} />
        </g>
      );
    out.push(
      <g key={i} transform={`translate(${x} 0)`}>
        <path d={`M 0,0 L 0,${-h}`} stroke="#4FA66A" strokeWidth={3} />
        <path d={`M 0,${-h * 0.4} q 10,-8 14,-2 q -8,6 -14,2`} fill="#5DBB6E" />
        <g transform={`translate(0 ${-h})`}>{head}</g>
      </g>,
    );
  }
  const base: ReactNode[] = [];
  for (let x = -W / 2 + 10; x < W / 2 - 4; x += 15) if (Math.abs(x) > 50) base.push(<ellipse key={x} cx={x} cy={-3} rx={12} ry={9} fill={Math.round(x / 15) % 2 ? '#4FA66A' : '#68C077'} />);
  return (
    <g>
      {out}
      {base}
    </g>
  );
}

export function Deco({ kind, x }: { kind: string; x: number }) {
  const t = (n: ReactNode) => <g transform={`translate(${x} 0)`}>{n}</g>;
  switch (kind) {
    case 'gnome':
      return t(
        <g>
          <ellipse cx={0} cy={0} rx={18} ry={5} fill="#00000018" />
          <path d="M -14,0 L -12,-30 Q 0,-36 12,-30 L 14,0 Z" fill="#4F7FE0" {...o('#4F7FE0', 2.5)} />
          <circle cx={0} cy={-40} r={10} fill="#F6C7A0" {...o('#F6C7A0', 2)} />
          <path d="M -12,-38 Q 0,-14 12,-38 Q 0,-30 -12,-38 Z" fill="#FFFFFF" {...o('#FFFFFF', 2)} />
          <path d="M -13,-44 L 0,-78 L 13,-44 Z" fill="#E5484D" {...o('#E5484D', 2.5)} />
          <circle cx={0} cy={-38} r={3} fill="#FF9F8A" />
        </g>,
      );
    case 'birdbath':
      return t(
        <g>
          <path d="M -8,0 L -6,-40 L 6,-40 L 8,0 Z M -16,0 L 16,0 L 12,-6 L -12,-6 Z" fill="#D8D4E4" {...o('#D8D4E4', 2.5)} />
          <path d="M -36,-44 Q 0,-30 36,-44 L 30,-50 L -30,-50 Z" fill="#D8D4E4" {...o('#D8D4E4', 2.5)} />
          <ellipse cx={0} cy={-48} rx={28} ry={4} fill="#8CCBFF" />
          <g transform="translate(18 -54)">
            <ellipse rx={9} ry={7} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
            <circle cx={6} cy={-6} r={5} fill="#7EC8FF" {...o('#7EC8FF', 2)} />
            <path d="M 10,-6 L 15,-4 L 10,-3 Z" fill="#FFB64D" />
          </g>
        </g>,
      );
    case 'bench':
      return t(
        <g>
          <rect x={-46} y={-56} width={92} height={10} rx={4} fill="#C98B5E" {...o('#C98B5E', 2.5)} />
          <rect x={-46} y={-40} width={92} height={10} rx={4} fill="#C98B5E" {...o('#C98B5E', 2.5)} />
          <rect x={-50} y={-28} width={100} height={10} rx={4} fill="#B97A4E" {...o('#B97A4E', 2.5)} />
          <path d="M -40,-18 L -40,0 M 40,-18 L 40,0" stroke="#5A4E78" strokeWidth={6} strokeLinecap="round" />
        </g>,
      );
    case 'lamp':
      return t(
        <g>
          <path d="M -3,0 L -3,-120 L 3,-120 L 3,0 Z" fill="#5A4E78" />
          <path d="M -14,-120 L 14,-120 L 10,-146 L -10,-146 Z" fill="#FFF3B0" {...o('#5A4E78', 3)} />
          <path d="M -16,-146 L 16,-146 L 0,-158 Z" fill="#5A4E78" />
          <circle cx={0} cy={-134} r={22} fill="#FFF3B0" opacity={0.35} />
        </g>,
      );
    case 'bunny':
      return t(
        <g>
          <ellipse cx={0} cy={-20} rx={18} ry={20} fill="#F4F0FA" {...o('#E0DAEC', 2.5)} />
          <circle cx={0} cy={-50} r={14} fill="#F4F0FA" {...o('#E0DAEC', 2.5)} />
          <ellipse cx={-6} cy={-74} rx={5} ry={14} fill="#F4F0FA" {...o('#E0DAEC', 2.5)} />
          <ellipse cx={6} cy={-74} rx={5} ry={14} fill="#F4F0FA" {...o('#E0DAEC', 2.5)} />
          <circle cx={-5} cy={-52} r={2} fill="#5A4E78" />
          <circle cx={5} cy={-52} r={2} fill="#5A4E78" />
          <ellipse cx={0} cy={-46} rx={3} ry={2} fill="#FF9FBF" />
        </g>,
      );
    case 'mushrooms':
      return t(
        <g>
          {[
            [-16, 1, '#E5484D'],
            [14, 0.75, '#FF8FC2'],
          ].map(([mx, s, c]) => (
            <g key={String(mx)} transform={`translate(${mx} 0) scale(${s})`}>
              <path d="M -8,0 L -6,-26 L 6,-26 L 8,0 Z" fill="#FFF6E6" {...o('#E8DCC4', 2)} />
              <path d="M -26,-24 C -26,-54 26,-54 26,-24 Z" fill={String(c)} {...o(String(c), 2.5)} />
              <circle cx={-10} cy={-36} r={4} fill="#fff" />
              <circle cx={8} cy={-40} r={5} fill="#fff" />
            </g>
          ))}
        </g>,
      );
    case 'pond':
      return t(
        <g>
          <ellipse cx={0} cy={-4} rx={64} ry={16} fill="#7EC8FF" {...o('#7EC8FF', 3)} />
          <ellipse cx={-10} cy={-6} rx={30} ry={5} fill="#FFFFFF" opacity={0.4} />
          <g className="mhs-bob" transform="translate(20 -14)">
            <ellipse rx={12} ry={8} fill="#FFE14D" {...o('#FFE14D', 2)} />
            <circle cx={8} cy={-8} r={6} fill="#FFE14D" {...o('#FFE14D', 2)} />
            <path d="M 13,-8 L 19,-6 L 13,-4 Z" fill="#FF9F43" />
            <circle cx={9} cy={-10} r={1.4} fill="#3A2230" />
          </g>
        </g>,
      );
    case 'well':
      return t(
        <g>
          <path d="M -34,0 L -34,-40 L 34,-40 L 34,0 Z" fill="#C9C4D6" {...o('#C9C4D6', 2.5)} />
          <path d="M -34,-20 L 34,-20 M -10,-40 L -10,-20 M 14,-20 L 14,0" stroke="#A8A2BA" strokeWidth={2} />
          <path d="M -30,-40 L -30,-96 M 30,-40 L 30,-96" stroke="#8B5A3C" strokeWidth={6} />
          <path d="M -46,-90 L 0,-118 L 46,-90 Z" fill="#E5576F" {...o('#E5576F', 2.5)} />
          <path d="M 0,-90 L 0,-62" stroke="#8B5A3C" strokeWidth={2} />
          <rect x={-8} y={-62} width={16} height={14} rx={2} fill="#B97A4E" {...o('#B97A4E', 2)} />
        </g>,
      );
    case 'playhouse':
      return t(
        <g>
          <rect x={-36} y={-60} width={72} height={60} rx={4} fill="#FFE08A" {...o('#FFE08A', 2.5)} />
          <path d="M -46,-58 L 0,-98 L 46,-58 Z" fill="#FF7FB0" {...o('#FF7FB0', 2.5)} />
          <path d="M -12,0 L -12,-34 A 12 12 0 0 1 12,-34 L 12,0 Z" fill="#7C5CFF" />
          <rect x={18} y={-46} width={12} height={12} fill="#CDEBFF" {...o('#CDEBFF', 2)} />
        </g>,
      );
    default:
      return null;
  }
}

function Fence({ kind, c, half }: { kind: string; c: string; half: number }) {
  if (kind === 'none') return null;
  const gap = 56;
  const segs: [number, number][] = [
    [-half, -gap],
    [gap, half],
  ];
  return (
    <g>
      {segs.map(([a, b]) => {
        const items: ReactNode[] = [];
        if (kind === 'hedge') {
          return (
            <g key={a}>
              <rect x={a} y={-40} width={b - a} height={40} rx={18} fill="#4FA66A" {...o('#4FA66A', 3)} />
              {Array.from({ length: Math.floor((b - a) / 30) }, (_, i) => (
                <circle key={i} cx={a + 15 + i * 30} cy={-38} r={14} fill="#5DBB6E" />
              ))}
            </g>
          );
        }
        for (let x = a + 8; x <= b - 4; x += 22) {
          if (kind === 'picket') items.push(<path key={x} d={`M ${x - 7},0 L ${x - 7},-38 L ${x},-48 L ${x + 7},-38 L ${x + 7},0 Z`} fill={c} {...o(c, 2.2)} />);
          if (kind === 'scallop') items.push(<rect key={x} x={x - 7} y={-34 - Math.sin(((x - a) / (b - a)) * Math.PI) * 14} width={14} height={34 + Math.sin(((x - a) / (b - a)) * Math.PI) * 14} rx={7} fill={c} {...o(c, 2.2)} />);
        }
        if (kind === 'rail') {
          for (let x = a + 6; x <= b; x += 60) items.push(<rect key={x} x={x - 6} y={-46} width={12} height={46} rx={3} fill={c} {...o(c, 2.2)} />);
          items.unshift(<rect key="r1" x={a} y={-40} width={b - a} height={9} rx={4} fill={c} {...o(c, 2.2)} />, <rect key="r2" x={a} y={-20} width={b - a} height={9} rx={4} fill={c} {...o(c, 2.2)} />);
        } else if (kind !== 'hedge') {
          items.unshift(<rect key="r" x={a} y={-26} width={b - a} height={8} rx={3} fill={shade(c, -0.08)} {...o(c, 2)} />);
        }
        return <g key={a}>{items}</g>;
      })}
    </g>
  );
}

export function Mailbox({ kind, x }: { kind: string; x: number }) {
  if (kind === 'none') return null;
  let box: ReactNode;
  switch (kind) {
    case 'heart':
      box = <path d="M 0,-56 C -34,-74 -28,-104 -10,-102 C -4,-101 0,-96 0,-92 C 0,-96 4,-101 10,-102 C 28,-104 34,-74 0,-56 Z" fill="#FF7FB0" {...o('#FF7FB0', 2.5)} />;
      break;
    case 'birdhouse':
      box = (
        <g>
          <rect x={-20} y={-96} width={40} height={36} rx={3} fill="#FFD54F" {...o('#FFD54F', 2.5)} />
          <path d="M -26,-94 L 0,-116 L 26,-94 Z" fill="#4FA66A" {...o('#4FA66A', 2.5)} />
          <circle cx={0} cy={-80} r={7} fill="#5A3D6E" />
        </g>
      );
      break;
    case 'cat':
      box = (
        <g>
          <rect x={-24} y={-96} width={48} height={38} rx={14} fill="#B99BFF" {...o('#B99BFF', 2.5)} />
          <path d="M -22,-88 L -18,-108 L -6,-94 Z M 22,-88 L 18,-108 L 6,-94 Z" fill="#B99BFF" {...o('#B99BFF', 2.5)} />
          <circle cx={-8} cy={-80} r={3} fill="#3A2230" />
          <circle cx={8} cy={-80} r={3} fill="#3A2230" />
          <path d="M -4,-72 Q 0,-68 4,-72" stroke="#3A2230" strokeWidth={2} fill="none" />
        </g>
      );
      break;
    default:
      box = (
        <g>
          <path d="M -26,-60 L -26,-86 A 18 18 0 0 1 10,-86 L 26,-86 L 26,-60 Z" fill="#4F7FE0" {...o('#4F7FE0', 2.5)} />
          <path d="M 18,-86 L 18,-108 L 34,-102 L 18,-96" fill="#E5484D" stroke="#B0263F" strokeWidth={2} />
        </g>
      );
  }
  return (
    <g transform={`translate(${x} 0)`} className="mhs-mailbox">
      <rect x={-4} y={-60} width={8} height={60} fill="#8B5A3C" {...o('#8B5A3C', 2)} />
      {box}
    </g>
  );
}

// ---- The house ---------------------------------------------------------------------------------

/** Snow lying along the ridge and dripping down the roof. */
function RoofSnow({ s }: { s: StyleDef }) {
  const hw = s.W / 2;
  const { H, roofH } = s;
  let d: string;
  if (s.roof === 'gable' || s.roof === 'steep' || s.roof === 'gambrel') {
    const k = s.roof === 'gambrel' ? 1.05 : 0.6;
    const y = -H - roofH * (s.roof === 'gambrel' ? 0.62 : 0.42);
    const top = -H - roofH - 8;
    const w = hw * k;
    const ridge = s.roof === 'gambrel' ? `L ${-hw * 0.4},${top} L ${hw * 0.4},${top}` : `L 0,${top - 3}`;
    d = `M ${-w},${y} ${ridge} L ${w},${y} Q ${w * 0.84},${y + 12} ${w * 0.66},${y - 4} Q ${w * 0.5},${y + 20} ${w * 0.3},${y} Q ${w * 0.1},${y + 26} ${-w * 0.1},${y + 2} Q ${-w * 0.3},${y + 20} ${-w * 0.5},${y - 2} Q ${-w * 0.8},${y + 14} ${-w},${y} Z`;
  } else {
    const w = s.roof === 'round' ? hw * 0.94 : s.roof === 'hip' ? hw - 46 : hw + 16;
    const top = -H - roofH - (s.roof === 'round' ? -16 : 9);
    const y = top + (s.roof === 'flat' || s.roof === 'castle' ? 16 : 30);
    d = `M ${-w},${y} Q ${-w * 0.96},${top} ${-w * 0.6},${top} L ${w * 0.6},${top} Q ${w * 0.96},${top} ${w},${y} Q ${w * 0.84},${y + 12} ${w * 0.66},${y - 2} Q ${w * 0.5},${y + 18} ${w * 0.3},${y} Q ${w * 0.1},${y + 22} ${-w * 0.1},${y} Q ${-w * 0.3},${y + 18} ${-w * 0.5},${y - 2} Q ${-w * 0.8},${y + 14} ${-w},${y} Z`;
  }
  return <path d={d} fill="#FFFFFF" stroke="#C4D8EE" strokeWidth={3} strokeLinejoin="round" />;
}

export interface HouseArtProps {
  ext: Exterior;
  name?: string;
  doorOpen?: boolean;
  /** pictures to show in windows (portraits of residents who are home) */
  faces?: ReactNode[];
  /** draw garden/fence/mailbox around the house (false for small previews) */
  garden?: boolean;
  season?: Season;
}

function HouseArtImpl({ ext, name, doorOpen = false, faces = [], garden = true, season = 'summer' }: HouseArtProps) {
  const s = styleDef(ext.style);
  const { W, H } = s;
  const hw = W / 2;
  const wall = ext.wall;
  return (
    <g className="mhs-house" style={{ ['--mhs-wall' as string]: wall }}>
      {garden && (
        <g>
          {/* the treehouse is its own tree */}
          {s.id !== 'treehouse' && <Tree kind={ext.tree} x={-hw - 110} season={season} />}
          <Deco kind={ext.deco} x={hw + 90} />
          <Deco kind={ext.deco2} x={-hw - 30} />
        </g>
      )}
      {s.roof === 'landmark' ? (
        <Landmark id={s.id} ext={ext} doorOpen={doorOpen} faces={faces} season={season} />
      ) : (
        <>
          {s.chimney !== undefined && s.roof !== 'flat' && (
            <g>
              <rect x={s.chimney - 18} y={-H - s.roofH * 0.9} width={36} height={s.roofH * 0.7} fill="#C9776A" {...o('#C9776A', 3)} />
              <rect x={s.chimney - 24} y={-H - s.roofH * 0.9 - 10} width={48} height={14} rx={4} fill="#B0655A" {...o('#B0655A', 3)} />
              <path d={`M ${s.chimney - 16},${-H - s.roofH * 0.72} h 14 M ${s.chimney + 3},${-H - s.roofH * 0.6} h 13 M ${s.chimney - 15},${-H - s.roofH * 0.48} h 12`} stroke="#9C5448" strokeWidth={2.4} strokeLinecap="round" />
              <g className="mhs-smoke">
                <circle cx={s.chimney} cy={-H - s.roofH - 24} r={10} fill="#FFFFFF" opacity={0.7} />
                <circle cx={s.chimney + 12} cy={-H - s.roofH - 44} r={13} fill="#FFFFFF" opacity={0.5} />
              </g>
            </g>
          )}
          {/* walls */}
          <rect x={-hw} y={-H} width={W} height={H} rx={s.roof === 'round' ? 30 : 6} fill={wall} {...o(wall, 3.5)} />
                <path d={`M ${-hw},${-H + 4} L ${hw},${-H + 4} L ${hw},${-H + 26} Q 0,${-H + 18} ${-hw},${-H + 26} Z`} fill="#3a1f5c" opacity={0.14} />
          <rect x={-hw} y={-H} width={W} height={H} rx={6} fill="url(#mhs-lit)" />
          {/* a few picked-out bricks instead of an all-over grid */}
          {[[-0.42, 0.3], [-0.2, 0.74], [0.36, 0.56], [0.24, 0.2], [-0.44, 0.66], [0.43, 0.82], [0.18, 0.44]].map(([bx, by]) => (
            <path key={`${bx}${by}`} d={`M ${bx * W - 13},${-H * by} h 26 M ${bx * W - 20},${-H * by + 11} h 18 M ${bx * W + 4},${-H * by + 11} h 14`} stroke={shade(wall, -0.2)} strokeWidth={2.6} strokeLinecap="round" opacity={0.6} />
          ))}
          {s.roof !== 'round' && s.roof !== 'castle' && [-1, 1].map((k) => <rect key={k} x={k === 1 ? hw - 10 : -hw} y={-H + 6} width={10} height={H - 24} fill="#FFFDFA" {...o('#E8E0F4', 2)} />)}
          <rect x={-hw - 4} y={-20} width={W + 8} height={20} rx={4} fill="#CFC6D8" {...o('#BDB2CC', 2.5)} />
          <path d={Array.from({ length: Math.floor(W / 30) }, (_, i) => `M ${-hw + 14 + i * 30},-18 l 0,16`).join(' ')} stroke="#A99DBC" strokeWidth={2} />
          {s.roof === 'flat' && <path d={`M ${-hw},${-H / 2 - 20} L ${hw},${-H / 2 - 20}`} stroke={shade(wall, -0.12)} strokeWidth={6} />}
          <Roof s={s} c={ext.roof} wall={wall} />
          {season === 'winter' && <RoofSnow s={s} />}
          {s.windows.map(([wx, wy], i) => (
            <Window key={i} kind={ext.window} x={wx} y={wy} trim="#FFFFFF" face={faces[i]} curtain={mix(ext.roof, '#FFFFFF', 0.62)} scale={s.ws} />
          ))}
          <Door kind={ext.door} c={ext.doorColor} open={doorOpen} />
          {/* porch light */}
          <g transform={`translate(${ext.door === 'double' ? 66 : 49} -96)`}>
            <circle r={13} fill="#FFF3B0" opacity={0.35} />
            <path d="M 0,-12 L 0,-7 M -6,-7 L 6,-7 L 5,6 L -5,6 Z" fill="#FFF3B0" stroke="#5A4E78" strokeWidth={2.4} strokeLinejoin="round" />
          </g>
        </>
      )}
      {name && (
        <g transform={`translate(0 ${s.plate ?? -H + 26})`}>
          <rect x={-Math.max(40, name.length * 8 + 14)} y={-14} width={Math.max(80, name.length * 16 + 28)} height={28} rx={14} fill="#FFFFFF" {...o('#E8E0F4', 2.5)} />
          <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={700} fill="#5A3D8A" fontFamily="Fredoka Variable, Fredoka, sans-serif">
            {name}
          </text>
        </g>
      )}
      {garden && (
        <g>
          <path d="M -40,6 L 40,6 L 58,66 L -58,66 Z" fill="#E9DAC6" />
          <path d="M -34,12 h 30 l -2,11 h -32 Z M 2,12 h 32 l 4,11 h -35 Z M -42,28 h 22 l -2,13 h -24 Z M -14,28 h 32 l 2,13 h -36 Z M 24,28 h 18 l 5,13 h -21 Z M -48,46 h 40 l 0,14 h -44 Z M -2,46 h 48 l 5,14 h -53 Z" fill="#F7ECDC" stroke="#CDB79C" strokeWidth={2} strokeLinejoin="round" />
          {season === 'winter' ? <path d={`M ${-hw - 8},4 Q ${-hw + 14},-16 ${-hw * 0.6},-9 Q ${-hw * 0.45},-18 -50,4 Z M 50,4 Q ${hw * 0.45},-18 ${hw * 0.6},-9 Q ${hw - 14},-16 ${hw + 8},4 Z`} fill="#FFFFFF" stroke="#C9DDF2" strokeWidth={2.5} /> : <FlowerBed kind={ext.flowers} W={W} />}
          <g transform="translate(0 40)">
            <Fence kind={ext.fence} c={ext.fenceColor} half={290} />
          </g>
          <g transform="translate(86 44)">
            <Mailbox kind={ext.mailbox} x={0} />
          </g>
        </g>
      )}
    </g>
  );
}

export const HouseArt = memo(HouseArtImpl);

/** Shared SVG defs used by house art (render once per SVG that shows houses). */
export function HouseDefs() {
  return (
    <defs>
      <linearGradient id="mhs-lit" x1={0} y1={0} x2={1} y2={0.25}>
        <stop offset={0} stopColor="#FFFFFF" stopOpacity={0.24} />
        <stop offset={0.35} stopColor="#FFFFFF" stopOpacity={0} />
        <stop offset={0.65} stopColor="#3a1f5c" stopOpacity={0} />
        <stop offset={1} stopColor="#3a1f5c" stopOpacity={0.17} />
      </linearGradient>
      <linearGradient id="mhs-glass" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#8CC8F2" stopOpacity={0.7} />
        <stop offset={1} stopColor="#FFFFFF" stopOpacity={0.1} />
      </linearGradient>
      <pattern id="mhs-wall-tex" width={40} height={24} patternUnits="userSpaceOnUse">
        <path d="M 0,23 L 40,23 M 20,11 L 20,23 M 0,11 L 40,11 M 0,0 L 0,11" stroke="#00000010" strokeWidth={2} fill="none" />
      </pattern>
    </defs>
  );
}
