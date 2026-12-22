import { memo, useId, type ReactNode } from 'react';
import { A, pat, SLEEVE_LEN, type PatternKind } from './anatomy';
import { garment } from './catalog';
import { ink, mix, shade, skinInk } from './color';
import { Ears, Face, faceShapePath } from './face';
import { hairStyle, type HairPaint } from './hair';
import { HAIR_COLORS, SKIN_TONES, swatchHex } from './palette';
import type { AccSlot, Anim, Appearance, Expression, Garment, Outfit, Paint, Pose, Worn } from './types';
import { ACC_SLOTS } from './types';

/**
 * The modular character renderer.
 *
 * Draw order (back → front), all in body space (feet at 0,0):
 *   hair back · garment headBack · garment back (wings, capes, backpacks)
 *   legs (skin → trouser/legging leg → shoes)
 *   torso skin · bottoms hip · top/dress/costume torso · 'over' details · belt
 *   outerwear torso · arms (skin → base sleeve → outer sleeve → bracelets → hand → carried bag)
 *   neck accessories · head (ears → earrings → hair top → face shape → face → hair front → glasses → hats)
 *
 * Head, arms and legs are wrapped in a translate to their joint, and the inner group is
 * animated with CSS rotations, so clothes on those parts always move with them.
 */

export interface CharacterProps {
  look: Appearance;
  outfit: Outfit;
  expression?: Expression;
  anim?: Anim;
  pose?: Pose;
  /** something held for a moment (an ice cream), drawn in the hand instead of a bag */
  held?: ReactNode;
  /** extra class on the root <g> */
  className?: string;
}

interface Resolved {
  g: Garment;
  p: Paint;
}

const ns = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '');

function resolve(w: Worn | undefined, skin: string, root: string, slot: string): Resolved | undefined {
  const g = garment(w?.id);
  if (!g || !w) return undefined;
  const [c, a] = g.variants[w.v] ?? g.variants[0];
  return { g, p: { c, a, skin, uid: `${root}${slot}`, root } };
}

function hairPaint(a: Appearance, root: string): { h: HairPaint; hb: HairPaint; defs: ReactNode } {
  const base = a.hairColor === 'rainbow' ? '#F58BBE' : swatchHex(HAIR_COLORS, a.hairColor);
  const tipsHex = a.hairTips ? (a.hairTips === 'rainbow' ? '#7EC8FF' : swatchHex(HAIR_COLORS, a.hairTips)) : '';
  const tie = a.hairColor === 'pink' || a.hairColor === 'rose' ? '#8CCBFF' : '#FF7FB0';
  let fill = base;
  let defs: ReactNode = null;
  if (a.hairColor === 'rainbow') {
    const id = `${root}-hair`;
    fill = `url(#${id})`;
    defs = (
      <>
        {[0, -0.13].map((d) => (
          <linearGradient key={d} id={d ? `${id}b` : id} gradientUnits="userSpaceOnUse" x1={-60} y1={-130} x2={60} y2={100}>
            {['#FF8A8A', '#FFC26B', '#FFE97A', '#8FE39B', '#7EC8FF', '#B99BFF'].map((c, i) => (
              <stop key={c} offset={i / 5} stopColor={shade(c, d)} />
            ))}
          </linearGradient>
        ))}
      </>
    );
  } else if (tipsHex) {
    const id = `${root}-hair`;
    fill = `url(#${id})`;
    defs = (
      <>
        {[0, -0.13].map((d) => (
          <linearGradient key={d} id={d ? `${id}b` : id} gradientUnits="userSpaceOnUse" x1={0} y1={-90} x2={0} y2={60}>
            <stop offset={0} stopColor={shade(base, d)} />
            <stop offset={0.45} stopColor={shade(base, d)} />
            <stop offset={1} stopColor={shade(tipsHex, d)} />
          </linearGradient>
        ))}
      </>
    );
  }
  const h: HairPaint = { fill, base, dark: shade(base, -0.28), light: shade(base, 0.45), line: ink(base), tie };
  // hair behind the head is a touch darker, so the fringe and face come forward
  const hb: HairPaint = { ...h, fill: fill === base ? shade(base, -0.13) : fill.replace(')', 'b)') };
  return { h, hb, defs };
}

// ---- Body parts -------------------------------------------------------------------------

const TORSO_SKIN =
  'M -8,-186 L 8,-186 L 8,-171 C 20,-171 31,-168 31,-156 L 28,-122 C 28,-112 29,-104 29,-96 L -29,-96 C -29,-104 -28,-112 -28,-122 L -31,-156 C -31,-168 -20,-171 -8,-171 Z';

