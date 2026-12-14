import { useId } from 'react';
import type { ExplorerLook } from '../data/rewards';

const INK = '#3B2716';

/** The child's safari explorer, drawn from their chosen look. 120 x 160 box. */
export function Explorer({ look, size = 120, wave = false }: { look: ExplorerLook; size?: number; wave?: boolean }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { skin, hair, hairStyle, shirt, hat, hatColor, backpack, accessory } = look;
  const shade = (o: number) => ({ fill: '#2A1206', opacity: o });
  const under = hat !== 'none';
  return (
    <svg viewBox="0 0 120 160" width={size} height={(size * 160) / 120} className={`lse${wave ? ' lse--wave' : ''}`} aria-hidden="true">
      <defs>
        <clipPath id={u + 's'}><path d="M42 80 Q60 74 78 80 Q84 100 82 118 H38 Q36 100 42 80Z" /></clipPath>
        <clipPath id={u + 'f'}><path d="M60 20 C77 20 86 32 86 46 C86 62 74 71 60 71 C46 71 34 62 34 46 C34 32 43 20 60 20Z" /></clipPath>
      </defs>
      <ellipse cx={60} cy={154} rx={32} ry={5} fill="#000" opacity={0.14} />
      {/* backpack */}
      <path d="M28 84 Q28 76 38 76 H50 V114 H36 Q28 114 28 106Z" fill={backpack} /><path d="M28 98 H44 V114 H36 Q28 114 28 106Z" {...shade(0.18)} /><rect x={25} y={76} width={22} height={7} rx={3.5} fill="#F3E3BF" /><path d="M29 76 v7 M41 76 v7" stroke="#C0A778" strokeWidth={1.6} />
      {/* hair behind */}
      {hairStyle === 'long' && <path d="M33 44 C28 62 32 78 30 88 Q42 94 46 84 H74 Q78 94 90 88 C88 78 92 62 87 44Z" fill={hair} />}
      {hairStyle === 'braid' && <g fill={hair}><path d="M78 56 C92 60 92 70 90 74 C98 80 92 88 90 90 C94 96 90 102 86 104 C80 98 82 92 84 88 C78 84 80 76 83 72 C76 70 74 62 78 56Z" /><path d="M84 73 q4 2 8 1 M84 89 q4 1 7 0" stroke="#fff" strokeWidth={1.4} opacity={0.35} fill="none" /><rect x={83} y={98} width={8} height={4} rx={2} fill={shirt} /></g>}
      {hairStyle === 'puffs' && <g fill={hair}><path d="M36 34 C20 40 16 24 22 18 C20 8 34 4 40 12 C50 12 50 28 36 34Z M84 34 C100 40 104 24 98 18 C100 8 86 4 80 12 C70 12 70 28 84 34Z" /><path d="M25 18 q3 -6 9 -6 M85 12 q7 -1 10 6" stroke="#fff" strokeWidth={2} opacity={0.2} fill="none" strokeLinecap="round" /></g>}
      {/* legs: shorts, socks and boots */}
      <path d="M46 126 H57 V140 H47Z M63 126 H74 L73 140 H63Z" fill={skin} /><path d="M46.5 137 H57.5 V147 H46.5Z M62.5 137 H73.5 V147 H62.5Z" fill="#F7EBD0" /><path d="M46.5 140 H57.5 M62.5 140 H73.5" stroke={shirt} strokeWidth={2} />
      <path d="M46 144 H58 V153 Q58 155 55 155 H42 Q39 155 40 151 Q41 148 46 147Z M74 144 H62 V153 Q62 155 65 155 H78 Q81 155 80 151 Q79 148 74 147Z" fill="#8A5A38" /><path d="M40 152 H58 V153 Q58 155 55 155 H42 Q39.5 155 40 152Z M80 152 H62 V153 Q62 155 65 155 H78 Q80.5 155 80 152Z" fill="#4F3020" />
      <path d="M38 112 H82 L80 131 Q71 134 62 131 L60 122 L58 131 Q49 134 40 131Z" fill="#CBA368" /><path d="M60 114 V122 M40 127 Q49 130 58 127 M62 127 Q71 130 80 127" stroke="#A67F48" strokeWidth={1.5} fill="none" />
      {/* arm behind, shirt */}
      <path d="M43 83 C34 88 31 98 32 107" stroke={shirt} strokeWidth={11} strokeLinecap="round" fill="none" /><path d="M32 104 L32.5 112" stroke={skin} strokeWidth={8.5} strokeLinecap="round" /><circle cx={32.5} cy={114} r={5.4} fill={skin} /><path d="M27 103 Q32 106 38 103.5" stroke="#2A1206" opacity={0.2} strokeWidth={2} fill="none" />
      <rect x={54} y={66} width={12} height={14} fill={skin} /><rect x={54} y={69} width={12} height={6} {...shade(0.16)} />
      <path d="M42 80 Q60 74 78 80 Q84 100 82 118 H38 Q36 100 42 80Z" fill={shirt} />
      <g clipPath={`url(#${u}s)`}><path d="M72 74 Q80 98 76 120 H90 V74Z" {...shade(0.13)} /><path d="M36 74 H48 Q42 92 43 118 H34Z" fill="#fff" opacity={0.16} /></g>
      <path d="M60 80 V110" stroke="#2A1206" strokeWidth={1.3} opacity={0.25} />{[90, 99].map((y) => <circle key={y} cx={60} cy={y} r={1.4} fill="#fff" opacity={0.85} />)}
      <path d="M44 93 h10 v7 q-5 3 -10 0z M66 93 h10 v7 q-5 3 -10 0z" fill="#fff" opacity={0.25} /><path d="M44 94.5 h10 M66 94.5 h10" stroke="#2A1206" strokeWidth={1.3} opacity={0.25} />
      <path d="M52 76 L60 84 L52 89 L46 79Z M68 76 L60 84 L68 89 L74 79Z" fill="#fff" opacity={0.6} /><path d="M50 75 Q60 86 70 75 L67 83 Q60 88 53 83Z" fill="#EF5350" /><circle cx={60} cy={84} r={2.6} fill="#C62828" />
      <path d="M37.5 110 Q60 115 82.5 110 V116 Q60 121 37.5 116Z" fill="#7A4E30" /><rect x={55.5} y={111.5} width={9} height={7.5} rx={1.8} fill="#FFCA45" /><rect x={58} y={113.5} width={4} height={3.5} rx={0.8} fill="#7A4E30" />
      <path d="M42 79 Q39 95 40 110" stroke={backpack} strokeWidth={4} fill="none" /><path d="M42 79 Q39 95 40 110" stroke="#2A1206" strokeWidth={4} fill="none" opacity={0.12} />
      {/* gadgets */}
      {accessory === 'binoculars' && <g><path d="M49 78 Q54 92 56 95 M71 78 Q66 92 64 95" stroke={INK} strokeWidth={1.5} fill="none" /><rect x={50} y={94} width={9} height={14} rx={3.5} fill="#3E4F5A" /><rect x={61} y={94} width={9} height={14} rx={3.5} fill="#3E4F5A" /><rect x={57} y={97} width={6} height={5} fill="#5F7480" /><ellipse cx={54.5} cy={107} rx={3.6} ry={2} fill="#A8DAF5" /><ellipse cx={65.5} cy={107} rx={3.6} ry={2} fill="#A8DAF5" /><path d="M52.5 97 v5 M63.5 97 v5" stroke="#8FA3AE" strokeWidth={1.4} strokeLinecap="round" /></g>}
      {accessory === 'camera' && <g><path d="M48 78 Q50 92 51 95 M72 78 Q70 92 69 95" stroke={INK} strokeWidth={1.5} fill="none" /><rect x={55} y={91} width={10} height={5} rx={1.5} fill="#2F3D46" /><rect x={48} y={94} width={24} height={15} rx={3.5} fill="#4A5C67" /><path d="M48 99 H72" stroke="#F3E3BF" strokeWidth={2} /><circle cx={60} cy={101.5} r={5.6} fill="#26333B" /><circle cx={60} cy={101.5} r={3.6} fill="#7CC3EE" /><circle cx={58.8} cy={100.2} r={1.2} fill="#fff" /><circle cx={69} cy={96.8} r={1.2} fill="#FFCA45" /></g>}
      {accessory === 'compass' && <g><path d="M50 78 Q58 92 60 94 Q62 92 70 78" stroke="#D99A1E" strokeWidth={1.5} fill="none" /><circle cx={60} cy={100} r={7.5} fill="#E5A92B" /><circle cx={60} cy={100} r={5.6} fill="#FFF9E6" /><path d="M60 95.5 L61.8 100 H58.2Z" fill="#E53935" /><path d="M60 104.5 L61.8 100 H58.2Z" fill="#54656F" /></g>}
      {/* waving arm */}
      <g className="lse-arm" style={{ transformOrigin: '79px 85px' }}>
        <path d={wave ? 'M78 85 C90 84 96 72 97 62' : 'M77 83 C86 88 89 98 88 107'} stroke={shirt} strokeWidth={11} strokeLinecap="round" fill="none" />
        {wave ? <><path d="M97 63 L98 55" stroke={skin} strokeWidth={8.5} strokeLinecap="round" /><path d="M93 54 C92 48 94 46 95 49 L95.5 44 Q97 41 98.5 44 L99 43.5 Q101 41.5 102 45 L102.5 46 Q105 45 104.5 50 C104 57 94 58 93 54Z" fill={skin} /></> : <><path d="M88 104 L87.5 112" stroke={skin} strokeWidth={8.5} strokeLinecap="round" /><circle cx={87.5} cy={114} r={5.4} fill={skin} /></>}
      </g>
      {accessory === 'magnifier' && <g><path d="M33 116 L29 126" stroke="#8A5A38" strokeWidth={4.5} strokeLinecap="round" /><circle cx={25} cy={133} r={8.5} fill="#D9F1FC" opacity={0.95} stroke="#E5A92B" strokeWidth={3} /><path d="M21 131 Q22 128 25 127.5" stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" /></g>}
      {/* head */}
      <circle cx={34} cy={49} r={5} fill={skin} /><circle cx={86} cy={49} r={5} fill={skin} /><circle cx={34} cy={49} r={2.4} {...shade(0.14)} /><circle cx={86} cy={49} r={2.4} {...shade(0.14)} />
      <path d="M60 20 C77 20 86 32 86 46 C86 62 74 71 60 71 C46 71 34 62 34 46 C34 32 43 20 60 20Z" fill={skin} />
      <g clipPath={`url(#${u}f)`}><path d="M34 56 Q60 78 86 56 V74 H34Z" {...shade(0.07)} />{under && <path d="M32 18 H88 V38 Q60 45 32 38Z" {...shade(0.12)} />}</g>
      <ellipse cx={43} cy={57} rx={5.5} ry={3.6} fill="#FF6F8E" opacity={0.38} /><ellipse cx={77} cy={57} rx={5.5} ry={3.6} fill="#FF6F8E" opacity={0.38} />
      <g className="lsa-eye" style={{ transformOrigin: '60px 48px' }}>{[49.5, 70.5].map((x) => <g key={x}><ellipse cx={x} cy={48} rx={4.3} ry={5.2} fill="#24170E" /><path d={`M${x - 3.2} 49 A3.3 4 0 0 0 ${x + 3.2} 49 Q${x} 51 ${x - 3.2} 49Z`} fill="#8A5A30" /><circle cx={x + 1.4} cy={46} r={1.7} fill="#fff" /><circle cx={x - 1.5} cy={50.4} r={0.8} fill="#fff" opacity={0.85} /></g>)}</g>
      <path d="M44.5 40.5 Q49 38 53.5 40 M66.5 40 Q71 38 75.5 40.5" stroke={hair} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <path d="M58.5 54 Q60 55.5 61.5 54" stroke="#2A1206" opacity={0.35} strokeWidth={1.8} strokeLinecap="round" fill="none" /><path d="M52.5 59 Q60 68 67.5 59 Q60 61 52.5 59Z" fill="#8C2F39" /><path d="M55.5 60.2 Q60 61.5 64.5 60.2 L63.5 62 Q60 63 56.5 62Z" fill="#fff" /><path d="M51.5 58.5 Q60 61 68.5 58.5" stroke={INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      {/* hair in front */}
      {hairStyle === 'short' && <path d="M33 48 C30 26 42 15 60 15 C79 15 90 27 87 48 C84 44 83 40 82 36 C74 38 66 35 62 30 C56 36 46 38 39 37 C37 41 36 45 33 48Z" fill={hair} />}
      {(hairStyle === 'long' || hairStyle === 'braid') && <path d="M32 54 C29 27 42 15 60 15 C78 15 91 27 88 54 C84 48 83 42 82 37 C72 37 60 33 54 27 C50 34 44 38 38 40 C37 45 36 50 32 54Z" fill={hair} />}
      {hairStyle === 'buzz' && <path d="M34 42 C33 26 44 17 60 17 C76 17 87 26 86 42 C82 34 80 31 76 30 Q60 26 44 30 C40 31 38 34 34 42Z" fill={hair} opacity={0.88} />}
      {hairStyle === 'curly' && <path d="M32 50 C24 46 26 36 32 35 C28 26 36 19 42 21 C44 11 56 10 60 15 C66 9 78 12 79 21 C87 20 93 28 88 35 C95 38 95 47 88 50 C85 46 85 42 84 39 C78 42 74 38 73 35 C68 39 62 37 60 33 C56 38 50 38 47 35 C45 40 40 41 36 39 C35 43 35 47 32 50Z" fill={hair} />}
      {hairStyle === 'puffs' && <path d="M34 42 C34 25 44 17 60 17 C76 17 86 25 86 42 C80 34 72 31 60 24 C48 31 40 34 34 42Z" fill={hair} />}
      {!under && hairStyle !== 'buzz' && <path d="M43 25 Q50 19 59 19" stroke="#fff" strokeWidth={3} opacity={0.25} strokeLinecap="round" fill="none" />}
      {/* hats */}
      {hat === 'safari' && <g><path d="M22 33 C26 25 44 28 60 28 C76 28 94 25 98 33 C96 40 76 39 60 39 C44 39 24 40 22 33Z" fill={hatColor} /><path d="M22 33 C30 37 46 36 60 36 C74 36 90 37 98 33 C96 40 76 39 60 39 C44 39 24 40 22 33Z" {...shade(0.18)} /><path d="M37 31 C37 12 46 6 54 8 Q60 11 66 8 C74 6 83 12 83 31 Q60 36 37 31Z" fill={hatColor} /><path d="M37.5 25 Q60 31 82.5 25 L83 31 Q60 36 37 31Z" fill="#7A4E30" /><path d="M44 21 Q45 13 51 12" stroke="#fff" strokeWidth={3} opacity={0.35} strokeLinecap="round" fill="none" /></g>}
      {hat === 'cap' && <g><path d="M35 35 C34 15 46 9 60 9 C75 9 86 16 85 35 Q60 28 35 35Z" fill={hatColor} /><path d="M60 9 Q74 18 74 31 M60 9 Q47 18 46 32" stroke="#2A1206" opacity={0.2} strokeWidth={1.5} fill="none" /><path d="M54 32 C70 28 92 30 101 38 C94 43 74 39 56 38Z" fill={hatColor} /><path d="M56 38 C74 39 94 43 101 38 C92 35 72 34 55 35Z" {...shade(0.22)} /><circle cx={60} cy={9.5} r={2.8} fill="#fff" /><path d="M42 21 Q46 14 53 13" stroke="#fff" strokeWidth={3} opacity={0.35} strokeLinecap="round" fill="none" /></g>}
      {hat === 'bucket' && <g><path d="M39 30 C39 14 45 8 60 8 C75 8 81 14 81 30Z" fill={hatColor} /><path d="M39 26 Q60 22 81 26 L92 37 Q60 30 28 37Z" fill={hatColor} /><path d="M30 35 Q60 28 90 35 L92 37 Q60 31 28 37Z" {...shade(0.2)} /><path d="M39.5 24 Q60 19.5 80.5 24" stroke="#fff" strokeWidth={2.5} opacity={0.55} fill="none" /><path d="M45 17 Q48 12 54 11" stroke="#fff" strokeWidth={2.6} opacity={0.35} strokeLinecap="round" fill="none" /></g>}
    </svg>
  );
}
