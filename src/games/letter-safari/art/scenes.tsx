import type { ReactNode } from 'react';
import { Acacia, BigLeaf, Butterfly, Cloud, Crown, Fern, Flower, Frame, Jeep, Rock, Trunk, Tuft, V } from './sceneKit';

/**
 * Painted backgrounds: the four environments, the world map and the safari camp.
 *
 * Each is an 800 x 450 SVG drawn to cover its container (preserveAspectRatio "slice"), so it
 * fills both portrait and landscape screens. An upright phone only shows the middle quarter
 * (x 296 to 504), so the main features sit near x = 400. Gentle ambient motion uses CSS classes
 * (.lss-drift clouds, .lss-sway plants, .lss-rise bubbles, .lss-flutter butterflies,
 * .lss-shimmer water), all switched off with reduced motion.
 */

// ---- Savannah ------------------------------------------------------------------------------------

const GIRAFFE = 'M0 0 V-22 Q-2 -34 10 -34 H30 L44 -70 L42 -78 L54 -76 L60 -70 L50 -68 L40 -30 V0 H35 V-18 H8 V0Z';

/** The title screen leaves the jeep out, because the elephant walks past in its place. */
export function SavannahScene({ jeep = true }: { jeep?: boolean }) {
  return (<Frame label="The Sunny Savannah">
    <defs>
      <V id="ls-sky" s={[[0, '#F79A5B'], [0.3, '#FFBE6E'], [0.55, '#FFE09A'], [0.7, '#FFF1CC']]} /><radialGradient id="ls-sun"><stop offset="0" stopColor="#FFF9DC" /><stop offset="0.35" stopColor="#FFE38A" stopOpacity={0.8} /><stop offset="1" stopColor="#FFD06A" stopOpacity={0} /></radialGradient>
      <V id="ls-h1" s={[[0, '#E9A477'], [1, '#F6CF98']]} /><V id="ls-g1" s={[[0, '#F2C76B'], [1, '#DDA648']]} /><V id="ls-g2" s={[[0, '#E4AE4E'], [1, '#C98A31']]} /><V id="ls-g3" s={[[0, '#D69A3C'], [1, '#AC6E22']]} /><V id="ls-w" s={[[0, '#FFE3A4'], [0.35, '#8FD3E0'], [1, '#3D9CC0']]} />
    </defs>
    <rect width={800} height={450} fill="url(#ls-sky)" />
    <circle className="lss-glow" cx={465} cy={146} r={150} fill="url(#ls-sun)" /><circle cx={465} cy={146} r={44} fill="#FFF0B4" /><circle cx={465} cy={146} r={36} fill="#FFF9DC" />
    <Cloud x={170} y={76} s={1.1} /><Cloud x={360} y={48} s={0.75} delay={-8} /><Cloud x={640} y={92} s={0.9} delay={-20} />
    <path d="M0 236 C50 226 90 222 130 206 C170 186 200 140 226 134 H262 C290 142 312 188 356 208 C410 232 470 216 520 222 H600 L616 196 H694 L710 222 C740 226 770 224 800 220 V300 H0Z" fill="url(#ls-h1)" opacity={0.9} />
    <path d="M212 146 Q220 134 228 134 H262 Q272 138 280 150 Q270 146 264 154 Q254 144 246 156 Q236 146 228 154 Q220 146 212 146Z" fill="#FFF7EA" opacity={0.95} /><path d="M616 196 H694 L698 204 H612Z" fill="#F7C596" />
    <path d="M0 252 C120 234 240 252 400 246 C560 240 680 252 800 240 V320 H0Z" fill="#E9BE6B" />
    <g fill="#B07A3C" opacity={0.65}><g transform="translate(300 250) scale(.5)"><path d={GIRAFFE} /></g><g transform="translate(336 250) scale(.36)"><path d={GIRAFFE} /></g></g>
    <Acacia x={548} y={256} s={0.5} hazy /><Acacia x={60} y={258} s={0.42} hazy /><Acacia x={395} y={252} s={0.28} hazy />
    <path d="M0 282 C160 258 300 276 440 280 C600 284 700 266 800 272 V450 H0Z" fill="url(#ls-g1)" />
    <path d="M40 290 q30 -5 60 0 M240 288 q26 -4 50 1 M610 288 q30 -5 64 0" stroke="#FFE39B" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />
    <Acacia x={150} y={306} s={1.15} /><Acacia x={706} y={296} s={0.95} />
    <path d="M0 338 C150 316 290 330 420 330 C580 330 700 320 800 330 V450 H0Z" fill="url(#ls-g2)" />
    <path d="M346 350 C380 336 440 336 500 338 C570 338 640 346 640 360 C640 378 560 388 490 386 C420 386 326 376 346 350Z" fill="#A8722A" opacity={0.65} /><path d="M356 352 C390 340 440 341 500 342 C564 342 628 349 628 360 C628 374 556 382 490 380 C424 380 338 372 356 352Z" fill="url(#ls-w)" />
    <path className="lss-shimmer" d="M430 353 h70 M450 362 h48 M540 360 h44 M400 366 h26" stroke="#FFFBE4" strokeWidth={3.5} strokeLinecap="round" /><g className="lss-sway" style={{ transformOrigin: '620px 366px' }}><path d="M612 368 Q610 346 606 332 M620 370 Q621 344 624 326 M628 368 Q632 350 640 340" stroke="#7C8B34" strokeWidth={3} fill="none" strokeLinecap="round" /><path d="M606 340 v-12 M624 334 v-12" stroke="#7A4A22" strokeWidth={6} strokeLinecap="round" /></g>
    <Rock x={318} y={380} s={0.9} /><Rock x={352} y={386} s={0.5} />{jeep && <Jeep x={96} y={352} s={1.02} />}
    <path d="M0 402 C160 384 300 400 430 404 C580 408 700 388 800 394 V450 H0Z" fill="url(#ls-g3)" />
    {[[24, 428, 1], [86, 440, 0.8], [226, 430, 0.9], [300, 446, 1], [404, 438, 0.8], [486, 448, 1], [566, 432, 0.8], [650, 446, 1], [724, 428, 0.9], [784, 444, 1]].map(([x, y, s]) => <Tuft key={x} x={x} y={y} s={s} />)}
    <Flower x={130} y={416} c="#FF7A6B" /><Flower x={268} y={420} c="#FFF1C9" s={0.9} /><Flower x={364} y={418} c="#FF7A6B" /><Flower x={446} y={424} c="#E08BE0" s={0.9} /><Flower x={610} y={420} c="#FFF1C9" /><Flower x={690} y={424} c="#E08BE0" />
    <Rock x={766} y={416} s={0.7} /><Butterfly x={250} y={300} c="#FF8A65" c2="#FFE3C2" />
    <path className="lss-drift-slow" d="M270 112 q8 -9 15 0 q7 -9 15 0 M312 92 q6 -7 12 0 q6 -7 12 0 M292 78 q5 -6 10 0 q5 -6 10 0" stroke="#8A4A1C" strokeWidth={2.6} fill="none" strokeLinecap="round" />
  </Frame>);
}

