import type { ReactElement } from 'react';
import { itemsFor, type ItemDef } from '../data/equipment';

/** Shop pictures for the gear of Frozen Bay (icy) and the Sunken City (old city things). 64×64 SVG. */

const S = { stroke: '#2B1E5C', strokeWidth: 2.8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Snowflake({ x, y, r, c = '#FFFFFF' }: { x: number; y: number; r: number; c?: string }) {
  return (
    <g stroke={c} strokeWidth={r / 3.2} strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <line key={a} x1={x - r * Math.cos((a * Math.PI) / 180)} y1={y - r * Math.sin((a * Math.PI) / 180)} x2={x + r * Math.cos((a * Math.PI) / 180)} y2={y + r * Math.sin((a * Math.PI) / 180)} />
      ))}
    </g>
  );
}

function Gear({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  const pts = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const rr = i % 2 ? r * 0.78 : r;
    return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
  }).join(' ');
  return (
    <g>
      <polygon points={pts} fill={c} stroke="#5E3A1E" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx={x} cy={y} r={r * 0.32} fill="#5E3A1E" />
    </g>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={32 - (n - 1) * 2.4 + i * 4.8} cy="60" r="1.9" fill="#FFD43B" stroke="#2B1E5C" strokeWidth=".8" />
      ))}
    </g>
  );
}