function legStyleKind(style: string | undefined): PatternKind | undefined {
  switch (style) {
    case 'denim':
      return 'denim';
    case 'stripe':
      return 'stripes';
    case 'dots':
      return 'dots';
    case 'check':
      return 'check';
    case 'stars':
      return 'stars';
    default:
      return undefined;
  }
}

function LegWear({ r, side }: { r: Resolved; side: -1 | 1 }) {
  const spec = r.g.leg!;
  const L = Math.max(14, A.legLen * spec.len - 2);
  const w = (y: number) => 8.2 - 1.6 * (y / A.legLen) + 2.4;
  const fl = spec.flare ? 6 * spec.len : 0;
  const xb = w(L) + fl;
  const d = `M -11,-8 L 16,-8 C 15,${L * 0.35} ${xb + 1},${L * 0.7} ${xb},${L} Q 0,${L + 2} ${-xb},${L} C ${-xb - 0.5},${L * 0.7} -10,${L * 0.35} -11,-8 Z`;
  const kind = legStyleKind(spec.style);
  const f = kind ? pat(r.p, kind, `leg${side}`) : null;
  return (
    <g>
      {f?.def}
      <path d={d} fill={f ? f.fill : r.p.c} stroke={ink(r.p.c)} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M -10,-6 C -9,${L * 0.35} ${-xb + 1},${L * 0.7} ${-xb + 1},${L - 1} L ${-xb + 5},${L - 0.4} C ${-xb + 5},${L * 0.7} -5,${L * 0.35} -4,-6 Z`} fill="#3a1f5c" opacity={0.13} />
      {spec.len > 0.7 && <path d={`M -2,${L * 0.5} Q 3,${L * 0.54} 7,${L * 0.5} M -1,${L * 0.57} Q 3,${L * 0.6} 6,${L * 0.57}`} stroke={ink(r.p.c)} strokeWidth={1.3} fill="none" opacity={0.35} strokeLinecap="round" />}
      {spec.style === 'side' && <path d={`M 13,-4 C 12,${L * 0.4} ${xb},${L * 0.7} ${xb - 1},${L - 3}`} stroke={r.p.a} strokeWidth={2.6} fill="none" />}
      {spec.len < 0.5 && <path d={`M ${-xb},${L - 3} Q 0,${L - 1} ${xb},${L - 3}`} stroke={shade(r.p.c, -0.2)} strokeWidth={2.4} fill="none" />}
      {spec.len >= 0.9 && !spec.flare && <path d={`M ${-xb + 1},${L - 5} Q 0,${L - 3} ${xb - 1},${L - 5}`} stroke={shade(r.p.c, -0.15)} strokeWidth={1.6} fill="none" />}
    </g>
  );
}

function Leg({ side, skin, wear, shoes, k }: { side: -1 | 1; skin: string; wear?: Resolved; shoes?: Resolved; k: number }) {
  const o = skinInk(skin);
  return (
    <g transform={`translate(${side * A.hip.x} ${A.hip.y}) scale(${side} 1)`}>
      <g className={`mhs-leg mhs-leg-${side === 1 ? 'r' : 'l'}`}>
        <g transform={`scale(1 ${k})`}>
          <path d="M -9.6,-4 C -9.6,22 -7.6,36 -7,47 C -7.4,60 -5.9,74 -5.4,88 L 5.8,88 C 6.4,76 8.6,62 7.4,47 C 7.6,34 9.8,20 10,-4 Z" fill={skin} stroke={o} strokeWidth={1.8} />
          <path d="M -3.4,47 Q 0,50 3.4,47" stroke={shade(skin, -0.18)} strokeWidth={1.5} fill="none" strokeLinecap="round" />
          {wear && <LegWear r={wear} side={side} />}
        </g>
        <g transform={`translate(0 ${A.legLen * k})`}>
          {shoes?.g.foot ? (
            shoes.g.foot(shoes.p, side)
          ) : (
            <g>
              <path d="M -8,0 C -10,4 -11,9 -9,11.5 Q 1,14 12,11.5 C 13,7 11,2 8,0 Z" fill={skin} stroke={o} strokeWidth={1.6} />
              <path d="M -2,10 L -2,8 M 3,10 L 3,8 M 8,10 L 8,8" stroke={shade(skin, -0.25)} strokeWidth={1} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

function Sleeve({ r, extra = 0 }: { r: Resolved; extra?: number }) {
  const len = r.g.sleeve ?? 'none';
  if (len === 'none') return null;
  const L = SLEEVE_LEN[len];
  const c = r.p.c;
  const style = r.g.sleeveStyle ?? 'plain';
  const bell = style === 'bell' ? 6 : 0;
  const wd = 10.4 + extra;
  const we = wd - 2.9 * (L / 62) + bell; // sleeves narrow towards the wrist
  const d = `M ${-wd + 0.6},8 C ${-wd - 0.6},-5 ${-wd + 3},-10 -1,-10.4 C 7,-10.6 ${wd + 1},-5 ${wd + 0.6},6 C ${wd},${L * 0.5} ${we + 0.6},${L * 0.8} ${we},${L} Q 0,${L + 4} ${-we},${L} C ${-we - 0.4},${L * 0.8} ${-wd + 0.4},${L * 0.5} ${-wd + 0.6},8 Z`;
  return (
    <g>
      {style === 'puff' ? (
        <g>
          {len !== 'cap' && <path d={d} fill={c} stroke={ink(c)} strokeWidth={2} strokeLinejoin="round" />}
          <path
            d={`M -9.5,${len === 'cap' ? 10 : 13} C -18,6 -15,-12 0,-13 C 15,-13.5 20,4 11,${len === 'cap' ? 10 : 13} Q 1,${len === 'cap' ? 14 : 17} -9.5,${len === 'cap' ? 10 : 13} Z`}
            fill={c}
            stroke={ink(c)}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <path d={`M -5,${len === 'cap' ? 10 : 13} Q -7,5 -5,1 M 1,${len === 'cap' ? 11 : 14} Q 1,6 1,2 M 7,${len === 'cap' ? 10 : 13} Q 9,5 7,1`} stroke={ink(c)} strokeWidth={1.2} fill="none" opacity={0.4} strokeLinecap="round" />
          <path d="M -4,-8 Q 2,-11 8,-6" stroke="#fff" strokeWidth={2.6} fill="none" opacity={0.4} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d={d} fill={c} stroke={ink(c)} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M ${-wd + 2},-1 C ${-wd + 1.4},${L * 0.5} ${-we + 0.8},${L * 0.8} ${-we + 1},${L} L ${-we + 5},${L + 1} C ${-we + 4.6},${L * 0.8} ${-wd + 5.6},${L * 0.4} ${-wd + 2},-1 Z`} fill="#3a1f5c" opacity={0.14} />
          {L > 40 && <path d={`M ${we - 1},29 Q 3,33 -2,30 M ${we - 1},35 Q 4,38 0,36`} stroke={ink(c)} strokeWidth={1.3} fill="none" opacity={0.4} strokeLinecap="round" />}
        </g>
      )}
      {style === 'cuff' && L > 20 && <path d={`M ${-we - 1},${L - 6} Q 0,${L - 2.6} ${we + 1},${L - 6} L ${we + 1},${L} Q 0,${L + 4.4} ${-we - 1},${L} Z`} fill={shade(c, -0.1)} stroke={ink(c)} strokeWidth={1.4} />}
      {style === 'stripe' && (
        <g stroke={r.p.a} strokeWidth={2.4} fill="none">
          <path d={`M ${-we - 0.2},${L - 8} Q 0,${L - 4.6} ${we + 0.2},${L - 8}`} />
          <path d={`M ${-we},${L - 3.4} Q 0,${L} ${we},${L - 3.4}`} />
        </g>
      )}
      {style === 'ruffle' && <path d={`M ${-wd - 2},${L} Q -5,${L + 7} -1,${L} Q 3,${L + 7} 7,${L} Q 10,${L + 7} ${wd + 3},${L}`} fill={shade(c, 0.2)} stroke={ink(c)} strokeWidth={1.4} />}
    </g>
  );
}

