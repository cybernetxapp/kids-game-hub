import { memo, type ReactNode } from 'react';
import { ink, mix, shade } from '../character/color';
import type { Exterior } from '../state/types';

/**
 * House exteriors. Drawn with the origin at the bottom-centre of the house front (ground).
 * A plot is 600 wide: the house sits in the middle, garden decorations either side,
 * the fence along the front edge (y ≈ 34) and the mailbox by the path.
 */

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
  roof: 'gable' | 'flat' | 'hip' | 'steep' | 'gambrel' | 'round' | 'castle';
  windows: [number, number][];
  chimney?: number;
}

export const HOUSE_STYLES: StyleDef[] = [
  { id: 'cottage', name: 'Cottage', W: 300, H: 190, roofH: 120, roof: 'gable', windows: [[-92, -110], [92, -110]], chimney: 70 },
  { id: 'townhouse', name: 'Town House', W: 260, H: 300, roofH: 40, roof: 'flat', windows: [[-72, -130], [72, -130], [-72, -230], [72, -230], [0, -230]] },
  { id: 'bungalow', name: 'Bungalow', W: 350, H: 170, roofH: 90, roof: 'hip', windows: [[-112, -95], [112, -95]], chimney: -100 },
  { id: 'tower', name: 'Tall House', W: 240, H: 280, roofH: 160, roof: 'steep', windows: [[-62, -120], [62, -120], [0, -220]] },
  { id: 'barn', name: 'Farm House', W: 310, H: 200, roofH: 120, roof: 'gambrel', windows: [[-96, -110], [96, -110], [0, -250]] },
  { id: 'mushroom', name: 'Mushroom House', W: 270, H: 180, roofH: 140, roof: 'round', windows: [[-80, -100], [80, -100]] },
  { id: 'castle', name: 'Little Castle', W: 290, H: 230, roofH: 30, roof: 'castle', windows: [[-82, -130], [82, -130], [0, -190]] },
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

function Roof({ s, c }: { s: StyleDef; c: string }) {
  const { W, H, roofH } = s;
  const hw = W / 2;
  const dark = shade(c, -0.15);
  const tiles = (top: number, bottom: number, left: number, right: number, key: string) => {
    const rows: ReactNode[] = [];
    for (let y = top + 22; y < bottom - 4; y += 22) {
      const t = (y - top) / (bottom - top);
      const xl = left * t;
      const xr = right * t;
      let d = `M ${xl},${y}`;
      const n = Math.max(2, Math.round((xr - xl) / 26));
      for (let i = 0; i < n; i++) d += ` q ${(xr - xl) / n / 2},10 ${(xr - xl) / n},0`;
      rows.push(<path key={`${key}${y}`} d={d} stroke={dark} strokeWidth={2.4} fill="none" />);
    }
    return rows;
  };
  switch (s.roof) {
    case 'gable':
      return (
        <g>
          <path d={`M ${-hw - 26},${-H + 4} L 0,${-H - roofH} L ${hw + 26},${-H + 4} Z`} fill={c} {...o(c)} />
          {tiles(-H - roofH, -H, -hw - 20, hw + 20, 'g')}
          <path d={`M ${-hw - 30},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 30},${-H + 6}`} stroke={shade(c, -0.25)} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={0} cy={-H - roofH * 0.45} r={18} fill="#FFF6D8" {...o('#FFF6D8', 3)} />
          <path d={`M -18,${-H - roofH * 0.45} L 18,${-H - roofH * 0.45} M 0,${-H - roofH * 0.45 - 18} L 0,${-H - roofH * 0.45 + 18}`} stroke={ink('#FFF6D8')} strokeWidth={3} />
        </g>
      );
    case 'steep':
      return (
        <g>
          <path d={`M ${-hw - 22},${-H + 4} L 0,${-H - roofH} L ${hw + 22},${-H + 4} Z`} fill={c} {...o(c)} />
          {tiles(-H - roofH, -H, -hw - 16, hw + 16, 's')}
          <path d={`M ${-hw - 26},${-H + 6} L 0,${-H - roofH - 4} L ${hw + 26},${-H + 6}`} stroke={shade(c, -0.25)} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M 0,${-H - roofH - 4} L 0,${-H - roofH - 34}`} stroke="#8B5A3C" strokeWidth={4} />
          <path d={`M 0,${-H - roofH - 34} L 22,${-H - roofH - 27} L 0,${-H - roofH - 20} Z`} fill="#FF7FB0" stroke="#C2306A" strokeWidth={2} />
        </g>
      );
    case 'hip':
      return (
        <g>
          <path d={`M ${-hw - 30},${-H + 4} L ${-hw + 60},${-H - roofH} L ${hw - 60},${-H - roofH} L ${hw + 30},${-H + 4} Z`} fill={c} {...o(c)} />
          {tiles(-H - roofH, -H, -hw - 24, hw + 24, 'h')}
          <path d={`M ${-hw - 34},${-H + 6} L ${hw + 34},${-H + 6}`} stroke={shade(c, -0.25)} strokeWidth={10} strokeLinecap="round" />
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
          {tiles(-H - roofH, -H, -hw - 18, hw + 18, 'b')}
          <path d={`M ${-hw - 28},${-H + 6} L ${hw + 28},${-H + 6}`} stroke={shade(c, -0.25)} strokeWidth={9} strokeLinecap="round" />
        </g>
      );
    case 'round':
      return (
        <g>
          <path d={`M ${-hw - 40},${-H + 10} C ${-hw - 50},${-H - roofH * 1.2} ${hw + 50},${-H - roofH * 1.2} ${hw + 40},${-H + 10} Q 0,${-H + 30} ${-hw - 40},${-H + 10} Z`} fill={c} {...o(c)} />
          {[
            [-90, -H - 60, 22],
            [-10, -H - 110, 26],
            [80, -H - 70, 20],
            [40, -H - 30, 14],
            [-60, -H - 18, 12],
          ].map(([x, y, r]) => (
            <circle key={`${x}`} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={0.92} />
          ))}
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
              <rect x={-30} y={-H - 70} width={60} height={H + 70} rx={6} fill="var(--mhs-wall)" {...o('#B8A8D8', 3)} />
              <path d={`M -38,${-H - 66} L 0,${-H - 150} L 38,${-H - 66} Z`} fill={c} {...o(c)} />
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

function Door({ kind, c, open }: { kind: string; c: string; open: boolean }) {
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
      <rect x={-w / 2 - 14} y={-4} width={w + 28} height={10} rx={4} fill="#D8CFC4" {...o('#D8CFC4', 2)} />
    </g>
  );
}

function Window({ kind, x, y, trim, face }: { kind: string; x: number; y: number; trim: string; face?: ReactNode }) {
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
    <g transform={`translate(${x} ${y})`}>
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
      <path d={shape} transform="scale(1.18)" fill={trim === '#FFFFFF' ? '#FFFFFF' : trim} {...o(trim, 3)} />
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={glass} />
      <g clipPath={`url(#${clipId})`}>
        {face}
        <path d={`M ${-r},${-r + 10} L ${-r + 40},${-r - 10} M ${-r},${-r + 30} L ${-r + 50},${-r}`} stroke="#FFFFFF" strokeWidth={6} opacity={0.5} />
        <path d={`M ${-r - 4},${-r} Q 0,${-r + 18} ${r + 4},${-r} L ${r + 4},${-r - 4} L ${-r - 4},${-r - 4} Z`} fill="#FFFFFF" opacity={0.85} />
      </g>
      {kind !== 'heart' && kind !== 'round' && <path d={`M 0,${-r} L 0,${r} M ${-r},0 L ${r},0`} stroke={trim === '#FFFFFF' ? '#FFFFFF' : trim} strokeWidth={5} />}
      {kind === 'round' && <path d={`M 0,${-r} L 0,${r} M ${-r},0 L ${r},0`} stroke={trim === '#FFFFFF' ? '#FFFFFF' : trim} strokeWidth={4} />}
      {kind === 'flowerbox' && (
        <g>
          <rect x={-r - 8} y={r + 4} width={r * 2 + 16} height={16} rx={4} fill="#B97A4E" {...o('#B97A4E', 2.5)} />
          {[-28, -14, 0, 14, 28].map((fx, i) => (
            <g key={fx} transform={`translate(${fx} ${r + 2})`}>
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

export function Tree({ kind, x, sway = true }: { kind: string; x: number; sway?: boolean }) {
  if (kind === 'none') return null;
  const trunk = (h = 120) => <path d={`M -12,0 L -9,${-h} L 9,${-h} L 12,0 Z`} fill="#9C6B45" {...o('#9C6B45', 3)} />;
  let crown: ReactNode;
  switch (kind) {
    case 'pine':
      crown = (
        <g>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M ${-80 + i * 16},${-60 - i * 60} L 0,${-170 - i * 60} L ${80 - i * 16},${-60 - i * 60} Z`} fill={shade('#3E9B5E', i * 0.08)} {...o('#3E9B5E')} />
          ))}
          </g>
      );
      return (
        <g transform={`translate(${x} 0)`}>
          <g className={sway ? 'mhs-sway' : undefined}>
          {trunk(70)}
          {crown}
          </g>
        </g>
      );
    case 'palm':
      return (
        <g transform={`translate(${x} 0)`}>
          <g className={sway ? 'mhs-sway' : undefined}>
          <path d="M -10,0 C -4,-80 10,-160 6,-220 L 20,-220 C 26,-160 12,-80 12,0 Z" fill="#B98A55" {...o('#B98A55', 3)} />
          {[-150, -110, -60, -20, 20].map((a) => (
            <path key={a} d="M 0,0 C 30,-30 80,-20 110,20 C 80,0 40,-6 0,10 Z" fill="#4FB86A" {...o('#4FB86A', 2.5)} transform={`translate(13 -220) rotate(${a + 60})`} />
          ))}
          <circle cx={6} cy={-206} r={9} fill="#8B5A3C" />
          <circle cx={20} cy={-204} r={9} fill="#8B5A3C" />
          </g>
        </g>
      );
    default: {
      const leaf = kind === 'blossom' ? '#FFB8D6' : '#5DBB6E';
      crown = (
        <g>
          {[
            [-50, -170, 56],
            [50, -170, 56],
            [0, -220, 64],
            [-20, -140, 50],
            [30, -130, 46],
          ].map(([cx, cy, r]) => (
            <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill={leaf} {...o(leaf, 3)} />
          ))}
          {[
            [-50, -170, 46],
            [50, -170, 46],
            [0, -220, 54],
            [-20, -140, 40],
            [30, -130, 36],
          ].map(([cx, cy, r]) => (
            <circle key={`i${cx}${cy}`} cx={cx} cy={cy} r={r} fill={leaf} />
          ))}
          <circle cx={-14} cy={-236} r={18} fill="#FFFFFF" opacity={0.18} />
          {kind === 'apple' &&
            [
              [-60, -160],
              [40, -190],
              [10, -140],
              [-20, -210],
              [64, -150],
            ].map(([ax, ay]) => (
              <g key={`${ax}${ay}`}>
                <circle cx={ax} cy={ay} r={9} fill="#E5484D" {...o('#E5484D', 2)} />
                <circle cx={ax - 3} cy={ay - 3} r={2.4} fill="#fff" opacity={0.6} />
              </g>
            ))}
          {kind === 'blossom' &&
            [
              [-60, -170],
              [40, -200],
              [10, -150],
              [-20, -230],
              [60, -150],
              [-40, -130],
              [20, -250],
            ].map(([ax, ay]) => <circle key={`${ax}${ay}`} cx={ax} cy={ay} r={5} fill="#FFFFFF" />)}
          </g>
      );
      return (
        <g transform={`translate(${x} 0)`}>
          <g className={sway ? 'mhs-sway' : undefined}>
          {trunk(140)}
          {crown}
          </g>
        </g>
      );
    }
  }
}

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
  return <g>{out}</g>;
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

export interface HouseArtProps {
  ext: Exterior;
  name?: string;
  doorOpen?: boolean;
  /** pictures to show in windows (portraits of residents who are home) */
  faces?: ReactNode[];
  /** draw garden/fence/mailbox around the house (false for small previews) */
  garden?: boolean;
}

function HouseArtImpl({ ext, name, doorOpen = false, faces = [], garden = true }: HouseArtProps) {
  const s = styleDef(ext.style);
  const { W, H } = s;
  const hw = W / 2;
  const wall = ext.wall;
  return (
    <g className="mhs-house" style={{ ['--mhs-wall' as string]: wall }}>
      {garden && (
        <g>
          <Tree kind={ext.tree} x={-hw - 110} />
          <Deco kind={ext.deco} x={hw + 90} />
          <Deco kind={ext.deco2} x={-hw - 30} />
        </g>
      )}
      {s.chimney !== undefined && s.roof !== 'flat' && (
        <g>
          <rect x={s.chimney - 18} y={-H - s.roofH * 0.9} width={36} height={s.roofH * 0.7} fill="#C9776A" {...o('#C9776A', 3)} />
          <rect x={s.chimney - 24} y={-H - s.roofH * 0.9 - 10} width={48} height={14} rx={4} fill="#B0655A" {...o('#B0655A', 3)} />
          <g className="mhs-smoke">
            <circle cx={s.chimney} cy={-H - s.roofH - 24} r={10} fill="#FFFFFF" opacity={0.7} />
            <circle cx={s.chimney + 12} cy={-H - s.roofH - 44} r={13} fill="#FFFFFF" opacity={0.5} />
          </g>
        </g>
      )}
      {/* walls */}
      <rect x={-hw} y={-H} width={W} height={H} rx={s.roof === 'round' ? 30 : 6} fill={wall} {...o(wall, 3.5)} />
      <rect x={-hw} y={-H} width={W} height={H} rx={s.roof === 'round' ? 30 : 6} fill={`url(#mhs-wall-tex)`} opacity={0.5} />
      <rect x={-hw} y={-18} width={W} height={18} fill={shade(wall, -0.12)} {...o(wall, 2)} />
      {s.roof === 'flat' && <path d={`M ${-hw},${-H / 2 - 20} L ${hw},${-H / 2 - 20}`} stroke={shade(wall, -0.12)} strokeWidth={6} />}
      <Roof s={s} c={ext.roof} />
      {s.windows.map(([wx, wy], i) => (
        <Window key={i} kind={ext.window} x={wx} y={wy} trim={ext.doorColor === wall ? '#FFFFFF' : '#FFFFFF'} face={faces[i]} />
      ))}
      <Door kind={ext.door} c={ext.doorColor} open={doorOpen} />
      {/* porch light */}
      <circle cx={52} cy={-100} r={7} fill="#FFF3B0" {...o('#E0C26A', 2)} />
      {name && (
        <g transform={`translate(0 ${-H + 26})`}>
          <rect x={-Math.max(40, name.length * 8 + 14)} y={-14} width={Math.max(80, name.length * 16 + 28)} height={28} rx={14} fill="#FFFFFF" {...o('#E8E0F4', 2.5)} />
          <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={700} fill="#5A3D8A" fontFamily="Fredoka Variable, Fredoka, sans-serif">
            {name}
          </text>
        </g>
      )}
      {garden && (
        <g>
          <path d="M -40,6 L 40,6 L 56,40 L -56,40 Z" fill="#E8D9C4" {...o('#E8D9C4', 2)} />
          <FlowerBed kind={ext.flowers} W={W} />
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
      <pattern id="mhs-wall-tex" width={40} height={24} patternUnits="userSpaceOnUse">
        <path d="M 0,23 L 40,23 M 20,11 L 20,23 M 0,11 L 40,11 M 0,0 L 0,11" stroke="#00000010" strokeWidth={2} fill="none" />
      </pattern>
    </defs>
  );
}
