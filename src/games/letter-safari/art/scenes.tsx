import type { ReactNode } from 'react';

/**
 * Painted backgrounds: the four environments, the world map and the safari camp.
 *
 * Each is an 800 x 450 SVG drawn to cover its container (preserveAspectRatio "slice"), so it
 * fills both portrait and landscape screens. Gentle ambient motion uses CSS classes
 * (.lss-drift clouds, .lss-sway plants, .lss-rise bubbles, .lss-flutter butterflies,
 * .lss-shimmer water, .lss-fall waterfall), all switched off with reduced motion.
 */

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="lss" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

const Cloud = ({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) => (
  <g className="lss-drift" style={{ animationDelay: `${delay}s` }}>
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity={0.9}>
      <ellipse cx={0} cy={0} rx={40} ry={16} />
      <ellipse cx={-22} cy={4} rx={24} ry={12} />
      <ellipse cx={24} cy={-6} rx={26} ry={18} />
    </g>
  </g>
);

const Acacia = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-4 0 Q-2 -40 -18 -70 M2 0 Q6 -44 26 -72 M0 -30 Q-6 -50 4 -74" stroke="#6B4423" strokeWidth={7} fill="none" strokeLinecap="round" />
    <g className="lss-sway" style={{ transformOrigin: '0px -70px' }}>
      <ellipse cx={0} cy={-80} rx={78} ry={18} fill="#6E9F3C" />
      <ellipse cx={-30} cy={-88} rx={40} ry={12} fill="#82B54A" />
      <ellipse cx={30} cy={-86} rx={44} ry={13} fill="#7DAE45" />
    </g>
  </g>
);