export function PlaceGearArt({ item, size = 64 }: { item: ItemDef; size?: number }) {
  const place = item.place ?? 'ocean';
  const tier = itemsFor(item.category, place).indexOf(item);
  const c = item.color;
  const c2 = item.color2 ?? '#FFFFFF';
  const ice = place === 'frozen';
  let art!: ReactElement;
  switch (item.category) {
    case 'line':
      art = (
        <g>
          <rect x="14" y="9" width="36" height="8" rx="3" fill={ice ? '#DDF0FB' : '#C98A4A'} {...S} />
          <rect x="14" y="45" width="36" height="8" rx="3" fill={ice ? '#DDF0FB' : '#C98A4A'} {...S} />
          <rect x="18" y="17" width="28" height="28" fill={c} {...S} />
          {[21, 26, 31, 36, 41].map((y) => (
            <path key={y} d={`M18 ${y}h28`} stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.5" />
          ))}
          {ice ? <Snowflake x={32} y={13} r={3} c="#7FB8E8" /> : <Gear x={32} y={13} r={3.4} c="#FFD15C" />}
          {ice ? <Snowflake x={32} y={49} r={3} c="#7FB8E8" /> : <Gear x={32} y={49} r={3.4} c="#FFD15C" />}
          <path d="M46 31c6 2 8 8 6 16" stroke={c} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case 'rod':
      art = (
        <g>
          {tier >= 4 && <circle cx="46" cy="18" r="16" fill={c} opacity=".25" />}
          <path d="M12 54L54 10" stroke="#2B1E5C" strokeWidth="7" strokeLinecap="round" />
          <path d="M12 54L54 10" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 44L54 10" stroke={c2} strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
          <circle cx="22" cy="46" r="6" fill={ice ? '#BFE6FF' : '#C9A04A'} {...S} />
          {ice ? <Snowflake x={22} y={46} r={3.2} c="#FFFFFF" /> : <Gear x={22} y={46} r={3.6} c="#FFE28A" />}
          <path d="M54 10c2 10 0 20-4 30" stroke="#fff" strokeWidth="1.4" fill="none" strokeDasharray="2 2" />
          {ice ? <path d="M52 8l3-4 3 4-3 3z" fill="#E4F3FF" {...S} strokeWidth={1.2} /> : <path d="M50 6l3 3 4-1-1 4 3 3-4 1-1 4-3-3-4 1 1-4-3-3 4-1z" fill="#FFD15C" {...S} strokeWidth={1} />}
        </g>
      );
      break;
    case 'sinker': {
      const t = tier;
      if (ice) {
        art =
          t === 0 ? (
            <g><path d="M32 8v14" stroke="#2B1E5C" strokeWidth="2.8" /><circle cx="32" cy="38" r="16" fill="#CBE6F8" {...S} /><circle cx="26" cy="32" r="4" fill="#E6F4FF" /><circle cx="38" cy="44" r="3" fill="#E6F4FF" /></g>
          ) : t === 1 ? (
            <g><path d="M32 8v12" stroke="#2B1E5C" strokeWidth="2" /><rect x="17" y="21" width="30" height="30" rx="5" fill="#8FD0F2" {...S} /><path d="M22 26l8 0M22 26l0 8" stroke="#fff" strokeWidth="3" /></g>
          ) : t === 2 ? (
            <g><path d="M32 6v8" stroke="#2B1E5C" strokeWidth="2" /><path d="M22 14h20l-10 42z" fill="#6FC0EC" {...S} /><path d="M27 18l5 26" stroke="#fff" strokeWidth="2.5" opacity=".7" /></g>
          ) : (
            <g><path d="M32 6v8" stroke="#2B1E5C" strokeWidth="2" /><path d="M14 50l10-30 8 8 6-16 12 38z" fill="#CBE6F8" {...S} /><path d="M10 50h44" stroke="#2B1E5C" strokeWidth="2.8" /><path d="M24 20l8 8 6-16" fill="none" stroke={c} strokeWidth="2" /></g>
          );
      } else {
        art =
          t === 0 ? (
            <g><path d="M32 8v14" stroke="#2B1E5C" strokeWidth="2.8" /><circle cx="32" cy="38" r="15" fill={c} {...S} /><path d="M22 34c6-6 14 4 20-2" stroke="#fff" strokeWidth="2.5" fill="none" opacity=".8" /><circle cx="26" cy="32" r="3" fill="#fff" opacity=".6" /></g>
          ) : t === 1 ? (
            <g><path d="M32 6v8" stroke="#2B1E5C" strokeWidth="2" /><path d="M20 46c0-20 4-30 12-30s12 10 12 30z" fill={c} {...S} /><rect x="15" y="44" width="34" height="6" rx="3" fill={c} {...S} /><circle cx="32" cy="53" r="3.5" fill="#C98A1F" {...S} strokeWidth={1.4} /></g>
          ) : t === 2 ? (
            <g><path d="M32 6v10" stroke="#2B1E5C" strokeWidth="2" /><circle cx="32" cy="38" r="17" fill={c} {...S} /><circle cx="25" cy="31" r="4" fill="#fff" opacity=".3" /><rect x="29" y="16" width="6" height="6" fill="#6F7A8C" {...S} strokeWidth={1.4} /></g>
          ) : (
            <g><path d="M32 6v12" stroke="#2B1E5C" strokeWidth="2" /><path d="M10 24h40c0 6-6 8-10 8v8h8v10H16V40h8v-8c-8 0-14-2-14-8z" fill={c} {...S} /><path d="M14 26h30" stroke="#fff" strokeWidth="2" opacity=".5" /></g>
          );
      }
      break;
    }
    case 'hook':
      art = ice ? (
        <g>
          {tier >= 4 && <circle cx="32" cy="34" r="22" fill={c} opacity=".25" />}
          <path d="M34 8v30c0 12-16 12-16 2" stroke="#2B1E5C" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M34 8v30c0 12-16 12-16 2" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M18 40l-4 6 6-1" stroke="#2B1E5C" strokeWidth="2" fill={c} />
          <circle cx="34" cy="8" r="4" fill="none" stroke="#2B1E5C" strokeWidth="2" />
          {tier >= 2 && <Snowflake x={44} y={20} r={6} c={tier === 3 ? '#FFFFFF' : '#7FB8E8'} />}
          {tier === 3 && <path d="M40 34a6 6 0 0 1 12 0v6h-4v-6a2 2 0 0 0-4 0v6h-4z" fill="#E0533F" {...S} strokeWidth={1.4} />}
        </g>
      ) : (
        <g>
          {tier >= 4 && <circle cx="32" cy="34" r="22" fill={c} opacity=".3" />}
          <circle cx="32" cy="13" r="8" fill="none" stroke="#2B1E5C" strokeWidth="6" />
          <circle cx="32" cy="13" r="8" fill="none" stroke={c} strokeWidth="3.5" />
          {tier === 2 && <path d="M24 6l4 4 4-6 4 6 4-4-1 8H25z" fill="#FFD15C" {...S} strokeWidth={1.2} />}
          <path d="M32 21v20c0 12-15 12-15 3" stroke="#2B1E5C" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M32 21v20c0 12-15 12-15 3" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M32 28h6M32 34h4" stroke="#2B1E5C" strokeWidth="2.5" />
          <path d="M17 44l-4 5 6-1" stroke="#2B1E5C" strokeWidth="2" fill={c} />
          {tier === 3 && <rect x="40" y="34" width="10" height="12" rx="2" fill="#FFE28A" {...S} strokeWidth={1.4} />}
        </g>
      );
      break;
    case 'bait':
      art = ice ? (
        <g>
          <rect x="16" y="14" width="32" height="40" rx="8" fill="#E6F4FF" {...S} />
          <rect x="18" y="10" width="28" height="7" rx="3" fill="#7FB8E8" {...S} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${22 + i * 2} ${26 + i * 9}c4-4 10-4 14 0c-2 3-6 4-10 2z`} fill={c} stroke="#2B1E5C" strokeWidth="1.2" />
          ))}
          {item.color2 && <circle cx="40" cy="22" r="4" fill={c2} opacity=".9" />}
          <Snowflake x={40} y={46} r={4} c="#7FB8E8" />
        </g>
      ) : (
        <g>
          <path d="M14 40h36l-4 14H18z" fill="#C98A4A" {...S} />
          <path d="M14 40c0-14 8-20 18-20s18 6 18 20z" fill={c} {...S} />
          <path d="M18 34c4 2 8-2 12 0s8 2 12-1" stroke="#fff" strokeWidth="2.2" fill="none" opacity=".75" />
          <circle cx="32" cy="18" r="4" fill={item.color2 ?? '#E0333F'} {...S} strokeWidth={1.4} />
          <path d="M18 46h28" stroke="#5E3A1E" strokeWidth="1.5" />
        </g>
      );
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="dsc-itemart">
      {art}
      {tier > 0 && <Stars n={Math.min(6, tier)} />}
    </svg>
  );
}
