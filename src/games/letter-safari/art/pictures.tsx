import type { ReactNode } from 'react';
import { AnimalArt, ANIMAL_ART_IDS } from './animals';

/**
 * Pictures for every word that is not one of the 26 safari animals: clear, single objects with
 * no background, so each one can only be read one way (a ball is a ball, not a "toy").
 * Drawn in a 100 x 100 box. Add a new word's picture here under the word's `picture` id.
 */

const INK = '#3B2716';
const eye = (x: number, y: number, r = 3) => (
  <g className="lsa-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
    <circle cx={x} cy={y} r={r} fill="#24170E" />
    <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#fff" />
  </g>
);
const smile = (d: string) => <path d={d} stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />;

const P: Record<string, () => ReactNode> = {
  apple: () => (
    <>
      <path d="M50 30 Q30 18 18 36 Q8 62 28 82 Q40 92 50 86 Q60 92 72 82 Q92 62 82 36 Q70 18 50 30 Z" fill="#E53935" />
      <path d="M28 42 Q30 34 38 32" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.7} />
      <path d="M50 30 Q50 18 56 12" stroke="#6D4C2F" strokeWidth={4} strokeLinecap="round" fill="none" />
      <path d="M54 22 Q68 10 78 18 Q68 28 54 22 Z" fill="#5DB34A" />
    </>
  ),
  anchor: () => (
    <g stroke="#4A6274" strokeWidth={7} strokeLinecap="round" fill="none">
      <circle cx={50} cy={18} r={7} />
      <path d="M50 25 V86" />
      <path d="M34 40 H66" />
      <path d="M16 62 Q22 86 50 86 Q78 86 84 62" />
      <path d="M10 66 L16 58 L24 66 M76 66 L84 58 L90 66" strokeWidth={5} />
    </g>
  ),
  ball: () => (
    <>
      <circle cx={50} cy={52} r={36} fill="#FFCA28" />
      <path d="M50 16 Q30 52 50 88" stroke="#E53935" strokeWidth={8} fill="none" />
      <path d="M14 52 Q50 36 86 52" stroke="#1E88E5" strokeWidth={8} fill="none" />
      <circle cx={36} cy={36} r={6} fill="#fff" opacity={0.6} />
    </>
  ),
  bus: () => (
    <>
      <rect x={8} y={26} width={84} height={50} rx={10} fill="#FFB300" />
      <rect x={14} y={32} width={18} height={18} rx={3} fill="#BDE3F8" />
      <rect x={36} y={32} width={18} height={18} rx={3} fill="#BDE3F8" />
      <rect x={58} y={32} width={18} height={18} rx={3} fill="#BDE3F8" />
      <rect x={80} y={32} width={10} height={30} rx={2} fill="#BDE3F8" />
      <rect x={8} y={58} width={84} height={5} fill="#E65100" />
      <circle cx={28} cy={78} r={9} fill="#37474F" />
      <circle cx={72} cy={78} r={9} fill="#37474F" />
      <circle cx={28} cy={78} r={4} fill="#B0BEC5" />
      <circle cx={72} cy={78} r={4} fill="#B0BEC5" />
    </>
  ),
  cat: () => (
    <>
      <path d="M62 86 Q92 86 86 58" stroke="#F0A54A" strokeWidth={7} fill="none" strokeLinecap="round" />
      <ellipse cx={50} cy={72} rx={22} ry={18} fill="#F5B562" />
      <path d="M26 30 L30 8 L44 24 Z M74 30 L70 8 L56 24 Z" fill="#F5B562" />
      <path d="M30 24 L31 14 L39 22 Z M70 24 L69 14 L61 22 Z" fill="#F7A6B8" />
      <circle cx={50} cy={40} r={24} fill="#F5B562" />
      <path d="M40 22 l3 7 M50 18 v8 M60 22 l-3 7" stroke="#D9852E" strokeWidth={3} strokeLinecap="round" />
      {eye(41, 40)}
      {eye(59, 40)}
      <path d="M47 47 h6 l-3 3z" fill="#F07A98" />
      {smile('M44 52 Q47 55 50 52 Q53 55 56 52')}
      <path d="M36 48 h-14 M36 52 h-12 M64 48 h14 M64 52 h12" stroke="#8A6A4A" strokeWidth={1.3} />
    </>
  ),
  cup: () => (
    <>
      <path d="M18 34 H74 L68 82 Q66 90 58 90 H34 Q26 90 24 82 Z" fill="#42A5F5" />
      <path d="M72 44 Q92 44 90 60 Q88 74 70 72" stroke="#42A5F5" strokeWidth={7} fill="none" />
      <ellipse cx={46} cy={34} rx={28} ry={6} fill="#1E88E5" />
      <path d="M34 24 Q30 16 36 10 M48 24 Q44 14 50 8" stroke="#B0BEC5" strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  ),
  city: () => (
    <>
      <rect x={6} y={40} width={22} height={52} fill="#7E57C2" />
      <rect x={30} y={18} width={24} height={74} fill="#42A5F5" />
      <rect x={56} y={32} width={18} height={60} fill="#26A69A" />
      <rect x={76} y={50} width={18} height={42} fill="#FF7043" />
      {[0, 1, 2, 3, 4, 5].map((r) => [34, 44].map((x) => <rect key={`${r}-${x}`} x={x} y={24 + r * 11} width={6} height={6} fill="#FFF59D" />))}
      {[0, 1, 2, 3].map((r) => <rect key={r} x={11} y={46 + r * 11} width={12} height={5} fill="#FFF59D" />)}
      {[0, 1, 2, 3, 4].map((r) => <rect key={r} x={61} y={38 + r * 10} width={8} height={5} fill="#FFF59D" />)}
      <rect x={0} y={90} width={100} height={6} fill="#78909C" />
    </>
  ),
  dog: () => (
    <>
      <ellipse cx={52} cy={74} rx={26} ry={16} fill="#C68B59" />
      <path d="M76 70 Q90 60 88 50" stroke="#C68B59" strokeWidth={6} fill="none" strokeLinecap="round" />
      <rect x={32} y={80} width={9} height={14} rx={4} fill="#B07746" />
      <rect x={62} y={80} width={9} height={14} rx={4} fill="#B07746" />
      <circle cx={38} cy={42} r={22} fill="#D79D69" />
      <ellipse cx={20} cy={42} rx={8} ry={16} fill="#7A4E2D" />
      <ellipse cx={56} cy={42} rx={8} ry={16} fill="#7A4E2D" />
      <ellipse cx={38} cy={52} rx={11} ry={8} fill="#F0D2B0" />
      <ellipse cx={38} cy={47} rx={4} ry={3} fill={INK} />
      {eye(31, 38)}
      {eye(45, 38)}
      {smile('M33 54 Q38 58 43 54')}
    </>
  ),
  duck: () => (
    <>
      <path d="M14 60 Q16 86 50 86 Q82 86 86 64 Q70 70 60 60 Z" fill="#FFD54F" />
      <ellipse cx={46} cy={66} rx={30} ry={18} fill="#FFE082" />
      <path d="M30 60 Q44 52 54 66 Q40 72 30 60 Z" fill="#FFCA28" />
      <circle cx={68} cy={38} r={18} fill="#FFE082" />
      <path d="M82 38 Q98 40 96 46 Q90 50 80 46 Z" fill="#FB8C00" />
      {eye(70, 34)}
    </>
  ),
  egg: () => (
    <>
      <path d="M50 10 Q22 12 20 56 Q20 90 50 90 Q80 90 80 56 Q78 12 50 10 Z" fill="#FFF8E7" stroke="#E8D9B5" strokeWidth={3} />
      <ellipse cx={38} cy={34} rx={6} ry={10} fill="#fff" />
    </>
  ),
  fish: () => (
    <>
      <path d="M22 50 L4 32 L8 50 L4 68 Z" fill="#FF8A65" />
      <ellipse cx={52} cy={50} rx={34} ry={22} fill="#FFA726" />
      <path d="M44 30 Q52 18 62 30 Z" fill="#FF8A65" />
      <path d="M40 34 Q34 50 40 66 M52 30 Q46 50 52 70" stroke="#FB8C00" strokeWidth={3} fill="none" />
      {eye(70, 46, 4)}
      {smile('M78 56 Q82 58 84 54')}
    </>
  ),
  fan: () => (
    <>
      <rect x={46} y={56} width={8} height={30} fill="#78909C" />
      <rect x={30} y={84} width={40} height={8} rx={4} fill="#607D8B" />
      <circle cx={50} cy={40} r={30} fill="#E3F2FD" stroke="#90A4AE" strokeWidth={3} />
      {[0, 120, 240].map((a) => (
        <ellipse key={a} cx={50} cy={26} rx={8} ry={14} fill="#4FC3F7" transform={`rotate(${a} 50 40)`} />
      ))}
      <circle cx={50} cy={40} r={5} fill="#546E7A" />
    </>
  ),
  goat: () => (
    <>
      <ellipse cx={46} cy={66} rx={28} ry={16} fill="#EFEBE9" />
      <rect x={26} y={74} width={7} height={18} rx={3} fill="#D7CCC8" />
      <rect x={58} y={74} width={7} height={18} rx={3} fill="#D7CCC8" />
      <path d="M62 36 Q58 18 66 10 M74 36 Q76 18 86 12" stroke="#A1887F" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M58 40 Q60 26 72 28 Q86 30 88 46 Q88 58 76 60 Q62 58 58 40 Z" fill="#F5F5F5" />
      <path d="M74 58 Q74 72 70 74 Q68 64 70 58 Z" fill="#D7CCC8" />
      <ellipse cx={54} cy={40} rx={8} ry={4} fill="#E0E0E0" />
      {eye(72, 40)}
      <ellipse cx={84} cy={50} rx={2} ry={1.5} fill={INK} />
    </>
  ),
  guitar: () => (
    <>
      <rect x={60} y={6} width={10} height={44} rx={2} fill="#6D4C41" transform="rotate(30 65 28)" />
      <rect x={70} y={0} width={14} height={14} rx={3} fill="#5D4037" transform="rotate(30 77 7)" />
      <path d="M40 36 Q56 34 58 48 Q70 54 66 70 Q62 92 38 90 Q14 88 14 66 Q14 52 28 48 Q28 38 40 36 Z" fill="#FF8F00" />
      <circle cx={40} cy={64} r={8} fill="#4E342E" />
      <path d="M30 76 L70 10" stroke="#ECEFF1" strokeWidth={1.2} />
      <path d="M33 78 L73 12" stroke="#ECEFF1" strokeWidth={1.2} />
      <rect x={26} y={74} width={14} height={4} fill="#4E342E" transform="rotate(-30 33 76)" />
    </>
  ),
  giraffe: () => (
    <>
      <rect x={30} y={70} width={7} height={24} rx={3} fill="#E9B44C" />
      <rect x={52} y={70} width={7} height={24} rx={3} fill="#E9B44C" />
      <ellipse cx={44} cy={66} rx={22} ry={12} fill="#F2C35B" />
      <path d="M54 64 L62 20 L72 22 L64 66 Z" fill="#F2C35B" />
      <path d="M60 16 Q70 6 84 14 Q90 20 84 26 Q72 30 62 26 Z" fill="#F2C35B" />
      <path d="M66 12 v-6 M74 10 v-6" stroke="#B7791F" strokeWidth={3} strokeLinecap="round" />
      {[[40, 62], [50, 70], [30, 66], [60, 40], [62, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#B7791F" />)}
      {eye(74, 18, 2.5)}
    </>
  ),
  hat: () => (
    <>
      <ellipse cx={50} cy={72} rx={44} ry={12} fill="#6D4C41" />
      <path d="M24 70 Q22 30 50 28 Q78 30 76 70 Z" fill="#8D6E63" />
      <path d="M24 60 Q50 66 76 60 L76 68 Q50 74 24 68 Z" fill="#E53935" />
    </>
  ),
  house: () => (
    <>
      <rect x={18} y={44} width={64} height={46} fill="#FFE0B2" />
      <path d="M10 48 L50 12 L90 48 Z" fill="#E53935" />
      <rect x={42} y={62} width={16} height={28} rx={2} fill="#8D6E63" />
      <rect x={24} y={54} width={12} height={12} fill="#81D4FA" />
      <rect x={64} y={54} width={12} height={12} fill="#81D4FA" />
      <rect x={66} y={18} width={8} height={16} fill="#8D6E63" />
    </>
  ),
  igloo: () => (
    <>
      <path d="M8 84 Q8 24 50 22 Q92 24 92 84 Z" fill="#E3F2FD" stroke="#90CAF9" strokeWidth={2} />
      <path d="M12 64 H88 M10 46 H90 M24 84 V64 M44 64 V46 M64 64 V46 M34 46 V30 M66 46 V30 M76 84 V64" stroke="#90CAF9" strokeWidth={2} />
      <path d="M38 84 Q38 62 50 62 Q62 62 62 84 Z" fill="#455A64" />
    </>
  ),
  jam: () => (
    <>
      <rect x={24} y={30} width={52} height={60} rx={8} fill="#C62828" />
      <rect x={22} y={18} width={56} height={14} rx={3} fill="#F5F5F5" />
      <path d="M22 26 l7 -4 7 4 7 -4 7 4 7 -4 7 4 7 -4 7 4" stroke="#E53935" strokeWidth={3} fill="none" />
      <rect x={30} y={48} width={40} height={24} rx={4} fill="#FFF8E1" />
      <circle cx={44} cy={60} r={6} fill="#E53935" />
      <circle cx={56} cy={60} r={6} fill="#E53935" />
      <path d="M44 54 l2 -4 M56 54 l2 -4" stroke="#43A047" strokeWidth={2} />
    </>
  ),
  jug: () => (
    <>
      <path d="M30 20 H66 L74 30 Q78 60 70 86 Q50 94 30 86 Q22 60 26 30 Z" fill="#4DB6AC" />
      <path d="M66 20 L82 14 L74 30 Z" fill="#4DB6AC" />
      <path d="M28 38 Q8 40 10 58 Q12 72 28 70" stroke="#26A69A" strokeWidth={7} fill="none" />
      <path d="M34 44 Q50 48 66 44" stroke="#B2DFDB" strokeWidth={4} fill="none" />
    </>
  ),
  kite: () => (
    <>
      <path d="M50 6 L82 40 L50 74 L18 40 Z" fill="#EC407A" />
      <path d="M50 6 L50 74 M18 40 H82" stroke="#FCE4EC" strokeWidth={3} />
      <path d="M50 6 L82 40 L50 40 Z" fill="#FFCA28" />
      <path d="M50 40 L18 40 L50 74 Z" fill="#42A5F5" />
      <path d="M50 74 Q40 82 52 88 Q62 92 54 98" stroke="#5D4037" strokeWidth={2} fill="none" />
      <path d="M46 82 l6 2 -4 4z M50 92 l6 0 -3 5z" fill="#66BB6A" />
    </>
  ),
  key: () => (
    <>
      <circle cx={28} cy={50} r={18} fill="#FBC02D" />
      <circle cx={28} cy={50} r={7} fill="#FFF8E1" />
      <rect x={42} y={45} width={48} height={10} rx={3} fill="#FBC02D" />
      <rect x={70} y={54} width={8} height={14} fill="#FBC02D" />
      <rect x={82} y={54} width={8} height={10} fill="#FBC02D" />
    </>
  ),
  leaf: () => (
    <>
      <path d="M16 84 Q10 30 60 14 Q90 8 88 16 Q90 70 40 84 Q26 88 16 84 Z" fill="#66BB6A" />
      <path d="M18 82 Q48 52 80 20" stroke="#2E7D32" strokeWidth={3} fill="none" />
      <path d="M36 62 l-10 -14 M48 50 l-6 -18 M60 38 l-2 -14 M40 60 l16 2 M54 46 l16 2" stroke="#2E7D32" strokeWidth={2} />
      <path d="M16 84 l-8 8" stroke="#5D4037" strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  lemon: () => (
    <>
      <path d="M14 50 Q8 46 12 40 Q24 18 50 18 Q76 18 88 40 Q92 46 86 50 Q92 54 88 60 Q76 82 50 82 Q24 82 12 60 Q8 54 14 50 Z" fill="#FFEB3B" />
      <ellipse cx={38} cy={36} rx={10} ry={5} fill="#FFF9C4" />
      <path d="M52 18 Q58 8 70 10 Q64 20 52 18 Z" fill="#7CB342" />
    </>
  ),
  moon: () => (
    <>
      <path d="M60 8 Q24 14 22 52 Q22 88 60 94 Q30 80 30 50 Q30 22 60 8 Z" fill="#FFE082" />
      <circle cx={34} cy={40} r={4} fill="#FFD54F" />
      <circle cx={38} cy={64} r={5} fill="#FFD54F" />
      <path d="M72 30 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z M80 64 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#FFF59D" />
    </>
  ),
  map: () => (
    <>
      <path d="M8 22 L36 12 L64 22 L92 12 V78 L64 88 L36 78 L8 88 Z" fill="#FFE9B5" stroke="#C9A063" strokeWidth={2} />
      <path d="M36 12 V78 M64 22 V88" stroke="#C9A063" strokeWidth={2} />
      <path d="M16 70 Q30 50 46 56 Q60 62 70 44" stroke="#E53935" strokeWidth={3} strokeDasharray="5 4" fill="none" />
      <path d="M70 34 l8 8 M78 34 l-8 8" stroke="#E53935" strokeWidth={4} strokeLinecap="round" />
      <path d="M18 30 Q26 24 32 32 Q26 40 18 30 Z" fill="#81C784" />
    </>
  ),
  nest: () => (
    <>
      <circle cx={38} cy={52} r={11} fill="#B3E5FC" />
      <circle cx={56} cy={50} r={11} fill="#B3E5FC" />
      <circle cx={47} cy={44} r={11} fill="#E1F5FE" />
      <path d="M8 54 Q14 88 50 88 Q86 88 92 54 Z" fill="#8D6E63" />
      <path d="M10 58 Q50 72 90 58 M14 68 Q50 80 86 68 M20 78 Q50 88 80 78 M30 60 l12 22 M60 60 l-10 24 M74 62 l-6 18" stroke="#6D4C41" strokeWidth={3} fill="none" />
    </>
  ),
  nut: () => (
    <>
      <path d="M22 44 Q22 90 50 92 Q78 90 78 44 Z" fill="#C68B59" />
      <path d="M16 46 Q16 22 50 20 Q84 22 84 46 Z" fill="#8D5A33" />
      <path d="M22 40 l8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6" stroke="#6D4423" strokeWidth={2} fill="none" />
      <path d="M50 20 v-10" stroke="#6D4423" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={38} cy={62} rx={5} ry={10} fill="#D9A273" />
    </>
  ),
  otter: () => (
    <>
      <path d="M20 78 Q8 70 6 56" stroke="#7B5135" strokeWidth={9} strokeLinecap="round" fill="none" />
      <ellipse cx={50} cy={70} rx={30} ry={20} fill="#8D5E3C" />
      <ellipse cx={56} cy={74} rx={18} ry={12} fill="#D7B48E" />
      <circle cx={70} cy={40} r={20} fill="#8D5E3C" />
      <circle cx={56} cy={26} r={5} fill="#8D5E3C" />
      <circle cx={84} cy={26} r={5} fill="#8D5E3C" />
      <ellipse cx={72} cy={48} rx={12} ry={8} fill="#E3C9A6" />
      <ellipse cx={72} cy={44} rx={4} ry={3} fill={INK} />
      {eye(63, 36)}
      {eye(80, 36)}
      <path d="M60 48 h-12 M84 48 h12" stroke="#5D4037" strokeWidth={1.2} />
    </>
  ),
  ostrich: () => (
    <>
      <path d="M40 66 L36 94 M54 66 L60 94" stroke="#E8A39A" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={46} cy={58} rx={26} ry={16} fill="#3E3A3A" />
      <path d="M24 56 Q10 44 18 34 Q26 46 34 50 Z" fill="#FAFAFA" />
      <path d="M62 52 Q66 30 68 14" stroke="#E8A39A" strokeWidth={6} fill="none" strokeLinecap="round" />
      <circle cx={70} cy={12} r={8} fill="#E8A39A" />
      <path d="M76 12 L88 16 L76 18 Z" fill="#D4A04F" />
      {eye(72, 10, 2.5)}
    </>
  ),
  pig: () => (
    <>
      <ellipse cx={46} cy={64} rx={30} ry={20} fill="#F8BBD0" />
      <path d="M16 60 q-8 -6 -4 -12 q4 6 -2 8" stroke="#F48FB1" strokeWidth={3} fill="none" />
      <rect x={26} y={76} width={8} height={14} rx={3} fill="#F48FB1" />
      <rect x={54} y={76} width={8} height={14} rx={3} fill="#F48FB1" />
      <circle cx={70} cy={46} r={20} fill="#F8BBD0" />
      <path d="M56 32 L58 18 L68 28 Z M78 28 L88 18 L86 34 Z" fill="#F48FB1" />
      <ellipse cx={78} cy={52} rx={10} ry={7} fill="#F48FB1" />
      <ellipse cx={75} cy={52} rx={2} ry={3} fill="#C2185B" />
      <ellipse cx={81} cy={52} rx={2} ry={3} fill="#C2185B" />
      {eye(64, 42)}
      {eye(80, 40)}
    </>
  ),
  pan: () => (
    <>
      <ellipse cx={40} cy={56} rx={32} ry={16} fill="#37474F" />
      <ellipse cx={40} cy={52} rx={28} ry={12} fill="#546E7A" />
      <rect x={68} y={46} width={30} height={9} rx={4} fill="#5D4037" transform="rotate(-10 70 50)" />
      <ellipse cx={40} cy={52} rx={10} ry={5} fill="#FFF8E1" />
      <circle cx={40} cy={52} r={4} fill="#FFC107" />
    </>
  ),
  queen: () => (
    <>
      <path d="M22 92 Q24 58 50 56 Q76 58 78 92 Z" fill="#8E24AA" />
      <circle cx={50} cy={44} r={18} fill="#F1C27D" />
      <path d="M30 40 Q28 22 50 20 Q72 22 70 40 Q66 30 50 30 Q34 30 30 40 Z" fill="#6D4C41" />
      <path d="M32 24 L36 6 L44 18 L50 4 L56 18 L64 6 L68 24 Z" fill="#FFCA28" />
      <circle cx={50} cy={12} r={3} fill="#E53935" />
      {eye(44, 44, 2.5)}
      {eye(56, 44, 2.5)}
      {smile('M45 52 Q50 56 55 52')}
      <path d="M38 64 Q50 72 62 64" stroke="#FFCA28" strokeWidth={3} fill="none" />
    </>
  ),
  quilt: () => (
    <>
      <rect x={10} y={16} width={80} height={70} rx={6} fill="#FFF3E0" />
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
        <rect key={`${r}${c}`} x={14 + c * 18.5} y={20 + r * 16} width={17} height={14} rx={2} fill={['#EF5350', '#42A5F5', '#FFCA28', '#66BB6A'][(r + c) % 4]} />
      )))}
      <rect x={10} y={16} width={80} height={70} rx={6} fill="none" stroke="#8D6E63" strokeWidth={3} strokeDasharray="4 3" />
    </>
  ),
  ring: () => (
    <>
      <ellipse cx={50} cy={64} rx={28} ry={26} fill="none" stroke="#FBC02D" strokeWidth={9} />
      <path d="M38 26 L50 12 L62 26 L50 40 Z" fill="#4FC3F7" stroke="#0288D1" strokeWidth={2} />
      <path d="M44 22 L50 16 L52 24" stroke="#E1F5FE" strokeWidth={2} fill="none" />
    </>
  ),
  rocket: () => (
    <>
      <path d="M50 6 Q72 24 70 64 H30 Q28 24 50 6 Z" fill="#ECEFF1" />
      <path d="M50 6 Q62 14 66 26 H34 Q38 14 50 6 Z" fill="#E53935" />
      <circle cx={50} cy={42} r={9} fill="#4FC3F7" stroke="#90A4AE" strokeWidth={3} />
      <path d="M30 50 L16 72 L30 68 Z M70 50 L84 72 L70 68 Z" fill="#E53935" />
      <path d="M38 64 Q50 98 62 64 Z" fill="#FFB300" />
      <path d="M44 64 Q50 84 56 64 Z" fill="#FFF176" />
    </>
  ),
  sun: () => (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 4 L54 18 L46 18 Z" fill="#FFB300" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <circle cx={50} cy={50} r={28} fill="#FFD54F" />
      {eye(41, 46, 3.5)}
      {eye(59, 46, 3.5)}
      {smile('M40 58 Q50 66 60 58')}
      <ellipse cx={34} cy={56} rx={5} ry={3} fill="#FF8A65" opacity={0.5} />
      <ellipse cx={66} cy={56} rx={5} ry={3} fill="#FF8A65" opacity={0.5} />
    </>
  ),
  sock: () => (
    <>
      <path d="M34 8 H66 V56 Q66 70 54 82 Q44 92 30 90 Q14 86 18 72 Q22 62 34 56 Z" fill="#EF5350" />
      <rect x={34} y={8} width={32} height={12} fill="#FFFFFF" />
      <path d="M34 30 H66 M34 42 H66" stroke="#FFFFFF" strokeWidth={5} />
      <path d="M16 76 Q22 92 34 88 Q24 84 22 72 Z" fill="#C62828" />
    </>
  ),
  tent: () => (
    <>
      <path d="M8 86 L50 14 L92 86 Z" fill="#43A047" />
      <path d="M50 14 L70 86 H92 Z" fill="#2E7D32" />
      <path d="M38 86 L50 46 L62 86 Z" fill="#1B5E20" />
      <path d="M50 14 V6 l10 4 -10 4" fill="#E53935" stroke="#5D4037" strokeWidth={2} />
      <path d="M4 88 H96" stroke="#8D6E63" strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  tap: () => (
    <>
      <rect x={20} y={26} width={50} height={16} rx={6} fill="#B0BEC5" />
      <rect x={58} y={36} width={14} height={22} rx={4} fill="#90A4AE" />
      <rect x={36} y={14} width={8} height={14} fill="#90A4AE" />
      <rect x={26} y={8} width={28} height={8} rx={4} fill="#E53935" />
      <rect x={8} y={24} width={14} height={20} rx={3} fill="#78909C" />
      <path d="M65 62 Q60 72 65 76 Q70 72 65 62 Z" fill="#4FC3F7" />
      <path d="M65 82 Q61 90 65 93 Q69 90 65 82 Z" fill="#4FC3F7" />
    </>
  ),
  umbrella: () => (
    <>
      <path d="M8 50 Q10 14 50 12 Q90 14 92 50 Q84 42 76 50 Q68 42 58 50 Q50 42 42 50 Q32 42 24 50 Q16 42 8 50 Z" fill="#7E57C2" />
      <path d="M50 12 Q36 30 42 50 M50 12 Q64 30 58 50" stroke="#5E35B1" strokeWidth={2} fill="none" />
      <path d="M50 50 V84 Q50 94 40 94 Q32 94 32 86" stroke="#5D4037" strokeWidth={5} fill="none" strokeLinecap="round" />
    </>
  ),
  van: () => (
    <>
      <path d="M6 70 V34 Q6 24 16 24 H66 Q74 24 80 32 L92 50 V70 Z" fill="#26A69A" />
      <path d="M66 30 H74 L86 50 H66 Z" fill="#B2EBF2" />
      <rect x={14} y={32} width={20} height={16} rx={2} fill="#B2EBF2" />
      <rect x={38} y={32} width={20} height={16} rx={2} fill="#B2EBF2" />
      <rect x={6} y={56} width={86} height={4} fill="#00897B" />
      <circle cx={26} cy={72} r={10} fill="#37474F" />
      <circle cx={72} cy={72} r={10} fill="#37474F" />
      <circle cx={26} cy={72} r={4} fill="#B0BEC5" />
      <circle cx={72} cy={72} r={4} fill="#B0BEC5" />
    </>
  ),
  volcano: () => (
    <>
      <path d="M4 92 L36 30 H64 L96 92 Z" fill="#8D6E63" />
      <path d="M36 30 Q42 40 40 54 Q50 46 52 60 Q58 42 64 30 Z" fill="#FF7043" />
      <path d="M38 30 Q30 10 46 14 Q50 2 60 12 Q74 10 64 30 Z" fill="#FFB74D" />
      <circle cx={40} cy={8} r={4} fill="#FF7043" />
      <circle cx={66} cy={6} r={3} fill="#FF7043" />
      <path d="M20 76 L28 62 M74 70 L80 82" stroke="#6D4C41" strokeWidth={3} />
    </>
  ),
  web: () => (
    <g stroke="#90A4AE" strokeWidth={2} fill="none">
      {[0, 45, 90, 135].map((a) => <path key={a} d="M50 6 V94" transform={`rotate(${a} 50 50)`} />)}
      {[12, 24, 36, 44].map((r) => (
        <polygon key={r} points={Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `${50 + r * Math.sin(a)},${50 - r * Math.cos(a)}`; }).join(' ')} />
      ))}
      <circle cx={64} cy={36} r={6} fill="#37474F" stroke="none" />
      <path d="M58 30 l-6 -4 M58 36 l-8 0 M70 30 l6 -4 M70 36 l8 0" stroke="#37474F" strokeWidth={2} />
    </g>
  ),
  worm: () => (
    <>
      <path d="M10 70 Q22 50 34 70 Q46 90 58 70 Q70 50 80 64" stroke="#F48FB1" strokeWidth={16} fill="none" strokeLinecap="round" />
      <circle cx={84} cy={58} r={12} fill="#F48FB1" />
      {eye(82, 54, 2.8)}
      {eye(90, 56, 2.5)}
      {smile('M82 64 Q86 67 90 63')}
      <path d="M26 58 l4 4 M50 80 l4 -4" stroke="#EC407A" strokeWidth={2} />
    </>
  ),
  box: () => (
    <>
      <path d="M14 36 L50 24 L86 36 V78 L50 90 L14 78 Z" fill="#D7A86E" />
      <path d="M14 36 L50 48 L86 36 L50 24 Z" fill="#E8C08F" />
      <path d="M50 48 V90" stroke="#B5844A" strokeWidth={2} />
      <path d="M14 36 L50 48 L86 36" stroke="#B5844A" strokeWidth={2} fill="none" />
      <path d="M32 30 L68 42 V54" stroke="#C9A063" strokeWidth={6} fill="none" />
    </>
  ),
  yoyo: () => (
    <>
      <path d="M50 4 V34" stroke="#5D4037" strokeWidth={2} />
      <circle cx={50} cy={60} r={28} fill="#E53935" />
      <circle cx={50} cy={60} r={18} fill="#EF9A9A" />
      <circle cx={50} cy={60} r={6} fill="#B71C1C" />
      <circle cx={50} cy={4} r={4} fill="#5D4037" />
    </>
  ),
  zip: () => (
    <>
      <rect x={34} y={4} width={32} height={92} rx={3} fill="#5C6BC0" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i % 2 ? 50 : 44} y={8 + i * 6} width={6} height={4} fill="#CFD8DC" />
      ))}
      <path d="M50 56 V92" stroke="#3949AB" strokeWidth={2} />
      <rect x={42} y={52} width={16} height={10} rx={3} fill="#B0BEC5" />
      <rect x={46} y={60} width={8} height={18} rx={3} fill="#90A4AE" />
    </>
  ),
  pin: () => (
    <>
      <path d="M50 40 L52 96 L48 96 Z" fill="#9E9E9E" />
      <circle cx={50} cy={28} r={18} fill="#E53935" />
      <circle cx={44} cy={22} r={5} fill="#fff" opacity={0.6} />
    </>
  ),
  tin: () => (
    <>
      <rect x={24} y={20} width={52} height={68} rx={4} fill="#B0BEC5" />
      <ellipse cx={50} cy={20} rx={26} ry={7} fill="#CFD8DC" stroke="#90A4AE" strokeWidth={2} />
      <rect x={24} y={36} width={52} height={34} fill="#EF6C00" />
      <circle cx={50} cy={53} r={10} fill="#FFCC80" />
      <path d="M24 30 H76 M24 78 H76" stroke="#90A4AE" strokeWidth={2} />
    </>
  ),
  mop: () => (
    <>
      <rect x={47} y={4} width={6} height={64} rx={3} fill="#8D6E63" />
      <rect x={36} y={62} width={28} height={8} rx={3} fill="#1E88E5" />
      {[30, 36, 42, 48, 54, 60, 66].map((x, i) => (
        <path key={x} d={`M${x + 4} 70 Q${x + (i % 2 ? 8 : 0)} 84 ${x + 4} 96`} stroke="#ECEFF1" strokeWidth={5} fill="none" strokeLinecap="round" />
      ))}
    </>
  ),
  pot: () => (
    <>
      <path d="M16 40 H84 V78 Q84 90 72 90 H28 Q16 90 16 78 Z" fill="#455A64" />
      <rect x={10} y={36} width={80} height={8} rx={4} fill="#37474F" />
      <rect x={4} y={46} width={14} height={7} rx={3} fill="#37474F" />
      <rect x={82} y={46} width={14} height={7} rx={3} fill="#37474F" />
      <path d="M36 30 Q32 20 38 12 M52 30 Q48 18 54 10 M66 30 Q62 22 68 14" stroke="#B0BEC5" strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  ),
  log: () => (
    <>
      <rect x={14} y={38} width={70} height={34} rx={8} fill="#8D6E63" />
      <ellipse cx={84} cy={55} rx={10} ry={17} fill="#D7B48E" />
      <ellipse cx={84} cy={55} rx={5} ry={9} fill="none" stroke="#A1887F" strokeWidth={2} />
      <path d="M22 46 H60 M28 60 H72" stroke="#6D4C41" strokeWidth={3} strokeLinecap="round" />
      <path d="M40 38 Q42 26 52 24 Q50 34 44 38" fill="#66BB6A" />
    </>
  ),
  bug: () => (
    <>
      <g stroke={INK} strokeWidth={3} strokeLinecap="round">
        <path d="M30 56 L14 48 M30 66 L12 68 M34 74 L20 86 M70 56 L86 48 M70 66 L88 68 M66 74 L80 86" />
        <path d="M42 26 L34 12 M58 26 L66 12" />
      </g>
      <ellipse cx={50} cy={62} rx={26} ry={28} fill="#E53935" />
      <path d="M50 34 V90" stroke={INK} strokeWidth={2.5} />
      {[[40, 54], [60, 54], [38, 72], [62, 72]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} fill={INK} />)}
      <circle cx={50} cy={32} r={12} fill={INK} />
      <circle cx={46} cy={30} r={3} fill="#fff" />
      <circle cx={54} cy={30} r={3} fill="#fff" />
    </>
  ),
  rug: () => (
    <>
      <rect x={10} y={24} width={80} height={52} rx={4} fill="#EF5350" />
      <rect x={18} y={32} width={64} height={36} rx={2} fill="none" stroke="#FFCA28" strokeWidth={4} />
      <path d="M50 38 L62 50 L50 62 L38 50 Z" fill="#42A5F5" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${14 + i * 9} 76 v8 M${14 + i * 9} 24 v-8`} stroke="#EF5350" strokeWidth={2.5} strokeLinecap="round" />
      ))}
    </>
  ),
  bed: () => (
    <>
      <rect x={6} y={30} width={10} height={58} rx={3} fill="#8D6E63" />
      <rect x={84} y={48} width={10} height={40} rx={3} fill="#8D6E63" />
      <rect x={14} y={56} width={72} height={18} rx={3} fill="#5C6BC0" />
      <rect x={18} y={44} width={22} height={14} rx={6} fill="#FFFFFF" />
      <path d="M40 52 H84 V60 H40 Z" fill="#7986CB" />
      <rect x={6} y={72} width={88} height={6} fill="#6D4C41" />
    </>
  ),
  hen: () => (
    <>
      <path d="M44 74 L42 92 M56 74 L58 92" stroke="#FB8C00" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={46} cy={58} rx={28} ry={22} fill="#A1663A" />
      <path d="M20 50 Q8 36 14 26 Q22 40 30 42 Z" fill="#8D5A33" />
      <path d="M34 56 Q46 46 58 60 Q46 68 34 56 Z" fill="#8D5A33" />
      <circle cx={70} cy={36} r={14} fill="#A1663A" />
      <path d="M64 22 Q66 14 70 20 Q72 12 76 20 Q80 16 78 26 Z" fill="#E53935" />
      <path d="M82 36 L92 40 L82 44 Z" fill="#FFB300" />
      <path d="M78 46 Q80 54 76 54 Q74 50 76 46 Z" fill="#E53935" />
      {eye(74, 34, 2.5)}
    </>
  ),
  pen: () => (
    <>
      <rect x={42} y={8} width={16} height={66} rx={4} fill="#1E88E5" />
      <rect x={42} y={8} width={16} height={14} rx={4} fill="#1565C0" />
      <rect x={56} y={12} width={5} height={30} rx={2} fill="#B0BEC5" />
      <path d="M42 74 H58 L50 94 Z" fill="#ECEFF1" />
      <path d="M48 88 L50 94 L52 88 Z" fill="#1565C0" />
    </>
  ),
  net: () => (
    <>
      <rect x={58} y={50} width={6} height={46} rx={3} fill="#8D6E63" transform="rotate(-30 61 73)" />
      <ellipse cx={40} cy={38} rx={28} ry={24} fill="none" stroke="#5D4037" strokeWidth={4} />
      <g stroke="#90A4AE" strokeWidth={1.5}>
        {[-16, -8, 0, 8, 16].map((d) => <path key={`v${d}`} d={`M${40 + d} 16 V60`} />)}
        {[-14, -7, 0, 7, 14].map((d) => <path key={`h${d}`} d={`M14 ${38 + d} H66`} />)}
      </g>
    </>
  ),
  leg: () => (
    <>
      <path d="M40 6 H60 L62 64 Q62 70 66 72 L84 80 Q92 84 88 90 H40 Q36 90 38 82 Z" fill="#F1C27D" />
      <path d="M38 6 H62 V30 H38 Z" fill="#1E88E5" />
      <ellipse cx={52} cy={52} rx={4} ry={3} fill="#E0A76A" />
    </>
  ),
  ship: () => (
    <>
      <path d="M6 60 H94 L82 84 H18 Z" fill="#E53935" />
      <rect x={6} y={58} width={88} height={6} fill="#FFFFFF" />
      <rect x={26} y={38} width={48} height={20} rx={2} fill="#FFFFFF" />
      {[32, 44, 56, 66].map((x) => <circle key={x} cx={x} cy={48} r={3.5} fill="#4FC3F7" />)}
      <rect x={40} y={20} width={12} height={18} fill="#FFB300" />
      <rect x={40} y={20} width={12} height={5} fill="#37474F" />
      <path d="M2 88 Q14 82 26 88 T50 88 T74 88 T98 88" stroke="#4FC3F7" strokeWidth={4} fill="none" />
    </>
  ),
  chip: () => (
    <>
      <path d="M26 92 L18 36 H82 L74 92 Z" fill="#E53935" />
      <rect x={28} y={10} width={10} height={40} rx={3} fill="#FFD54F" transform="rotate(-8 33 30)" />
      <rect x={40} y={6} width={10} height={44} rx={3} fill="#FFCA28" />
      <rect x={52} y={10} width={10} height={40} rx={3} fill="#FFD54F" transform="rotate(6 57 30)" />
      <rect x={62} y={14} width={10} height={36} rx={3} fill="#FFCA28" transform="rotate(12 67 32)" />
      <path d="M22 50 H78" stroke="#C62828" strokeWidth={3} />
      <circle cx={50} cy={70} r={9} fill="#FFFFFF" />
    </>
  ),
};

export const PICTURE_IDS = [...Object.keys(P), ...ANIMAL_ART_IDS];

/** A word's picture. Animals reuse their full artwork. */
export function Picture({ id, size, title, behaviour }: { id: string; size?: number | string; title?: string; behaviour?: 'idle' | 'still' }) {
  if (ANIMAL_ART_IDS.includes(id)) return <AnimalArt id={id} size={size} title={title} behaviour={behaviour ?? 'idle'} />;
  const draw = P[id];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="lsp" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {draw ? draw() : <text x={50} y={60} textAnchor="middle" fontSize={20}>?</text>}
    </svg>
  );
}