const Grass = ({ x, y, c = '#C9A13E', s = 1 }: { x: number; y: number; c?: string; s?: number }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y}px` }}>
    <path d={`M${x} ${y} q-6 -${22 * s} -14 -${30 * s} M${x} ${y} q0 -${26 * s} 2 -${36 * s} M${x} ${y} q6 -${20 * s} 14 -${28 * s}`} stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" />
  </g>
);

const Flower = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y + 14}px` }}>
    <path d={`M${x} ${y + 14} V${y}`} stroke="#4E8A2E" strokeWidth={2} />
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx={x} cy={y - 5} rx={3} ry={5} fill={c} transform={`rotate(${a} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={2.5} fill="#FFE066" />
  </g>
);

const Butterfly = ({ x, y, c, delay = 0 }: { x: number; y: number; c: string; delay?: number }) => (
  <g className="lss-flutter" style={{ animationDelay: `${delay}s` }}>
    <g transform={`translate(${x} ${y})`}>
      <g className="lss-wings">
        <ellipse cx={-6} cy={-3} rx={7} ry={9} fill={c} />
        <ellipse cx={6} cy={-3} rx={7} ry={9} fill={c} />
        <ellipse cx={-5} cy={6} rx={4} ry={5} fill={c} opacity={0.8} />
        <ellipse cx={5} cy={6} rx={4} ry={5} fill={c} opacity={0.8} />
      </g>
      <rect x={-1} y={-8} width={2} height={16} rx={1} fill="#3B2716" />
    </g>
  </g>
);

export function SavannahScene() {
  return (
    <Frame label="The Sunny Savannah">
      <defs>
        <linearGradient id="ls-sav-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFB86B" />
          <stop offset="0.55" stopColor="#FFD98A" />
          <stop offset="1" stopColor="#FFF0C2" />
        </linearGradient>
        <radialGradient id="ls-sav-sun">
          <stop offset="0" stopColor="#FFF7D6" />
          <stop offset="0.5" stopColor="#FFD45C" />
          <stop offset="1" stopColor="#FFB347" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-sav-sky)" />
      <circle className="lss-glow" cx={600} cy={150} r={120} fill="url(#ls-sav-sun)" />
      <circle cx={600} cy={150} r={46} fill="#FFE27A" />
      <Cloud x={180} y={70} />
      <Cloud x={430} y={50} s={0.7} delay={-8} />
      <path d="M0 250 L120 190 L200 220 L330 150 L420 210 L520 180 L640 230 L800 190 V300 H0 Z" fill="#E7A86A" opacity={0.6} />
      <path d="M330 150 l-20 14 h40z" fill="#fff" opacity={0.8} />
      <path d="M0 270 Q200 240 400 262 Q600 284 800 256 V450 H0 Z" fill="#E6B45A" />
      <Acacia x={120} y={290} s={1.1} />
      <Acacia x={700} y={280} s={0.8} />
      <Acacia x={470} y={262} s={0.5} />
      <path d="M0 330 Q220 300 420 320 Q620 340 800 310 V450 H0 Z" fill="#D9A246" />
      <ellipse cx={560} cy={366} rx={150} ry={28} fill="#5BB3D9" />
      <ellipse className="lss-shimmer" cx={540} cy={362} rx={90} ry={8} fill="#A9DDF2" opacity={0.7} />
      <path d="M410 366 Q560 404 712 366 Q680 392 560 396 Q440 392 410 366 Z" fill="#B88A3A" opacity={0.5} />
      <g fill="#A58B6F">
        <ellipse cx={300} cy={370} rx={40} ry={22} />
        <ellipse cx={336} cy={378} rx={24} ry={14} fill="#8E765C" />
        <ellipse cx={760} cy={408} rx={30} ry={16} />
      </g>
      <g transform="translate(120 360)">
        <rect x={0} y={0} width={110} height={36} rx={8} fill="#5E8C3A" />
        <rect x={60} y={-22} width={44} height={26} rx={5} fill="#5E8C3A" />
        <rect x={66} y={-18} width={32} height={16} rx={3} fill="#BDE3F8" />
        <rect x={6} y={-10} width={50} height={12} rx={3} fill="#E8D7A9" />
        <circle cx={26} cy={38} r={14} fill="#3A3A3A" />
        <circle cx={88} cy={38} r={14} fill="#3A3A3A" />
        <circle cx={26} cy={38} r={5} fill="#BBB" />
        <circle cx={88} cy={38} r={5} fill="#BBB" />
        <rect x={-8} y={10} width={10} height={14} rx={3} fill="#3A3A3A" />
      </g>
      {[40, 90, 250, 380, 440, 650, 720, 780].map((x, i) => <Grass key={x} x={x} y={430 - (i % 3) * 8} s={1 + (i % 2) * 0.4} />)}
      {[[60, 410, '#FF6B6B'], [270, 420, '#FFD93D'], [690, 425, '#C77DFF'], [380, 430, '#FF6B6B']].map(([x, y, c], i) => <Flower key={i} x={x as number} y={y as number} c={c as string} />)}
      <path className="lss-drift-slow" d="M260 110 q6 -6 12 0 q6 -6 12 0 M300 90 q5 -5 10 0 q5 -5 10 0" stroke="#5A3410" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </Frame>
  );
}

const JungleTree = ({ x, h, c1, c2 }: { x: number; h: number; c1: string; c2: string }) => (
  <g>
    <path d={`M${x - 14} 450 Q${x - 8} ${450 - h / 2} ${x - 4} ${450 - h} H${x + 10} Q${x + 12} ${450 - h / 2} ${x + 20} 450 Z`} fill="#6B4A2B" />
    <g className="lss-sway" style={{ transformOrigin: `${x}px ${450 - h}px` }}>
      <circle cx={x - 40} cy={450 - h} r={56} fill={c1} />
      <circle cx={x + 40} cy={450 - h - 10} r={60} fill={c2} />
      <circle cx={x} cy={450 - h - 46} r={58} fill={c1} />
    </g>
  </g>
);

export function JungleScene() {
  return (
    <Frame label="The Jungle">
      <defs>
        <linearGradient id="ls-jun-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7FD6A4" />
          <stop offset="1" stopColor="#D8F5C8" />
        </linearGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-jun-sky)" />
      <g opacity={0.5}>
        <JungleTree x={120} h={300} c1="#4FA86A" c2="#5DB876" />
        <JungleTree x={420} h={330} c1="#4FA86A" c2="#5DB876" />
      </g>
      <path d="M640 0 H760 V320 H640 Z" fill="#7C8E94" />
      <path d="M660 40 H740 V340 H660 Z" fill="#9BD9F5" />
      <g className="lss-fall">
        {[670, 690, 710, 730].map((x) => (
          <path key={x} d={`M${x} 40 V340`} stroke="#E8F7FF" strokeWidth={4} strokeDasharray="18 22" />
        ))}
      </g>
      <ellipse cx={700} cy={350} rx={110} ry={26} fill="#6CC4E8" />
      <ellipse className="lss-shimmer" cx={700} cy={348} rx={70} ry={8} fill="#E8F7FF" opacity={0.7} />
      <path d="M0 300 Q200 270 400 300 Q600 330 800 300 V450 H0 Z" fill="#3E9550" />
      <path d="M40 330 Q60 270 120 262 Q180 270 190 330 Z" fill="#2F5E3A" />
      <path d="M80 330 Q96 296 120 294 Q148 296 154 330 Z" fill="#1E3324" />
      <JungleTree x={260} h={250} c1="#3B8F4E" c2="#47A35B" />
      <JungleTree x={540} h={270} c1="#3B8F4E" c2="#2F7E42" />
      <g className="lss-sway" style={{ transformOrigin: '300px 0px' }}>
        <path d="M300 0 Q320 90 290 170 M360 0 Q350 60 372 120 M470 0 Q500 80 480 140" stroke="#2F7E42" strokeWidth={5} fill="none" strokeLinecap="round" />
        {[[296, 120], [300, 160], [366, 90], [486, 110]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={10} ry={5} fill="#5DB876" transform={`rotate(30 ${x} ${y})`} />
        ))}
      </g>
      <path d="M0 370 Q220 340 420 368 Q620 396 800 360 V450 H0 Z" fill="#2E7D3E" />
      {[[30, 380], [180, 400], [420, 392], [600, 402], [770, 396]].map(([x, y], i) => (
        <g key={i} className="lss-sway" style={{ transformOrigin: `${x}px ${y + 30}px` }}>
          <path d={`M${x} ${y + 30} Q${x - 30} ${y} ${x - 40} ${y - 10} M${x} ${y + 30} Q${x + 30} ${y} ${x + 44} ${y - 6} M${x} ${y + 30} Q${x} ${y - 10} ${x + 4} ${y - 24}`} stroke="#4DB86A" strokeWidth={9} fill="none" strokeLinecap="round" />
        </g>
      ))}
      {[[120, 410, '#FF5FA2'], [340, 420, '#FFB13D'], [520, 425, '#FF5FA2'], [700, 420, '#C77DFF']].map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={x as number} cy={y as number} r={10} fill={c as string} />
          <circle cx={x as number} cy={y as number} r={4} fill="#FFE066" />
        </g>
      ))}
      <Butterfly x={200} y={200} c="#4FC3F7" />
      <Butterfly x={460} y={160} c="#FF8A65" delay={-3} />
      <Butterfly x={600} y={230} c="#FFD54F" delay={-6} />
    </Frame>
  );
}

export function OceanScene() {
  return (
    <Frame label="The Ocean">
      <defs>
        <linearGradient id="ls-oc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7FD3F7" />
          <stop offset="0.5" stopColor="#2E9BD6" />
          <stop offset="1" stopColor="#13568F" />
        </linearGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-oc)" />
      <g opacity={0.18} fill="#fff">
        <path className="lss-shimmer" d="M140 0 L220 0 L120 450 L60 450 Z" />
        <path className="lss-shimmer" d="M420 0 L470 0 L400 450 L340 450 Z" style={{ animationDelay: '-2s' }} />
        <path className="lss-shimmer" d="M640 0 L700 0 L660 450 L590 450 Z" style={{ animationDelay: '-4s' }} />
      </g>
      <path d="M0 380 Q200 350 400 372 Q600 394 800 362 V450 H0 Z" fill="#F2D59B" />
      <path d="M560 380 Q600 290 680 290 Q760 290 800 360 V400 H560 Z" fill="#3C5A73" />
      <path d="M620 380 Q640 330 680 330 Q720 330 740 380 Z" fill="#203646" />
      {[[60, '#FF7096'], [150, '#FFB13D'], [250, '#C77DFF'], [450, '#FF7096'], [520, '#5BE3B5']].map(([x, c], i) => (
        <g key={i} className="lss-sway" style={{ transformOrigin: `${x}px 390px` }}>
          <path d={`M${x} 392 V340 M${x} 362 Q${(x as number) - 22} 350 ${(x as number) - 24} 326 M${x} 352 Q${(x as number) + 22} 340 ${(x as number) + 26} 318`} stroke={c as string} strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      ))}
      {[100, 200, 360, 760].map((x, i) => (
        <g key={x} className="lss-sway" style={{ transformOrigin: `${x}px 400px`, animationDelay: `${-i}s` }}>
          <path d={`M${x} 400 Q${x - 16} 360 ${x} 330 Q${x + 16} 300 ${x} 260`} stroke="#3FAE6A" strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <g transform="translate(300 360)">
        <rect x={0} y={0} width={70} height={40} rx={4} fill="#8D5A33" />
        <path d="M0 4 Q35 -26 70 4 Z" fill="#A86E40" />
        <rect x={30} y={8} width={10} height={12} rx={2} fill="#FFCA28" />
        <circle cx={14} cy={-6} r={5} fill="#FFE066" />
        <circle cx={52} cy={-8} r={4} fill="#FFE066" />
        <rect x={0} y={0} width={70} height={6} fill="#FFCA28" />
      </g>
      {[[90, 0], [230, -3], [410, -1.5], [600, -5], [720, -2.5]].map(([x, d], i) => (
        <g key={i} className="lss-rise" style={{ animationDelay: `${d}s` }}>
          <circle cx={x} cy={420} r={6} fill="none" stroke="#E8F7FF" strokeWidth={2} />
          <circle cx={x + 10} cy={440} r={4} fill="none" stroke="#E8F7FF" strokeWidth={2} />
        </g>
      ))}
      <g className="lss-drift" style={{ animationDuration: '50s' }}>
        <path d="M120 140 q14 -10 28 0 q-14 10 -28 0 z M148 140 l8 -6 v12z" fill="#FFB13D" />
        <path d="M180 170 q10 -7 20 0 q-10 7 -20 0 z M200 170 l6 -4 v8z" fill="#FF7096" />
      </g>
    </Frame>
  );
}

const Pine = ({ x, y, s = 1, c = '#3F7A3A' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-6} y={-10} width={12} height={30} fill="#6B4A2B" />
    <g className="lss-sway" style={{ transformOrigin: '0px 0px' }}>
      <path d="M0 -130 L40 -60 H-40 Z M0 -100 L50 -20 H-50 Z M0 -70 L58 10 H-58 Z" fill={c} />
    </g>
  </g>
);

export function WoodlandScene() {
  return (
    <Frame label="The Woodland">
      <defs>
        <linearGradient id="ls-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFE3F5" />
          <stop offset="1" stopColor="#E9F5DA" />
        </linearGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-wood)" />
      <Cloud x={600} y={60} s={0.8} />
      <path d="M0 230 L140 120 L260 210 L400 100 L560 220 L700 140 L800 200 V300 H0 Z" fill="#A9C2D6" />
      <path d="M400 100 l-24 22 h48z M140 120 l-18 16 h36z" fill="#fff" />
      <g opacity={0.6}>
        {[40, 160, 300, 520, 660, 760].map((x, i) => <Pine key={x} x={x} y={290} s={0.7 + (i % 2) * 0.2} c="#5E8F56" />)}
      </g>
      <path d="M0 300 Q200 280 400 296 Q600 312 800 290 V450 H0 Z" fill="#8DB45A" />
      <Pine x={90} y={360} s={1.1} />
      <Pine x={700} y={350} s={1.2} c="#356C31" />
      <g>
        <path d="M560 330 Q520 290 470 300 Q440 260 400 290 Q380 250 340 300 L350 360 H560 Z" fill="#6FA34B" />
        <path d="M455 360 V300" stroke="#6B4A2B" strokeWidth={14} />
        <g className="lss-sway" style={{ transformOrigin: '455px 270px' }}>
          <circle cx={430} cy={260} r={46} fill="#5C9A44" />
          <circle cx={480} cy={250} r={50} fill="#6AAE4D" />
          <circle cx={455} cy={220} r={44} fill="#77BA57" />
        </g>
        <path d="M470 236 q10 -10 22 0 q-4 10 -22 0z" fill="#8D6E63" />
        <circle cx={476} cy={232} r={3} fill="#B3E5FC" />
        <circle cx={484} cy={232} r={3} fill="#B3E5FC" />
      </g>
      <path d="M0 360 Q260 380 420 360 Q560 344 800 380 V400 Q560 370 420 392 Q260 410 0 388 Z" fill="#7CC8EC" />
      <path className="lss-shimmer" d="M60 378 h60 M300 386 h50 M560 372 h70" stroke="#E8F7FF" strokeWidth={3} strokeLinecap="round" />
      <path d="M0 392 Q260 412 420 392 Q560 372 800 400 V450 H0 Z" fill="#7FA84E" />
      <g transform="translate(560 420)">
        <rect x={0} y={-20} width={110} height={24} rx={12} fill="#8D6E63" />
        <ellipse cx={110} cy={-8} rx={8} ry={12} fill="#D7B48E" />
        <path d="M20 -14 H70" stroke="#6D4C41" strokeWidth={3} strokeLinecap="round" />
      </g>
      <path d="M230 430 Q250 400 280 400 Q310 400 320 430 Z" fill="#5A4030" />
      <path d="M248 430 Q262 412 280 412 Q298 412 304 430 Z" fill="#2E2018" />
      {[[160, 418, '#E53935'], [190, 428, '#FF8A65'], [380, 430, '#E53935']].map(([x, y, c], i) => (
        <g key={i}>
          <rect x={(x as number) - 3} y={y as number} width={6} height={12} fill="#F5F0E6" />
          <path d={`M${(x as number) - 12} ${(y as number) + 2} Q${x} ${(y as number) - 16} ${(x as number) + 12} ${(y as number) + 2} Z`} fill={c as string} />
          <circle cx={(x as number) - 4} cy={(y as number) - 4} r={2} fill="#fff" />
        </g>
      ))}
      {[[40, 430, '#FFD93D'], [360, 440, '#C77DFF'], [720, 436, '#FF6B6B']].map(([x, y, c], i) => <Flower key={i} x={x as number} y={y as number} c={c as string} />)}
      <Butterfly x={320} y={250} c="#C77DFF" delay={-2} />
    </Frame>
  );
}

export function MapScene() {
  return (
    <Frame label="The safari map">
      <rect width={800} height={450} fill="#6EC6E8" />
      <g className="lss-shimmer">
        {[[80, 60], [700, 400], [740, 70], [40, 380], [420, 430]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} q10 -6 20 0 q10 6 20 0`} stroke="#E8F7FF" strokeWidth={3} fill="none" />
        ))}
      </g>
      <path d="M90 230 Q70 90 230 60 Q400 20 560 60 Q740 90 730 230 Q740 380 560 410 Q400 440 240 410 Q80 380 90 230 Z" fill="#F4E2B0" />
      <path d="M100 240 Q110 110 240 80 Q330 64 400 80 L400 230 Z" fill="#B9D98E" />
      <path d="M400 80 Q560 60 680 110 Q720 170 720 230 L400 230 Z" fill="#8FD3F0" />
      <path d="M100 240 L400 230 L400 420 Q240 430 150 380 Q96 330 100 240 Z" fill="#F7CB6B" />
      <path d="M400 230 L720 230 Q730 360 600 400 Q500 428 400 420 Z" fill="#74C47E" />
      {[[180, 150], [240, 120], [300, 160], [210, 190]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} l-14 22 h28z`} fill="#3F7A3A" />
      ))}
      {[[500, 320], [560, 290], [620, 340], [660, 300]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={16} fill="#2F8A45" />
          <circle cx={x + 10} cy={y - 8} r={12} fill="#3FA35B" />
        </g>
      ))}
      {[[190, 320], [280, 360], [240, 290]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y} v-14`} stroke="#6B4423" strokeWidth={3} />
          <ellipse cx={x} cy={y - 16} rx={18} ry={5} fill="#6E9F3C" />
        </g>
      ))}
      {[[520, 130], [600, 160], [650, 120]].map(([x, y], i) => (
        <path key={i} className="lss-shimmer" d={`M${x} ${y} q8 -5 16 0 q8 5 16 0`} stroke="#fff" strokeWidth={2.5} fill="none" />
      ))}
      <path d="M380 210 l20 -40 l20 40z" fill="#A0897A" />
      <path d="M392 186 l8 -16 l8 16z" fill="#fff" />
    </Frame>
  );
}