// ---- Jungle --------------------------------------------------------------------------------------

export function JungleScene() {
  const far: [string, string, string] = ['#7CCB94', '#92D9A5', '#AEE6BA'], near: [string, string, string] = ['#2F8A48', '#46A85A', '#74C974'];
  return (<Frame label="The Jungle">
    <defs><V id="ls-js" s={[[0, '#A6E9D4'], [0.6, '#E8FBD9']]} /><V id="ls-fall" s={[[0, '#D9F5FF'], [0.6, '#8FD8F4'], [1, '#E9FBFF']]} /><V id="ls-j1" s={[[0, '#6CC06A'], [1, '#3F9A54']]} /><V id="ls-j2" s={[[0, '#3E9A50'], [1, '#22693A']]} /><V id="ls-pool" s={[[0, '#A5E6F5'], [1, '#3FA9CF']]} /><V id="ls-beam" s={[[0, '#FFFDE0', 0.6], [1, '#FFFDE0', 0]]} />
      <radialGradient id="ls-mist"><stop offset="0" stopColor="#fff" stopOpacity={0.9} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient></defs>
    <rect width={800} height={450} fill="url(#ls-js)" />
    <g opacity={0.75}>{[[60, 190, 1], [190, 160, 1.1], [320, 190, 0.8], [640, 170, 1.1], [760, 190, 1]].map(([x, y, s]) => <g key={x}><Trunk x={x} y={330} h={130} c="#A9C79B" d="#98BA8C" /><Crown x={x} y={y} s={s} c={far} /></g>)}</g>
    <path d="M350 326 C346 256 366 220 360 170 C366 130 396 116 420 120 C444 108 496 108 516 122 C546 120 572 138 570 176 C584 214 576 262 594 326Z" fill="#8E9A86" />
    <path d="M520 124 C548 122 572 138 570 176 C584 214 576 262 594 326 H532 C540 250 528 190 520 124Z" fill="#74816F" /><path d="M368 178 q14 -10 32 -4 M362 232 q18 -8 34 0 M372 276 q12 -6 24 0 M544 190 q14 -4 22 4 M546 250 q16 -6 28 2" stroke="#6A7766" strokeWidth={4} fill="none" strokeLinecap="round" /><path d="M370 170 q12 -26 34 -34" stroke="#B4BEA9" strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M412 118 C430 112 500 112 516 120 C512 150 530 200 524 252 C522 290 534 306 534 322 H398 C400 300 410 290 406 252 C402 200 418 160 412 118Z" fill="url(#ls-fall)" />
    <path d="M436 122 C430 180 440 240 428 316 M462 120 C466 190 456 250 462 318 M488 120 C492 170 502 240 500 316" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.75} /><path className="lss-shimmer" d="M448 134 v44 M476 150 v60 M446 220 v50 M480 236 v54 M508 170 v40 M418 200 v36" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    <path d="M346 178 C350 138 384 108 420 116 C446 100 500 100 520 118 C556 110 592 142 582 178 C572 162 566 178 556 160 C548 172 536 152 526 138 C520 128 500 124 470 126 C440 124 420 128 412 138 C400 152 388 160 382 174 C372 164 358 164 346 178Z" fill="#4FAF5C" /><path d="M358 154 C372 124 396 114 420 121 C446 106 490 106 512 120 C470 114 430 118 410 130 C394 138 380 140 358 154Z" fill="#86D67C" />
    <path d="M0 312 C120 292 240 300 360 318 H590 C680 298 740 300 800 306 V450 H0Z" fill="url(#ls-j1)" />
    <path d="M330 340 C350 316 590 314 616 340 C632 364 560 376 474 376 C386 376 312 364 330 340Z" fill="#2F7E46" /><path d="M344 340 C364 320 580 318 604 340 C614 360 550 368 474 368 C396 368 328 360 344 340Z" fill="url(#ls-pool)" /><ellipse cx={466} cy={322} rx={96} ry={24} fill="url(#ls-mist)" /><path className="lss-shimmer" d="M390 346 h44 M470 354 h60 M550 344 h30" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
    <path d="M60 344 C62 300 96 276 132 278 C172 280 196 310 198 346Z" fill="#3E7E4A" /><path d="M60 344 C62 300 96 276 132 278 C112 288 96 310 92 344Z" fill="#59A35F" /><path d="M92 346 C94 316 112 302 130 302 C152 302 166 320 168 346Z" fill="#1D3A28" /><path d="M104 296 q4 16 -2 26 M150 294 q-2 14 6 24" stroke="#86D67C" strokeWidth={4} fill="none" strokeLinecap="round" />
    <Trunk x={264} y={366} h={210} w={18} /><Trunk x={668} y={362} h={220} w={18} /><path d="M264 250 q-22 -14 -34 -36 M668 240 q24 -14 34 -36" stroke="#7A5230" strokeWidth={8} fill="none" strokeLinecap="round" /><Crown x={262} y={156} s={1.15} c={near} /><Crown x={672} y={146} s={1.2} c={near} />
    <path d="M170 0 L250 0 L150 380 L20 380Z M330 0 L372 0 L330 380 L240 380Z M600 0 L650 0 L640 380 L540 380Z" fill="url(#ls-beam)" className="lss-shimmer" />
    <g className="lss-sway" style={{ transformOrigin: '390px 0px' }}><path d="M336 0 Q352 70 330 130 M392 0 Q384 40 398 78 M580 0 Q596 60 576 112" stroke="#2F8A48" strokeWidth={5} fill="none" strokeLinecap="round" />{[[344, 40, 30], [342, 76, -40], [334, 108, 30], [389, 34, -30], [394, 62, 30], [588, 36, 30], [586, 76, -30], [578, 104, 30]].map(([x, y, a], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${a})`} d="M0 0 C6 -10 18 -10 24 0 C18 8 6 8 0 0Z" fill="#74C974" />)}</g>
    <path d="M0 384 C140 360 280 374 420 388 C560 400 690 372 800 378 V450 H0Z" fill="url(#ls-j2)" />
    <Fern x={40} y={420} s={1.1} /><Fern x={214} y={414} /><Fern x={370} y={424} s={0.9} /><Fern x={590} y={422} s={1.1} /><Fern x={730} y={412} />
    <Flower x={130} y={410} c="#FF6FA8" s={1.3} stem="#7FD07F" /><Flower x={308} y={416} c="#FFB84D" s={1.2} stem="#7FD07F" /><Flower x={452} y={418} c="#FF6FA8" s={1.3} stem="#7FD07F" /><Flower x={664} y={418} c="#C99BFF" s={1.2} stem="#7FD07F" />
    <BigLeaf x={-14} y={70} r={118} s={1.2} /><BigLeaf x={-10} y={10} r={142} s={1.15} c={['#3A9E57', '#6FCF7A']} /><BigLeaf x={812} y={60} r={-120} s={1.2} /><BigLeaf x={806} y={4} r={-146} s={1.1} c={['#3A9E57', '#6FCF7A']} />
    <Butterfly x={220} y={280} c="#4FC3F7" c2="#E3F7FF" /><Butterfly x={420} y={290} c="#FF8A65" c2="#FFE3C2" delay={-3} /><Butterfly x={560} y={240} c="#FFD54F" c2="#FFF6D0" delay={-6} />
  </Frame>);
}

// ---- Ocean ---------------------------------------------------------------------------------------

const Fish = ({ x, y, s = 1, c, c2 }: { x: number; y: number; s?: number; c: string; c2: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-14 0 L-28 -10 Q-24 0 -28 10Z" fill={c2} />
    <path d="M-2 -10 Q4 -20 12 -10Z" fill={c2} />
    <path d="M-18 0 C-10 -14 12 -15 22 0 C12 15 -10 14 -18 0Z" fill={c} />
    <path d="M-2 -11 Q4 0 -2 11 Q-7 11 -9 9 Q-4 0 -9 -9Z" fill="#fff" opacity={0.75} />
    <circle cx={13} cy={-3} r={3.4} fill="#fff" />
    <circle cx={14} cy={-3} r={2} fill="#24170E" />
    <path d="M2 3 Q8 5 5 9 Q0 8 2 3Z" fill={c2} />
  </g>
);

const Kelp = ({ x, y, s = 1, c = ['#1F8A6A', '#3DB57E'], delay = 0 }: { x: number; y: number; s?: number; c?: string[]; delay?: number }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` }}>
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C-14 -40 14 -70 0 -110 C-8 -136 4 -150 2 -168" stroke={c[0]} strokeWidth={5} fill="none" strokeLinecap="round" />
      {[[-6, -26, -50], [5, -44, 46], [5, -66, -44], [3, -90, 50], [-2, -112, -46], [0, -132, 44], [2, -152, -30], [2, -164, 24]].map(([lx, ly, a], i) => (
        <path key={i} transform={`translate(${lx} ${ly}) rotate(${a})`} d="M0 0 C-9 -10 -8 -24 0 -32 C8 -24 9 -10 0 0Z" fill={c[i % 2]} />
      ))}
    </g>
  </g>
);

/** Branching coral: a darker copy behind gives it thickness. */
const Coral = ({ x, y, s = 1, c, c2 }: { x: number; y: number; s?: number; c: string; c2: string }) => {
  const d = 'M0 4 V-30 M0 -8 C-22 -10 -24 -24 -22 -40 M-20 -26 Q-34 -28 -34 -40 M0 -18 C22 -20 24 -32 22 -50 M21 -34 Q36 -36 35 -50 M0 -28 C-8 -40 -8 -48 -8 -60 M0 -28 C8 -42 6 -54 8 -66';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={c2} strokeWidth={12} transform="translate(2.5 1.5)" />
      <path d={d} stroke={c} strokeWidth={9.5} />
      <path d="M-24 -38 V-30 M20 -48 V-38 M-10 -58 V-48 M6 -64 V-54" stroke="#fff" strokeWidth={2.4} opacity={0.5} />
    </g>
  );
};

