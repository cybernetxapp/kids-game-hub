import type { ExplorerLook } from '../data/rewards';

/** The child's safari explorer, drawn from their chosen look. 120 x 160 box. */
export function Explorer({ look, size = 120, wave = false }: { look: ExplorerLook; size?: number; wave?: boolean }) {
  const { skin, hair, hairStyle, shirt, hat, hatColor, backpack, accessory } = look;
  const INK = '#3B2716';
  return (
    <svg viewBox="0 0 120 160" width={size} height={(size * 160) / 120} className={`lse${wave ? ' lse--wave' : ''}`} aria-hidden="true">
      <ellipse cx={60} cy={154} rx={30} ry={5} fill="#000" opacity={0.12} />
      {/* backpack */}
      <rect x={30} y={78} width={22} height={34} rx={8} fill={backpack} />
      <rect x={33} y={84} width={16} height={10} rx={3} fill="#000" opacity={0.12} />
      {/* legs */}
      <rect x={45} y={118} width={12} height={30} rx={5} fill="#C9A063" />
      <rect x={63} y={118} width={12} height={30} rx={5} fill="#C9A063" />
      <ellipse cx={50} cy={150} rx={10} ry={5} fill="#6D4C41" />
      <ellipse cx={70} cy={150} rx={10} ry={5} fill="#6D4C41" />
      {/* body */}
      <path d="M38 80 Q40 70 60 70 Q80 70 82 80 L84 122 H36 Z" fill={shirt} />
      <rect x={36} y={110} width={48} height={8} fill="#8D6E63" />
      <rect x={56} y={110} width={8} height={8} rx={1} fill="#FFCA28" />
      <path d="M52 72 L60 84 L68 72" stroke="#fff" strokeWidth={3} fill="none" opacity={0.7} />
      {/* arms */}
      <path d="M40 82 Q28 96 32 112" stroke={shirt} strokeWidth={11} strokeLinecap="round" fill="none" />
      <circle cx={32} cy={113} r={6} fill={skin} />
      <g className="lse-arm" style={{ transformOrigin: '80px 82px' }}>
        <path d={wave ? 'M80 82 Q96 70 98 52' : 'M80 82 Q92 96 88 112'} stroke={shirt} strokeWidth={11} strokeLinecap="round" fill="none" />
        <circle cx={wave ? 98 : 88} cy={wave ? 50 : 113} r={6} fill={skin} />
      </g>
      {/* accessory */}
      {accessory === 'binoculars' && (
        <g>
          <path d="M50 72 Q60 92 70 72" stroke={INK} strokeWidth={1.5} fill="none" />
          <rect x={51} y={88} width={8} height={12} rx={3} fill="#37474F" />
          <rect x={61} y={88} width={8} height={12} rx={3} fill="#37474F" />
        </g>
      )}
      {accessory === 'camera' && (
        <g>
          <path d="M48 72 Q60 94 72 72" stroke={INK} strokeWidth={1.5} fill="none" />
          <rect x={50} y={88} width={20} height={13} rx={3} fill="#455A64" />
          <circle cx={60} cy={94.5} r={4} fill="#90CAF9" />
        </g>
      )}
      {accessory === 'compass' && (
        <g>
          <path d="M52 72 Q60 88 68 72" stroke="#FFCA28" strokeWidth={1.5} fill="none" />
          <circle cx={60} cy={92} r={6} fill="#FFCA28" />
          <path d="M60 87 L62 92 L60 97 L58 92 Z" fill="#E53935" />
        </g>
      )}
      {accessory === 'magnifier' && (
        <g>
          <circle cx={98} cy={wave ? 104 : 104} r={9} fill="#E1F5FE" stroke="#8D6E63" strokeWidth={3} />
          <path d="M92 112 L86 120" stroke="#8D6E63" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      {/* head */}
      {hairStyle === 'long' && <path d="M34 44 Q34 20 60 18 Q86 20 86 44 L88 76 Q74 70 60 72 Q46 70 32 76 Z" fill={hair} />}
      {hairStyle === 'braid' && (
        <g fill={hair}>
          <circle cx={86} cy={62} r={6} />
          <circle cx={90} cy={72} r={5.5} />
          <circle cx={92} cy={81} r={5} />
        </g>
      )}
      <rect x={54} y={58} width={12} height={14} fill={skin} />
      <circle cx={60} cy={44} r={24} fill={skin} />
      {hairStyle === 'short' && <path d="M36 42 Q34 18 60 18 Q86 18 84 42 Q74 30 60 32 Q46 30 36 42 Z" fill={hair} />}
      {hairStyle === 'long' && <path d="M36 42 Q36 18 60 18 Q84 18 84 42 Q72 26 60 30 Q48 26 36 42 Z" fill={hair} />}
      {hairStyle === 'braid' && <path d="M36 42 Q36 18 60 18 Q84 18 84 42 Q70 28 58 30 Q46 30 36 42 Z" fill={hair} />}
      {hairStyle === 'buzz' && <path d="M37 38 Q40 20 60 20 Q80 20 83 38 Q72 28 60 28 Q48 28 37 38 Z" fill={hair} opacity={0.9} />}
      {hairStyle === 'curly' && (
        <g fill={hair}>
          {[[40, 32], [48, 24], [58, 20], [68, 22], [77, 28], [83, 38], [37, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} />)}
        </g>
      )}
      {hairStyle === 'puffs' && (
        <g fill={hair}>
          <circle cx={36} cy={24} r={12} />
          <circle cx={84} cy={24} r={12} />
          <path d="M38 40 Q40 22 60 22 Q80 22 82 40 Q72 30 60 30 Q48 30 38 40 Z" />
        </g>
      )}
      <g className="lsa-eye" style={{ transformOrigin: '60px 46px' }}>
        <circle cx={51} cy={46} r={3.2} fill={INK} />
        <circle cx={69} cy={46} r={3.2} fill={INK} />
        <circle cx={52} cy={45} r={1.1} fill="#fff" />
        <circle cx={70} cy={45} r={1.1} fill="#fff" />
      </g>
      <ellipse cx={45} cy={54} rx={4.5} ry={3} fill="#FF7E9D" opacity={0.4} />
      <ellipse cx={75} cy={54} rx={4.5} ry={3} fill="#FF7E9D" opacity={0.4} />
      <path d="M53 55 Q60 61 67 55" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      {/* hat */}
      {hat === 'safari' && (
        <g>
          <ellipse cx={60} cy={30} rx={34} ry={7} fill={hatColor} />
          <path d="M40 30 Q40 10 60 10 Q80 10 80 30 Z" fill={hatColor} />
          <path d="M40 26 Q60 30 80 26 L80 30 Q60 34 40 30 Z" fill="#6D4C41" />
        </g>
      )}
      {hat === 'cap' && (
        <g>
          <path d="M38 32 Q38 14 60 14 Q82 14 82 32 Z" fill={hatColor} />
          <path d="M70 30 Q92 28 98 34 Q84 36 70 34 Z" fill={hatColor} />
          <circle cx={60} cy={15} r={3} fill="#fff" />
        </g>
      )}
      {hat === 'bucket' && (
        <g>
          <path d="M30 34 Q60 26 90 34 L86 38 Q60 32 34 38 Z" fill={hatColor} />
          <path d="M40 32 Q42 12 60 12 Q78 12 80 32 Z" fill={hatColor} />
          <path d="M42 26 Q60 30 78 26" stroke="#fff" strokeWidth={2} fill="none" opacity={0.6} />
        </g>
      )}
    </svg>
  );
}