export function CampScene({ evening = false }: { evening?: boolean }) {
  return (
    <Frame label="Your safari camp">
      <defs>
        <linearGradient id="ls-camp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={evening ? '#FF9E7A' : '#9FDCF7'} />
          <stop offset="1" stopColor={evening ? '#FFE3A8' : '#E9F7FD'} />
        </linearGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-camp)" />
      <Cloud x={160} y={60} />
      <Cloud x={620} y={80} s={0.7} delay={-10} />
      <path d="M0 200 L160 140 L300 190 L460 120 L620 180 L800 150 V260 H0 Z" fill="#B7CDA0" opacity={0.7} />
      <Acacia x={60} y={250} s={0.8} />
      <Acacia x={760} y={240} s={0.9} />
      <path d="M0 230 Q400 200 800 230 V450 H0 Z" fill="#C9B07A" />
      <path d="M0 260 Q400 236 800 262 V450 H0 Z" fill="#D8C08A" />
      <ellipse cx={400} cy={360} rx={340} ry={70} fill="#E3CE9C" />
      {[20, 120, 690, 780].map((x) => <Grass key={x} x={x} y={300} c="#9C8A4E" />)}
    </Frame>
  );
}

export const SCENES: Record<string, () => ReactNode> = {
  savannah: SavannahScene,
  jungle: JungleScene,
  ocean: OceanScene,
  woodland: WoodlandScene,
};