function Arm({ side, skin, base, outer, wrist, hand, extraHand, held }: { held?: ReactNode; side: -1 | 1; skin: string; base?: Resolved; outer?: Resolved; wrist?: Resolved; hand?: Resolved; extraHand?: Resolved }) {
  const o = skinInk(skin);
  return (
    <g transform={`translate(${side * A.shoulder.x} ${A.shoulder.y}) scale(${side} 1)`}>
      <g className={`mhs-arm mhs-arm-${side === 1 ? 'r' : 'l'}`}>
        <path d="M -7.6,-1 C -7.8,20 -6.4,42 -5.2,62 L 5.4,62 C 6.6,44 7.8,22 8,0 Z" fill={skin} stroke={o} strokeWidth={1.8} />
        <circle cx={0} cy={0} r={7.4} fill={skin} />
        {/* a full-length jacket sleeve hides the sleeve underneath (no puffs poking out) */}
        {base && !(outer && (outer.g.sleeve === 'long' || outer.g.sleeve === 'elbow')) && <Sleeve r={base} />}
        {outer && <Sleeve r={outer} extra={1.5} />}
        {wrist?.g.wrist?.(wrist.p, side)}
        <g className="mhs-hand">
          <path d="M -5.2,59.5 C -9,61 -12,66 -10.6,69.6 C -9.6,71.6 -7.8,71 -7,69.6 C -6.6,74.6 -2.6,77.4 1.6,76.8 C 7,76 8.8,71.6 7.8,66.6 C 7.2,63 6.4,61 5.4,59.5" fill={skin} stroke={o} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
          <path d="M -5,58 L 5.2,58 L 5.4,62 L -5.2,62 Z" fill={skin} />
          <path d="M -7,69.6 Q -6.2,67.4 -5.2,66.4 M 0.6,76 L 0.8,72.8 M 4.4,75.2 L 4.2,72.2" stroke={shade(skin, -0.28)} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </g>
        {side === 1 && (held ?? hand?.g.hand?.(hand.p))}
        {side === -1 && extraHand?.g.hand?.(extraHand.p)}
      </g>
    </g>
  );
}

