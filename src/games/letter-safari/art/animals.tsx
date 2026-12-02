import type { ReactNode } from 'react';

/**
 * The 26 safari animals: original storybook-style SVG, drawn for Letter Safari.
 *
 * Every animal is built from layered groups with shared class names, so one set of CSS
 * animations brings them all to life (see game.css, "Animal behaviours"):
 *   .lsa-body  breathing / walking bob        .lsa-head  looking around, eating
 *   .lsa-eye   blinking                       .lsa-tail  wagging
 *   .lsa-legs  walking                        .lsa-extra wiggly bits (tentacles, ears)
 * Draw new animals in a 200 x 200 box with their feet near y = 185, facing right.
 */

const INK = '#3B2716';

function Eye({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g className="lsa-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.15} fill="#24170E" />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.38} fill="#fff" />
      <circle cx={x - r * 0.3} cy={y + r * 0.35} r={r * 0.16} fill="#fff" opacity={0.8} />
    </g>
  );
}

const Cheek = ({ x, y, r = 7 }: { x: number; y: number; r?: number }) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill="#FF7E9D" opacity={0.45} />;
const Smile = ({ d, w = 3 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />;
const Shadow = ({ w = 70 }: { w?: number }) => <ellipse cx={100} cy={188} rx={w} ry={8} fill="#000" opacity={0.12} />;

type Draw = () => ReactNode;

const ART: Record<string, Draw> = {
  ant: () => (
    <>
      <Shadow w={60} />
      <g className="lsa-legs" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
        <path d="M86 140 L70 170 L62 182" />
        <path d="M98 142 L96 172 L90 184" />
        <path d="M110 140 L124 168 L132 182" />
        <path d="M84 140 L60 158" opacity={0.7} />
        <path d="M100 143 L110 176" opacity={0.7} />
        <path d="M112 139 L140 160" opacity={0.7} />
      </g>
      <g className="lsa-body">
        <ellipse cx={52} cy={128} rx={34} ry={28} fill="#B5432A" />
        <ellipse cx={44} cy={118} rx={14} ry={8} fill="#D9694D" opacity={0.7} />
        <ellipse cx={98} cy={134} rx={18} ry={15} fill="#B5432A" />
        <g className="lsa-head" style={{ transformOrigin: '120px 130px' }}>
          <g className="lsa-extra" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round">
            <path d="M138 86 Q132 58 116 50" />
            <path d="M150 90 Q160 62 176 58" />
          </g>
          <circle cx={116} cy={50} r={5} fill={INK} />
          <circle cx={176} cy={58} r={5} fill={INK} />
          <circle cx={145} cy={118} r={32} fill="#C94F34" />
          <ellipse cx={136} cy={104} rx={12} ry={7} fill="#E07A5E" opacity={0.7} />
          <Eye x={138} y={114} r={7} />
          <Eye x={160} y={114} r={7} />
          <Cheek x={130} y={130} />
          <Cheek x={168} y={130} />
          <Smile d="M140 134 Q150 142 160 134" />
        </g>
      </g>
    </>
  ),

  bear: () => (
    <>
      <Shadow />
      <g className="lsa-body">
        <ellipse cx={100} cy={146} rx={52} ry={42} fill="#8B5A2B" />
        <ellipse cx={100} cy={154} rx={30} ry={28} fill="#C99567" />
        <g className="lsa-legs">
          <ellipse cx={70} cy={180} rx={18} ry={11} fill="#7A4D24" />
          <ellipse cx={130} cy={180} rx={18} ry={11} fill="#7A4D24" />
          <ellipse cx={70} cy={182} rx={9} ry={5} fill="#C99567" />
          <ellipse cx={130} cy={182} rx={9} ry={5} fill="#C99567" />
        </g>
        <ellipse cx={58} cy={140} rx={13} ry={22} fill="#7A4D24" transform="rotate(20 58 140)" />
        <ellipse cx={142} cy={140} rx={13} ry={22} fill="#7A4D24" transform="rotate(-20 142 140)" />
        <g className="lsa-head" style={{ transformOrigin: '100px 100px' }}>
          <circle cx={62} cy={50} r={17} fill="#8B5A2B" />
          <circle cx={138} cy={50} r={17} fill="#8B5A2B" />
          <circle cx={62} cy={50} r={9} fill="#C99567" />
          <circle cx={138} cy={50} r={9} fill="#C99567" />
          <circle cx={100} cy={82} r={44} fill="#9A6634" />
          <ellipse cx={100} cy={98} rx={22} ry={17} fill="#D9AB7E" />
          <ellipse cx={100} cy={88} rx={9} ry={6.5} fill={INK} />
          <Eye x={82} y={74} r={6.5} />
          <Eye x={118} y={74} r={6.5} />
          <Cheek x={70} y={94} />
          <Cheek x={130} y={94} />
          <Smile d="M92 102 Q100 109 108 102" />
          <path d="M100 95 L100 103" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      </g>
    </>
  ),

  crocodile: () => (
    <>
      <Shadow w={85} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '60px 150px' }}>
          <path d="M60 140 Q30 150 8 128 Q24 166 64 166 Z" fill="#4C9A3C" />
        </g>
        <g className="lsa-legs" fill="#3F8432">
          <path d="M62 160 l-6 24 h16 l2 -22z" />
          <path d="M120 160 l-4 24 h16 l0 -22z" />
        </g>
        <ellipse cx={92} cy={148} rx={50} ry={24} fill="#5BAE47" />
        <ellipse cx={94} cy={158} rx={40} ry={11} fill="#D6E58A" />
        {[62, 78, 94, 110].map((x) => (
          <path key={x} d={`M${x} 126 l6 -10 l6 10z`} fill="#3F8432" />
        ))}
        <g className="lsa-head" style={{ transformOrigin: '130px 140px' }}>
          <path d="M120 128 Q150 112 196 128 Q198 140 190 142 L124 150 Z" fill="#5BAE47" />
          <path d="M124 150 L190 142 Q196 154 184 160 Q150 166 126 162 Z" fill="#6CBE55" />
          <path d="M132 148 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6" fill="#fff" stroke="#fff" strokeWidth={1} />
          <circle cx={188} cy={128} r={3} fill={INK} />
          <circle cx={134} cy={112} r={15} fill="#5BAE47" />
          <circle cx={154} cy={114} r={13} fill="#5BAE47" />
          <circle cx={134} cy={110} r={9} fill="#fff" />
          <circle cx={154} cy={112} r={8} fill="#fff" />
          <Eye x={136} y={111} r={5.5} />
          <Eye x={156} y={113} r={5} />
          <Smile d="M126 140 Q160 150 190 140" w={2.5} />
        </g>
      </g>
    </>
  ),

  dolphin: () => (
    <>
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '40px 120px' }}>
          <path d="M44 118 Q24 112 10 96 Q20 120 14 140 Q30 128 46 130 Z" fill="#5E8FB8" />
        </g>
        <path d="M40 124 Q70 70 140 74 Q178 78 190 104 Q178 112 150 112 Q120 150 40 132 Z" fill="#78A9D1" />
        <path d="M60 130 Q100 140 140 116 Q160 112 182 108 Q170 120 140 124 Q100 148 60 130 Z" fill="#E4F1FA" />
        <path d="M108 78 Q112 52 132 44 Q124 62 128 78 Z" fill="#5E8FB8" />
        <path d="M110 118 Q104 140 88 148 Q100 128 96 122 Z" fill="#5E8FB8" />
        <g className="lsa-head" style={{ transformOrigin: '150px 100px' }}>
          <Eye x={156} y={94} r={6} />
          <Smile d="M168 106 Q178 110 188 104" w={2.5} />
          <Cheek x={160} y={108} r={6} />
          <circle cx={140} cy={80} r={3} fill="#4A769A" />
        </g>
      </g>
    </>
  ),

  elephant: () => (
    <>
      <Shadow w={78} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '36px 120px' }}>
          <path d="M38 118 Q22 132 26 150" stroke="#7F8C99" strokeWidth={4} fill="none" strokeLinecap="round" />
          <circle cx={26} cy={152} r={4} fill="#5E6873" />
        </g>
        <g className="lsa-legs" fill="#8E9BA8">
          <rect x={46} y={146} width={22} height={38} rx={9} />
          <rect x={74} y={150} width={22} height={34} rx={9} />
          <rect x={104} y={150} width={22} height={34} rx={9} />
          <rect x={128} y={146} width={22} height={38} rx={9} />
        </g>
        <ellipse cx={96} cy={126} rx={62} ry={40} fill="#9AA8B5" />
        <g className="lsa-head" style={{ transformOrigin: '140px 110px' }}>
          <g className="lsa-extra" style={{ transformOrigin: '128px 92px' }}>
            <path d="M126 64 Q90 56 92 96 Q94 130 126 124 Z" fill="#8492A0" />
            <path d="M122 74 Q100 72 102 98 Q104 118 122 114 Z" fill="#E7A9B8" opacity={0.7} />
          </g>
          <circle cx={146} cy={96} r={34} fill="#A6B4C1" />
          <path d="M166 108 Q186 128 176 156 Q172 170 182 176" stroke="#A6B4C1" strokeWidth={18} fill="none" strokeLinecap="round" />
          <path d="M156 120 Q168 132 172 128" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" />
          <Eye x={150} y={88} r={6} />
          <Cheek x={140} y={106} />
          <Smile d="M144 118 Q150 122 156 118" w={2.5} />
        </g>
      </g>
    </>
  ),

  frog: () => (
    <>
      <Shadow w={66} />
      <g className="lsa-body">
        <g className="lsa-legs" fill="#3E9E3A">
          <ellipse cx={52} cy={170} rx={26} ry={14} />
          <ellipse cx={148} cy={170} rx={26} ry={14} />
          <path d="M28 182 h22 l4 -8 h-24z M146 174 l4 8 h22 l-4 -8z" fill="#358A31" />
        </g>
        <ellipse cx={100} cy={146} rx={56} ry={40} fill="#5CC152" />
        <ellipse cx={100} cy={156} rx={36} ry={26} fill="#D8F0A8" />
        <ellipse cx={70} cy={176} rx={10} ry={7} fill="#4DB043" />
        <ellipse cx={130} cy={176} rx={10} ry={7} fill="#4DB043" />
        <g className="lsa-head" style={{ transformOrigin: '100px 110px' }}>
          <ellipse cx={100} cy={112} rx={58} ry={34} fill="#5CC152" />
          <circle cx={70} cy={82} r={20} fill="#5CC152" />
          <circle cx={130} cy={82} r={20} fill="#5CC152" />
          <circle cx={70} cy={82} r={13} fill="#fff" />
          <circle cx={130} cy={82} r={13} fill="#fff" />
          <Eye x={72} y={83} r={8} />
          <Eye x={128} y={83} r={8} />
          <Cheek x={60} y={118} r={9} />
          <Cheek x={140} y={118} r={9} />
          <Smile d="M74 118 Q100 138 126 118" w={3.5} />
        </g>
      </g>
    </>
  ),

  gorilla: () => (
    <>
      <Shadow w={74} />
      <g className="lsa-body">
        <path d="M44 120 Q50 76 100 74 Q150 76 156 120 L160 176 H40 Z" fill="#3D3B40" />
        <path d="M64 96 Q100 84 136 96 L140 128 Q100 140 60 128 Z" fill="#9C9AA3" opacity={0.65} />
        <g className="lsa-legs" fill="#2E2C31">
          <path d="M30 108 Q14 150 28 184 h22 Q48 150 56 120 Z" />
          <path d="M170 108 Q186 150 172 184 h-22 Q152 150 144 120 Z" />
          <ellipse cx={39} cy={184} rx={14} ry={6} fill="#5A5560" />
          <ellipse cx={161} cy={184} rx={14} ry={6} fill="#5A5560" />
        </g>
        <ellipse cx={100} cy={150} rx={30} ry={26} fill="#5A5560" />
        <g className="lsa-head" style={{ transformOrigin: '100px 70px' }}>
          <path d="M66 70 Q64 26 100 24 Q136 26 134 70 Q134 92 100 94 Q66 92 66 70 Z" fill="#3D3B40" />
          <path d="M74 58 Q100 46 126 58 Q130 84 100 88 Q70 84 74 58 Z" fill="#8C7B70" />
          <path d="M76 54 Q100 42 124 54" stroke="#2E2C31" strokeWidth={6} fill="none" strokeLinecap="round" />
          <Eye x={88} y={62} r={5.5} />
          <Eye x={112} y={62} r={5.5} />
          <ellipse cx={95} cy={74} rx={3} ry={2.2} fill={INK} />
          <ellipse cx={105} cy={74} rx={3} ry={2.2} fill={INK} />
          <Smile d="M90 82 Q100 88 110 82" w={2.5} />
          <circle cx={64} cy={62} r={7} fill="#3D3B40" />
          <circle cx={136} cy={62} r={7} fill="#3D3B40" />
        </g>
      </g>
    </>
  ),

  hippo: () => (
    <>
      <Shadow w={80} />
      <g className="lsa-body">
        <g className="lsa-legs" fill="#7E6C8E">
          <rect x={48} y={150} width={24} height={34} rx={10} />
          <rect x={80} y={154} width={22} height={30} rx={10} />
          <rect x={112} y={154} width={22} height={30} rx={10} />
        </g>
        <g className="lsa-tail" style={{ transformOrigin: '26px 128px' }}>
          <path d="M28 126 L14 132" stroke="#7E6C8E" strokeWidth={5} strokeLinecap="round" />
        </g>
        <ellipse cx={86} cy={128} rx={62} ry={42} fill="#9686A8" />
        <ellipse cx={90} cy={146} rx={44} ry={16} fill="#B7A9C6" opacity={0.6} />
        <g className="lsa-head" style={{ transformOrigin: '140px 110px' }}>
          <circle cx={128} cy={62} r={9} fill="#8A7A9C" />
          <circle cx={160} cy={62} r={9} fill="#8A7A9C" />
          <circle cx={128} cy={62} r={4} fill="#E7A9B8" />
          <circle cx={160} cy={62} r={4} fill="#E7A9B8" />
          <ellipse cx={144} cy={92} rx={32} ry={28} fill="#9C8DAF" />
          <ellipse cx={152} cy={126} rx={42} ry={30} fill="#AE9FC0" />
          <ellipse cx={138} cy={116} rx={5} ry={4} fill="#5C4D6C" />
          <ellipse cx={166} cy={116} rx={5} ry={4} fill="#5C4D6C" />
          <path d="M126 140 Q152 152 180 140" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
          <rect x={136} y={140} width={7} height={9} rx={2} fill="#fff" />
          <rect x={160} y={140} width={7} height={9} rx={2} fill="#fff" />
          <Eye x={132} y={84} r={6} />
          <Eye x={156} y={84} r={6} />
          <Cheek x={126} y={128} r={7} />
          <Cheek x={182} y={126} r={7} />
        </g>
      </g>
    </>
  ),

  iguana: () => (
    <>
      <Shadow w={84} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '60px 150px' }}>
          <path d="M64 148 Q20 150 10 120 Q6 108 14 104 Q20 140 64 136 Z" fill="#6FBF4A" />
          {[18, 28, 40].map((x) => (
            <path key={x} d={`M${x} ${132 + (x - 18) / 3} l4 -8 l4 9z`} fill="#3E8A2B" />
          ))}
        </g>
        <g className="lsa-legs" fill="#5DA83C">
          <path d="M70 152 q-10 18 -18 30 h18 q4 -12 12 -24z" />
          <path d="M120 152 q4 18 0 30 h16 q0 -14 -4 -28z" />
        </g>
        <ellipse cx={96} cy={146} rx={44} ry={20} fill="#7BCB52" />
        {[64, 76, 88, 100, 112, 124].map((x, i) => (
          <path key={x} d={`M${x} 128 l5 -${10 + (i % 2) * 4} l5 ${10 + (i % 2) * 4}z`} fill="#3E8A2B" />
        ))}
        <g className="lsa-head" style={{ transformOrigin: '138px 132px' }}>
          <path d="M126 122 Q150 104 182 118 Q192 128 180 136 L128 150 Z" fill="#86D45C" />
          <path d="M136 140 Q148 172 160 140 Z" fill="#B7E27B" />
          <circle cx={162} cy={118} r={9} fill="#fff" />
          <Eye x={163} y={118} r={5.5} />
          <circle cx={184} cy={124} r={2} fill={INK} />
          <Smile d="M160 134 Q172 138 182 132" w={2.5} />
          <circle cx={146} cy={128} r={5} fill="#E8C24A" />
        </g>
      </g>
    </>
  ),

  jellyfish: () => (
    <>
      <g className="lsa-body">
        <g className="lsa-extra" stroke="#E57BB5" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d="M66 110 Q56 130 68 148 Q80 166 66 184" />
          <path d="M86 114 Q78 136 90 152 Q100 170 90 190" />
          <path d="M110 114 Q120 136 108 152 Q98 170 110 190" />
          <path d="M132 110 Q144 130 132 148 Q120 166 134 184" />
          <path d="M96 114 Q100 140 94 168" stroke="#F4A9D1" strokeWidth={8} />
          <path d="M104 114 Q110 140 104 168" stroke="#F4A9D1" strokeWidth={8} />
        </g>
        <path d="M40 104 Q40 34 100 32 Q160 34 160 104 Q150 116 140 106 Q130 118 120 106 Q110 118 100 106 Q90 118 80 106 Q70 118 60 106 Q50 116 40 104 Z" fill="#F7A6CF" opacity={0.92} />
        <path d="M58 70 Q70 44 100 42" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.6} />
        <g className="lsa-head" style={{ transformOrigin: '100px 80px' }}>
          <Eye x={84} y={80} r={6.5} />
          <Eye x={116} y={80} r={6.5} />
          <Cheek x={72} y={92} />
          <Cheek x={128} y={92} />
          <Smile d="M92 94 Q100 101 108 94" />
        </g>
      </g>
    </>
  ),

  kiwi: () => (
    <>
      <Shadow w={56} />
      <g className="lsa-body">
        <g className="lsa-legs" stroke="#C99A4A" strokeWidth={6} strokeLinecap="round" fill="none">
          <path d="M84 160 L80 184 M72 184 h16" />
          <path d="M112 160 L116 184 M108 184 h16" />
        </g>
        <ellipse cx={96} cy={124} rx={58} ry={46} fill="#8C6239" />
        {[60, 78, 96, 114, 70, 90, 110, 128].map((x, i) => (
          <path key={i} d={`M${x} ${i < 4 ? 108 : 132} q6 8 12 0`} stroke="#6E4A27" strokeWidth={3} fill="none" strokeLinecap="round" />
        ))}
        <g className="lsa-head" style={{ transformOrigin: '140px 100px' }}>
          <circle cx={142} cy={96} r={26} fill="#9A6D42" />
          <path d="M162 104 Q182 124 196 168" stroke="#E7C77E" strokeWidth={7} fill="none" strokeLinecap="round" />
          <circle cx={196} cy={168} r={3} fill="#C99A4A" />
          <Eye x={148} y={90} r={5.5} />
          <Cheek x={140} y={106} r={6} />
        </g>
      </g>
    </>
  ),

  lion: () => (
    <>
      <Shadow w={76} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '40px 130px' }}>
          <path d="M42 128 Q16 120 20 96" stroke="#E0A64A" strokeWidth={6} fill="none" strokeLinecap="round" />
          <ellipse cx={20} cy={92} rx={8} ry={11} fill="#B4642A" />
        </g>
        <g className="lsa-legs" fill="#E0A64A">
          <rect x={52} y={146} width={20} height={38} rx={9} />
          <rect x={78} y={150} width={20} height={34} rx={9} />
          <rect x={112} y={150} width={20} height={34} rx={9} />
        </g>
        <ellipse cx={92} cy={132} rx={54} ry={30} fill="#EDB75A" />
        <g className="lsa-head" style={{ transformOrigin: '140px 100px' }}>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return <circle key={i} cx={142 + Math.cos(a) * 40} cy={92 + Math.sin(a) * 40} r={17} fill={i % 2 ? '#B4642A' : '#C9772E'} />;
          })}
          <circle cx={142} cy={92} r={40} fill="#C9772E" />
          <circle cx={142} cy={94} r={32} fill="#F2C46B" />
          <circle cx={118} cy={68} r={8} fill="#F2C46B" />
          <circle cx={166} cy={68} r={8} fill="#F2C46B" />
          <ellipse cx={142} cy={108} rx={15} ry={11} fill="#FBE3B0" />
          <path d="M136 102 h12 l-6 6z" fill={INK} />
          <Eye x={130} y={90} r={5.5} />
          <Eye x={154} y={90} r={5.5} />
          <Smile d="M136 113 Q142 118 148 113" w={2.5} />
          <Cheek x={122} y={104} r={6} />
          <Cheek x={162} y={104} r={6} />
        </g>
      </g>
    </>
  ),

  monkey: () => (
    <>
      <Shadow w={56} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '70px 160px' }}>
          <path d="M72 162 Q30 170 30 136 Q30 112 50 116 Q60 120 52 130" stroke="#8A5A33" strokeWidth={7} fill="none" strokeLinecap="round" />
        </g>
        <g className="lsa-legs" fill="#8A5A33">
          <ellipse cx={80} cy={178} rx={15} ry={9} />
          <ellipse cx={122} cy={178} rx={15} ry={9} />
        </g>
        <ellipse cx={100} cy={146} rx={36} ry={36} fill="#9C6A3E" />
        <ellipse cx={100} cy={152} rx={22} ry={24} fill="#E9C08F" />
        <path d="M70 134 Q48 150 62 170" stroke="#9C6A3E" strokeWidth={13} strokeLinecap="round" fill="none" />
        <path d="M130 134 Q152 150 138 170" stroke="#9C6A3E" strokeWidth={13} strokeLinecap="round" fill="none" />
        <g className="lsa-head" style={{ transformOrigin: '100px 90px' }}>
          <circle cx={58} cy={80} r={15} fill="#9C6A3E" />
          <circle cx={142} cy={80} r={15} fill="#9C6A3E" />
          <circle cx={58} cy={80} r={8} fill="#E9C08F" />
          <circle cx={142} cy={80} r={8} fill="#E9C08F" />
          <circle cx={100} cy={78} r={38} fill="#9C6A3E" />
          <path d="M100 66 Q82 52 74 72 Q70 92 80 100 Q100 116 120 100 Q130 92 126 72 Q118 52 100 66 Z" fill="#F0CDA0" />
          <Eye x={88} y={76} r={6} />
          <Eye x={112} y={76} r={6} />
          <ellipse cx={96} cy={90} rx={2} ry={1.6} fill={INK} />
          <ellipse cx={104} cy={90} rx={2} ry={1.6} fill={INK} />
          <Smile d="M88 98 Q100 108 112 98" />
          <Cheek x={80} y={94} r={5} />
          <Cheek x={120} y={94} r={5} />
        </g>
      </g>
    </>
  ),

  narwhal: () => (
    <>
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '44px 120px' }}>
          <path d="M46 118 Q26 108 10 92 Q18 118 12 142 Q30 128 48 130 Z" fill="#7E93AE" />
        </g>
        <path d="M40 124 Q60 74 120 76 Q164 78 172 112 Q170 140 120 144 Q70 148 40 124 Z" fill="#94A9C3" />
        <path d="M60 132 Q110 150 160 124 Q140 144 100 146 Q74 146 60 132 Z" fill="#E5EDF6" />
        {[[76, 96], [92, 88], [104, 102], [120, 90], [70, 112], [136, 100]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={5} ry={3.5} fill="#6E839E" opacity={0.6} />
        ))}
        <path d="M108 130 Q104 148 90 154 Q100 134 96 128 Z" fill="#7E93AE" />
        <g className="lsa-head" style={{ transformOrigin: '150px 100px' }}>
          <path d="M164 92 L198 56" stroke="#F3E9C8" strokeWidth={7} strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${170 + i * 7} ${89 - i * 8} l5 2`} stroke="#C9BC93" strokeWidth={2} />
          ))}
          <Eye x={150} y={104} r={6} />
          <Smile d="M158 118 Q166 122 172 116" w={2.5} />
          <Cheek x={150} y={118} r={6} />
        </g>
      </g>
    </>
  ),

  octopus: () => (
    <>
      <g className="lsa-body">
        <g className="lsa-extra" fill="none" strokeLinecap="round" stroke="#E36F4C" strokeWidth={13}>
          <path d="M58 118 Q30 140 40 170 Q48 186 30 190" />
          <path d="M70 126 Q58 160 70 180 Q78 192 66 196" />
          <path d="M86 130 Q82 164 92 188" />
          <path d="M100 132 Q100 168 104 192" />
          <path d="M114 130 Q118 164 110 188" />
          <path d="M130 126 Q144 160 132 180 Q124 192 136 196" />
          <path d="M142 118 Q170 140 160 170 Q152 186 170 190" />
          <path d="M150 108 Q182 118 184 146" />
        </g>
        {[[40, 168], [70, 178], [92, 182], [104, 184], [112, 180], [134, 176], [160, 166], [182, 140]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.5} fill="#FFD3C2" />
        ))}
        <ellipse cx={100} cy={84} rx={54} ry={56} fill="#F07F59" />
        <ellipse cx={82} cy={54} rx={16} ry={10} fill="#F9A88A" opacity={0.7} />
        <g className="lsa-head" style={{ transformOrigin: '100px 100px' }}>
          <Eye x={82} y={98} r={8} />
          <Eye x={118} y={98} r={8} />
          <Cheek x={68} y={114} r={8} />
          <Cheek x={132} y={114} r={8} />
          <Smile d="M90 116 Q100 124 110 116" />
        </g>
      </g>
    </>
  ),

  penguin: () => (
    <>
      <Shadow w={50} />
      <g className="lsa-body">
        <g className="lsa-legs" fill="#F59B2E">
          <ellipse cx={84} cy={184} rx={14} ry={6} />
          <ellipse cx={118} cy={184} rx={14} ry={6} />
        </g>
        <ellipse cx={100} cy={124} rx={50} ry={62} fill="#24303F" />
        <ellipse cx={100} cy={136} rx={34} ry={48} fill="#FBFBF7" />
        <g className="lsa-tail" style={{ transformOrigin: '54px 110px' }}>
          <path d="M54 104 Q30 130 38 160 Q52 140 60 122 Z" fill="#1B2533" />
        </g>
        <path d="M146 104 Q170 130 162 160 Q148 140 140 122 Z" fill="#1B2533" />
        <g className="lsa-head" style={{ transformOrigin: '100px 70px' }}>
          <path d="M70 74 Q72 38 100 36 Q128 38 130 74 Q118 66 100 78 Q82 66 70 74 Z" fill="#24303F" />
          <Eye x={88} y={70} r={6} />
          <Eye x={112} y={70} r={6} />
          <path d="M92 82 L100 96 L108 82 Z" fill="#F59B2E" />
          <Cheek x={78} y={86} r={6} />
          <Cheek x={122} y={86} r={6} />
        </g>
      </g>
    </>
  ),

  quokka: () => (
    <>
      <Shadow w={54} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '66px 170px' }}>
          <path d="M70 172 Q40 176 30 162" stroke="#7A5B3E" strokeWidth={9} strokeLinecap="round" fill="none" />
        </g>
        <g className="lsa-legs" fill="#7A5B3E">
          <ellipse cx={80} cy={182} rx={18} ry={7} />
          <ellipse cx={120} cy={182} rx={18} ry={7} />
        </g>
        <ellipse cx={100} cy={146} rx={40} ry={40} fill="#9C7A55" />
        <ellipse cx={100} cy={152} rx={24} ry={28} fill="#D9BF95" />
        <ellipse cx={82} cy={136} rx={7} ry={12} fill="#8C6B49" transform="rotate(20 82 136)" />
        <ellipse cx={118} cy={136} rx={7} ry={12} fill="#8C6B49" transform="rotate(-20 118 136)" />
        <g className="lsa-head" style={{ transformOrigin: '100px 90px' }}>
          <circle cx={70} cy={56} r={16} fill="#9C7A55" />
          <circle cx={130} cy={56} r={16} fill="#9C7A55" />
          <circle cx={70} cy={58} r={8} fill="#D9A7A0" />
          <circle cx={130} cy={58} r={8} fill="#D9A7A0" />
          <ellipse cx={100} cy={88} rx={36} ry={32} fill="#A8865F" />
          <ellipse cx={100} cy={102} rx={18} ry={13} fill="#D9BF95" />
          <ellipse cx={100} cy={96} rx={6} ry={4.5} fill={INK} />
          <Eye x={84} y={84} r={5.5} />
          <Eye x={116} y={84} r={5.5} />
          <path d="M88 104 Q100 116 112 104" stroke={INK} strokeWidth={3} fill="#5A3020" strokeLinecap="round" />
          <Cheek x={74} y={100} r={7} />
          <Cheek x={126} y={100} r={7} />
        </g>
      </g>
    </>
  ),

  rabbit: () => (
    <>
      <Shadow w={56} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '56px 160px' }}>
          <circle cx={54} cy={158} r={14} fill="#FFFFFF" />
        </g>
        <g className="lsa-legs" fill="#C9C3BD">
          <ellipse cx={76} cy={182} rx={20} ry={8} />
          <ellipse cx={122} cy={182} rx={14} ry={7} />
        </g>
        <ellipse cx={96} cy={150} rx={40} ry={34} fill="#D8D2CC" />
        <ellipse cx={106} cy={156} rx={18} ry={22} fill="#F4F0EC" />
        <g className="lsa-head" style={{ transformOrigin: '120px 100px' }}>
          <g className="lsa-extra" style={{ transformOrigin: '118px 76px' }}>
            <ellipse cx={104} cy={44} rx={12} ry={36} fill="#D8D2CC" transform="rotate(-10 104 44)" />
            <ellipse cx={104} cy={46} rx={6} ry={26} fill="#F3B2C2" transform="rotate(-10 104 46)" />
            <ellipse cx={134} cy={44} rx={12} ry={36} fill="#D8D2CC" transform="rotate(14 134 44)" />
            <ellipse cx={134} cy={46} rx={6} ry={26} fill="#F3B2C2" transform="rotate(14 134 46)" />
          </g>
          <circle cx={120} cy={100} r={30} fill="#E2DCD6" />
          <Eye x={108} y={96} r={6} />
          <Eye x={132} y={96} r={6} />
          <path d="M116 108 h8 l-4 5z" fill="#F07A98" />
          <Smile d="M114 116 Q120 120 126 116" w={2.2} />
          <path d="M98 112 h-14 M98 117 h-12 M142 112 h14 M142 117 h12" stroke="#B9B2AB" strokeWidth={1.6} />
          <Cheek x={102} y={110} r={5} />
          <Cheek x={138} y={110} r={5} />
        </g>
      </g>
    </>
  ),

  seal: () => (
    <>
      <Shadow w={78} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '40px 170px' }}>
          <path d="M44 168 Q20 166 10 150 Q16 172 12 184 Q30 178 46 180 Z" fill="#7C8A96" />
        </g>
        <path d="M40 176 Q50 120 110 110 Q150 104 160 130 Q150 176 110 182 Q70 186 40 176 Z" fill="#93A1AD" />
        <path d="M70 176 Q110 182 146 160 Q130 182 100 184 Q80 184 70 176 Z" fill="#C7D0D8" />
        <path d="M110 160 Q106 178 92 186 Q104 186 118 170 Z" fill="#7C8A96" />
        <g className="lsa-head" style={{ transformOrigin: '146px 112px' }}>
          <circle cx={146} cy={96} r={32} fill="#9AA8B4" />
          <ellipse cx={160} cy={108} rx={18} ry={13} fill="#C7D0D8" />
          <ellipse cx={164} cy={100} rx={6} ry={4.5} fill={INK} />
          <Eye x={134} y={88} r={7} />
          <Eye x={156} y={84} r={6} />
          <path d="M170 106 h18 M170 111 h16 M152 106 h-14 M152 111 h-12" stroke="#5E6A75" strokeWidth={1.6} />
          <Smile d="M156 114 Q164 118 172 112" w={2.5} />
          <Cheek x={140} y={106} r={6} />
        </g>
      </g>
    </>
  ),

  tiger: () => (
    <>
      <Shadow w={78} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '40px 130px' }}>
          <path d="M42 128 Q14 124 18 92" stroke="#F08A2C" strokeWidth={9} fill="none" strokeLinecap="round" />
          <path d="M22 112 l8 3 M18 100 l9 1" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
        <g className="lsa-legs" fill="#F08A2C">
          <rect x={52} y={146} width={20} height={38} rx={9} />
          <rect x={78} y={150} width={20} height={34} rx={9} />
          <rect x={112} y={150} width={20} height={34} rx={9} />
          <path d="M52 176 h20 M78 176 h20 M112 176 h20" stroke="#fff" strokeWidth={6} />
        </g>
        <ellipse cx={92} cy={132} rx={54} ry={30} fill="#F59A3C" />
        <ellipse cx={96} cy={148} rx={36} ry={12} fill="#FFF3E2" />
        {[60, 78, 96, 114].map((x) => (
          <path key={x} d={`M${x} 104 q4 14 -2 24`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        ))}
        <g className="lsa-head" style={{ transformOrigin: '140px 100px' }}>
          <circle cx={120} cy={68} r={11} fill="#F59A3C" />
          <circle cx={164} cy={68} r={11} fill="#F59A3C" />
          <circle cx={120} cy={68} r={5} fill="#FFE1C4" />
          <circle cx={164} cy={68} r={5} fill="#FFE1C4" />
          <circle cx={142} cy={96} r={34} fill="#F7A24A" />
          <path d="M120 106 Q142 136 164 106 Q160 124 142 128 Q124 124 120 106 Z" fill="#FFF3E2" />
          <path d="M142 66 v10 M132 68 l3 9 M152 68 l-3 9 M110 94 h10 M110 102 h9 M174 94 h-10 M174 102 h-9" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <path d="M136 106 h12 l-6 6z" fill="#F07A98" />
          <Eye x={130} y={92} r={5.5} />
          <Eye x={154} y={92} r={5.5} />
          <Smile d="M136 116 Q142 120 148 116" w={2.5} />
        </g>
      </g>
    </>
  ),

  umbrellabird: () => (
    <>
      <Shadow w={44} />
      <g className="lsa-body">
        <g className="lsa-legs" stroke="#4A4A55" strokeWidth={5} strokeLinecap="round">
          <path d="M88 168 L86 186 M110 168 L112 186" />
        </g>
        <g className="lsa-tail" style={{ transformOrigin: '70px 150px' }}>
          <path d="M70 146 Q50 170 54 186 Q72 172 80 156 Z" fill="#1E1E28" />
        </g>
        <ellipse cx={100} cy={132} rx={38} ry={42} fill="#2A2A36" />
        <path d="M78 122 Q100 108 124 126 Q114 156 86 150 Z" fill="#3A3A4C" />
        <g className="lsa-head" style={{ transformOrigin: '110px 90px' }}>
          <path d="M112 130 Q118 160 112 178 Q104 160 106 130 Z" fill="#1E1E28" />
          <circle cx={112} cy={84} r={26} fill="#2A2A36" />
          <g className="lsa-extra" style={{ transformOrigin: '110px 60px' }}>
            <path d="M68 66 Q80 24 116 22 Q156 26 160 66 Q140 56 114 58 Q90 56 68 66 Z" fill="#14141C" />
            <path d="M84 52 Q100 34 124 36" stroke="#4A4A66" strokeWidth={4} fill="none" strokeLinecap="round" />
          </g>
          <path d="M132 86 L152 92 L132 98 Z" fill="#3D3D3D" />
          <circle cx={120} cy={82} r={8} fill="#fff" />
          <Eye x={121} y={82} r={5} />
          <Cheek x={112} y={98} r={5} />
        </g>
      </g>
    </>
  ),

  vulture: () => (
    <>
      <Shadow w={56} />
      <g className="lsa-body">
        <g className="lsa-legs" stroke="#C9A06A" strokeWidth={6} strokeLinecap="round">
          <path d="M88 168 L84 186 M112 168 L116 186" />
        </g>
        <g className="lsa-tail" style={{ transformOrigin: '60px 150px' }}>
          <path d="M60 140 Q40 168 44 182 Q60 172 74 156 Z" fill="#5C3F28" />
        </g>
        <ellipse cx={100} cy={134} rx={46} ry={40} fill="#7A5638" />
        <path d="M58 116 Q40 150 60 172 Q74 150 80 126 Z" fill="#5C3F28" />
        <path d="M142 116 Q160 150 140 172 Q126 150 120 126 Z" fill="#5C3F28" />
        <path d="M72 104 Q100 88 128 104 Q118 118 100 116 Q82 118 72 104 Z" fill="#F4ECDF" />
        <g className="lsa-head" style={{ transformOrigin: '100px 96px' }}>
          <path d="M94 104 Q92 80 100 70 Q108 80 106 104 Z" fill="#E59A8A" />
          <circle cx={102} cy={58} r={20} fill="#EFA898" />
          <path d="M116 54 Q134 56 132 70 Q126 64 116 66 Z" fill="#E0C27A" />
          <path d="M128 66 Q132 72 126 74" stroke="#8C6A2A" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Eye x={106} y={52} r={5} />
          <Cheek x={98} y={66} r={5} />
        </g>
      </g>
    </>
  ),

  wolf: () => (
    <>
      <Shadow w={76} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '42px 124px' }}>
          <path d="M46 122 Q14 118 12 146 Q30 150 50 136 Z" fill="#7D8794" />
          <path d="M14 142 Q20 148 28 146" stroke="#E8ECF0" strokeWidth={6} strokeLinecap="round" />
        </g>
        <g className="lsa-legs" fill="#7D8794">
          <rect x={54} y={146} width={16} height={38} rx={7} />
          <rect x={76} y={150} width={16} height={34} rx={7} />
          <rect x={112} y={150} width={16} height={34} rx={7} />
          <rect x={132} y={146} width={16} height={38} rx={7} />
        </g>
        <ellipse cx={96} cy={130} rx={56} ry={28} fill="#8F99A6" />
        <path d="M120 116 Q150 120 146 150 Q130 156 116 148 Z" fill="#E8ECF0" />
        <g className="lsa-head" style={{ transformOrigin: '146px 104px' }}>
          <path d="M128 72 L134 40 L148 66 Z" fill="#7D8794" />
          <path d="M156 66 L168 40 L172 74 Z" fill="#7D8794" />
          <path d="M134 66 L136 50 L144 64 Z" fill="#E7A9B8" />
          <circle cx={150} cy={90} r={28} fill="#97A1AE" />
          <path d="M156 92 Q196 98 192 110 Q176 120 152 114 Z" fill="#E8ECF0" />
          <ellipse cx={190} cy={102} rx={6} ry={4.5} fill={INK} />
          <path d="M126 96 Q140 116 156 112 L150 120 Q132 116 126 96 Z" fill="#E8ECF0" />
          <Eye x={146} y={84} r={5.5} />
          <Eye x={164} y={84} r={5} />
          <Smile d="M168 112 Q176 116 184 112" w={2.5} />
        </g>
      </g>
    </>
  ),

  fox: () => (
    <>
      <Shadow w={76} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '42px 130px' }}>
          <path d="M46 126 Q6 110 10 150 Q20 172 56 146 Z" fill="#F07A2A" />
          <path d="M10 150 Q14 160 26 162 Q20 150 18 140 Z" fill="#FFFFFF" />
        </g>
        <g className="lsa-legs" fill="#3B2A22">
          <rect x={58} y={150} width={14} height={34} rx={6} />
          <rect x={78} y={152} width={14} height={32} rx={6} />
          <rect x={112} y={152} width={14} height={32} rx={6} />
          <rect x={130} y={150} width={14} height={34} rx={6} />
        </g>
        <ellipse cx={96} cy={134} rx={54} ry={26} fill="#F58A35" />
        <path d="M118 120 Q148 126 144 154 Q128 160 114 150 Z" fill="#FFFFFF" />
        <g className="lsa-head" style={{ transformOrigin: '146px 104px' }}>
          <path d="M126 74 L128 38 L148 68 Z" fill="#F07A2A" />
          <path d="M156 68 L176 38 L176 78 Z" fill="#F07A2A" />
          <path d="M131 68 L132 50 L142 66 Z" fill="#3B2A22" />
          <path d="M162 66 L172 50 L171 72 Z" fill="#3B2A22" />
          <circle cx={150} cy={92} r={28} fill="#F7964A" />
          <path d="M124 96 Q150 130 196 104 Q170 118 150 116 Q134 112 124 96 Z" fill="#FFFFFF" />
          <path d="M160 96 Q192 100 196 104 Q176 112 160 108 Z" fill="#FFFFFF" />
          <ellipse cx={194} cy={103} rx={5.5} ry={4.5} fill={INK} />
          <Eye x={146} y={86} r={5.5} />
          <Eye x={166} y={86} r={5} />
          <Cheek x={140} y={102} r={5} />
        </g>
      </g>
    </>
  ),

  yak: () => (
    <>
      <Shadow w={82} />
      <g className="lsa-body">
        <g className="lsa-legs" fill="#3A2A20">
          <rect x={50} y={150} width={20} height={34} rx={8} />
          <rect x={76} y={154} width={20} height={30} rx={8} />
          <rect x={112} y={154} width={20} height={30} rx={8} />
          <rect x={132} y={150} width={20} height={34} rx={8} />
        </g>
        <g className="lsa-tail" style={{ transformOrigin: '34px 120px' }}>
          <path d="M36 118 Q20 134 22 160 Q32 150 40 132 Z" fill="#4A3426" />
        </g>
        <path d="M30 118 Q40 80 100 82 Q160 80 166 118 L170 158 Q150 152 140 164 Q120 154 100 164 Q80 154 62 164 Q46 152 30 160 Z" fill="#5B4130" />
        <path d="M60 96 Q66 120 58 140 M84 92 Q90 120 82 146 M108 92 Q112 120 106 146 M132 96 Q136 120 130 142" stroke="#45301F" strokeWidth={3} fill="none" strokeLinecap="round" />
        <g className="lsa-head" style={{ transformOrigin: '150px 104px' }}>
          <path d="M132 76 Q108 62 112 44 Q122 60 140 66 Z" fill="#EDE3CF" />
          <path d="M172 76 Q196 62 192 44 Q182 60 164 66 Z" fill="#EDE3CF" />
          <path d="M124 80 Q150 64 180 80 L184 120 Q152 138 120 120 Z" fill="#6B4C38" />
          <ellipse cx={152} cy={116} rx={20} ry={14} fill="#B49A80" />
          <ellipse cx={144} cy={116} rx={3} ry={2.4} fill={INK} />
          <ellipse cx={160} cy={116} rx={3} ry={2.4} fill={INK} />
          <path d="M126 78 Q152 70 178 78 Q166 92 152 86 Q138 92 126 78 Z" fill="#4A3426" />
          <Eye x={140} y={96} r={5} />
          <Eye x={164} y={96} r={5} />
          <Smile d="M146 124 Q152 128 158 124" w={2.2} />
        </g>
      </g>
    </>
  ),

  zebra: () => (
    <>
      <Shadow w={76} />
      <g className="lsa-body">
        <g className="lsa-tail" style={{ transformOrigin: '40px 120px' }}>
          <path d="M42 118 Q26 130 28 150" stroke="#F7F7F2" strokeWidth={5} fill="none" strokeLinecap="round" />
          <ellipse cx={28} cy={154} rx={5} ry={8} fill="#222" />
        </g>
        <g className="lsa-legs">
          {[52, 76, 112, 134].map((x) => (
            <g key={x}>
              <rect x={x} y={146} width={16} height={38} rx={6} fill="#F7F7F2" />
              <path d={`M${x} 158 h16 M${x} 170 h16`} stroke="#222" strokeWidth={4} />
              <rect x={x} y={178} width={16} height={7} rx={2} fill="#222" />
            </g>
          ))}
        </g>
        <ellipse cx={94} cy={128} rx={56} ry={30} fill="#F7F7F2" />
        {[54, 70, 86, 102, 118].map((x, i) => (
          <path key={x} d={`M${x} ${100 + (i % 2) * 2} q-6 16 2 32`} stroke="#222" strokeWidth={6} fill="none" strokeLinecap="round" />
        ))}
        <g className="lsa-head" style={{ transformOrigin: '140px 104px' }}>
          <path d="M126 112 Q124 70 140 54 Q150 68 152 100 Z" fill="#F7F7F2" />
          <path d="M126 64 Q138 44 152 52" stroke="#222" strokeWidth={9} strokeLinecap="round" fill="none" />
          <path d="M132 70 l14 4 M130 82 l16 4 M130 94 l18 2" stroke="#222" strokeWidth={5} strokeLinecap="round" />
          <path d="M138 70 Q160 58 178 82 Q190 100 186 112 Q176 124 160 118 Q140 104 138 70 Z" fill="#F7F7F2" />
          <ellipse cx={182} cy={110} rx={11} ry={12} fill="#2F2F2F" />
          <circle cx={184} cy={106} r={2.2} fill="#999" />
          <path d="M150 64 L148 48 L160 62 Z" fill="#F7F7F2" stroke="#222" strokeWidth={2} />
          <path d="M152 80 l14 -6 M156 92 l16 -4" stroke="#222" strokeWidth={4} strokeLinecap="round" />
          <Eye x={162} y={80} r={5} />
          <Cheek x={168} y={96} r={5} />
        </g>
      </g>
    </>
  ),
};

export const ANIMAL_ART_IDS = Object.keys(ART);

export type AnimalBehaviour = 'idle' | 'walk' | 'eat' | 'play' | 'celebrate' | 'look' | 'still';

/**
 * An animal. `silhouette` draws it as a dark shape (undiscovered animals in the book).
 * `behaviour` picks a CSS animation set; with reduced motion only blinking remains.
 */
export function AnimalArt({ id, silhouette = false, behaviour = 'idle', size, title }: { id: string; silhouette?: boolean; behaviour?: AnimalBehaviour; size?: number | string; title?: string }) {
  const draw = ART[id];
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`lsa lsa--${behaviour}${silhouette ? ' lsa--silhouette' : ''}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g className="lsa-root">{draw ? draw() : null}</g>
    </svg>
  );
}
