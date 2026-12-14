import { Cheek, Eye, Fur, Ground, Line, type Draw } from './animalKit';

/** Animals of the Ocean Explorer. */
export const OCEAN_ANIMALS: Record<string, Draw> = {
  seal: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#CBD8E4', '#93A7B8', '#64798C']} /><Fur id={u + 'f'} c={['#D8E3EC', '#A4B6C5', '#768B9D']} /><Fur id={u + 's'} c={['#FFFFFF', '#E9EFF4', '#C6D2DC']} /></defs>
    <Ground x={96} w={82} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '40px 168px' }}><path d="M48 162 C36 158 26 146 10 144 C4 148 8 158 16 164 C6 168 2 178 8 183 C22 184 36 180 50 178Z" fill="#6F8496" /><Line d="M16 150 Q28 156 38 164 M14 178 Q26 176 36 172" w={2.2} c="#4F6273" o={0.6} /></g>
      <path d="M36 170 C44 138 76 124 104 112 C130 100 164 104 168 132 C170 160 152 184 112 185 C80 186 52 184 36 170Z" fill={`url(#${u}b)`} />
      <path d="M78 183 C112 178 140 160 146 130 C158 126 168 130 168 138 C168 162 150 184 112 185 C98 185.5 88 185 78 183Z" fill={`url(#${u}s)`} />
      <g fill="#4F6273" opacity={0.35}><ellipse cx={72} cy={150} rx={6} ry={4.5} /><ellipse cx={88} cy={140} rx={4.5} ry={3.5} /><ellipse cx={60} cy={164} rx={4.5} ry={3.5} /><ellipse cx={86} cy={160} rx={5} ry={4} /><ellipse cx={104} cy={146} rx={4} ry={3} /></g>
      <g className="lsa-legs"><path d="M112 150 C100 160 90 172 78 180 C74 186 84 188 96 187 C114 186 128 176 132 162Z" fill="#6F8496" /><Line d="M86 183 Q98 178 106 170 M98 184 Q108 180 115 173" w={2} c="#4F6273" o={0.7} /></g>
      <g className="lsa-head" style={{ transformOrigin: '138px 118px' }}>
        <path d="M134 34 C162 34 178 54 178 78 C178 104 160 118 134 118 C108 118 92 104 92 78 C92 54 106 34 134 34Z" fill={`url(#${u}f)`} />
        <path d="M140 82 C130 78 118 84 118 94 C118 104 130 108 140 103 C150 108 164 104 164 94 C164 84 152 78 140 82Z" fill={`url(#${u}s)`} />
        <path d="M131 80 Q140 75 149 80 Q147 89 140 90 Q133 89 131 80Z" fill="#2B2A33" /><ellipse cx={137.5} cy={80.5} rx={2.4} ry={1.2} fill="#fff" opacity={0.6} /><Line d="M140 90 V94 M131 96 Q137 101 140 95 Q144 101 150 96" w={2.4} />
        <Line d="M122 92 L98 88 M122 97 L98 99 M160 92 L184 88 M160 97 L184 99" w={1.6} c="#fff" o={0.9} /><g fill="#64798C"><circle cx={126} cy={92} r={1.2} /><circle cx={128} cy={97} r={1.2} /><circle cx={154} cy={92} r={1.2} /><circle cx={152} cy={97} r={1.2} /></g>
        <Eye x={120} y={68} r={9} iris="#4A5A78" /><Eye x={159} y={68} r={9} iris="#4A5A78" /><Line d="M111 54 Q118 50 125 53 M153 53 Q160 50 167 54" w={2.4} c="#64798C" /><Cheek x={108} y={84} r={7} /><Cheek x={170} y={84} r={6} />
        <Line d="M110 56 Q116 45 128 41" w={5} c="#fff" o={0.4} />
      </g>
    </g>
  </>),

  penguin: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#5F7796', '#30425C', '#182438']} /><Fur id={u + 's'} c={['#FFFFFF', '#FBFAF4', '#D9DFE6']} /><Fur id={u + 'o'} c={['#FFD16B', '#F9A531', '#DD7A17']} /></defs>
    <Ground x={100} w={54} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '54px 112px' }}><path d="M58 98 C38 108 24 134 26 158 Q30 166 38 158 C48 150 58 138 64 122Z" fill="#243349" /></g>
      <g className="lsa-legs" fill={`url(#${u}o)`}><path d="M66 184 C64 174 76 168 86 170 C96 172 98 182 94 186 Q88 188 84 184 Q80 189 74 185 Q68 189 66 184Z" /><path d="M134 184 C136 174 124 168 114 170 C104 172 102 182 106 186 Q112 188 116 184 Q120 189 126 185 Q132 189 134 184Z" /></g>
      <path d="M50 126 C48 86 66 58 100 58 C134 58 152 86 150 126 C150 162 132 180 100 180 C68 180 50 162 50 126Z" fill={`url(#${u}b)`} />
      <path d="M64 136 C62 108 76 92 100 96 C124 92 138 108 136 136 C136 162 122 176 100 176 C78 176 64 162 64 136Z" fill={`url(#${u}s)`} />
      <path d="M142 98 C162 108 176 134 174 158 Q170 166 162 158 C152 150 142 138 136 122Z" fill="#1E2C40" /><Line d="M38 148 Q40 130 50 116 M162 148 Q160 130 150 116" w={2.4} c="#7F97B6" o={0.55} />
      <g className="lsa-head" style={{ transformOrigin: '100px 96px' }}>
        <path d="M100 18 C130 18 146 38 146 64 C146 92 126 106 100 106 C74 106 54 92 54 64 C54 38 70 18 100 18Z" fill={`url(#${u}b)`} />
        <path d="M100 52 C92 36 64 40 64 66 C64 90 80 102 100 102 C120 102 136 90 136 66 C136 40 108 36 100 52Z" fill={`url(#${u}s)`} /><path d="M64 70 C60 78 62 90 72 96 C70 88 68 80 64 70Z M136 70 C140 78 138 90 128 96 C130 88 132 80 136 70Z" fill="#FFC44D" />
        <Eye x={82} y={66} r={7.8} iris="#4A5A78" /><Eye x={118} y={66} r={7.8} iris="#4A5A78" />
        <path d="M90 83 Q100 88 110 83 Q106 94 100 94 Q94 94 90 83Z" fill="#DD7A17" /><path d="M86 78 Q100 70 114 78 Q108 86 100 86 Q92 86 86 78Z" fill={`url(#${u}o)`} />
        <Cheek x={74} y={83} r={7} /><Cheek x={126} y={83} r={7} /><Line d="M68 40 Q76 28 90 25" w={5} c="#fff" o={0.3} /><Line d="M96 18 q-3 -8 -9 -9 M102 18 q0 -8 4 -11" w={3} c="#30425C" />
      </g>
    </g>
  </>),

  dolphin: (u) => (<>
    <defs><linearGradient id={u + 'b'} x1="0.3" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#A6D4F2" /><stop offset="0.45" stopColor="#5F9FD0" /><stop offset="1" stopColor="#3F78AB" /></linearGradient></defs>
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '40px 130px' }}><path d="M48 124 C34 126 26 118 22 106 C10 112 4 124 8 138 C14 134 20 135 26 138 C22 146 22 158 30 166 C40 160 44 148 46 138 Z" fill="#4A86B8" /><Line d="M26 138 Q34 134 44 130" w={2} c="#3A6E9C" o={0.6} /></g>
      <path d="M88 72 C88 56 80 46 68 40 C86 37 106 48 112 64Z" fill="#4A86B8" />
      <path d="M34 128 C50 92 86 60 126 58 C148 57 162 68 168 82 C180 84 192 88 194 94 C195 101 184 105 168 106 C158 124 128 134 98 132 C76 130 58 134 40 142 C34 140 32 134 34 128Z" fill={`url(#${u}b)`} />
      <path d="M66 131 C78 125 88 122 100 120 C124 118 142 110 154 98 C168 100 182 100 193 97 C192 103 182 105 168 106 C158 124 128 134 98 132 C84 131 74 130 66 131Z" fill="#F1F9FE" />
      <path d="M74 92 Q96 70 126 66" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.4} />
      <path d="M108 116 C110 134 102 150 86 158 C86 142 88 130 92 119Z" fill="#4A86B8" /><path d="M104 118 C104 130 98 142 90 148" fill="none" stroke="#7FB8E0" strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
      <g className="lsa-head" style={{ transformOrigin: '140px 92px' }}>
        <Line d="M192 97 C180 101 168 100 158 95 Q155 93 154 89" w={2.6} /><Eye x={146} y={84} r={6.8} iris="#2C6A9E" /><Line d="M140 73 Q146 70 152 73" w={2.2} c="#3A6E9C" /><Cheek x={144} y={99} r={7} />
        <Line d="M130 60 q3 3 7 1" w={2.2} c="#2F618C" />
      </g>
    </g>
  </>),

  octopus: (u) => {
    const arms = ['M60 118 C28 124 10 146 22 168 C32 182 48 172 40 160', 'M72 128 C52 144 44 168 60 184 C72 192 82 180 74 172', 'M128 128 C148 144 156 168 140 184 C128 192 118 180 126 172', 'M140 118 C172 124 190 146 178 168 C168 182 152 172 160 160'];
    return (<>
      <defs><Fur id={u + 'f'} c={['#FFB996', '#F5805A', '#CF4E36']} /></defs>
      <g className="lsa-body">
        <g className="lsa-extra" style={{ transformOrigin: '100px 120px' }} fill="none" strokeLinecap="round">
          <path d="M150 104 C176 100 192 112 188 128 C184 138 174 134 176 126 M50 104 C24 100 8 112 12 128 C16 138 26 134 24 126 M88 128 C84 150 96 168 86 188 M112 128 C116 150 104 168 114 188" stroke="#C9492F" strokeWidth={13} />
          {arms.map((d) => <path key={d} d={d} stroke="#EC714C" strokeWidth={15} />)}
          {arms.map((d) => <path key={d} d={d} stroke="#FFD8C6" strokeWidth={4.5} strokeDasharray="0.1 11" transform="translate(0 2)" />)}
        </g>
        <path d="M100 18 C138 18 158 44 156 78 C155 98 148 112 146 124 C140 142 60 142 54 124 C52 112 45 98 44 78 C42 44 62 18 100 18Z" fill={`url(#${u}f)`} />
        <path d="M58 64 Q64 38 88 30" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.45} /><g fill="#CF4E36" opacity={0.35}><circle cx={122} cy={40} r={6} /><circle cx={136} cy={54} r={4} /><circle cx={112} cy={30} r={3} /></g>
        <g className="lsa-head" style={{ transformOrigin: '100px 100px' }}>
          <Eye x={78} y={86} r={10} /><Eye x={122} y={86} r={10} /><Line d="M67 69 Q76 64 85 68 M115 68 Q124 64 133 69" w={2.8} c="#B8432C" />
          <path d="M88 105 Q100 109 112 105 Q109 118 100 118 Q91 118 88 105Z" fill="#8C2F39" /><path d="M94 115 Q100 110 106 115 Q100 119 94 115Z" fill="#FF9FA6" /><Line d="M86 104 Q100 110 114 104" w={2.6} /><Cheek x={62} y={104} r={9} /><Cheek x={138} y={104} r={9} />
        </g>
      </g>
    </>);
  },

  narwhal: (u) => (<>
    <defs><linearGradient id={u + 'b'} x1="0.3" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#C9D8EA" /><stop offset="0.45" stopColor="#8FA8C6" /><stop offset="1" stopColor="#5E7A9E" /></linearGradient><linearGradient id={u + 't'} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#E8CF93" /><stop offset="1" stopColor="#FFF9E2" /></linearGradient></defs>
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '40px 136px' }}><path d="M50 130 C36 130 28 120 24 108 C12 112 4 124 8 138 C14 136 20 138 26 142 C20 150 20 160 28 168 C38 164 44 154 48 144Z" fill="#6A87AB" /><Line d="M26 141 Q36 138 46 136" w={2} c="#4C688B" o={0.6} /></g>
      <path d="M36 134 C44 98 80 68 122 70 C154 72 172 92 170 118 C168 146 138 158 104 157 C76 157 56 148 36 134Z" fill={`url(#${u}b)`} />
      <path d="M66 148 C96 148 124 140 142 128 C152 130 162 130 169 126 C164 148 136 158 104 157 C90 157 78 153 66 148Z" fill="#F4F9FE" />
      <g fill="#4C688B" opacity={0.4}><ellipse cx={72} cy={104} rx={6} ry={4} /><ellipse cx={90} cy={90} rx={5} ry={3.5} /><ellipse cx={96} cy={106} rx={4} ry={3} /><ellipse cx={62} cy={120} rx={4} ry={3} /><ellipse cx={110} cy={80} rx={4} ry={2.8} /><ellipse cx={82} cy={122} rx={5} ry={3.5} /></g>
      <path d="M80 88 Q98 76 118 76" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.45} />
      <path d="M112 138 C114 154 106 168 90 176 C88 162 92 150 98 141Z" fill="#6A87AB" /><Line d="M107 142 Q106 156 95 166" w={2.5} c="#B6CBE2" o={0.8} />
      <g className="lsa-head" style={{ transformOrigin: '140px 110px' }}>
        <path d="M155 84 L196 24 L168 92Z" fill={`url(#${u}t)`} stroke="#E8CF93" strokeWidth={2} strokeLinejoin="round" /><Line d="M161 78 l8 8 M168 68 l7 7 M175 58 l5 6 M182 48 l4 5" w={2.2} c="#C4A35C" />
        <Eye x={138} y={104} r={7.6} iris="#3F618C" /><Line d="M130 91 Q137 87 144 90" w={2.4} c="#4C688B" /><path d="M147 121 Q157 124 167 118 Q164 130 156 130 Q149 130 147 121Z" fill="#8C2F39" /><Line d="M145 120 Q157 125 168 117" w={2.5} /><Cheek x={134} y={121} r={7.5} />
      </g>
    </g>
  </>),

  jellyfish: (u) => (<>
    <defs><Fur id={u + 'f'} c={['#FFE6F4', '#FBA9D4', '#D565AC']} /></defs>
    <g className="lsa-body">
      <g className="lsa-extra" style={{ transformOrigin: '100px 108px' }} fill="none" strokeLinecap="round">
        <path d="M58 108 C44 130 70 144 56 166 C52 176 58 182 54 190 M142 108 C156 130 130 144 144 166 C148 176 142 182 146 190" stroke="#E57BB5" strokeWidth={5} /><path d="M76 112 C66 132 86 148 74 168 C70 178 76 184 72 192 M124 112 C134 132 114 148 126 168 C130 178 124 184 128 192" stroke="#C98AE0" strokeWidth={5} />
        <path d="M92 112 C82 126 102 138 92 152 C84 164 98 172 92 182 M110 112 C120 126 100 138 110 152 C118 164 104 172 110 182" stroke="#FFC9E5" strokeWidth={10} /><path d="M92 112 C82 126 102 138 92 152 C84 164 98 172 92 182 M110 112 C120 126 100 138 110 152 C118 164 104 172 110 182" stroke="#F08CC4" strokeWidth={3} opacity={0.7} />
      </g>
      <path d="M36 102 C30 56 58 22 100 22 C142 22 170 56 164 102 C164 116 150 120 143 109 C138 122 122 122 116 110 C110 123 90 123 84 110 C78 122 62 122 57 109 C50 120 36 116 36 102Z" fill={`url(#${u}f)`} />
      <path d="M54 70 C58 48 74 36 92 34" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.65} /><g fill="#fff" opacity={0.5}><circle cx={124} cy={40} r={5} /><circle cx={138} cy={54} r={3.5} /><circle cx={112} cy={34} r={2.5} /></g>
      <g className="lsa-head" style={{ transformOrigin: '100px 80px' }}><Eye x={80} y={74} r={8.8} iris="#8A4A9C" /><Eye x={120} y={74} r={8.8} iris="#8A4A9C" /><path d="M91 89 Q100 92 109 89 Q107 100 100 100 Q93 100 91 89Z" fill="#8C2F5A" /><Line d="M89 88 Q100 93 111 88" w={2.6} /><Cheek x={66} y={89} r={8} /><Cheek x={134} y={89} r={8} /></g>
    </g>
  </>),

  quokka: (u) => (<>
    <defs><Fur id={u + 'b'} c={['#CFA67A', '#A67C52', '#765332']} /><Fur id={u + 'f'} c={['#DDB68A', '#B68B60', '#86613E']} /><Fur id={u + 's'} c={['#FFF1D6', '#EBD1A6', '#CDAB7A']} /></defs>
    <Ground x={100} w={60} />
    <g className="lsa-body">
      <g className="lsa-tail" style={{ transformOrigin: '66px 172px' }}><path d="M74 164 C50 176 32 172 16 160 C10 162 12 168 18 172 C36 188 58 188 80 182Z" fill="#86613E" /></g>
      <path d="M56 150 C54 120 74 104 100 104 C126 104 146 120 144 150 C144 174 126 184 100 184 C74 184 56 174 56 150Z" fill={`url(#${u}b)`} />
      <path d="M72 152 C72 130 84 120 100 120 C116 120 128 130 128 152 C128 170 116 178 100 178 C84 178 72 170 72 152Z" fill={`url(#${u}s)`} />
      <g className="lsa-legs"><path d="M56 180 C56 168 72 164 86 170 C96 174 96 184 90 186 H62 Q56 186 56 180Z M144 180 C144 168 128 164 114 170 C104 174 104 184 110 186 H138 Q144 186 144 180Z" fill="#8F693F" /><Line d="M62 182 v3 M69 182 v3 M131 182 v3 M138 182 v3" w={1.8} c="#5E4124" /></g>
      <path d="M70 124 C62 136 70 148 84 148 C92 148 94 140 88 136 C84 132 84 126 80 122Z M130 124 C138 136 130 148 116 148 C108 148 106 140 112 136 C116 132 116 126 120 122Z" fill="#9A7048" />
      <g className="lsa-head" style={{ transformOrigin: '100px 102px' }}>
        <circle cx={64} cy={40} r={19} fill="#A67C52" /><circle cx={136} cy={40} r={19} fill="#A67C52" /><circle cx={65} cy={42} r={11.5} fill="#EFB9AC" /><circle cx={135} cy={42} r={11.5} fill="#EFB9AC" />
        <path d="M100 32 C128 32 146 50 146 76 C146 104 126 116 100 116 C74 116 54 104 54 76 C54 50 72 32 100 32Z" fill={`url(#${u}f)`} />
        <path d="M100 68 C116 68 126 80 126 94 C126 108 114 114 100 114 C86 114 74 108 74 94 C74 80 84 68 100 68Z" fill={`url(#${u}s)`} />
        <path d="M91 78 Q100 72 109 78 Q107 87 100 88 Q93 87 91 78Z" fill="#33211B" /><ellipse cx={97} cy={78.5} rx={2.4} ry={1.2} fill="#fff" opacity={0.6} />
        <path d="M82 92 Q100 98 118 92 Q114 110 100 110 Q86 110 82 92Z" fill="#8C2F39" /><path d="M91 106 Q100 99 109 106 Q100 112 91 106Z" fill="#F48A94" /><path d="M95 95 h10 v4 q-5 2 -10 0z" fill="#fff" /><Line d="M78 89 Q82 92 82 92 Q100 98 118 92 Q120 91 122 89" w={2.6} /><Line d="M100 88 V94" w={2.2} />
        <Eye x={78} y={70} r={7.6} /><Eye x={122} y={70} r={7.6} /><Line d="M69 58 Q76 54 84 57 M116 57 Q124 54 131 58" w={2.5} c="#765332" /><Cheek x={67} y={88} r={8} /><Cheek x={133} y={88} r={8} />
      </g>
    </g>
  </>),
};