const Anemone = ({ x, y, s = 1, c, c2 }: { x: number; y: number; s?: number; c: string; c2: string }) => (
  <g className="lss-sway" style={{ transformOrigin: `${x}px ${y}px` }}>
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-16 0 C-22 -14 -34 -20 -32 -32 M-9 0 C-12 -20 -22 -28 -17 -42 M0 0 C2 -20 -6 -30 0 -46 M9 0 C12 -20 22 -28 17 -42 M16 0 C22 -14 34 -20 32 -32" stroke={c} strokeWidth={8} strokeLinecap="round" fill="none" />
      <path d="M-22 4 C-22 -12 22 -12 22 4Z" fill={c2} />
    </g>
  </g>
);

export function OceanScene() {
  return (
    <Frame label="The Ocean">
      <defs>
        <V id="ls-oc" s={[[0, '#A5EAF4'], [0.3, '#4DBFE4'], [0.7, '#2387C4'], [1, '#175F9E']]} />
        <V id="ls-oc-beam" s={[[0, '#FFFFFF', 0.55], [1, '#FFFFFF', 0]]} />
        <V id="ls-oc-sand" s={[[0, '#FBE8BA'], [1, '#E0B878']]} />
        <V id="ls-oc-sand2" s={[[0, '#F0D094'], [1, '#C9985A']]} />
        <V id="ls-oc-rock" s={[[0, '#7F93B8'], [1, '#4B5F88']]} />
      </defs>
      <rect width={800} height={450} fill="url(#ls-oc)" />
      <path className="lss-shimmer" d="M0 0 H800 V14 Q770 26 740 14 Q700 2 660 16 Q620 28 580 14 Q540 2 500 16 Q460 28 420 14 Q380 2 340 16 Q300 28 260 14 Q220 2 180 16 Q140 28 100 14 Q50 2 0 18Z" fill="#E6FBFD" opacity={0.6} />
      <g fill="#1F7DB4" opacity={0.35}><path d="M0 330 C40 240 90 230 130 270 C170 220 220 240 250 300 C300 270 330 300 350 340 H0Z" /><path d="M520 340 C560 260 620 230 660 260 C700 210 760 220 800 260 V350 H520Z" /></g>
      <g opacity={0.45}><Kelp x={70} y={330} s={0.9} c={['#1B7FA0', '#2A97AE']} /><Kelp x={180} y={330} s={0.7} c={['#1B7FA0', '#2A97AE']} delay={-2} /><Kelp x={610} y={330} s={0.8} c={['#1B7FA0', '#2A97AE']} delay={-1} /><Kelp x={300} y={330} s={0.6} c={['#1B7FA0', '#2A97AE']} delay={-3} /></g>
      <path className="lss-shimmer" d="M130 0 H220 L110 400 H10Z M400 0 H450 L400 400 H300Z M620 0 H700 L660 400 H550Z" fill="url(#ls-oc-beam)" />
      <path className="lss-shimmer" d="M270 0 H310 L230 380 H160Z M510 0 H550 L520 380 H440Z" fill="url(#ls-oc-beam)" opacity={0.6} style={{ animationDelay: '-2s' }} />
      <path d="M0 338 C140 314 280 322 400 330 C540 340 680 318 800 326 V450 H0Z" fill="url(#ls-oc-sand)" />
      <path d="M60 352 q26 -7 52 0 M236 344 q24 -7 48 0 M548 350 q30 -7 60 0 M690 344 q24 -7 48 0" stroke="#FFF7DC" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {/* rock arch, with the reef growing on it */}
      <ellipse cx={420} cy={356} rx={130} ry={10} fill="#8A6A3A" opacity={0.25} />
      <path d="M304 356 C294 310 306 262 340 234 C372 208 432 200 474 218 C520 236 540 290 532 356 H476 C484 316 476 284 452 272 C424 258 388 266 374 292 C364 312 364 334 368 356Z" fill="url(#ls-oc-rock)" />
      <path d="M474 218 C520 236 540 290 532 356 H476 C484 316 476 284 452 272 C474 262 484 240 474 218Z" fill="#43557C" opacity={0.55} />
      <path d="M318 290 Q324 254 350 240 M392 222 Q420 212 446 218" stroke="#B4C4DE" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.7} />
      <g fill="#3F5077" opacity={0.45}><ellipse cx={336} cy={312} rx={10} ry={7} /><ellipse cx={352} cy={278} rx={7} ry={5} /><ellipse cx={508} cy={300} rx={9} ry={7} /><ellipse cx={430} cy={242} rx={9} ry={5} /></g>
      <Coral x={384} y={226} s={0.62} c="#FF8FA8" c2="#D65C80" /><Coral x={462} y={220} s={0.72} c="#FFB057" c2="#DC7F2C" /><Anemone x={422} y={214} s={0.55} c="#C59BF2" c2="#8E5FCB" /><Coral x={326} y={254} s={0.5} c="#FFD56B" c2="#DDA334" />
      <Kelp x={30} y={366} s={1.35} /><Kelp x={120} y={352} s={1} delay={-1.5} /><Kelp x={770} y={360} s={1.3} delay={-2.5} /><Kelp x={700} y={346} s={0.95} delay={-0.7} />
      <Coral x={214} y={370} s={1.05} c="#FF8FA8" c2="#D65C80" /><Coral x={622} y={372} s={1.15} c="#FFB057" c2="#DC7F2C" /><Anemone x={164} y={372} s={1} c="#C59BF2" c2="#8E5FCB" /><Anemone x={676} y={374} s={0.95} c="#FF9EC4" c2="#D9628F" />
      <path d="M286 362 C296 346 326 342 340 350 C356 342 380 348 386 362Z M458 362 C466 346 492 342 506 350 C522 342 546 348 552 362Z" fill="#F3DBA4" />
      {/* treasure chest in the archway */}
      <g transform="translate(424 350)">
        <ellipse cx={2} cy={3} rx={46} ry={6} fill="#6E4E22" opacity={0.3} />
        <path d="M-32 -26 C-36 -54 -20 -60 0 -60 C20 -60 36 -54 32 -26Z" fill="#8A5530" /><path d="M-26 -28 C-28 -48 -16 -53 0 -53 C16 -53 28 -48 26 -28Z" fill="#5B351B" />
        <path d="M-27 -22 C-24 -36 -14 -34 -10 -40 C-4 -46 4 -44 8 -38 C16 -38 24 -32 27 -22Z" fill="#FFCF4A" /><g fill="#FFE99A"><circle cx={-12} cy={-32} r={4} /><circle cx={2} cy={-38} r={4} /><circle cx={14} cy={-31} r={4} /></g><circle cx={-3} cy={-28} r={4.5} fill="#FF6F91" /><path d="M18 -26 l4 -5 l4 5 l-4 5z" fill="#6FE3E1" />
        <path d="M-34 -24 H34 L31 0 Q30 3 27 3 H-27 Q-30 3 -31 0Z" fill="#A9693A" /><path d="M-33 -12 H33" stroke="#7D4A26" strokeWidth={2} /><path d="M-34 -24 H34 V-18 H-34Z M-25 -24 h7 V3 h-7Z M18 -24 h7 V3 h-7Z" fill="#E7AE3D" /><rect x={-6} y={-22} width={12} height={13} rx={3} fill="#FFD766" /><circle cy={-16} r={2.2} fill="#7D4A26" />
      </g>
      <path d="M0 400 C150 376 300 388 430 396 C570 404 690 382 800 390 V450 H0Z" fill="url(#ls-oc-sand2)" />
      <path d="M90 412 q26 -7 52 0 M270 420 q24 -7 48 0 M470 416 q26 -7 52 0 M610 424 q26 -7 52 0" stroke="#FCE5B4" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {[[350, 414, '#FF8A65'], [716, 412, '#FF7BA3'], [60, 430, '#FFC04D']].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(12)`}><path d="M0 -14 L4 -5 L14 -4 L6 2 L9 12 L0 6 L-9 12 L-6 2 L-14 -4 L-4 -5Z" fill={c as string} stroke={c as string} strokeWidth={5} strokeLinejoin="round" /><g fill="#fff" opacity={0.7}><circle r={1.6} /><circle cy={-8} r={1.3} /><circle cx={7} cy={-2} r={1.3} /><circle cx={-7} cy={-2} r={1.3} /><circle cx={4} cy={7} r={1.3} /><circle cx={-4} cy={7} r={1.3} /></g></g>
      ))}
      {[[232, 428, '#FFF3E2'], [442, 432, '#FFDDE6'], [566, 438, '#FFF3E2']].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y})`}><path d="M0 6 C-18 2 -16 -14 0 -16 C16 -14 18 2 0 6Z" fill={c as string} /><path d="M0 5 V-14 M0 5 L-9 -9 M0 5 L9 -9" stroke="#D49C8A" strokeWidth={1.6} strokeLinecap="round" /></g>
      ))}
      {[[110, 0], [276, -3], [392, -1.5], [490, -4.5], [590, -5], [736, -2.5]].map(([x, d]) => (
        <g key={x} className="lss-rise" style={{ animationDelay: `${d}s` }}>
          <circle cx={x} cy={420} r={7} fill="#fff" opacity={0.25} /><circle cx={x} cy={420} r={7} fill="none" stroke="#F2FDFF" strokeWidth={1.8} /><circle cx={x - 2.4} cy={417.4} r={1.8} fill="#fff" /><circle cx={x + 12} cy={440} r={4} fill="none" stroke="#F2FDFF" strokeWidth={1.6} />
        </g>
      ))}
      <g className="lss-drift" style={{ animationDuration: '50s' }}><Fish x={150} y={130} c="#FFB13D" c2="#EE7F22" /><Fish x={206} y={158} s={0.75} c="#FF8FA8" c2="#D65C80" /><Fish x={118} y={170} s={0.65} c="#FFB13D" c2="#EE7F22" /></g>
      <g className="lss-drift-slow"><Fish x={352} y={120} s={0.85} c="#FFE066" c2="#E8A92E" /><Fish x={396} y={150} s={0.7} c="#FFE066" c2="#E8A92E" /><Fish x={340} y={162} s={0.6} c="#FFE066" c2="#E8A92E" /></g>
    </Frame>
  );
}

