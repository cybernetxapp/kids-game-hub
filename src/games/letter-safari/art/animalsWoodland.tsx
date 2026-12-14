import { Cheek, Eye, far, Fur, Ground, Leg, Line, Melt, type Draw } from './animalKit';

/** Animals of the Woodland Discovery. */
export const WOODLAND_ANIMALS: Record<string, Draw> = {
  bear: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#B8814E', '#8A572C', '#5E3717']} /><Fur id={u + 'f'} c={['#C68F5C', '#9A6538', '#6E431F']} /><Fur id={u + 's'} c={['#F7DDB8', '#DDB486', '#B98B5C']} /></defs>
    <Ground x={100} w={68} />
    <g className="lsa-body">
      <path d="M46 148 C44 116 68 98 100 98 C132 98 156 116 154 148 C154 174 132 185 100 185 C68 185 46 174 46 148Z" fill={`url(#${u}b)`} />
      <path d="M68 152 C68 128 82 118 100 118 C118 118 132 128 132 152 C132 172 118 180 100 180 C82 180 68 172 68 152Z" fill={`url(#${u}s)`} />
      <g className="lsa-legs"><ellipse cx={62} cy={171} rx={21} ry={17} fill="#7A4A23" transform="rotate(-14 62 171)" /><ellipse cx={138} cy={171} rx={21} ry={17} fill="#7A4A23" transform="rotate(14 138 171)" /><g fill="#DDB486"><ellipse cx={62} cy={175} rx={9} ry={7} /><circle cx={50} cy={164} r={3.4} /><circle cx={60} cy={161} r={3.4} /><circle cx={70} cy={163} r={3.4} /><ellipse cx={138} cy={175} rx={9} ry={7} /><circle cx={150} cy={164} r={3.4} /><circle cx={140} cy={161} r={3.4} /><circle cx={130} cy={163} r={3.4} /></g></g>
      <path d="M58 110 C38 120 32 142 42 156 C52 164 64 156 68 144 C72 132 70 118 58 110Z M142 110 C162 120 168 142 158 156 C148 164 136 156 132 144 C128 132 130 118 142 110Z" fill="#7A4A23" />
      <g className="lsa-head" style={{ transformOrigin: '100px 104px' }}>
        <circle cx={60} cy={42} r={18} fill="#8A572C" /><circle cx={140} cy={42} r={18} fill="#8A572C" /><circle cx={61} cy={44} r={10} fill="#DDB486" /><circle cx={139} cy={44} r={10} fill="#DDB486" />
        <path d="M100 28 C132 28 150 50 150 76 C150 104 128 118 100 118 C72 118 50 104 50 76 C50 50 68 28 100 28Z" fill={`url(#${u}f)`} />
        <path d="M100 74 C116 74 126 84 126 96 C126 108 114 114 100 114 C86 114 74 108 74 96 C74 84 84 74 100 74Z" fill={`url(#${u}s)`} />
        <path d="M89 84 Q100 77 111 84 Q109 94 100 95 Q91 94 89 84Z" fill="#33211B" /><ellipse cx={96} cy={84} rx={3} ry={1.5} fill="#fff" opacity={0.6} /><Line d="M100 95 V99 M88 100 Q95 107 100 99 Q105 107 112 100" w={2.8} />
        <Eye x={78} y={72} r={7.6} /><Eye x={122} y={72} r={7.6} /><Line d="M69 59 Q76 55 84 58 M116 58 Q124 55 131 59" w={2.8} c="#5E3717" /><Cheek x={65} y={91} r={8} /><Cheek x={135} y={91} r={8} /><Line d="M66 54 Q74 40 90 37" w={5} c="#fff" o={0.2} />
      </g>
    </g>
  </>),

  rabbit: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#F6EFE8', '#D8CBBE', '#AB9A8B']} /><Fur id={u + 'f'} c={['#FCF7F2', '#E5DACF', '#BFAFA1']} /></defs>
    <Ground x={94} w={62} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '50px 160px' }}><path d="M50 146 C40 138 28 146 30 154 C22 158 24 170 32 172 C36 180 50 180 54 172Z" fill="#fff" /><path d="M32 172 C36 180 50 180 54 172 Q42 174 32 172Z" fill="#D8CBBE" /></g>
      <path d="M46 154 C46 126 70 114 98 116 C126 116 138 136 136 160 C134 180 116 185 92 185 C62 185 46 176 46 154Z" fill={`url(#${u}b)`} />
      <path d="M104 124 C124 124 134 140 132 160 C130 176 118 182 108 180 C96 174 94 134 104 124Z" fill="#FFFDFA" />
      <g className="lsa-legs"><path d="M52 160 C52 142 68 134 82 142 C94 150 92 170 82 178 H62 C54 176 52 168 52 160Z" fill="#C4B4A5" opacity={0.6} /><path d="M54 181 C54 172 70 170 84 172 C96 174 98 184 92 187 H62 Q54 187 54 181Z" fill="#EFE6DD" /><path d="M104 182 C102 166 104 154 110 152 C118 152 120 168 120 178 Q122 187 114 187 H108 Q104 187 104 182Z M122 180 C122 166 124 156 128 156 C134 158 134 170 134 178 Q136 186 130 186 H126 Q122 186 122 180Z" fill="#E8DDD2" /></g>
      <g className="lsa-head" style={{ transformOrigin: '116px 112px' }}>
        <g className="lsa-extra" style={{ transformOrigin: '116px 70px' }}><path d="M108 74 C88 60 78 28 86 10 C100 8 116 38 118 68Z M122 72 C122 42 136 12 150 12 C158 30 148 60 132 76Z" fill="#D8CBBE" /><path d="M107 66 C94 52 86 32 90 18 C100 22 110 42 112 64Z M126 66 C128 44 138 26 147 20 C150 34 144 54 132 68Z" fill="#F6B3C3" /></g>
        <path d="M118 62 C144 62 158 78 158 98 C158 120 140 130 118 130 C96 130 78 120 78 98 C78 78 92 62 118 62Z" fill={`url(#${u}f)`} />
        <path d="M113 120 h10 v6 q-5 3 -10 0z" fill="#fff" stroke="#BFAFA1" strokeWidth={1.2} /><ellipse cx={109} cy={115} rx={11} ry={8} fill="#fff" /><ellipse cx={127} cy={115} rx={11} ry={8} fill="#fff" />
        <path d="M111 105 Q118 101 125 105 Q123 112 118 113 Q113 112 111 105Z" fill="#F07A98" /><Line d="M118 113 V116 M109 118 Q114 123 118 117 Q122 123 127 118" w={2.2} />
        <Line d="M98 112 L80 109 M98 117 L81 120 M138 112 L156 109 M138 117 L155 120" w={1.5} c="#A08E7E" o={0.8} /><Eye x={98} y={94} r={7.8} /><Eye x={138} y={94} r={7.8} /><Line d="M90 81 Q97 77 104 80 M132 80 Q139 77 146 81" w={2.3} c="#AB9A8B" /><Cheek x={88} y={108} r={7} /><Cheek x={148} y={108} r={7} />
      </g>
    </g>
  </>),

  kiwi: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#C08E5C', '#8F6237', '#5F3D1E']} /><Fur id={u + 'f'} c={['#CFA06E', '#A2744A', '#7A5230']} /><clipPath id={u + 'c'}><path d="M22 122 C22 84 58 66 92 72 C114 76 136 88 138 112 C140 146 112 166 80 166 C44 166 22 150 22 122Z" /></clipPath></defs>
    <Ground x={90} w={56} />
    <g className="lsa-body">
      <g className="lsa-legs" stroke="#D9AE62" strokeLinecap="round" fill="none"><path d="M70 158 L66 182 M98 158 L102 182" strokeWidth={7.5} /><path d="M66 182 L54 185 M66 182 L68 186 M66 182 L80 185 M102 182 L90 185 M102 182 L104 186 M102 182 L116 185" strokeWidth={4.5} /></g>
      <path d="M22 122 C22 84 58 66 92 72 C114 76 136 88 138 112 C140 146 112 166 80 166 C44 166 22 150 22 122Z" fill={`url(#${u}b)`} />
      <g clipPath={`url(#${u}c)`} fill="none" strokeLinecap="round" strokeWidth={2.6}>
        {Array.from({ length: 46 }, (_, i) => { const r = Math.floor(i / 9), x = 30 + (i % 9) * 13 + (r % 2) * 6, y = 84 + r * 16; return <path key={i} d={`M${x} ${y} q-3 8 -9 12`} stroke={i % 3 ? '#54351A' : '#D3A26C'} opacity={i % 3 ? 0.4 : 0.55} />; })}
      </g>
      <path d="M24 134 q-8 6 -6 14 q6 -2 12 -4 M34 150 q-5 7 -1 13 q6 -3 11 -7" fill="#6E4824" />
      <g className="lsa-head" style={{ transformOrigin: '128px 92px' }}>
        <path d="M156 78 C176 84 190 106 193 140 C194 146 189 147 187 141 C180 114 168 100 150 94Z" fill="#F1DCA6" /><path d="M158 88 C174 98 184 114 190 142" fill="none" stroke="#C6A35E" strokeWidth={1.8} />
        <path d="M134 42 C154 42 166 58 163 78 C160 96 146 104 130 108 C114 110 100 98 102 78 C104 56 116 42 134 42Z" fill={`url(#${u}f)`} />
        <Line d="M126 42 q-4 -7 -10 -8 M134 41 q0 -8 -3 -11 M142 43 q4 -6 8 -6" w={2.8} c="#7A5230" /><Line d="M108 92 q-3 7 -8 9 M120 100 q-2 7 -7 10 M112 66 q-5 4 -8 9" w={2.4} c="#5F3D1E" o={0.45} />
        <Line d="M156 92 q8 8 10 15 M152 95 q4 8 4 14 M160 76 q8 -2 13 -6" w={1.5} c="#5F3D1E" o={0.7} />
        <Eye x={140} y={72} r={7} /><Line d="M133 60 Q139 56 146 60" w={2.3} c="#6E4824" /><Cheek x={132} y={89} r={8} /><Line d="M146 92 Q151 95 156 93" w={2.2} />
      </g>
    </g>
  </>),

  wolf: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#C3CEDA', '#8C9AAA', '#5B6979']} /><Fur id={u + 'f'} c={['#CFD9E3', '#9BA9B8', '#6A7888']} /><Melt id={u + 'l'} c="#93A1B0" /></defs>
    <Ground x={96} w={74} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '46px 122px' }}><path d="M50 116 C28 112 10 126 6 148 C4 160 8 168 14 172 Q18 166 24 168 Q28 160 36 160 C46 154 54 142 56 130Z" fill="#748394" /><path d="M6 150 C4 160 8 168 14 172 Q18 166 24 168 Q26 163 30 161 Q20 160 18 152 Q12 154 6 150Z" fill="#F1F5F8" /></g>
      <g className="lsa-legs" style={far}><Leg x={72} y={136} w={18} fill="#5F6D7D" /><Leg x={122} y={136} w={18} fill="#5F6D7D" /></g>
      <path d="M38 126 C38 104 62 98 92 101 C122 98 142 106 142 128 C142 150 120 156 92 156 C58 156 38 150 38 126Z" fill={`url(#${u}b)`} /><path d="M44 114 C56 100 84 100 112 102 C104 112 98 108 92 116 C84 110 78 118 70 112 C62 118 54 112 44 114Z" fill="#5B6979" opacity={0.6} />
      <g className="lsa-legs"><Leg x={54} y={134} w={19} fill={`url(#${u}l)`} foot="#EDF2F6" /><Leg x={106} y={134} w={19} fill={`url(#${u}l)`} foot="#EDF2F6" /></g>
      <path d="M112 112 Q134 108 144 120 Q148 146 134 160 Q130 152 126 158 Q120 150 115 152 Q106 132 112 112Z" fill="#F1F5F8" />
      <g className="lsa-head" style={{ transformOrigin: '138px 108px' }}>
        <path d="M108 70 C100 48 102 28 108 18 C122 26 134 40 138 56Z M170 70 C178 48 176 28 170 18 C156 26 144 40 140 56Z" fill="#748394" /><path d="M112 62 C107 48 108 37 111 30 C120 37 127 46 130 56Z M166 62 C171 48 170 37 167 30 C158 37 151 46 148 56Z" fill="#EBB4C0" />
        <path d="M139 44 C164 44 178 58 181 78 L192 90 L182 94 L188 106 L174 106 C166 118 154 126 139 126 C124 126 112 118 104 106 L90 106 L96 94 L86 90 L97 78 C100 58 114 44 139 44Z" fill={`url(#${u}f)`} />
        <path d="M104 106 L90 106 L96 94 L90 91 C108 82 124 90 132 98 Q139 92 146 98 C154 90 170 82 188 91 L182 94 L188 106 L174 106 C166 118 154 126 139 126 C124 126 112 118 104 106Z" fill="#F4F7FA" /><path d="M133 46 Q139 43 145 46 L142 84 H136Z" fill="#5B6979" opacity={0.5} />
        <ellipse cx={120} cy={68} rx={7} ry={3.5} fill="#F4F7FA" opacity={0.85} transform="rotate(-14 120 68)" /><ellipse cx={158} cy={68} rx={7} ry={3.5} fill="#F4F7FA" opacity={0.85} transform="rotate(14 158 68)" />
        <path d="M130 100 Q139 94 148 100 Q146 109 139 110 Q132 109 130 100Z" fill="#26242A" /><ellipse cx={136} cy={100.5} rx={2.4} ry={1.2} fill="#fff" opacity={0.6} /><Line d="M139 110 V113 M129 114 Q135 119 139 113 Q143 119 149 114" w={2.4} />
        <Eye x={120} y={82} r={6.8} iris="#3F86B8" /><Eye x={158} y={82} r={6.8} iris="#3F86B8" /><Cheek x={111} y={99} r={6.5} /><Cheek x={167} y={99} r={6.5} />
      </g>
    </g>
  </>),

  yak: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#A5795A', '#6F4C35', '#432B1C']} /><Fur id={u + 'f'} c={['#B58868', '#805A41', '#533625']} /><Fur id={u + 'h'} c={['#FFFBEA', '#F0E2BF', '#C9B283']} /><Fur id={u + 's'} c={['#F7DCC8', '#DDB59B', '#B98B72']} /></defs>
    <Ground x={96} w={82} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '28px 114px' }}><path d="M32 106 C12 112 4 138 8 168 Q14 164 16 160 Q20 168 26 164 C30 148 34 136 40 126Z" fill="#533625" /></g>
      <g className="lsa-legs" style={far}><Leg x={66} y={148} w={19} fill="#3D281B" foot="#231610" /><Leg x={124} y={148} w={19} fill="#3D281B" foot="#231610" /></g>
      <g className="lsa-legs"><Leg x={46} y={150} w={21} fill="#5A3D2A" foot="#2C1C13" /><Leg x={102} y={150} w={21} fill="#5A3D2A" foot="#2C1C13" /></g>
      <path d="M24 124 C22 92 44 78 72 82 C88 68 116 70 128 84 C146 92 152 110 148 134 L146 172 Q138 170 134 160 Q128 174 120 172 Q114 168 112 160 Q104 176 96 173 Q90 168 88 160 Q80 176 72 173 Q66 168 64 160 Q56 174 48 171 Q42 166 41 158 Q34 168 28 164 Q22 144 24 124Z" fill={`url(#${u}b)`} />
      <Line d="M42 104 Q46 130 38 150 M62 100 Q68 128 60 152 M84 98 Q92 128 84 154 M106 102 Q114 128 108 152" w={3.5} c="#432B1C" o={0.5} /><Line d="M52 98 Q58 116 52 134 M74 92 Q82 112 76 134" w={3.5} c="#D0A382" o={0.4} />
      <g className="lsa-head" style={{ transformOrigin: '138px 108px' }}>
        <path d="M118 68 C98 68 86 52 90 28 Q94 24 97 29 C98 44 108 52 126 52Z M162 68 C182 68 194 52 190 28 Q186 24 183 29 C182 44 172 52 154 52Z" fill={`url(#${u}h)`} /><Line d="M93 44 l7 -3 M101 56 l5 -6 M187 44 l-7 -3 M179 56 l-5 -6" w={2} c="#B79C66" />
        <path d="M112 76 C98 70 86 76 84 84 C92 92 106 92 116 88Z M168 76 C182 70 194 76 196 84 C188 92 174 92 164 88Z" fill="#6F4C35" /><path d="M108 80 Q98 78 91 83 Q100 88 110 86Z M172 80 Q182 78 189 83 Q180 88 170 86Z" fill="#E6AFA0" />
        <path d="M140 52 C164 52 174 68 172 90 C172 116 160 134 140 134 C120 134 108 116 108 90 C106 68 116 52 140 52Z" fill={`url(#${u}f)`} />
        <path d="M140 102 C158 100 168 110 166 122 C164 136 152 140 140 140 C128 140 116 136 114 122 C112 110 122 100 140 102Z" fill={`url(#${u}s)`} /><ellipse cx={131} cy={114} rx={3.6} ry={2.8} fill="#6B4436" /><ellipse cx={149} cy={114} rx={3.6} ry={2.8} fill="#6B4436" /><Line d="M128 125 Q140 134 152 125" w={2.6} />
        <Eye x={123} y={92} r={6.8} /><Eye x={157} y={92} r={6.8} /><Cheek x={115} y={106} r={6} /><Cheek x={165} y={106} r={6} />
        <path d="M108 78 C104 54 122 42 140 42 C158 42 176 54 172 78 Q166 84 161 77 Q157 88 150 80 Q146 92 139 82 Q132 92 128 80 Q122 88 118 77 Q113 84 108 78Z" fill="#533625" /><Line d="M122 58 Q118 66 119 74 M138 52 Q135 66 138 76 M154 56 Q158 66 157 74" w={2.6} c="#A5795A" o={0.65} />
      </g>
    </g>
  </>),

  fox: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#FFB364', '#F2853A', '#CE5E1E']} /><Fur id={u + 'f'} c={['#FFBE75', '#F68F42', '#DC6C28']} /><Melt id={u + 'l'} c="#EE8238" /></defs>
    <Ground x={100} w={68} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '52px 138px' }}>
        <path d="M58 146 C34 160 4 142 8 110 C10 92 22 84 32 78 C32 94 46 102 56 116 C64 126 66 138 58 146Z" fill={`url(#${u}b)`} />
        <path d="M32 78 C32 90 38 96 45 103 C38 102 37 107 31 104 C28 110 20 107 10 106 C12 92 22 84 32 78Z" fill="#FFF7EA" />
      </g>
      <g className="lsa-legs" style={far}><Leg x={76} y={140} w={14} fill="#B85219" foot="#2E211C" /><Leg x={122} y={140} w={14} fill="#B85219" foot="#2E211C" /></g>
      <path d="M44 132 C44 112 66 108 90 110 C116 106 136 108 138 128 C140 150 116 154 90 154 C62 154 44 150 44 132Z" fill={`url(#${u}b)`} />
      <g className="lsa-legs"><Leg x={60} y={138} w={15} fill={`url(#${u}l)`} /><Leg x={106} y={140} w={15} fill={`url(#${u}l)`} />
        <path d="M53.5 163 Q60 168 67 163 L67 178 Q71 186 66 186 H56 Q52 186 53.5 178Z M99.5 163 Q106 168 113 163 L113 178 Q117 186 112 186 H102 Q98 186 99.5 178Z" fill="#3B2A22" /></g>
      <path d="M112 116 Q132 112 140 122 Q142 146 128 156 Q126 148 122 154 Q119 146 114 148 Q108 132 112 116Z" fill="#FFF7EA" />
      <g className="lsa-head" style={{ transformOrigin: '138px 108px' }}>
        <path d="M108 76 C100 54 102 36 108 26 C122 34 134 46 138 60Z M170 76 C178 54 176 36 170 26 C156 34 144 46 140 60Z" fill="#E67A32" />
        <path d="M112 68 C107 54 108 44 111 37 C120 44 127 52 130 60Z M166 68 C171 54 170 44 167 37 C158 44 151 52 148 60Z" fill="#4A2E24" />
        <path d="M139 50 C162 50 178 66 182 90 C170 94 162 108 150 118 Q139 125 128 118 C116 108 108 94 96 90 C100 66 116 50 139 50Z" fill={`url(#${u}f)`} />
        <path d="M96 90 C112 84 126 90 139 104 C152 90 166 84 182 90 C170 94 162 108 150 118 Q139 125 128 118 C116 108 108 94 96 90Z" fill="#FFF7EA" />
        <path d="M133 54 Q139 50 145 54 L141 84 H137Z" fill="#FFD3A0" opacity={0.65} />
        <path d="M132 106 Q139 102 146 106 Q145 113 139 114 Q133 113 132 106Z" fill="#33211B" /><ellipse cx={137} cy={106.5} rx={2} ry={1.1} fill="#fff" opacity={0.6} />
        <Line d="M139 114 V116 M131 116 Q136 120 139 116 Q142 120 147 116" w={2.2} />
        <Eye x={121} y={84} r={6.2} iris="#C07A24" /><Eye x={157} y={84} r={6.2} iris="#C07A24" /><Line d="M114 73 Q120 69 126 72 M152 72 Q158 69 164 73" w={2.4} c="#C25A1E" /><Cheek x={113} y={98} r={6} /><Cheek x={165} y={98} r={6} />
      </g>
    </g>
  </>),

};
