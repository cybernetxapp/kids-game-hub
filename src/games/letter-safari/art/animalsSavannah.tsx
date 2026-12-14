import { Cheek, Eye, far, Fur, Ground, Leg, Line, Melt, petals, type Draw } from './animalKit';

/** Animals of the Sunny Savannah. */
export const SAVANNAH_ANIMALS: Record<string, Draw> = {
  ant: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#F39A6C', '#CC5633', '#8E2F1B']} /><Fur id={u + 'f'} c={['#FAB088', '#DE6A42', '#A93E24']} /></defs>
    <Ground x={96} w={66} />
    <g className="lsa-legs" style={far} fill="none" stroke="#7E2B19" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"><path d="M88 136 C74 132 62 146 58 164 L50 182 M100 142 C106 152 112 164 110 183 M106 138 C122 134 136 148 142 164 L150 182" /></g>
    <g className="lsa-body">
      <path d="M12 122 C12 98 32 88 52 90 C74 92 84 108 82 126 C80 146 62 154 44 152 C24 150 12 142 12 122Z" fill={`url(#${u}b)`} />
      <Line d="M36 93 Q26 120 37 150 M56 91 Q48 120 57 151" w={4.5} c="#7E2B19" o={0.3} /><Line d="M24 112 Q27 102 36 99" w={5} c="#fff" o={0.4} />
      <ellipse cx={96} cy={132} rx={21} ry={17} fill={`url(#${u}b)`} />
      <g className="lsa-legs" fill="none" stroke="#B2452A" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M86 142 C72 148 74 162 68 174 L61 185 M97 146 C92 160 98 170 90 185 M108 142 C122 150 120 164 128 174 L135 185" /></g>
      <g className="lsa-head" style={{ transformOrigin: '120px 130px' }}>
        <g className="lsa-extra" style={{ transformOrigin: '146px 88px' }}><Line d="M136 84 Q132 58 114 50 M156 84 Q162 58 182 54" w={4.5} c="#7E2B19" /><ellipse cx={113} cy={50} rx={7} ry={5.5} fill="#A93E24" transform="rotate(24 113 50)" /><ellipse cx={183} cy={54} rx={7} ry={5.5} fill="#A93E24" transform="rotate(-14 183 54)" /></g>
        <path d="M146 76 C170 76 184 92 184 112 C184 134 166 148 146 148 C126 148 110 134 110 112 C110 92 124 76 146 76Z" fill={`url(#${u}f)`} />
        <path d="M122 98 Q128 86 142 84" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.4} />
        <Eye x={133} y={110} r={7.5} /><Eye x={161} y={110} r={7.5} /><Line d="M126 97 Q132 93 138 96 M156 96 Q162 93 168 97" w={2.4} c="#8E2F1B" />
        <path d="M137 127 Q147 130 157 127 Q154 138 147 138 Q140 138 137 127Z" fill="#7A1F24" /><path d="M142 135 Q147 131 152 135 Q147 139 142 135Z" fill="#F48A94" />
        <Cheek x={123} y={124} r={7} /><Cheek x={171} y={124} r={7} />
      </g>
    </g>
  </>),

  hippo: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#C5B5D6', '#9C8AB2', '#75638D']} /><Fur id={u + 'f'} c={['#D2C4E1', '#AC9AC1', '#8B78A3']} /><Fur id={u + 'n'} c={['#E4D5E9', '#C5AFCF', '#A68EB8']} /><Melt id={u + 'l'} c="#A391B9" /></defs>
    <Ground x={94} w={80} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '22px 118px' }}><Line d="M24 118 Q12 118 10 128" w={5.5} c="#806E98" /><circle cx={10} cy={129} r={3.6} fill="#5E4D75" /></g>
      <g className="lsa-legs" style={far}><Leg x={68} y={144} w={25} fill="#75638D" /><Leg x={122} y={144} w={25} fill="#75638D" /></g>
      <path d="M20 124 C20 92 52 82 86 84 C122 84 142 100 142 130 C142 156 116 166 82 166 C42 166 20 156 20 124Z" fill={`url(#${u}b)`} />
      <path d="M40 154 Q80 172 118 156 Q80 164 40 154Z" fill="#E4D5E9" opacity={0.5} />
      <g className="lsa-legs"><Leg x={44} y={142} w={27} fill={`url(#${u}l)`} /><Leg x={98} y={146} w={27} fill={`url(#${u}l)`} /><g fill="#EFE6F2">{[36, 44, 52, 90, 98, 106].map((x) => <path key={x} d={`M${x - 3} 186 a3.4 4 0 0 1 6.8 0z`} />)}</g></g>
      <Line d="M36 106 Q46 97 58 94" w={4} c="#fff" o={0.3} />
      <g className="lsa-head" style={{ transformOrigin: '134px 110px' }}>
        <ellipse cx={116} cy={54} rx={10} ry={11} fill="#8B78A3" transform="rotate(-20 116 54)" /><ellipse cx={164} cy={54} rx={10} ry={11} fill="#8B78A3" transform="rotate(20 164 54)" />
        <ellipse cx={116.5} cy={55} rx={5} ry={6} fill="#EBAEBF" transform="rotate(-20 116 54)" /><ellipse cx={163.5} cy={55} rx={5} ry={6} fill="#EBAEBF" transform="rotate(20 164 54)" />
        <path d="M140 50 C162 50 172 66 172 84 C172 104 160 112 140 112 C120 112 108 104 108 84 C108 66 118 50 140 50Z" fill={`url(#${u}f)`} />
        <path d="M140 94 C166 90 188 102 188 121 C188 139 166 145 140 143 C114 145 92 139 92 121 C92 102 114 90 140 94Z" fill={`url(#${u}n)`} />
        <path d="M104 106 Q118 97 134 99" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.4} />
        <ellipse cx={126} cy={108} rx={5} ry={3.8} fill="#5E4D75" transform="rotate(-18 126 108)" /><ellipse cx={154} cy={108} rx={5} ry={3.8} fill="#5E4D75" transform="rotate(18 154 108)" />
        <path d="M119 133 h10 v7 q-5 5 -10 0z M151 133 h10 v7 q-5 5 -10 0z" fill="#FFFCF2" stroke="#CDB9D8" strokeWidth={1} /><Line d="M102 127 Q120 138 140 133 Q160 138 178 127" w={3} />
        <Eye x={124} y={78} r={6.8} /><Eye x={156} y={78} r={6.8} />
        <Line d="M117 66 Q123 62 129 65 M151 65 Q157 62 163 66" w={2.4} c="#75638D" /><Cheek x={103} y={118} r={7} /><Cheek x={177} y={118} r={7} />
      </g>
    </g>
  </>),

  lion: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#FAD58A', '#EDB458', '#D18F36']} /><Fur id={u + 'f'} c={['#FFE3A6', '#F6C970', '#E5A848']} /><Fur id={u + 'm'} c={['#DE8A3A', '#B9652A', '#8E4519']} /><Melt id={u + 'l'} c="#EDB458" /></defs>
    <Ground x={96} w={74} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '42px 124px' }}>
        <Line d="M46 124 C18 128 8 104 22 86" w={6.5} c="#DFA047" />
        <path d="M22 90 C8 86 10 70 24 62 C24 72 34 76 30 86 Q27 91 22 90Z" fill="#9A4E1E" />
      </g>
      <g className="lsa-legs" style={far}><Leg x={72} y={138} w={20} fill="#C98B35" /><Leg x={122} y={138} w={20} fill="#C98B35" /></g>
      <path d="M38 126 C38 104 62 98 92 102 C122 98 142 106 142 128 C142 152 120 158 92 158 C58 158 38 152 38 126Z" fill={`url(#${u}b)`} />
      <path d="M62 152 Q92 164 120 152 Q92 158 62 152Z" fill="#FFE9BC" opacity={0.8} />
      <g className="lsa-legs"><path d="M40 122 C42 108 66 108 70 128 C72 146 60 154 50 152 C42 148 38 136 40 122Z" fill="#EDB458" /><Leg x={54} y={138} w={21} fill="#EDB458" foot="#FBDFA0" /><Leg x={106} y={130} w={21} fill={`url(#${u}l)`} foot="#FBDFA0" /></g>
      <g className="lsa-head" style={{ transformOrigin: '138px 104px' }}>
        <path d={petals(138, 88, 47, 64, 15)} fill={`url(#${u}m)`} />
        <path d={petals(138, 89, 37, 50, 13, 0.2)} fill="#D9843A" />
        <path d={petals(138, 90, 34, 41, 12)} fill="#E79A4B" opacity={0.75} />
        <circle cx={112} cy={63} r={10} fill="#E5A848" /><circle cx={164} cy={63} r={10} fill="#E5A848" /><circle cx={113} cy={65} r={5.5} fill="#B9652A" /><circle cx={163} cy={65} r={5.5} fill="#B9652A" />
        <path d="M138 58 C160 58 169 74 168 92 C167 112 154 121 138 121 C122 121 109 112 108 92 C107 74 116 58 138 58Z" fill={`url(#${u}f)`} />
        <path d="M130 62 Q138 56 146 62 L142 96 H134Z" fill="#FFEFC6" opacity={0.55} />
        <ellipse cx={130} cy={107} rx={11} ry={9} fill="#FFF4DA" /><ellipse cx={146} cy={107} rx={11} ry={9} fill="#FFF4DA" />
        <path d="M134 117 Q138 125 142 117Z" fill="#E86F7F" />
        <path d="M130 98 Q138 94 146 98 Q144 105 138 106 Q132 105 130 98Z" fill="#6B3420" />
        <Line d="M138 106 V110 M128 111 Q134 116 138 110 Q142 116 148 111" w={2.4} />
        <g fill="#B9783A"><circle cx={126} cy={106} r={1.2} /><circle cx={129} cy={110} r={1.2} /><circle cx={150} cy={106} r={1.2} /><circle cx={147} cy={110} r={1.2} /></g>
        <Eye x={124} y={87} r={6.2} iris="#B5771F" /><Eye x={152} y={87} r={6.2} iris="#B5771F" />
        <Line d="M117 76 Q123 72 129 75 M147 75 Q153 72 159 76" w={2.6} c="#B9652A" />
        <Cheek x={115} y={101} r={6.5} /><Cheek x={161} y={101} r={6.5} />
      </g>
    </g>
  </>),

  elephant: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#C3D0DC', '#9DAEBD', '#748797']} /><Fur id={u + 'f'} c={['#D3DEE8', '#AEBECC', '#8A9CAC']} /><Fur id={u + 'e'} c={['#B4C3D0', '#92A4B4', '#6E8191']} /><Melt id={u + 'l'} c="#A3B4C3" /></defs>
    <Ground x={94} w={78} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '28px 112px' }}><Line d="M30 112 Q14 124 16 144" w={4.5} c="#8497A7" /><path d="M13 142 Q16 139 20 142 Q22 152 16 158 Q10 152 13 142Z" fill="#54636F" /></g>
      <g className="lsa-legs" style={far}><Leg x={70} y={136} w={25} fill="#74879A" /><Leg x={122} y={136} w={25} fill="#74879A" /></g>
      <path d="M24 122 C24 92 54 82 88 84 C124 84 146 98 146 126 C146 152 122 160 86 160 C46 160 24 152 24 122Z" fill={`url(#${u}b)`} />
      <g className="lsa-legs"><Leg x={46} y={134} w={27} fill={`url(#${u}l)`} /><Leg x={100} y={138} w={27} fill={`url(#${u}l)`} />
        <g fill="#EFF3F6">{[38, 46, 54, 92, 100, 108].map((x) => <path key={x} d={`M${x - 3} 186 a3.4 4.4 0 0 1 6.8 0z`} />)}</g></g>
      <Line d="M40 104 Q48 98 58 96 M36 120 Q38 114 42 111" w={2} c="#fff" o={0.35} />
      <g className="lsa-head" style={{ transformOrigin: '136px 104px' }}>
        <g className="lsa-extra" style={{ transformOrigin: '118px 84px' }}>
          <path d="M118 58 C96 36 64 46 66 80 C68 108 84 126 100 122 C112 118 120 104 122 92Z" fill={`url(#${u}e)`} /><path d="M114 66 C98 52 76 58 77 82 C78 102 90 114 100 111 C108 107 114 98 115 90Z" fill="#E9AFBD" opacity={0.75} />
        </g>
        <path d="M160 60 C176 42 198 52 196 78 C194 98 184 112 172 108 C164 104 158 96 158 86Z" fill={`url(#${u}e)`} /><path d="M166 66 C176 55 189 62 187 79 C185 93 178 101 171 98Z" fill="#E9AFBD" opacity={0.7} />
        <path d="M138 46 C160 46 172 62 170 84 C170 92 166 98 163 104 C164 122 164 134 170 140 C176 146 184 142 183 134 C182 128 190 126 192 133 C196 150 182 162 166 158 C150 154 146 138 144 120 C124 122 108 106 108 82 C108 60 118 46 138 46Z" fill={`url(#${u}f)`} />
        <Line d="M147 117 Q155 120 163 115 M148 126 Q156 129 163.5 125 M151 136 Q158 138 165 133 M157 146 Q162 146 168 141" w={2} c="#7F92A3" o={0.75} />
        <path d="M139 114 C136 126 142 133 149 133 C145 127 146 121 147 114Z" fill="#FFF9EA" />
        <Line d="M122 110 Q129 117 138 113" w={2.6} />
        <Eye x={124} y={84} r={6.4} /><Eye x={154} y={84} r={6.4} />
        <Line d="M117 73 Q123 69 129 72 M149 72 Q155 69 161 73" w={2.2} c="#6E8191" /><Cheek x={117} y={99} r={7.5} /><Cheek x={162} y={97} r={6} />
        <Line d="M133 49 q-2 -8 -6 -10 M139 48 q0 -8 2 -11" w={2.4} c="#74879A" />
      </g>
    </g>
  </>),

  zebra: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#FFFFFF', '#F6F4EE', '#CFCBC6']} />
      <clipPath id={u + 'c'}><path d="M36 124 C36 102 58 96 84 100 C106 102 116 92 120 72 L158 76 C160 104 152 128 140 144 C128 158 100 158 78 157 C50 157 36 148 36 124Z" /></clipPath>
      <clipPath id={u + 'h'}><path d="M122 66 C120 44 172 44 170 66 C170 82 166 94 165 106 C164 126 128 126 127 106 C126 94 122 82 122 66Z" /></clipPath><Melt id={u + 'l'} c="#F6F4EE" /></defs>
    <Ground x={94} w={70} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '40px 116px' }}><Line d="M40 116 Q22 124 24 144" w={5.5} c="#EDEAE3" /><path d="M20 142 Q24 138 29 142 Q34 156 24 168 Q15 156 20 142Z" fill="#2C2A2E" /></g>
      <g className="lsa-legs" style={far}><Leg x={70} y={138} w={16} fill="#D6D2CC" foot="#1F1E22" /><Leg x={124} y={138} w={16} fill="#D6D2CC" foot="#1F1E22" /></g>
      <g className="lsa-legs"><Leg x={52} y={138} w={17} fill={`url(#${u}l)`} foot="#2C2A2E" /><Leg x={108} y={140} w={17} fill={`url(#${u}l)`} foot="#2C2A2E" />
        <Line d="M45 158 Q52 162 60 158 M46 168 Q52 171 59 168 M101 160 Q108 164 116 160 M102 170 Q108 173 115 170" w={3.6} c="#2C2A2E" /></g>
      <path d="M36 124 C36 102 58 96 84 100 C106 102 116 92 120 72 L158 76 C160 104 152 128 140 144 C128 158 100 158 78 157 C50 157 36 148 36 124Z" fill={`url(#${u}b)`} />
      <g clipPath={`url(#${u}c)`} fill="#2C2A2E">
        <path d="M48 96 Q56 122 38 142 Q48 124 40 100Z M62 94 C70 118 64 138 54 154 C58 136 60 116 52 96Z M78 94 C86 118 82 140 74 160 C74 138 76 116 68 94Z M93 96 C102 118 98 140 92 160 C92 138 92 118 84 96Z M107 96 C118 116 116 138 110 158 C108 138 108 118 98 98Z M116 88 C132 106 134 130 130 152 C126 130 122 112 110 96Z" />
        <path d="M116 74 C134 86 148 100 150 124 C142 106 128 94 112 86Z M124 66 C144 78 156 88 162 106 C150 94 134 86 118 78Z" opacity={0.95} />
      </g>
      <g className="lsa-head" style={{ transformOrigin: '142px 100px' }}>
        <path d="M118 44 C108 56 106 78 110 96 L124 92 L126 56Z" fill="#2C2A2E" />
        <path d="M122 52 C110 44 108 28 116 20 C126 26 132 38 132 50Z M170 52 C182 44 184 28 176 20 C166 26 160 38 160 50Z" fill={`url(#${u}l)`} />
        <path d="M123 47 C116 40 115 32 118 27 C124 32 128 40 128 48Z M169 47 C176 40 177 32 174 27 C168 32 164 40 164 48Z" fill="#4A4348" />
        <path d="M122 66 C120 44 172 44 170 66 C170 82 166 94 165 106 C164 126 128 126 127 106 C126 94 122 82 122 66Z" fill={`url(#${u}b)`} />
        <g clipPath={`url(#${u}h)`} fill="#2C2A2E">
          <path d="M142 46 L146 74 L150 46Z M130 46 L140 70 L136 46Z M162 46 L152 70 L156 46Z M118 72 Q130 74 134 82 Q126 80 120 80Z M174 72 Q162 74 158 82 Q166 80 172 80Z M120 86 Q131 87 135 94 Q128 93 122 93Z M172 86 Q161 87 157 94 Q164 93 170 93Z" />
          <path d="M120 106 Q146 94 172 106 V130 H120Z" fill="#4A4348" />
        </g>
        <path d="M134 50 C130 34 138 26 146 22 C154 26 162 34 158 50 Q146 44 134 50Z" fill="#2C2A2E" />
        <ellipse cx={138} cy={108} rx={2.8} ry={2.2} fill="#1B181B" /><ellipse cx={154} cy={108} rx={2.8} ry={2.2} fill="#1B181B" />
        <Line d="M138 115 Q146 121 154 115" w={2.3} c="#F3DADF" />
        <ellipse cx={130} cy={70} rx={8.5} ry={9} fill="#fff" /><ellipse cx={162} cy={70} rx={8.5} ry={9} fill="#fff" />
        <Eye x={131} y={71} r={6.2} /><Eye x={161} y={71} r={6.2} />
        <Cheek x={129} y={85} r={6} /><Cheek x={163} y={85} r={6} />
      </g>
    </g>
  </>),

  vulture: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#A9825C', '#7D5A3C', '#513622']} /><Fur id={u + 'w'} c={['#8A6647', '#62442C', '#402A1A']} /><Fur id={u + 'f'} c={['#FBC7B6', '#F0A391', '#D5796A']} /><Fur id={u + 'r'} c={['#FFFFFF', '#F8F0E2', '#D8C8B0']} /></defs>
    <Ground x={98} w={56} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '64px 148px' }}><path d="M62 136 C44 146 30 164 26 182 Q34 182 39 176 Q42 184 50 182 Q58 176 62 178 C72 168 78 158 80 146Z" fill="#4A311F" /></g>
      <g className="lsa-legs" fill="none" stroke="#D9AC6A" strokeLinecap="round"><path d="M88 164 L86 180 M114 164 L116 180" strokeWidth={8} /><path d="M86 181 L74 185 M86 181 L87 186 M86 181 L98 185 M116 181 L104 185 M116 181 L117 186 M116 181 L128 185" strokeWidth={5} /></g>
      <path d="M52 128 C50 100 74 86 102 86 C132 86 152 102 150 130 C148 158 128 172 100 172 C72 172 54 156 52 128Z" fill={`url(#${u}b)`} />
      <path d="M84 118 C100 110 118 112 130 122 C132 144 120 162 104 164 C90 160 82 140 84 118Z" fill="#C9A47C" opacity={0.55} /><Line d="M96 130 q5 5 10 0 M110 138 q5 5 10 0 M98 146 q5 5 10 0" w={2.4} c="#6B4A2E" o={0.55} />
      <path d="M58 106 C40 120 34 148 46 174 Q52 172 55 165 Q60 174 66 170 Q70 164 72 158 Q80 160 82 152 C90 134 86 112 76 102 C70 98 62 100 58 106Z" fill={`url(#${u}w)`} />
      <path d="M142 106 C160 120 166 148 154 172 Q148 170 146 163 Q140 170 136 166 Q132 158 132 152 C124 134 126 112 132 102 C136 100 140 102 142 106Z" fill={`url(#${u}w)`} />
      <Line d="M52 138 q8 6 18 2 M50 152 q8 5 16 1 M148 138 q-6 5 -12 2 M150 152 q-6 5 -11 2" w={2.6} c="#A9825C" o={0.6} />
      <path d={petals(102, 99, 25, 39, 13)} fill="#D8C8B0" transform="translate(0 33) scale(1 .68)" /><path d={petals(102, 98, 23, 35, 13)} fill={`url(#${u}r)`} transform="translate(0 30) scale(1 .68)" />
      <g className="lsa-head" style={{ transformOrigin: '104px 96px' }}>
        <path d="M90 98 C88 84 92 74 98 68 H120 C118 78 120 88 118 98 Q104 106 90 98Z" fill="#E08E7E" /><Line d="M94 88 q10 5 22 0 M93 95 q11 5 24 0" w={2.2} c="#B9604F" o={0.6} />
        <path d="M112 24 C134 24 144 40 142 56 C140 74 126 82 110 82 C92 82 80 70 82 52 C84 36 94 24 112 24Z" fill={`url(#${u}f)`} />
        <Line d="M104 25 q-5 -8 -11 -9 M111 23 q0 -9 -2 -13 M118 24 q5 -7 10 -8" w={2.8} c="#E9DCC6" />
        <path d="M108 60 C112 50 128 48 138 56 C150 62 154 74 148 88 C144 80 138 76 130 77 C118 78 108 72 108 60Z" fill="#F1CE82" /><path d="M141 59 C150 64 154 74 148 88 C145 82 142 79 138 77 C142 72 143 66 141 59Z" fill="#6B5236" /><Line d="M113 70 Q126 73 138 70" w={2.2} c="#9C7432" /><ellipse cx={121} cy={60} rx={2.2} ry={1.5} fill="#9C7432" />
        <Eye x={100} y={50} r={6.6} /><Eye x={127} y={46} r={6.2} /><Line d="M92 39 Q98 35 105 38 M121 36 Q127 33 133 36" w={2.6} c="#B9604F" /><Cheek x={96} y={65} r={6.5} />
      </g>
    </g>
  </>),
};