// ---- Woodland ------------------------------------------------------------------------------------

const Pine = ({ x, y, s = 1, c = ['#2F6E3F', '#478F4D', '#7DB863'] }: { x: number; y: number; s?: number; c?: string[] }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={8} cy={2} rx={46} ry={6} fill="#24421F" opacity={0.18} />
    <path d="M-7 -26 H7 L10 2 H-10Z" fill="#7A5230" />
    <g className="lss-sway" style={{ transformOrigin: '0px 0px' }}>
      <path d="M0 -84 C16 -52 36 -34 56 -22 Q42 -14 30 -20 Q20 -10 10 -19 Q0 -9 -10 -19 Q-20 -10 -30 -20 Q-42 -14 -56 -22 C-36 -34 -16 -52 0 -84Z" fill={c[0]} />
      <path d="M0 -122 C14 -90 30 -72 46 -60 Q34 -52 24 -59 Q14 -49 4 -58 Q-6 -49 -16 -58 Q-28 -50 -46 -60 C-30 -72 -14 -90 0 -122Z" fill={c[1]} />
      <path d="M0 -158 C10 -130 22 -112 34 -100 Q24 -92 14 -99 Q4 -90 -6 -98 Q-18 -91 -34 -100 C-22 -112 -10 -130 0 -158Z" fill={c[1]} />
      <path d="M-2 -150 C-10 -128 -18 -114 -28 -103 M-8 -108 C-16 -88 -26 -74 -38 -64 M-12 -66 C-22 -50 -34 -36 -46 -26" stroke={c[2]} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.8} />
    </g>
  </g>
);