// ---- Character ---------------------------------------------------------------------------

function CharacterImpl({ look, outfit, expression = 'happy', anim = 'idle', pose = 'stand', held, className }: CharacterProps) {
  const root = 'c' + ns(useId());
  const skin = swatchHex(SKIN_TONES, look.skin);
  const hair = hairStyle(look.hair);
  const { h, hb, defs: hairDefs } = hairPaint(look, root);

  const sh = shade(skin, -0.16);
  const shadowHair: HairPaint = { fill: sh, base: sh, dark: sh, light: sh, line: sh, tie: sh };

  const special = resolve(outfit.special, skin, root, 'sp');
  const dress = special ? undefined : resolve(outfit.dress, skin, root, 'dr');
  const top = special || dress ? undefined : resolve(outfit.top, skin, root, 'tp');
  const bottom = special || dress ? undefined : resolve(outfit.bottom, skin, root, 'bt');
  const shoes = resolve(outfit.shoes, skin, root, 'sh');
  const outer = resolve(outfit.outer, skin, root, 'ou');
  const acc: Partial<Record<AccSlot, Resolved>> = {};
  for (const s of ACC_SLOTS) acc[s] = resolve(outfit.acc[s], skin, root, `a${s}`);

  // Never leave a character without clothes: plain vest / shorts underneath.
  const baseTorso = special ?? dress ?? top;
  const legWear = special?.g.leg ? special : bottom?.g.leg ? bottom : undefined;
  const hides = new Set([...(acc.head?.g.hides ?? []), ...(special?.g.hides ?? [])]);

  const seated = pose === 'sit';
  const k = seated ? 0.5 : 1;
  const lift = seated ? 44 : 0;

  const all = [special, dress, top, bottom, outer, ...ACC_SLOTS.map((s) => acc[s])].filter(Boolean) as Resolved[];

  return (
    <g className={`mhs-char mhs-a-${anim} mhs-pose-${pose}${className ? ` ${className}` : ''}`}>
      <defs>
        <linearGradient id={`${root}-shade`} gradientUnits="userSpaceOnUse" x1={-36} y1={0} x2={36} y2={0}>
          <stop offset={0} stopColor="#3a1f5c" stopOpacity={0.16} />
          <stop offset={0.22} stopColor="#3a1f5c" stopOpacity={0} />
          <stop offset={0.78} stopColor="#3a1f5c" stopOpacity={0} />
          <stop offset={1} stopColor="#3a1f5c" stopOpacity={0.14} />
        </linearGradient>
        <clipPath id={`${root}-face`}>
          <path d={faceShapePath(look.faceShape)} />
        </clipPath>
        {hairDefs}
      </defs>
      <ellipse className="mhs-shadow" cx={0} cy={2} rx={34} ry={7} fill="#2b1650" opacity={0.16} />
      <g className="mhs-body">
        <g transform={`translate(0 ${lift})`}>
          {/* hair back + hoods/brims behind the head */}
          <g transform={`translate(${A.neck.x} ${A.neck.y})`}>
            <g className="mhs-head">
              {!hides.has('hairBack') && hair.back?.(hb)}
              {all.map((r) => r.g.headBack && <g key={`hb${r.g.id}`}>{r.g.headBack(r.p)}</g>)}
            </g>
          </g>
          {all.map((r) => r.g.back && <g key={`b${r.g.id}`}>{r.g.back(r.p)}</g>)}
        </g>
        {/* legs */}
        <g transform={`translate(0 ${lift})`}>
          <Leg side={-1} skin={skin} wear={legWear} shoes={shoes} k={k} />
          <Leg side={1} skin={skin} wear={legWear} shoes={shoes} k={k} />
        </g>
        <g transform={`translate(0 ${lift})`}>
          {/* torso */}
          <path d={TORSO_SKIN} fill={skin} stroke={skinInk(skin)} strokeWidth={1.8} />
          <path d="M -7.2,-186 L 7.2,-186 L 7.2,-172 Q 0,-166 -7.2,-172 Z" fill={shade(skin, -0.2)} opacity={0.75} />
          {bottom?.g.hip?.(bottom.p)}
          {special?.g.hip?.(special.p)}
          {!special && !dress && !bottom && (
            <path d="M -28.5,-118 Q 0,-115 28.5,-118 L 30,-100 C 30,-94 27,-89 22,-86 L 4,-86 Q 0,-90 -4,-86 L -22,-86 C -27,-89 -30,-94 -30,-100 Z" fill="#EEF0F8" stroke="#C9CCDA" strokeWidth={1.6} />
          )}
          {baseTorso ? (
            baseTorso.g.torso?.(baseTorso.p)
          ) : (
            <path d="M -18,-168 L -12,-168 Q 0,-156 12,-168 L 18,-168 L 26,-150 L 28.5,-122 C 28,-112 29,-104 29,-98 Q 0,-94 -29,-98 C -29,-104 -28,-112 -28.5,-122 L -26,-150 Z" fill="#FFFFFF" stroke="#D4D6E2" strokeWidth={1.6} />
          )}
          {[special, dress, top, bottom].map((r) => r?.g.over && <g key={`o${r.g.id}`}>{r.g.over(r.p)}</g>)}
          {acc.waist?.g.over?.(acc.waist.p)}
          {outer?.g.torso?.(outer.p)}
          {acc.bag?.g.over?.(acc.bag.p)}
          {/* arms */}
          <Arm side={-1} skin={skin} base={baseTorso} outer={outer} wrist={acc.wrist} extraHand={special?.g.hand ? special : undefined} />
          <Arm side={1} skin={skin} base={baseTorso} outer={outer} wrist={acc.wrist} hand={acc.bag?.g.hand ? acc.bag : undefined} held={held} />
          {/* neck */}
          {[outer, special, dress, top].map((r) => r?.g.neck && <g key={`n${r.g.id}`}>{r.g.neck(r.p)}</g>)}
          {acc.neck?.g.neck?.(acc.neck.p)}
          {/* head */}
          <g transform={`translate(${A.neck.x} ${A.neck.y})`}>
            <g className="mhs-head">
              <Ears skin={skin} />
              {acc.ears && [-1, 1].map((s) => <g key={s}>{acc.ears!.g.ear?.(acc.ears!.p, s as -1 | 1)}</g>)}
              {!hides.has('hairTop') && hair.top?.(h)}
              <path d={faceShapePath(look.faceShape)} fill={mix(shade(skin, -0.1), '#ff6a5a', 0.06)} stroke={skinInk(skin)} strokeWidth={2} />
              <g clipPath={`url(#${root}-face)`}>
                <path d={faceShapePath(look.faceShape)} fill={skin} transform="translate(-1.5 -5)" />
                {/* the fringe casts a soft shadow: the same hair drawn lower in one shadow colour */}
                {!hides.has('hairFront') && (
                  <g transform="translate(0 6)" opacity={0.75}>
                    {hair.front(shadowHair)}
                  </g>
                )}
              </g>
              <Face a={look} skin={skin} hairHex={h.base} expression={expression} uid={root} />
              {!hides.has('hairFront') && hair.front(h)}
              {acc.face?.g.face?.(acc.face.p)}
              {special?.g.head?.(special.p)}
              {/* a dress can bring its own little hat; a chosen hat replaces it */}
              {!acc.head && dress?.g.head?.(dress.p)}
              {acc.head?.g.head?.(acc.head.p)}
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

export const Character = memo(CharacterImpl);

/** Viewbox that fits any character with hats/hair (body space). */
export const CHAR_VIEWBOX = '-130 -390 260 400';

/** A standalone character picture (menus, cards, wardrobe preview). */
export function CharacterPicture({ className, viewBox = CHAR_VIEWBOX, ...props }: CharacterProps & { viewBox?: string }) {
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <Character {...props} />
    </svg>
  );
}

/** Head-and-shoulders portrait (resident cards, house windows). */
export const PORTRAIT_VIEWBOX = '-90 -330 180 190';
