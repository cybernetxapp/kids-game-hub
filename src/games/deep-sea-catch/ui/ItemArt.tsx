import { useId } from 'react';
import type { ItemDef } from '../data/equipment';
import { PlaceGearArt } from './PlaceGearArt';

/** Original illustrated artwork for every shop item, drawn as SVG from the item's data. */
export function ItemArt({ item, size = 72 }: { item: ItemDef; size?: number }) {
  const gid = useId().replace(/:/g, '');
  if (item.place && item.place !== 'ocean') return <PlaceGearArt item={item} size={size} />;
  const c = item.color;
  const c2 = item.color2 ?? '#FFFFFF';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="dsc-itemart">
      <defs>
        <linearGradient id={`rb${gid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#FF4F7E" />
          <stop offset=".25" stopColor="#FFB020" />
          <stop offset=".5" stopColor="#3CCB73" />
          <stop offset=".75" stopColor="#3FA2FF" />
          <stop offset="1" stopColor="#B067FF" />
        </linearGradient>
        <radialGradient id={`gl${gid}`}>
          <stop offset="0" stopColor={c} stopOpacity=".8" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      {art(item, c, c2, gid)}
    </svg>
  );
}

function art(item: ItemDef, c: string, c2: string, gid: string) {
  const stroke = { stroke: '#2B1E5C', strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  switch (item.category) {
    case 'line': {
      const tier = ['line-basic', 'line-strong', 'line-deepwater', 'line-reinforced', 'line-abyss', 'line-crystal', 'line-trench'].indexOf(item.id);
      return (
        <g>
          <rect x="14" y="10" width="36" height="8" rx="3" fill="#D9A066" {...stroke} />
          <rect x="14" y="46" width="36" height="8" rx="3" fill="#D9A066" {...stroke} />
          <rect x="18" y="18" width="28" height="28" fill={c} {...stroke} />
          {[22, 27, 32, 37, 42].map((y) => (
            <path key={y} d={`M18 ${y}h28`} stroke="#ffffff" strokeOpacity=".5" strokeWidth="1.5" />
          ))}
          <path d="M46 32c6 2 8 8 6 16" stroke={c} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {Array.from({ length: Math.max(0, tier) }, (_, i) => (
            <circle key={i} cx={20 + i * 4.5} cy="58.5" r="1.8" fill="#FFD43B" stroke="#2B1E5C" strokeWidth=".8" />
          ))}
        </g>
      );
    }
    case 'rod':
      return (
        <g>
          {item.id === 'rod-abyss' && <circle cx="44" cy="20" r="18" fill={`url(#gl${gid})`} />}
          <path d="M12 54L54 10" stroke="#2B1E5C" strokeWidth="7" strokeLinecap="round" />
          <path d="M12 54L54 10" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 44L54 10" stroke={c2} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
          <path d="M10 56l8-8" stroke="#C9A06A" strokeWidth="7" strokeLinecap="round" />
          <circle cx="22" cy="46" r="6" fill="#6F7A8C" {...stroke} />
          <circle cx="22" cy="46" r="2" fill="#fff" />
          <path d="M54 10c2 10 0 20-4 30" stroke="#fff" strokeWidth="1.4" fill="none" strokeDasharray="2 2" />
          {(item.maxSize ?? 2) >= 3 && <path d="M8 18l3-6 3 6-3 2z" fill="#FFD43B" {...stroke} strokeWidth={1.2} />}
          {(item.maxSize ?? 2) >= 4 && <path d="M15 12l3-6 3 6-3 2z" fill="#FFD43B" {...stroke} strokeWidth={1.2} />}
        </g>
      );
    case 'sinker':
      return (
        <g>
          {item.id === 'sinker-comet' && <path d="M22 8c-4 8-8 14-6 22M32 4c-2 8-4 14-2 22M42 8c2 8 6 14 4 22" stroke="#FFE680" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />}
          <path d="M32 6v10" stroke="#fff" strokeWidth="2" />
          <circle cx="32" cy="16" r="3" fill="none" stroke="#2B1E5C" strokeWidth="2" />
          {item.id === 'sinker-torpedo' ? (
            <path d="M32 19c7 4 9 14 9 22s-4 15-9 17c-5-2-9-9-9-17s2-18 9-22z" fill={c} {...stroke} />
          ) : (
            <path d="M32 19c10 8 14 16 14 24a14 14 0 01-28 0c0-8 4-16 14-24z" fill={c} {...stroke} />
          )}
          <ellipse cx="27" cy="38" rx="3" ry="6" fill="#fff" opacity=".35" />
        </g>
      );
    case 'hook':
      if (item.id === 'hook-magnet')
        return (
          <g>
            <path d="M18 14v18a14 14 0 0028 0V14" stroke="#2B1E5C" strokeWidth="13" fill="none" />
            <path d="M18 14v18a14 14 0 0028 0V14" stroke={c} strokeWidth="9" fill="none" />
            <path d="M18 12v8M46 12v8" stroke="#E8ECF2" strokeWidth="9" />
            <path d="M8 40l4 2M56 40l-4 2M12 52l4-2M52 52l-4-2" stroke="#FFD43B" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      if (item.id === 'hook-star')
        return (
          <g>
            <circle cx="32" cy="34" r="26" fill={`url(#gl${gid})`} />
            <path d="M32 10l6.5 14 15 1.6-11.3 10 3.3 15-13.5-7.8-13.5 7.8 3.3-15-11.3-10 15-1.6z" fill={c} {...stroke} />
          </g>
        );
      return (
        <g>
          <path d="M36 6v30a10 10 0 01-20 0v-6l6 5" stroke="#2B1E5C" strokeWidth={item.id === 'hook-wide' ? 9 : 7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 6v30a10 10 0 01-20 0v-6l6 5" stroke={c} strokeWidth={item.id === 'hook-wide' ? 5.5 : 4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36" cy="6" r="3" fill="none" stroke="#2B1E5C" strokeWidth="2" />
          {item.id !== 'hook-basic' && <path d="M46 16l3-3M48 24h4M46 32l3 3" stroke="#FFD43B" strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      );
    case 'bait':
      if (item.id === 'bait-basic')
        return (
          <g>
            <path d="M12 40c6-10 12 4 18-6s12 2 18-8" stroke="#2B1E5C" strokeWidth="11" fill="none" strokeLinecap="round" />
            <path d="M12 40c6-10 12 4 18-6s12 2 18-8" stroke={c} strokeWidth="7.5" fill="none" strokeLinecap="round" />
            <circle cx="47" cy="26" r="1.5" fill="#2B1E5C" />
          </g>
        );
      return (
        <g>
          {item.id !== 'bait-tropical' && <circle cx="32" cy="34" r="26" fill={`url(#gl${gid})`} />}
          <path d="M20 22h24l-3 34H23z" fill="#fff" {...stroke} />
          <rect x="18" y="14" width="28" height="9" rx="3" fill={item.color2 ?? c} {...stroke} />
          <circle cx="32" cy="40" r="9" fill={c} {...stroke} strokeWidth={1.5} />
          {item.id === 'bait-tropical' && <path d="M29 36c2-3 6-3 7 0M30 42h4" stroke="#2B1E5C" strokeWidth="1.5" fill="none" />}
          {item.id !== 'bait-tropical' && <path d="M32 33l1.8 4.5 4.6.3-3.6 3 1.2 4.6-4-2.6-4 2.6 1.2-4.6-3.6-3 4.6-.3z" fill="#fff" />}
        </g>
      );
    case 'gadget':
      switch (item.id) {
        case 'gadget-fins':
          return (
            <g>
              <path d="M32 14c10 8 12 20 8 34-6-4-10-4-16 0-4-14-2-26 8-34z" fill="#C9D3DD" {...stroke} />
              <path d="M24 30C14 30 8 38 8 48c6-4 12-6 16-4zM40 30c10 0 16 8 16 18-6-4-12-6-16-4z" fill={c} {...stroke} />
            </g>
          );
        case 'gadget-shield':
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill={c} fillOpacity=".3" stroke={c} strokeWidth="3" />
              <ellipse cx="24" cy="22" rx="7" ry="4" fill="#fff" opacity=".8" transform="rotate(-30 24 22)" />
              <circle cx="40" cy="42" r="3" fill="#fff" opacity=".6" />
            </g>
          );
        case 'gadget-sonar':
          return (
            <g>
              <rect x="10" y="10" width="44" height="44" rx="10" fill="#14324A" {...stroke} />
              <circle cx="32" cy="32" r="16" fill="none" stroke={c} strokeWidth="2" opacity=".6" />
              <circle cx="32" cy="32" r="8" fill="none" stroke={c} strokeWidth="2" />
              <path d="M32 32l14-8" stroke={c} strokeWidth="3" strokeLinecap="round" />
              <circle cx="42" cy="40" r="3" fill="#FFD43B" />
              <circle cx="22" cy="24" r="2.5" fill="#FF4FB0" />
            </g>
          );
        case 'gadget-scanner':
          return (
            <g>
              <rect x="12" y="8" width="40" height="48" rx="8" fill="#2B1E5C" />
              <rect x="17" y="13" width="30" height="30" rx="4" fill="#5C8BFF" />
              <rect x="17" y="13" width="30" height="10" fill="#43D3F2" />
              <rect x="17" y="23" width="30" height="10" fill="#1477BF" />
              <rect x="17" y="33" width="30" height="10" fill="#0B3D78" />
              <path d="M38 18l4 4-4 4" stroke="#fff" strokeWidth="2" fill="none" />
              <circle cx="32" cy="50" r="3" fill={c} />
            </g>
          );
        default:
          return (
            <g>
              <circle cx="32" cy="32" r="20" fill={c} {...stroke} />
              <circle cx="32" cy="32" r="12" fill="#fff" opacity=".4" />
              <circle cx="32" cy="32" r="5" fill="#2B1E5C" />
              <path d="M32 32L46 18" stroke="#2B1E5C" strokeWidth="4" strokeLinecap="round" />
              <circle cx="48" cy="16" r="5" fill="#FF4F5E" {...stroke} />
            </g>
          );
      }
    case 'boat':
      return (
        <g>
          <rect x="16" y="20" width="14" height="14" rx="2" fill="#FFF6E6" {...stroke} />
          <path d="M6 34h50l-6 14H14z" fill={c} {...stroke} />
          <path d="M8 38h46" stroke={c2} strokeWidth="3" />
          <path d="M4 52c4-3 8 3 12 0s8 3 12 0 8 3 12 0 8 3 12 0 8 3 8 0" stroke="#43D3F2" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'lineColor':
      return (
        <g>
          <path d="M14 46c-6-16 8-30 22-24s10 26-4 22-6-18 4-14" stroke="#2B1E5C" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M14 46c-6-16 8-30 22-24s10 26-4 22-6-18 4-14" stroke={item.id === 'linec-rainbow' ? `url(#rb${gid})` : c} strokeWidth="5" fill="none" strokeLinecap="round" />
          {item.id === 'linec-glow' && <circle cx="32" cy="34" r="22" fill={`url(#gl${gid})`} />}
        </g>
      );
    case 'deco':
      switch (item.id) {
        case 'deco-flag':
          return (
            <g>
              <path d="M18 8v50" stroke="#5A4632" strokeWidth="4" strokeLinecap="round" />
              <path d="M20 10c10 0 14 6 26 4-4 6-4 10 0 16-12 2-16-4-26-4z" fill={c} {...stroke} />
              <circle cx="32" cy="19" r="3" fill="#FFE04D" />
            </g>
          );
        case 'deco-flowers':
          return (
            <g>
              <path d="M18 40h28l-4 18H22z" fill="#D9783B" {...stroke} />
              <path d="M32 40V24" stroke="#3CCB73" strokeWidth="3" />
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={32 + Math.cos((a * Math.PI) / 180) * 7} cy={18 + Math.sin((a * Math.PI) / 180) * 7} r="5" fill={c} />
              ))}
              <circle cx="32" cy="18" r="4" fill="#FFE04D" />
            </g>
          );
        case 'deco-buoy':
          return (
            <g>
              <circle cx="32" cy="32" r="20" fill="none" stroke="#2B1E5C" strokeWidth="14" />
              <circle cx="32" cy="32" r="20" fill="none" stroke="#fff" strokeWidth="10" />
              <circle cx="32" cy="32" r="20" fill="none" stroke={c} strokeWidth="10" strokeDasharray="15.7 15.7" />
            </g>
          );
        case 'deco-lantern':
          return (
            <g>
              <circle cx="32" cy="36" r="24" fill={`url(#gl${gid})`} />
              <path d="M32 6v8" stroke="#3A3A4A" strokeWidth="3" />
              <rect x="22" y="14" width="20" height="5" rx="2" fill="#3A3A4A" />
              <rect x="24" y="19" width="16" height="26" rx="5" fill={c} {...stroke} />
              <rect x="22" y="45" width="20" height="5" rx="2" fill="#3A3A4A" />
            </g>
          );
        case 'deco-lights':
          return (
            <g>
              <path d="M6 18c14 16 38 16 52 0" stroke="#3A3A4A" strokeWidth="2" fill="none" />
              {['#FF4F5E', '#FFE04D', '#3CCB73', '#3FA2FF', '#B067FF'].map((col, i) => (
                <circle key={col} cx={12 + i * 10} cy={24 + (i === 0 || i === 4 ? -2 : i === 2 ? 4 : 2)} r="4.5" fill={col} stroke="#2B1E5C" strokeWidth="1" />
              ))}
            </g>
          );
        default:
          return (
            <g>
              {[16, 28, 40].map((y) => (
                <rect key={y} x="10" y={y} width="44" height="10" rx="3" fill="#D9A066" {...stroke} />
              ))}
            </g>
          );
      }
    case 'hat':
      switch (item.id) {
        case 'hat-cap':
          return (
            <g>
              <path d="M12 38a20 18 0 0140 0z" fill={c} {...stroke} />
              <rect x="12" y="36" width="40" height="5" fill="#fff" {...stroke} strokeWidth={1.5} />
              <path d="M44 40c8 0 12 2 12 4H40z" fill="#1B2848" {...stroke} />
              <circle cx="32" cy="28" r="3.5" fill="#FFD43B" />
            </g>
          );
        case 'hat-sun':
          return (
            <g>
              <ellipse cx="32" cy="40" rx="28" ry="7" fill={c} {...stroke} />
              <path d="M18 40a14 14 0 0128 0z" fill={c} {...stroke} />
              <rect x="18" y="34" width="28" height="5" fill="#FF7AA8" />
            </g>
          );
        case 'hat-beanie':
          return (
            <g>
              <path d="M14 42a18 20 0 0136 0z" fill={c} {...stroke} />
              <rect x="12" y="38" width="40" height="9" rx="3" fill="#2A9E58" {...stroke} />
              <circle cx="32" cy="18" r="6" fill="#fff" {...stroke} />
            </g>
          );
        case 'hat-pirate':
          return (
            <g>
              <path d="M6 42c10-26 42-26 52 0-16-6-36-6-52 0z" fill={c} {...stroke} />
              <circle cx="32" cy="28" r="4" fill="#fff" />
              <path d="M10 40c14-5 30-5 44 0" stroke="#FFD43B" strokeWidth="2" fill="none" />
            </g>
          );
        case 'hat-diver':
          return (
            <g>
              <circle cx="32" cy="30" r="20" fill="#C8F0FF" fillOpacity=".5" stroke={c} strokeWidth="5" />
              <rect x="18" y="48" width="28" height="8" rx="3" fill={c} {...stroke} />
              <ellipse cx="25" cy="22" rx="5" ry="3" fill="#fff" opacity=".7" transform="rotate(-30 25 22)" />
            </g>
          );
        default:
          return (
            <g>
              <path d="M12 46l-2-26 12 10 10-16 10 16 12-10-2 26z" fill={c} {...stroke} />
              <circle cx="22" cy="40" r="3" fill="#FF4F7E" />
              <circle cx="32" cy="40" r="3" fill="#3FA2FF" />
              <circle cx="42" cy="40" r="3" fill="#3CCB73" />
            </g>
          );
      }
  }
}
