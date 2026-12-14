import { Cheek, Eye, far, Fur, Ground, INK, Leg, Line, Melt, type Draw } from './animalKit';

/** Animals of the Jungle Adventure. */
export const JUNGLE_ANIMALS: Record<string, Draw> = {
  monkey: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#C48A56', '#9A6336', '#6C4020']} /><Fur id={u + 'f'} c={['#D29B66', '#A97142', '#7A4B28']} /><Fur id={u + 's'} c={['#FFE9C9', '#F4D0A0', '#DDAE78']} /></defs>
    <Ground x={100} w={58} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '72px 164px' }}><Line d="M74 164 C40 178 18 156 22 128 C26 106 52 104 54 122 C55 134 42 136 40 127" w={9} c="#8A562E" /></g>
      <path d="M64 146 C62 120 80 108 100 108 C120 108 138 120 136 146 C136 172 122 182 100 182 C78 182 64 172 64 146Z" fill={`url(#${u}b)`} />
      <path d="M78 150 C78 130 88 122 100 122 C112 122 122 130 122 150 C122 168 114 176 100 176 C86 176 78 168 78 150Z" fill={`url(#${u}s)`} />
      <g className="lsa-legs"><path d="M60 176 C58 164 72 158 84 164 C94 168 96 180 88 185 H68 Q60 184 60 176Z M140 176 C142 164 128 158 116 164 C106 168 104 180 112 185 H132 Q140 184 140 176Z" fill="#8A562E" /><path d="M66 180 Q66 172 76 172 Q86 173 86 181 Q76 187 66 180Z M134 180 Q134 172 124 172 Q114 173 114 181 Q124 187 134 180Z" fill="#E9BD8A" /></g>
      <Line d="M72 124 C52 132 46 150 58 164" w={14} c="#9A6336" /><Line d="M128 124 C148 132 154 150 142 164" w={14} c="#8A562E" /><circle cx={60} cy={165} r={8} fill="#E9BD8A" /><circle cx={140} cy={165} r={8} fill="#E9BD8A" />
      <g className="lsa-head" style={{ transformOrigin: '100px 100px' }}>
        <circle cx={55} cy={74} r={17} fill="#8A562E" /><circle cx={145} cy={74} r={17} fill="#8A562E" /><circle cx={56} cy={75} r={10} fill="#EDBE95" /><circle cx={144} cy={75} r={10} fill="#EDBE95" />
        <path d="M100 28 C128 28 144 48 144 72 C144 100 126 116 100 116 C74 116 56 100 56 72 C56 48 72 28 100 28Z" fill={`url(#${u}f)`} />
        <path d="M100 30 C92 22 92 14 98 8 C99 14 104 15 108 12 C110 18 108 26 102 30Z" fill="#8A562E" />
        <path d="M100 58 C88 44 66 52 68 74 C69 84 72 88 68 94 C70 108 86 113 100 113 C114 113 130 108 132 94 C128 88 131 84 132 74 C134 52 112 44 100 58Z" fill={`url(#${u}s)`} />
        <Eye x={84} y={73} r={7.4} /><Eye x={116} y={73} r={7.4} /><Line d="M76 61 Q83 57 90 60 M110 60 Q117 57 124 61" w={2.6} c="#8A562E" />
        <ellipse cx={96} cy={88} rx={2.3} ry={1.8} fill="#7A4B28" /><ellipse cx={104} cy={88} rx={2.3} ry={1.8} fill="#7A4B28" />
        <path d="M84 96 Q100 101 116 96 Q112 109 100 109 Q88 109 84 96Z" fill="#8C2F39" /><path d="M92 106 Q100 100 108 106 Q100 111 92 106Z" fill="#F48A94" /><Line d="M82 95 Q100 101 118 95" w={2.6} />
        <Cheek x={76} y={90} r={7} /><Cheek x={124} y={90} r={7} />
      </g>
    </g>
  </>),

  tiger: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#FFC06A', '#F59336', '#CE661C']} /><Fur id={u + 'f'} c={['#FFCB80', '#FAA047', '#DF7A28']} /><Melt id={u + 'l'} c="#F59336" />
      <clipPath id={u + 'c'}><path d="M38 126 C38 104 62 98 92 102 C122 98 142 106 142 128 C142 152 120 158 92 158 C58 158 38 152 38 126Z" /></clipPath><clipPath id={u + 'h'}><path d="M140 52 C164 52 178 68 178 88 C178 112 162 124 140 124 C118 124 102 112 102 88 C102 68 116 52 140 52Z" /></clipPath></defs>
    <Ground x={96} w={74} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '42px 124px' }}><Line d="M46 124 C14 130 6 102 24 80" w={10} c="#E98129" /><path d="M16 88 Q16 76 25 73 Q33 76 28 86 Q22 94 16 88Z" fill="#3A2318" /><Line d="M30 121 l-3 10 M17 112 l-9 5 M13 98 l9 3" w={4.5} c="#3A2318" /></g>
      <g className="lsa-legs" style={far}><Leg x={72} y={138} w={20} fill="#C9631B" /><Leg x={122} y={138} w={20} fill="#C9631B" /></g>
      <path d="M38 126 C38 104 62 98 92 102 C122 98 142 106 142 128 C142 152 120 158 92 158 C58 158 38 152 38 126Z" fill={`url(#${u}b)`} />
      <path d="M60 152 Q92 140 122 152 Q110 160 92 159 Q72 160 60 152Z" fill="#FFF4E0" />
      <g clipPath={`url(#${u}c)`} fill="#3A2318"><path d="M50 96 C58 110 58 124 51 138 C52 122 50 110 42 100Z M66 94 C76 112 75 128 68 142 C68 126 66 112 57 98Z M83 94 C92 112 92 130 85 146 C84 128 83 114 74 97Z M100 94 C110 112 109 128 102 142 C101 126 100 112 91 97Z" /></g>
      <g className="lsa-legs"><Leg x={54} y={136} w={21} fill={`url(#${u}l)`} foot="#FFF4E0" /><Leg x={106} y={130} w={21} fill={`url(#${u}l)`} foot="#FFF4E0" /><Line d="M45 154 q6 4 11 1 M46 165 q5 4 10 1 M98 154 q6 4 11 1 M99 165 q5 4 10 1" w={4} c="#3A2318" /></g>
      <g className="lsa-head" style={{ transformOrigin: '138px 106px' }}>
        <circle cx={111} cy={58} r={14} fill="#E98129" /><circle cx={169} cy={58} r={14} fill="#E98129" /><circle cx={112} cy={60} r={7.5} fill="#FFE3C6" /><circle cx={168} cy={60} r={7.5} fill="#FFE3C6" />
        <path d="M140 52 C164 52 178 68 178 88 C178 112 162 124 140 124 C118 124 102 112 102 88 C102 68 116 52 140 52Z" fill={`url(#${u}f)`} />
        <path d="M102 98 C110 90 118 98 124 100 Q140 92 156 100 C162 98 170 90 178 98 C174 114 160 124 140 124 C120 124 106 114 102 98Z" fill="#FFF6E6" />
        <ellipse cx={125} cy={78} rx={10} ry={6} fill="#FFF6E6" opacity={0.85} /><ellipse cx={155} cy={78} rx={10} ry={6} fill="#FFF6E6" opacity={0.85} />
        <g clipPath={`url(#${u}h)`} fill="#3A2318"><path d="M136 50 H144 L140 74Z M122 52 Q130 60 132 69 Q124 64 118 56Z M158 52 Q150 60 148 69 Q156 64 162 56Z M98 80 Q108 80 114 86 Q106 86 100 88Z M182 80 Q172 80 166 86 Q174 86 180 88Z M98 94 Q108 92 115 97 Q107 98 101 102Z M182 94 Q172 92 165 97 Q173 98 179 102Z" /></g>
        <path d="M132 99 Q140 95 148 99 Q146 106 140 107 Q134 106 132 99Z" fill="#EE7C93" /><Line d="M140 107 V111 M130 112 Q136 117 140 111 Q144 117 150 112" w={2.4} />
        <Eye x={125} y={87} r={6.8} iris="#B5821F" /><Eye x={155} y={87} r={6.8} iris="#B5821F" /><Cheek x={114} y={106} r={6.5} /><Cheek x={166} y={106} r={6.5} />
        <g fill="#B9783A"><circle cx={127} cy={108} r={1.2} /><circle cx={123} cy={111} r={1.2} /><circle cx={153} cy={108} r={1.2} /><circle cx={157} cy={111} r={1.2} /></g>
      </g>
    </g>
  </>),

  frog: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#A6E77C', '#5FC04F', '#33883A']} /><Fur id={u + 'f'} c={['#BCF08E', '#74CE5B', '#419A42']} /><Fur id={u + 's'} c={['#FBFFDC', '#E5F5AE', '#C2DD84']} /></defs>
    <Ground x={100} w={72} />
    <g className="lsa-body">
      <g className="lsa-legs"><path d="M58 150 C34 136 18 152 24 170 C28 182 48 184 66 180 C78 172 74 158 58 150Z M142 150 C166 136 182 152 176 170 C172 182 152 184 134 180 C122 172 126 158 142 150Z" fill="#47A544" /><path d="M36 178 C24 176 16 180 14 185 Q22 187 28 184 Q34 188 42 185 Q50 188 60 185 Q56 178 36 178Z M164 178 C176 176 184 180 186 185 Q178 187 172 184 Q166 188 158 185 Q150 188 140 185 Q144 178 164 178Z" fill="#74CE5B" /><Line d="M34 160 Q42 152 54 158 M166 160 Q158 152 146 158" w={3.5} c="#fff" o={0.3} /></g>
      <path d="M54 144 C54 118 74 106 100 106 C126 106 146 118 146 144 C146 170 128 182 100 182 C72 182 54 170 54 144Z" fill={`url(#${u}b)`} />
      <path d="M70 152 C70 132 84 124 100 124 C116 124 130 132 130 152 C130 170 118 178 100 178 C82 178 70 170 70 152Z" fill={`url(#${u}s)`} />
      <path d="M72 150 C66 162 68 172 70 178 C62 180 60 186 66 186 H88 Q92 182 84 178 C86 168 84 158 82 152Z M128 150 C134 162 132 172 130 178 C138 180 140 186 134 186 H112 Q108 182 116 178 C114 168 116 158 118 152Z" fill="#74CE5B" />
      <g className="lsa-head" style={{ transformOrigin: '100px 118px' }}>
        <circle cx={66} cy={64} r={22} fill="#5FC04F" /><circle cx={134} cy={64} r={22} fill="#5FC04F" />
        <path d="M100 66 C134 60 160 76 160 100 C160 124 132 134 100 134 C68 134 40 124 40 100 C40 76 66 60 100 66Z" fill={`url(#${u}f)`} />
        <circle cx={67} cy={64} r={16.5} fill="#FFFEF0" /><circle cx={133} cy={64} r={16.5} fill="#FFFEF0" /><Eye x={70} y={65} r={9.5} iris="#A8741C" /><Eye x={130} y={65} r={9.5} iris="#A8741C" />
        <path d="M49 58 Q66 40 85 57 Q67 48 49 58Z M151 58 Q134 40 115 57 Q133 48 151 58Z" fill="#419A42" />
        <ellipse cx={94} cy={86} rx={2.2} ry={1.6} fill="#2F7034" /><ellipse cx={106} cy={86} rx={2.2} ry={1.6} fill="#2F7034" />
        <path d="M66 100 Q100 110 134 100 Q124 124 100 124 Q76 124 66 100Z" fill="#8C2F39" /><path d="M82 119 Q100 108 118 119 Q100 127 82 119Z" fill="#F48A94" /><Line d="M60 97 Q66 100 66 100 Q100 110 134 100 Q138 99 140 97" w={3} />
        <Cheek x={54} y={104} r={8.5} o={0.7} /><Cheek x={146} y={104} r={8.5} o={0.7} />
        <g fill="#419A42" opacity={0.5}><circle cx={94} cy={74} r={3} /><circle cx={108} cy={77} r={2.2} /><circle cx={101} cy={70} r={1.8} /></g>
      </g>
    </g>
  </>),

  gorilla: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#7A7688', '#4B4857', '#2B2934']} /><Fur id={u + 'f'} c={['#858194', '#555263', '#35323F']} /><Fur id={u + 's'} c={['#C4AFA4', '#9F877B', '#7A6358']} /></defs>
    <Ground x={100} w={78} />
    <g className="lsa-body">
      <g className="lsa-legs"><path d="M60 168 C60 154 76 148 88 156 C98 164 96 182 88 185 H66 Q58 182 60 168Z M140 168 C140 154 124 148 112 156 C102 164 104 182 112 185 H134 Q142 182 140 168Z" fill="#35323F" /><path d="M64 185 Q62 177 74 176 Q86 176 88 185Z M136 185 Q138 177 126 176 Q114 176 112 185Z" fill="#8C756A" /></g>
      <path d="M46 130 C44 98 68 84 100 84 C132 84 156 98 154 130 C152 160 132 176 100 176 C68 176 48 160 46 130Z" fill={`url(#${u}b)`} />
      <path d="M68 112 C76 104 92 106 100 112 C108 106 124 104 132 112 C134 126 120 132 100 130 C80 132 66 126 68 112Z" fill="#A69DA6" opacity={0.55} /><path d="M76 148 C78 138 88 136 100 136 C112 136 122 138 124 148 C122 164 112 168 100 168 C88 168 78 164 76 148Z" fill="#A69DA6" opacity={0.3} />
      <path d="M54 98 C30 108 18 142 24 172 Q26 186 40 186 Q54 185 52 172 C50 154 56 138 68 124Z" fill={`url(#${u}f)`} /><path d="M146 98 C170 108 182 142 176 172 Q174 186 160 186 Q146 185 148 172 C150 154 144 138 132 124Z" fill={`url(#${u}b)`} />
      <path d="M25 176 Q38 170 52 175 Q53 186 40 186.5 Q27 187 25 176Z M175 176 Q162 170 148 175 Q147 186 160 186.5 Q173 187 175 176Z" fill="#8C756A" /><Line d="M34 179 v5 M42 179 v5 M158 179 v5 M166 179 v5" w={1.8} c="#5E4A41" />
      <Line d="M34 134 Q37 122 46 113" w={4} c="#fff" o={0.18} />
      <g className="lsa-head" style={{ transformOrigin: '100px 96px' }}>
        <circle cx={58} cy={68} r={9} fill="#7A6358" /><circle cx={142} cy={68} r={9} fill="#7A6358" />
        <path d="M100 12 C122 12 130 28 136 44 C146 70 138 106 100 108 C62 106 54 70 64 44 C70 28 78 12 100 12Z" fill={`url(#${u}f)`} />
        <path d="M100 54 C90 40 68 46 70 66 C71 76 74 78 70 86 C70 100 84 105 100 105 C116 105 130 100 130 86 C126 78 129 76 130 66 C132 46 110 40 100 54Z" fill={`url(#${u}s)`} />
        <path d="M70 56 Q84 44 100 53 Q116 44 130 56 Q116 52 100 60 Q84 52 70 56Z" fill="#4B4857" />
        <Eye x={86} y={68} r={6.8} /><Eye x={114} y={68} r={6.8} />
        <path d="M88 82 Q94 76 100 79 Q106 76 112 82 Q112 88 105 87 Q100 85 95 87 Q88 88 88 82Z" fill="#6B554B" /><ellipse cx={94.5} cy={83} rx={2.6} ry={1.9} fill="#2B2025" /><ellipse cx={105.5} cy={83} rx={2.6} ry={1.9} fill="#2B2025" />
        <Line d="M84 93 Q100 103 116 93" w={2.8} /><Cheek x={78} y={84} r={6} /><Cheek x={122} y={84} r={6} /><Line d="M82 26 Q88 18 98 17" w={4} c="#fff" o={0.22} />
      </g>
    </g>
  </>),

  crocodile: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#A5D86A', '#62AD47', '#377B35']} /><Fur id={u + 'f'} c={['#B8E47C', '#74BE52', '#468E3C']} /><Melt id={u + 'l'} c="#62AD47" /></defs>
    <Ground x={100} w={86} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '54px 150px' }}><path d="M24 122 l1 -13 l10 10 l5 -12 l8 14Z" fill="#E7C24B" stroke="#E7C24B" strokeWidth={2} strokeLinejoin="round" /><path d="M66 126 C46 130 34 122 24 118 C14 114 8 104 8 92 C-4 112 4 148 30 158 C46 164 60 162 70 158Z" fill={`url(#${u}b)`} /><Line d="M17 126 q8 4 10 14 M34 130 q6 6 5 16" w={4} c="#377B35" o={0.45} /></g>
      <g className="lsa-legs" style={far}><Leg x={78} y={148} w={18} fill="#3C8238" /><Leg x={124} y={148} w={18} fill="#3C8238" /></g>
      <path d="M50 124 L56 108 L65 120 L73 104 L82 118 L91 103 L99 118 L107 106 L114 122Z" fill="#E7C24B" stroke="#E7C24B" strokeWidth={3} strokeLinejoin="round" />
      <path d="M46 140 C46 118 68 112 94 113 C122 112 142 122 142 142 C142 162 120 168 94 168 C66 168 46 162 46 140Z" fill={`url(#${u}b)`} />
      <path d="M56 156 Q94 146 134 156 Q122 169 94 169 Q68 169 56 156Z" fill="#F0EFAE" /><Line d="M74 154 v11 M88 152 v15 M102 152 v15 M116 154 v12" w={1.8} c="#C9C673" />
      <g fill="#377B35" opacity={0.35}><circle cx={68} cy={132} r={4.5} /><circle cx={84} cy={126} r={3.6} /><circle cx={94} cy={136} r={4.2} /><circle cx={78} cy={143} r={3} /></g>
      <g className="lsa-legs"><Leg x={60} y={146} w={20} fill={`url(#${u}l)`} /><Leg x={106} y={148} w={20} fill={`url(#${u}l)`} /><g fill="#F7F4D8">{[53, 60, 67, 99, 106, 113].map((x) => <path key={x} d={`M${x - 2.6} 186 a2.6 4 0 0 1 5.2 0z`} />)}</g></g>
      <g className="lsa-head" style={{ transformOrigin: '128px 134px' }}>
        <path d="M112 118 C112 140 120 152 142 152 C162 153 182 150 190 142 C194 138 192 132 186 132 L128 128Z" fill="#8E2F39" /><path d="M132 140 C146 134 164 134 178 138 C172 146 146 148 132 140Z" fill="#F48A94" />
        <path d="M110 122 C108 146 122 160 146 160 C168 160 188 156 193 146 C195 140 192 136 188 138 C176 146 150 148 134 140 C124 136 118 128 110 122Z" fill="#8FCE62" /><path d="M120 148 Q146 162 184 150 Q170 160 146 160 Q130 160 120 148Z" fill="#F0EFAE" opacity={0.8} />
        <path d="M144 144 l4 -8 l4 8.5Z M158 145 l4 -8 l4 7.5Z M172 142 l4 -8 l4 5Z" fill="#fff" />
        <path d="M108 112 C106 92 124 82 142 86 C154 90 162 100 176 102 C192 102 198 112 197 122 C196 132 186 134 174 133 C156 132 140 134 126 132 C114 130 109 122 108 112Z" fill={`url(#${u}f)`} />
        <path d="M140 132 l5 8 l5 -8.5Z M154 131 l5 8 l5 -7.5Z M168 132 l5 8 l5 -7Z M182 132 l4 7 l5 -9Z" fill="#fff" />
        <Line d="M126 131 C144 135 160 131 176 133 Q192 133 196 124" w={2.6} />
        <circle cx={124} cy={80} r={15} fill="#74BE52" /><circle cx={148} cy={82} r={14} fill="#62AD47" /><circle cx={125} cy={81} r={11.5} fill="#FFFEF0" /><circle cx={149} cy={83} r={10.5} fill="#FFFEF0" /><Eye x={128} y={82} r={7.2} iris="#B5821F" /><Eye x={151} y={84} r={6.8} iris="#B5821F" />
        <path d="M111 78 Q123 62 138 75 Q124 70 111 78Z M137 79 Q149 65 161 78 Q149 73 137 79Z" fill="#468E3C" />
        <ellipse cx={186} cy={108} rx={3} ry={2} fill="#2F6B2E" /><ellipse cx={176} cy={107} rx={2.6} ry={1.8} fill="#2F6B2E" /><Cheek x={132} y={116} r={8} o={0.65} />
      </g>
    </g>
  </>),

  iguana: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#B7E86A', '#6FBE45', '#3C8A35']} /><Fur id={u + 'f'} c={['#CBF080', '#85CF50', '#4F9F3A']} /></defs>
    <Ground x={104} w={78} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '62px 148px' }}>
        <path d="M80 122 C58 124 50 146 34 144 C20 142 14 124 16 102 C6 122 6 150 26 160 C48 168 64 156 82 156Z" fill={`url(#${u}b)`} />
        <path d="M66 126 l5 30 M52 136 l4 26 M38 143 l-1 21 M25 139 l-9 14 M18 126 l-9 5" stroke="#3C8A35" strokeWidth={4.5} strokeLinecap="round" opacity={0.75} />
      </g>
      <g className="lsa-legs" style={far} fill="none" stroke="#3F8A36" strokeLinecap="round"><path d="M90 148 C92 164 86 170 90 180 M132 146 C142 158 138 168 142 180" strokeWidth={12} /><path d="M90 181 l9 3 M142 181 l9 3" strokeWidth={5} /></g>
      <path d="M78 122 L84 106 L90 118 L98 100 L104 116 L112 97 L118 114 L126 98 L132 116Z" fill="#F0A93C" strokeLinejoin="round" stroke="#F0A93C" strokeWidth={3} />
      <path d="M62 134 C64 114 92 110 112 110 C138 108 152 120 150 138 C148 160 124 164 102 163 C76 163 60 154 62 134Z" fill={`url(#${u}b)`} />
      <path d="M76 154 Q104 172 136 154 Q106 162 76 154Z" fill="#E9F7B4" opacity={0.9} />
      <g fill="#3C8A35" opacity={0.35}><circle cx={84} cy={128} r={4.5} /><circle cx={98} cy={124} r={3.6} /><circle cx={94} cy={138} r={3.6} /><circle cx={112} cy={132} r={4.5} /><circle cx={78} cy={142} r={3} /></g>
      <g className="lsa-legs" fill="none" strokeLinecap="round"><path d="M76 144 C60 152 66 166 62 178 M118 148 C110 160 116 168 112 180" stroke="#78C64A" strokeWidth={14} /><path d="M62 181 l-8 3 M62 181 l2 4 M62 181 l11 3 M112 181 l-8 3 M112 181 l3 4 M112 181 l11 3" stroke="#78C64A" strokeWidth={5.5} /></g>
      <g className="lsa-head" style={{ transformOrigin: '142px 120px' }}>
        <path d="M118 72 L112 60 L124 64 L126 50 L136 60 L142 46 L150 60Z" fill="#F0A93C" stroke="#F0A93C" strokeWidth={3} strokeLinejoin="round" />
        <path d="M134 110 C134 136 146 150 156 148 C164 140 166 126 164 112Z" fill="#F5B64C" /><path d="M141 118 Q143 132 150 140 M151 118 Q152 130 156 137" fill="none" stroke="#D98C26" strokeWidth={2} strokeLinecap="round" />
        <path d="M112 92 C110 68 126 56 148 58 C164 60 170 72 178 80 C192 86 194 102 182 110 C168 118 148 118 134 118 C120 118 113 108 112 92Z" fill={`url(#${u}f)`} />
        <circle cx={128} cy={102} r={8.5} fill="#E4F5A6" /><circle cx={128} cy={102} r={4.5} fill="#9AD65C" />
        <circle cx={150} cy={78} r={12.5} fill="#5CAB40" /><circle cx={150} cy={79} r={10.5} fill="#FFFBE6" /><Eye x={152} y={80} r={7} iris="#C77F1C" />
        <path d="M137 75 Q149 62 163 74 Q150 69 137 75Z" fill="#5CAB40" />
        <ellipse cx={183} cy={91} rx={2.2} ry={1.7} fill={INK} /><Line d="M188 101 Q168 111 146 104" w={2.8} /><Cheek x={151} y={99} r={6} />
      </g>
    </g>
  </>),

  umbrellabird: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#6A6C98', '#3C3D60', '#1F1F36']} /><Fur id={u + 'f'} c={['#7577A6', '#46476E', '#272840']} /><Fur id={u + 'c'} c={['#6164A0', '#31325A', '#17172C']} /></defs>
    <Ground x={98} w={50} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '66px 146px' }}><path d="M74 132 C50 144 36 162 30 182 Q38 183 43 178 Q48 184 56 180 Q62 182 66 176 C78 168 86 158 88 148Z" fill="#1F1F36" /><Line d="M42 172 Q52 154 70 146 M56 174 Q64 160 76 152" w={2.4} c="#6A6C98" o={0.7} /></g>
      <g className="lsa-legs" fill="none" stroke="#7D7F93" strokeLinecap="round"><path d="M90 166 L88 180 M112 166 L114 180" strokeWidth={6.5} /><path d="M88 181 L77 185 M88 181 L89 186 M88 181 L99 185 M114 181 L103 185 M114 181 L115 186 M114 181 L126 185" strokeWidth={4.5} /></g>
      <path d="M62 126 C62 100 82 88 106 90 C132 92 144 108 142 132 C140 158 122 172 100 172 C76 172 62 154 62 126Z" fill={`url(#${u}b)`} />
      <path d="M70 114 C58 128 56 150 66 166 Q72 164 74 158 Q80 164 86 158 Q90 152 92 148 C104 140 106 122 96 112 C88 106 76 106 70 114Z" fill={`url(#${u}f)`} /><Line d="M72 136 q10 6 20 0 M70 148 q8 5 15 1" w={2.6} c="#9A9DD0" o={0.7} />
      <g className="lsa-head" style={{ transformOrigin: '114px 98px' }}>
        <g className="lsa-extra" style={{ transformOrigin: '122px 108px' }}><path d="M114 100 C108 120 108 144 120 166 Q126 166 128 160 C134 142 134 120 130 100Z" fill="#17172C" /><Line d="M118 126 q4 4 9 0 M117 138 q5 4 10 0 M119 150 q4 4 8 0" w={2.4} c="#6164A0" /></g>
        <path d="M120 46 C142 46 152 62 150 80 C148 98 136 108 118 108 C98 108 86 96 88 76 C90 58 102 46 120 46Z" fill={`url(#${u}f)`} />
        <path d="M146 72 C160 72 174 80 178 90 C168 94 154 94 144 92Z" fill="#5C6072" /><path d="M146 72 C160 72 174 80 178 90 C166 86 156 84 144 84Z" fill="#8B90A5" />
        <circle cx={108} cy={80} r={11} fill="#E9ECFA" /><circle cx={135} cy={80} r={11} fill="#E9ECFA" /><Eye x={110} y={81} r={7} iris="#5B6BB5" /><Eye x={136} y={81} r={7} iris="#5B6BB5" />
        <g className="lsa-extra" style={{ transformOrigin: '120px 62px' }}>
          <path d="M64 70 C58 36 84 14 116 12 C150 10 178 30 172 66 Q166 60 160 66 Q154 58 146 64 Q138 54 130 61 Q122 53 113 61 Q104 55 97 64 Q88 59 82 68 Q72 62 64 70Z" fill={`url(#${u}c)`} />
          <Line d="M116 16 Q96 32 92 56 M118 15 Q116 34 119 52 M121 16 Q142 30 150 56" w={2.4} c="#8285C2" o={0.65} /><Line d="M76 46 Q84 28 100 22" w={5} c="#B4B7EE" o={0.55} />
        </g>
        <Cheek x={104} y={97} r={6.5} /><Line d="M146 93 Q154 96 162 94" w={2.2} c={INK} />
      </g>
    </g>
  </>),
};