const Mushroom = ({ x, y, s = 1, c = '#E8503F', c2 = '#B8342B' }: { x: number; y: number; s?: number; c?: string; c2?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cy={1} rx={12} ry={3} fill="#24421F" opacity={0.25} />
    <path d="M-5 -14 Q-4 -4 -7 0 Q0 3 7 0 Q4 -4 5 -14Z" fill="#FBF3E2" /><path d="M-17 -12 C-18 -28 -8 -34 0 -34 C8 -34 18 -28 17 -12 Q0 -7 -17 -12Z" fill={c} /><path d="M17 -12 Q0 -7 -17 -12 Q-17 -15 -16.5 -17 Q0 -12 16.5 -17 Q17 -15 17 -12Z" fill={c2} />
    <g fill="#fff"><ellipse cx={-7} cy={-22} rx={3.4} ry={2.8} /><ellipse cx={5} cy={-26} rx={3} ry={2.4} /><ellipse cx={9} cy={-17} rx={2.4} ry={1.8} /></g>
  </g>
);

export function WoodlandScene() {
  const leaf: [string, string, string] = ['#4D8B3B', '#6FAE4B', '#A3D06A'];
  const haze = ['#8DB79A', '#9DC4A6', '#B9D8BC'];
  return (
    <Frame label="The Woodland">
      <defs>
        <V id="ls-wo-sky" s={[[0, '#A9DDF3'], [0.6, '#F3F8DF']]} />
        <V id="ls-wo-m" s={[[0, '#9DB7CC'], [1, '#CFE0DA']]} />
        <V id="ls-wo-g1" s={[[0, '#B7D679'], [1, '#86B557']]} />
        <V id="ls-wo-g2" s={[[0, '#93BF58'], [1, '#5F9340']]} />
        <V id="ls-wo-w" s={[[0, '#C9F0F7'], [1, '#5DB7DA']]} />
        <V id="ls-wo-beam" s={[[0, '#FFFBDC', 0.6], [1, '#FFFBDC', 0]]} />
      </defs>
      <rect width={800} height={450} fill="url(#ls-wo-sky)" />
      <Cloud x={150} y={60} c2="#DDECF2" /><Cloud x={360} y={44} s={0.7} delay={-12} c2="#DDECF2" /><Cloud x={640} y={76} s={0.9} delay={-6} c2="#DDECF2" />
      <path d="M0 240 L70 170 Q84 156 98 170 L150 218 L232 122 Q246 108 260 122 L330 196 L372 160 Q386 148 400 160 L470 222 L560 134 Q574 120 588 134 L668 214 L724 168 Q738 156 752 168 L800 206 V310 H0Z" fill="url(#ls-wo-m)" />
      <path d="M212 146 L232 122 Q246 108 260 122 L282 146 L268 140 L256 152 L244 140 L230 152Z M540 154 L560 134 Q574 120 588 134 L608 154 L594 149 L582 160 L570 149 L556 160Z" fill="#fff" />
      <path d="M0 262 C120 236 260 246 400 250 C560 254 680 238 800 246 V330 H0Z" fill="#A9CDA2" />
      <g>{[[26, 0.75], [104, 0.95], [196, 0.7], [276, 0.85], [340, 0.6], [556, 0.72], [628, 0.95], [716, 0.75], [786, 0.95]].map(([x, s]) => <Pine key={x} x={x} y={282} s={s} c={haze} />)}</g>
      <path d="M0 292 C160 268 300 278 420 284 C580 292 700 274 800 280 V450 H0Z" fill="url(#ls-wo-g1)" />
      <path d="M60 308 q28 -8 56 0 M250 302 q26 -8 52 0 M570 306 q28 -8 56 0" stroke="#DDF0A6" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M600 0 H690 L610 350 H470Z M240 0 H290 L210 350 H120Z" fill="url(#ls-wo-beam)" className="lss-shimmer" />
      <Pine x={92} y={348} s={1.25} /><Pine x={184} y={330} s={0.9} /><Pine x={716} y={342} s={1.35} /><Pine x={624} y={326} s={0.85} />
      {/* the old oak, with an owl at home */}
      <g transform="translate(-24 0)">
        <ellipse cx={412} cy={346} rx={92} ry={10} fill="#3C6A26" opacity={0.3} />
        <path d="M352 346 C378 338 382 290 380 218 C370 200 352 192 338 178 L346 170 C364 182 380 188 390 192 L392 146 H426 L430 188 C444 184 456 174 468 162 L477 169 C466 190 448 202 440 218 C438 290 446 338 474 346 C452 348 440 344 430 338 C424 350 404 352 396 339 C384 346 368 350 352 346Z" fill="#8B5E38" />
        <path d="M412 146 H426 L430 188 C444 184 456 174 468 162 L477 169 C466 190 448 202 440 218 C438 290 446 338 474 346 C452 348 440 344 430 338 C418 310 424 230 412 146Z" fill="#6B4426" opacity={0.7} /><path d="M392 262 q4 30 -2 60 M434 268 q-3 24 2 50" stroke="#6B4426" strokeWidth={3} fill="none" strokeLinecap="round" />
        <g transform="translate(0 -46)">
          <ellipse cx={410} cy={278} rx={25} ry={29} fill="#2E1B0F" /><ellipse cx={410} cy={278} rx={25} ry={29} fill="none" stroke="#B4854F" strokeWidth={4} />
        <path d="M391 300 C386 274 390 264 391 254 L401 260 Q410 257 419 260 L429 254 C430 264 434 274 429 300 Q410 311 391 300Z" fill="#C9A27A" /><path d="M391 300 C387 284 390 280 394 280 C402 286 402 298 400 304 Q395 303 391 300Z M429 300 C433 284 430 280 426 280 C418 286 418 298 420 304 Q425 303 429 300Z" fill="#8E6642" />
        <path d="M401 303 C399 288 421 288 419 303 Q410 307 401 303Z" fill="#FFF1D8" /><path d="M405 294 l2.5 2.5 l2.5 -2.5 l2.5 2.5 l2.5 -2.5 M405 299 l2.5 2.5 l2.5 -2.5 l2.5 2.5 l2.5 -2.5" stroke="#C08A58" strokeWidth={1.5} fill="none" strokeLinejoin="round" />
        <circle cx={401.5} cy={273} r={9.5} fill="#FFF1D8" /><circle cx={418.5} cy={273} r={9.5} fill="#FFF1D8" /><g className="lsa-eye" style={{ transformOrigin: '410px 273px' }}><circle cx={402} cy={273} r={6.5} fill="#F7B63C" /><circle cx={418} cy={273} r={6.5} fill="#F7B63C" /><circle cx={402} cy={273} r={4.2} fill="#24170E" /><circle cx={418} cy={273} r={4.2} fill="#24170E" /><circle cx={403.5} cy={271.5} r={1.5} fill="#fff" /><circle cx={419.5} cy={271.5} r={1.5} fill="#fff" /></g><path d="M406.5 277 H413.5 L410 284.5Z" fill="#EE8A2E" />
        </g>
        <Crown x={338} y={148} s={0.8} c={leaf} /><Crown x={480} y={142} s={0.82} c={leaf} /><Crown x={410} y={104} s={1.15} c={leaf} />
        <g fill="#E8733F">{[[352, 130], [386, 84], [446, 114], [474, 150], [420, 62], [330, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} />)}</g>
      </g>
      {/* stream with stepping stones */}
      <path d="M0 366 C130 350 250 372 380 372 C520 372 640 346 800 358 V394 C650 382 530 408 384 408 C250 408 130 388 0 402Z" fill="#5C8A3C" /><path d="M0 371 C130 355 250 377 380 377 C520 377 640 351 800 363 V388 C650 376 530 402 384 402 C250 402 130 382 0 396Z" fill="url(#ls-wo-w)" />
      <path className="lss-shimmer" d="M60 378 h54 M200 386 h44 M300 394 h40 M480 392 h54 M600 374 h60 M716 374 h40" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
      <g>{[[370, 380, 14], [402, 386, 15], [434, 391, 14]].map(([x, y, r]) => <g key={x}><ellipse cx={x} cy={y + 4} rx={r} ry={7} fill="#4E8FAE" opacity={0.6} /><ellipse cx={x} cy={y} rx={r} ry={7} fill="#A9A79A" /><ellipse cx={x - 2} cy={y - 2} rx={r * 0.7} ry={3.6} fill="#CFCDBF" /></g>)}</g>
      <path d="M0 406 C140 390 270 408 400 410 C550 412 680 388 800 398 V450 H0Z" fill="url(#ls-wo-g2)" />
      {/* burrow and log */}
      <path d="M206 436 C206 404 232 392 254 392 C280 392 304 408 304 436Z" fill="#7DAA4A" /><path d="M228 436 C228 416 240 408 254 408 C270 408 282 418 282 436Z" fill="#3A2818" /><path d="M222 434 C222 412 238 402 254 402 C272 402 288 414 288 434" fill="none" stroke="#A97A4C" strokeWidth={5} strokeLinecap="round" />
      <g transform="translate(560 430)"><ellipse cx={58} cy={4} rx={72} ry={6} fill="#24421F" opacity={0.25} /><path d="M0 -26 H108 V2 H0 C-12 2 -12 -26 0 -26Z" fill="#8B5E38" /><path d="M0 -12 H108 V2 H0 C-8 2 -10 -6 -9 -12Z" fill="#6B4426" opacity={0.7} /><path d="M10 -20 H54 M34 -8 H88 M66 -19 H92" stroke="#5A3820" strokeWidth={2.6} strokeLinecap="round" /><ellipse cx={108} cy={-12} rx={9} ry={14} fill="#E9C898" /><ellipse cx={108} cy={-12} rx={5.5} ry={9} fill="none" stroke="#B98A5C" strokeWidth={2} /><ellipse cx={108} cy={-12} rx={2} ry={3.5} fill="#B98A5C" /><path d="M-4 -24 C10 -34 24 -24 34 -30 C46 -34 52 -24 60 -26 Q52 -18 44 -22 Q34 -16 24 -22 Q10 -14 -4 -24Z" fill="#8CC257" /></g>
      {[[20, 440, 1], [120, 444, 0.9], [360, 446, 0.9], [500, 444, 1], [724, 438, 1], [786, 446, 0.9]].map(([x, y, s]) => <Tuft key={x} x={x} y={y} s={s} c={['#4F8536', '#6FA848', '#97C95F']} />)}
      <Mushroom x={160} y={436} s={1.1} /><Mushroom x={184} y={442} s={0.75} c="#F08A4B" c2="#C9632B" /><Mushroom x={330} y={438} s={0.9} /><Mushroom x={456} y={440} s={1} c="#F08A4B" c2="#C9632B" />
      <Flower x={70} y={424} c="#FFE36B" /><Flower x={404} y={424} c="#C99BFF" s={0.95} /><Flower x={534} y={420} c="#FF8FA8" /><Flower x={696} y={420} c="#C99BFF" /><Flower x={756} y={422} c="#FFE36B" s={0.9} />
      <Butterfly x={300} y={250} c="#C77DFF" c2="#F0DBFF" delay={-2} /><Butterfly x={540} y={280} c="#FFB13D" c2="#FFF0CC" delay={-5} />
    </Frame>
  );
}

// ---- Map -----------------------------------------------------------------------------------------

type Mini = { x: number; y: number; s?: number; f?: number };
const MiniPine = ({ x, y, s = 1 }: Mini) => (<g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx={3} cy={1} rx={13} ry={3.5} fill="#2B5A2B" opacity={0.25} /><rect x={-2.5} y={-6} width={5} height={8} fill="#7A5230" /><path d="M0 -40 L11 -22 H6 L15 -5 H-15 L-6 -22 H-11Z" fill="#3F8A4A" /><path d="M0 -40 L-11 -22 H-6 L-15 -5 H-4 L-1 -22Z" fill="#63B062" /></g>);
const MiniAcacia = ({ x, y, s = 1 }: Mini) => (<g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx={4} cy={1} rx={18} ry={4} fill="#8A5A12" opacity={0.25} /><path d="M-2 1 Q0 -12 -9 -20 M1 1 Q2 -12 11 -21" stroke="#7A4A22" strokeWidth={3.6} fill="none" strokeLinecap="round" /><path d="M-26 -19 C-26 -28 -12 -32 -4 -29 C6 -35 26 -30 26 -19 C12 -15 -14 -15 -26 -19Z" fill="#6E9838" /><path d="M-21 -22 C-18 -29 -8 -30 -2 -27 C6 -31 18 -28 20 -23 C6 -22 -8 -20 -21 -22Z" fill="#98C255" /></g>);
const MiniPalm = ({ x, y, s = 1, f = 1 }: Mini) => (<g transform={`translate(${x} ${y}) scale(${s * f} ${s})`}><ellipse cx={4} cy={1} rx={16} ry={4} fill="#1F5A33" opacity={0.3} /><path d="M-3 1 Q-2 -16 6 -30 L10 -28 Q4 -14 4 1Z" fill="#9A6B3C" />{[-100, -50, 0, 50, 110].map((a, i) => <path key={a} transform={`translate(8 -30) rotate(${a})`} d="M0 0 C-7 -8 -6 -18 2 -26 C8 -16 6 -6 0 0Z" fill={i % 2 ? '#5FC36B' : '#2F9350'} />)}</g>);
const Bush = ({ x, y, s = 1 }: Mini) => (<g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-24 2 C-32 -12 -18 -22 -10 -18 C-6 -32 14 -32 16 -18 C28 -20 32 -4 24 2Z" fill="#2F9350" /><path d="M-18 -6 C-20 -15 -12 -17 -7 -14 C-4 -25 8 -26 11 -18 C2 -18 -4 -6 -18 -6Z" fill="#63C46C" /></g>);
const ISLE = 'M96 238 C66 180 92 108 160 86 C196 56 262 50 318 54 C372 34 440 44 486 48 C560 36 640 58 682 102 C738 136 742 200 722 246 C740 306 700 366 636 384 C588 420 508 422 446 412 C378 430 300 426 250 406 C172 402 104 356 108 300 C92 280 90 258 96 238Z';
const PATHS = 'M400 232 C350 250 300 286 226 306 M400 232 C450 250 480 280 548 296 M400 232 C450 226 500 190 580 136 M400 232 C350 200 280 180 222 146 M400 232 C392 280 410 330 400 376';

export function MapScene() {
  return (<Frame label="The safari map">
    <defs><clipPath id="ls-isle"><path d={ISLE} /></clipPath><radialGradient id="ls-sea" cx="0.5" cy="0.5" r="0.7"><stop offset="0.35" stopColor="#8FE0EC" /><stop offset="1" stopColor="#3C9FD0" /></radialGradient><V id="ls-ms" s={[[0, '#FBDD8A'], [1, '#EDB44F']]} /><V id="ls-mw" s={[[0, '#CBE59A'], [1, '#9CCB74']]} /><V id="ls-mj" s={[[0, '#7CCF80'], [1, '#45A561']]} /><radialGradient id="ls-mb" cx="0.6" cy="0.35" r="0.8"><stop offset="0" stopColor="#49AFDB" /><stop offset="1" stopColor="#A2E8EC" /></radialGradient></defs>
    <rect width={800} height={450} fill="url(#ls-sea)" />
    <path d={ISLE} fill="none" stroke="#BDF1F3" strokeWidth={52} strokeLinejoin="round" opacity={0.35} /><path className="lss-shimmer" d={ISLE} fill="none" stroke="#E9FCFC" strokeWidth={27} strokeLinejoin="round" /><path d={ISLE} fill="#C99F5C" transform="translate(0 7)" stroke="#C99F5C" strokeWidth={14} /><path d={ISLE} fill="#FBE9BC" stroke="#FBE9BC" strokeWidth={14} strokeLinejoin="round" />
    <g clipPath="url(#ls-isle)">
      <path d="M0 0 H404 C388 40 416 80 398 116 C384 150 414 176 400 224 C372 240 330 214 290 230 C240 250 180 222 130 236 C90 244 40 234 0 240Z" fill="url(#ls-mw)" />
      <path d="M0 240 C40 234 90 244 130 236 C180 222 240 250 290 230 C330 214 372 240 400 224 C420 262 388 300 404 340 C416 376 392 410 400 450 H0Z" fill="url(#ls-ms)" />
      <path d="M400 224 C440 238 480 212 530 230 C590 250 640 222 690 232 C740 240 770 230 800 234 V450 H400 C392 410 416 376 404 340 C388 300 420 262 400 224Z" fill="url(#ls-mj)" />
      <path d="M404 0 C388 40 416 80 398 116 C384 150 414 176 400 224 C440 238 480 212 530 230 C590 250 640 222 690 232 C740 240 770 230 800 234 V0Z" fill="#FBE9BC" /><path d="M424 0 C408 44 436 80 420 118 C408 150 432 172 424 206 C456 214 490 196 534 212 C590 230 640 204 690 214 C740 222 770 212 800 216 V0Z" fill="url(#ls-mb)" />
    </g>
    <path d="M112 196 q24 -10 46 0 M300 88 q18 -7 34 0 M232 206 q20 -7 40 0" stroke="#E6F5BE" strokeWidth={4} fill="none" strokeLinecap="round" /><path d="M140 350 q26 -8 50 0 M300 300 q20 -7 40 0 M270 386 q24 -8 48 0" stroke="#FFF0BC" strokeWidth={4} fill="none" strokeLinecap="round" />
    <g transform="translate(268 124)"><path d="M-44 22 L-10 -38 Q-4 -46 2 -38 L18 -12 L28 -26 Q32 -31 37 -24 L62 22Z" fill="#9DB3BF" /><path d="M-4 -44 Q0 -42 2 -38 L18 -12 L28 -26 Q32 -31 37 -24 L62 22 H12 L4 -10Z" fill="#7F98A6" /><path d="M-22 -18 L-10 -38 Q-4 -46 2 -38 L12 -22 L4 -16 L-3 -25 L-11 -15Z M22 -18 L28 -26 Q32 -31 37 -24 L43 -13 L35 -17 L29 -13Z" fill="#fff" /></g>
    <path d="M300 148 C330 160 320 186 350 194 C372 200 384 206 396 222" stroke="#7CCBE8" strokeWidth={9} fill="none" strokeLinecap="round" /><path className="lss-shimmer" d="M306 152 C328 164 324 184 350 194" stroke="#fff" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    {[[176, 110, 0.8], [214, 94, 0.9], [150, 136, 1], [352, 108, 0.75], [330, 132, 0.9], [356, 164, 0.8], [128, 176, 0.9], [252, 186, 0.8], [374, 190, 0.7], [178, 196, 0.9], [290, 206, 0.8]].map(([x, y, s]) => <MiniPine key={x + y * 999} x={x} y={y} s={s} />)}
    {[[276, 276, 0.9], [140, 290, 1], [360, 290, 0.75], [318, 344, 1], [160, 372, 0.9], [372, 384, 0.85], [256, 392, 0.8]].map(([x, y, s]) => <MiniAcacia key={x} x={x} y={y} s={s} />)}
    <ellipse cx={306} cy={376} rx={26} ry={9} fill="#D39A3C" /><ellipse cx={306} cy={375} rx={22} ry={7} fill="#66BFE0" />
    {[[448, 290, 0.8], [652, 276, 1], [686, 318, 0.9], [474, 372, 0.9], [616, 378, 0.9], [514, 274, 0.8]].map(([x, y, s], i) => <MiniPalm key={x} x={x} y={y} s={s} f={i % 2 ? -1 : 1} />)}{[[436, 348, 0.8], [670, 356, 0.9], [614, 270, 0.7], [530, 396, 0.9], [474, 322, 0.6], [702, 280, 0.6]].map(([x, y, s]) => <Bush key={x} x={x} y={y} s={s} />)}
    {[[452, 106, '#FF9E8A'], [476, 180, '#FFD074'], [662, 172, '#FF9E8A'], [520, 84, '#C9A4F0']].map(([x, y, c]) => <path key={x as number} transform={`translate(${x} ${y})`} d="M0 8 V-6 M0 2 Q-9 0 -9 -9 M0 -1 Q8 -2 9 -11" stroke={c as string} strokeWidth={5} fill="none" strokeLinecap="round" />)}
    <g transform="translate(466 142)"><path d="M-22 4 H22 Q18 16 8 16 H-10 Q-19 16 -22 4Z" fill="#C0592F" /><path d="M0 2 V-30" stroke="#6B4423" strokeWidth={3} /><path d="M3 -30 Q22 -16 20 -2 H3Z" fill="#fff" /><path d="M-3 -24 Q-15 -12 -15 -2 H-3Z" fill="#FFD166" /><path d="M-28 19 q7 -5 14 0 q7 5 14 0 q7 -5 14 0 q7 5 14 0" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" /></g>
    <path className="lss-shimmer" d="M540 170 q8 -6 16 0 q8 6 16 0 M630 100 q8 -6 16 0 q8 6 16 0 M480 70 q8 -6 16 0 q8 6 16 0 M60 70 q10 -7 20 0 q10 7 20 0 M34 350 q10 -7 20 0 q10 7 20 0 M720 400 q10 -7 20 0 q10 7 20 0 M744 60 q8 -6 16 0 q8 6 16 0" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d={PATHS} stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.65} /><path d={PATHS} stroke="#B0683A" strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray="1 11" />
    <g transform="translate(56 406) scale(.9)"><circle r={25} fill="#FFF6DD" stroke="#C99F5C" strokeWidth={4} /><path d="M0 -19 L5 0 L0 19 L-5 0Z" fill="#E0573E" /><path d="M-5 0 H5 L0 19Z" fill="#6B7F8C" /><path d="M-18 0 L0 -3 L18 0 L0 3Z" fill="#C99F5C" opacity={0.8} /></g>
  </Frame>);
}

// ---- Camp ----------------------------------------------------------------------------------------

/** The camp is mostly open ground: children fill it with their own treasures. */
export function CampScene() {
  return (
    <Frame label="Your safari camp">
      <defs>
        <V id="ls-ca-sky" s={[[0, '#8FD6F2'], [0.4, '#DFF4F2'], [0.55, '#FFF3D2']]} />
        <V id="ls-ca-h1" s={[[0, '#9FC3A8'], [1, '#C9DCB2']]} /><V id="ls-ca-h2" s={[[0, '#B7CF86'], [1, '#94B566']]} />
        <V id="ls-ca-g1" s={[[0, '#E9D28F'], [1, '#CFA961']]} />
        <radialGradient id="ls-ca-g2" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stopColor="#FBEBC0" /><stop offset="1" stopColor="#E9CE91" /></radialGradient>
        <radialGradient id="ls-ca-sun"><stop offset="0" stopColor="#FFFCE6" /><stop offset="0.35" stopColor="#FFF0AE" stopOpacity={0.8} /><stop offset="1" stopColor="#FFF0AE" stopOpacity={0} /></radialGradient>
      </defs>
      <rect width={800} height={450} fill="url(#ls-ca-sky)" />
      <circle className="lss-glow" cx={470} cy={72} r={90} fill="url(#ls-ca-sun)" /><circle cx={470} cy={72} r={26} fill="#FFFBE2" />
      <Cloud x={160} y={62} c2="#D5EAF0" /><Cloud x={356} y={96} s={0.75} delay={-14} c2="#D5EAF0" /><Cloud x={640} y={84} s={0.8} delay={-10} c2="#D5EAF0" />
      <path d="M0 196 C60 170 110 150 160 152 C220 154 250 176 310 172 C360 168 390 134 440 130 C500 128 540 172 600 172 C670 172 720 148 800 150 V260 H0Z" fill="url(#ls-ca-h1)" />
      <path d="M0 220 C120 196 240 204 360 208 C520 212 660 192 800 204 V270 H0Z" fill="url(#ls-ca-h2)" />
      <path d="M300 222 C340 214 460 214 500 221 C520 228 470 234 400 234 C330 234 282 230 300 222Z" fill="#8FD3E6" /><path className="lss-shimmer" d="M340 223 h44 M420 227 h40" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
      <Acacia x={250} y={222} s={0.42} hazy /><Acacia x={566} y={220} s={0.5} hazy />
      <Acacia x={70} y={246} s={1} /><Acacia x={740} y={242} s={1.1} />
      <path d="M0 240 C200 224 560 222 800 238 V450 H0Z" fill="url(#ls-ca-g1)" />
      <path d="M370 236 C392 250 372 262 340 276 H470 C440 262 428 250 432 236Z" fill="#F6E2B0" opacity={0.8} />
      <ellipse cx={400} cy={354} rx={372} ry={90} fill="#C79F58" opacity={0.35} /><ellipse cx={400} cy={350} rx={364} ry={84} fill="url(#ls-ca-g2)" />
      <path d="M140 330 q24 -7 48 0 M300 300 q24 -7 48 0 M470 392 q26 -7 52 0 M600 338 q24 -7 48 0 M250 396 q24 -7 48 0 M420 330 q18 -6 36 0" stroke="#FFF7DC" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d="M0 262 H56 M0 278 H56 M744 262 H800 M744 278 H800" stroke="#A9784A" strokeWidth={6} strokeLinecap="round" /><path d="M14 290 V250 M48 292 V250 M752 292 V250 M786 290 V250" stroke="#86592F" strokeWidth={8} strokeLinecap="round" />
      <Rock x={120} y={276} s={0.6} /><Rock x={664} y={272} s={0.7} /><Rock x={306} y={262} s={0.34} />
      {[[92, 290, 0.8], [204, 264, 0.6], [560, 262, 0.6], [716, 296, 0.8], [20, 440, 1], [780, 442, 1], [500, 262, 0.5]].map(([x, y, s]) => <Tuft key={x} x={x} y={y} s={s} c={['#8FA048', '#A9BA58', '#C8D673']} />)}
      <Flower x={166} y={254} c="#FF8A65" s={0.8} /><Flower x={614} y={252} c="#FFF1C9" s={0.8} /><Flower x={340} y={250} c="#E08BE0" s={0.7} />
      <Butterfly x={300} y={214} c="#FF8A65" c2="#FFE3C2" delay={-3} />
    </Frame>
  );
}

export const SCENES: Record<string, () => ReactNode> = {
  savannah: () => <SavannahScene />,
  jungle: JungleScene,
  ocean: OceanScene,
  woodland: WoodlandScene,
};
