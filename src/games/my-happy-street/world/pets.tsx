import { memo, type ReactNode } from 'react';
import { ink, shade } from '../character/color';

/**
 * Pets. Drawn sitting, facing the front, with the origin on the ground between the front paws.
 * Every pet is the same body with its own ears, tail and face, so naps, wags and hops work for
 * all of them (see the .mhs-pet rules in ui.css).
 */

export type PetKind = 'puppy' | 'kitten' | 'bunny' | 'dragon';
export interface Pet {
  kind: PetKind;
  /** coat colour */
  v: number;
  collar: number;
}
export type PetMood = 'sit' | 'walk' | 'happy' | 'eat' | 'nap' | 'trick';

export const PETS: { id: PetKind; name: string; colors: string[]; food: string; sfx: string; say: string[]; trick: string; trickSay: string }[] = [
  { id: 'puppy', name: 'Puppy', colors: ['#E2A565', '#8B5E3C', '#F3E3C8', '#6A6078'], food: 'bone', sfx: 'woof', say: ['Woof!', 'Wag wag!', 'Yip yip!'], trick: 'Fetch!', trickSay: 'Got it!' },
  { id: 'kitten', name: 'Kitten', colors: ['#B9BED0', '#F2A65A', '#5C5468', '#FFF3E4'], food: 'fish', sfx: 'purr', say: ['Purrr…', 'Meow!', 'Mew!'], trick: 'Roll over!', trickSay: 'Meow!' },
  { id: 'bunny', name: 'Bunny', colors: ['#FFF7F2', '#D2AA8A', '#C2C6D6', '#F9C9DA'], food: 'carrot', sfx: 'squeak', say: ['Sniff sniff!', 'Hop hop!', 'Nibble!'], trick: 'Big hop!', trickSay: 'Boing!' },
  { id: 'dragon', name: 'Baby Dragon', colors: ['#6FCBA0', '#8E9BFF', '#FF9EC4', '#FFB45E'], food: 'berry', sfx: 'chirp', say: ['Rawr!', 'Puff puff!', 'Grrr-iggle!'], trick: 'Fly!', trickSay: 'Wheee!' },
];
export const COLLARS = ['#4F9DF2', '#FF7FB0', '#B99BFF', '#FF8A4D', '#58C777', '#FFD54F'];
export const petDef = (k: PetKind) => PETS.find((p) => p.id === k) ?? PETS[0];

const SH = '#3a1f5c';
const o = (c: string, w = 3) => ({ stroke: ink(c), strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

type Shut = false | 'asleep' | 'happy';

function Eye({ x, y, r, c, shut }: { x: number; y: number; r: number; c: string; shut: Shut }) {
  if (shut) return <path d={shut === 'happy' ? `M ${x - r},${y + 2} Q ${x},${y - r * 1.3} ${x + r},${y + 2}` : `M ${x - r},${y} Q ${x},${y + r} ${x + r},${y}`} stroke="#3A2230" strokeWidth={3} fill="none" strokeLinecap="round" />;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.16} fill="#2A1A22" />
      <ellipse cx={x} cy={y + r * 0.45} rx={r * 0.66} ry={r * 0.5} fill={c} opacity={0.9} />
      <circle cx={x - r * 0.3} cy={y - r * 0.42} r={r * 0.38} fill="#fff" />
      <circle cx={x + r * 0.34} cy={y + r * 0.5} r={r * 0.18} fill="#fff" />
    </g>
  );
}
const eyes = (y: number, r: number, c: string, shut: Shut) => (
  <>
    <Eye x={-19} y={y} r={r} c={c} shut={shut} />
    <Eye x={19} y={y} r={r} c={c} shut={shut} />
  </>
);
const both = (n: ReactNode) => [-1, 1].map((s) => <g key={s} transform={`scale(${s} 1)`}>{n}</g>);

interface Parts {
  belly: string;
  /** behind the body */
  back: ReactNode;
  /** behind the head */
  ears: ReactNode;
  /** markings on the head, under the face */
  marks?: ReactNode;
  face: (shut: Shut) => ReactNode;
}

function parts(kind: PetKind, c: string): Parts {
  const line = ink(c);
  switch (kind) {
    case 'puppy': {
      const ear = shade(c, -0.22);
      return {
        belly: '#FFF1DC',
        back: <path className="mhs-pet-tail" d="M 34,-22 C 62,-22 72,-46 64,-62 C 56,-52 44,-44 30,-42 Z" fill={c} {...o(c)} />,
        ears: null,
        marks: <path d="M 4,-154 C 34,-156 46,-134 45,-114 C 38,-100 16,-104 12,-122 Z" fill={ear} />,
        face: (shut) => (
          <g>
            {both(<path d="M 26,-150 C 46,-158 66,-140 66,-114 C 66,-92 52,-84 46,-96 C 42,-112 34,-130 26,-150 Z" fill={ear} {...o(ear)} />)}
            {eyes(-118, 6, '#5A3420', shut)}
            <path d="M 0,-108 C 14,-110 22,-100 20,-92 C 17,-82 -17,-82 -20,-92 C -22,-100 -14,-110 0,-108 Z" fill="#FFF1DC" />
            <path d="M -7,-105 Q 0,-109 7,-105 Q 6,-98 0,-96 Q -6,-98 -7,-105 Z" fill="#3A2230" />
            {!shut && <path d="M -4,-89 Q 0,-76 5,-89 Z" fill="#FF8FA6" stroke="#D9627B" strokeWidth={1.4} />}
            <path d="M 0,-96 V -92 M -9,-92 Q -4,-86 0,-92 Q 4,-86 9,-92" stroke="#5A3440" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          </g>
        ),
      };
    }
    case 'kitten':
      return {
        belly: '#FFFFFF',
        back: (
          <g className="mhs-pet-tail">
            <path d="M 34,-12 C 70,-12 76,-50 60,-74" stroke={line} strokeWidth={17} fill="none" strokeLinecap="round" />
            <path d="M 34,-12 C 70,-12 76,-50 60,-74" stroke={c} strokeWidth={11} fill="none" strokeLinecap="round" />
          </g>
        ),
        ears: both(
          <>
            <path d="M 8,-148 L 36,-184 Q 46,-160 44,-126 Z" fill={c} {...o(c)} />
            <path d="M 18,-150 L 34,-172 Q 39,-156 38,-138 Z" fill="#FFB6CC" />
          </>,
        ),
        marks: <path d="M 0,-152 V -138 M -13,-150 L -11,-141 M 13,-150 L 11,-141" stroke={shade(c, -0.26)} strokeWidth={5} strokeLinecap="round" />,
        face: (shut) => (
          <g>
            {eyes(-114, 7, '#4FB06A', shut)}
            <ellipse cx={0} cy={-94} rx={15} ry={10} fill="#fff" />
            <path d="M -5,-102 H 5 L 0,-96 Z" fill="#FF7F9C" />
            <path d="M 0,-96 V -93 M -8,-93 Q -4,-87 0,-93 Q 4,-87 8,-93" stroke="#5A3440" strokeWidth={2} fill="none" strokeLinecap="round" />
            <path d="M -28,-97 L -52,-101 M -28,-91 L -51,-88 M 28,-97 L 52,-101 M 28,-91 L 51,-88" stroke="#8A8FA6" strokeWidth={2} strokeLinecap="round" />
          </g>
        ),
      };
    case 'bunny':
      return {
        belly: '#FFFFFF',
        back: <circle className="mhs-pet-tail" cx={40} cy={-16} r={13} fill="#fff" {...o('#E3D3DC', 2.6)} />,
        ears: [-1, 1].map((s) => (
          <g key={s} transform={`scale(${s} 1) rotate(${s === 1 ? 10 : 6} 16 -146)`}>
            <path d="M 6,-144 C -2,-190 8,-222 18,-222 C 32,-222 38,-188 30,-142 Z" fill={c} {...o(c)} />
            <path d="M 12,-148 C 8,-184 13,-208 19,-208 C 26,-208 29,-184 24,-148 Z" fill="#FFB9CF" />
          </g>
        )),
        face: (shut) => (
          <g>
            {eyes(-115, 6.6, '#B0527E', shut)}
            <path d="M -4,-91 h 8 v 6 q -4,2 -8,0 Z" fill="#fff" stroke="#C9A9B4" strokeWidth={1.4} />
            <path d="M -5,-102 Q 0,-105 5,-102 Q 4,-97 0,-96 Q -4,-97 -5,-102 Z" fill="#FF7F9C" />
            <path d="M 0,-96 V -93 M -8,-93 Q -4,-87 0,-93 Q 4,-87 8,-93" stroke="#5A3440" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          </g>
        ),
      };
    default:
      return {
        belly: '#FFF0B8',
        back: (
          <g>
            {both(
              <g className="mhs-pet-wing">
                <path d="M 22,-66 C 40,-104 70,-108 84,-92 Q 76,-86 76,-74 Q 64,-76 58,-64 Q 46,-66 26,-50 Z" fill="#FFB86B" {...o('#FF9F43')} />
                <path d="M 30,-62 C 46,-82 60,-92 76,-92 M 34,-58 Q 48,-70 58,-72" stroke="#E5822E" strokeWidth={2} fill="none" />
              </g>,
            )}
            <g className="mhs-pet-tail">
              <path d="M 28,-6 C 62,2 78,-16 70,-34" stroke={line} strokeWidth={19} fill="none" strokeLinecap="round" />
              <path d="M 28,-6 C 62,2 78,-16 70,-34" stroke={c} strokeWidth={13} fill="none" strokeLinecap="round" />
              <path d="M 70,-56 L 84,-34 H 56 Z" fill="#FFB86B" {...o('#FF9F43', 2.6)} />
            </g>
          </g>
        ),
        ears: (
          <g>
            {both(
              <>
                <path d="M 16,-150 Q 22,-176 36,-180 Q 36,-160 32,-144 Z" fill="#FFF0B8" {...o('#F2C14E', 2.6)} />
                <path d="M 38,-128 Q 62,-142 68,-128 Q 60,-110 42,-110 Z" fill={c} {...o(c)} />
              </>,
            )}
            <path d="M -9,-152 L 0,-174 L 9,-152 Z" fill="#FFB86B" {...o('#FF9F43', 2.6)} />
          </g>
        ),
        marks: (
          <g fill={shade(c, -0.16)}>
            <circle cx={-26} cy={-134} r={4} />
            <circle cx={-17} cy={-141} r={3} />
            <circle cx={27} cy={-133} r={4} />
          </g>
        ),
        face: (shut) => (
          <g>
            {eyes(-116, 7.4, '#7C5CFF', shut)}
            <circle cx={-4.5} cy={-100} r={2} fill={line} />
            <circle cx={4.5} cy={-100} r={2} fill={line} />
            <path d="M 5,-89 l 3,6 3,-8 Z" fill="#fff" stroke={line} strokeWidth={1} />
            <path d="M -13,-93 Q 0,-82 13,-93" stroke={line} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </g>
        ),
      };
  }
}

function PetArtImpl({ pet, mood = 'sit' }: { pet: Pet; mood?: PetMood }) {
  const def = petDef(pet.kind);
  const c = def.colors[pet.v] ?? def.colors[0];
  const collar = COLLARS[pet.collar] ?? COLLARS[0];
  const p = parts(def.id, c);
  const nap = mood === 'nap';
  return (
    <g className={`mhs-pet mhs-pet--${mood} mhs-pet--${def.id}`}>
      <ellipse cx={4} cy={0} rx={46} ry={7} fill={SH} opacity={0.16} />
      <g className="mhs-pet-all">
        {/* asleep: the same body curled lower and wider */}
        <g transform={nap ? 'scale(1.22 0.62)' : undefined}>
          {p.back}
          <path d="M -24,-74 C -46,-50 -46,-6 -32,-2 H 32 C 46,-6 46,-50 24,-74 Z" fill={c} {...o(c)} />
          <path d="M 14,-76 C 30,-50 30,-18 22,-3 H 32 C 46,-6 46,-50 24,-74 Z" fill={SH} opacity={0.1} />
          <ellipse cx={0} cy={-36} rx={18} ry={27} fill={p.belly} />
          {both(
            <>
              <path d="M 20,-30 C 42,-34 46,-4 34,-1 H 22" fill={c} {...o(c, 2.6)} />
              <path d="M 5,-44 C 4,-26 3,-12 2,-8 Q 1,1 10,1 H 16 Q 22,0 20,-8 L 20,-40" fill={c} {...o(c, 2.6)} />
              <path d="M 9,0 v -5 M 14,0 v -5" stroke={shade(c, -0.35)} strokeWidth={1.8} strokeLinecap="round" />
            </>,
          )}
        </g>
        <g transform={nap ? 'translate(-4 52)' : undefined}>
          <path d="M -26,-80 Q 0,-65 26,-80 L 25,-72 Q 0,-57 -25,-72 Z" fill={collar} {...o(collar, 2)} />
          <circle cx={0} cy={-61} r={6} fill="#FFD75E" {...o('#F2C14E', 1.8)} />
          <g className="mhs-pet-head">
            {p.ears}
            <path d="M 0,-156 C 34,-156 47,-134 46,-112 C 45,-86 24,-76 0,-76 C -24,-76 -45,-86 -46,-112 C -47,-134 -34,-156 0,-156 Z" fill={c} {...o(c)} />
            {p.marks}
            <path d="M -28,-140 Q -18,-149 -4,-150" stroke="#fff" strokeWidth={5} opacity={0.45} fill="none" strokeLinecap="round" />
            {p.face(nap ? 'asleep' : mood === 'happy' && 'happy')}
            <ellipse cx={-32} cy={-98} rx={6.5} ry={4.4} fill="#FF7F9C" opacity={0.5} />
            <ellipse cx={32} cy={-98} rx={6.5} ry={4.4} fill="#FF7F9C" opacity={0.5} />
          </g>
        </g>
      </g>
    </g>
  );
}
export const PetArt = memo(PetArtImpl);

const HEART = 'M 0,6 C -9,0 -8,-7 -4,-7 C -2,-7 0,-5 0,-3.6 C 0,-5 2,-7 4,-7 C 8,-7 9,0 0,6 Z';

export function PetFood({ kind }: { kind: PetKind }) {
  switch (kind) {
    case 'puppy':
      return <path d="M -16,-7 a 7 7 0 1 1 7,-6 H 9 a 7 7 0 1 1 7,6 a 7 7 0 1 1 -7,8 H -9 a 7 7 0 1 1 -7,-8 Z" transform="translate(0 3)" fill="#FFF6E6" {...o('#E0C8A0', 2.4)} />;
    case 'kitten':
      return (
        <g>
          <path d="M -18,0 Q 0,-16 16,0 Q 0,16 -18,0 Z M 13,0 L 26,-10 V 10 Z" fill="#7EC8FF" {...o('#7EC8FF', 2.4)} />
          <circle cx={-9} cy={-2} r={2} fill="#3A2230" />
        </g>
      );
    case 'bunny':
      return (
        <g transform="rotate(30)">
          <path d="M -2,-18 q -8,-10 -10,-14 M 0,-18 q 0,-10 0,-16 M 2,-18 q 8,-10 10,-14" stroke="#4FA66A" strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d="M -9,-18 Q 0,-24 9,-18 L 2,18 Q 0,21 -2,18 Z" fill="#FF9340" {...o('#FF8A3D', 2.4)} />
          <path d="M -6,-8 h 6 M 1,2 h 4" stroke="#D96A20" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M 0,-12 C 12,-18 18,-4 12,6 Q 6,16 0,18 Q -6,16 -12,6 C -18,-4 -12,-18 0,-12 Z" fill="#F2505D" {...o('#E5484D', 2.4)} />
          <path d="M -10,-12 Q 0,-20 10,-12 L 0,-6 Z" fill="#5FC06B" />
          <path d="M -5,0 v 3 M 4,-2 v 3 M 0,8 v 3" stroke="#FFE9A8" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
  }
}

/** What floats around a pet while it reacts. */
export function PetFx({ pet, mood }: { pet: Pet; mood: PetMood }) {
  if (mood === 'nap')
    return (
      <g className="mhs-float" fill="#7C5CFF" fontFamily="Fredoka Variable, Fredoka, sans-serif" fontWeight={700}>
        <text x={42} y={-110} fontSize={26}>z</text>
        <text x={58} y={-134} fontSize={36}>Z</text>
      </g>
    );
  if (mood === 'eat')
    return (
      <g className="mhs-pet-food" transform="translate(0 -62) scale(1.3)">
        <PetFood kind={pet.kind} />
      </g>
    );
  if (mood === 'trick' && pet.kind === 'puppy')
    return (
      <g className="mhs-pet-ball">
        <circle cx={0} cy={-16} r={15} fill="#FF7FB0" {...o('#FF7FB0', 2.6)} />
        <path d="M -14,-18 Q 0,-8 14,-18" stroke="#fff" strokeWidth={4} fill="none" />
      </g>
    );
  if (mood === 'happy' || mood === 'trick')
    return (
      <g className="mhs-float" fill="#FF5C93">
        <path d={HEART} transform="translate(-46 -160) scale(2)" />
        <path d={HEART} transform="translate(52 -172) scale(2.6)" />
        <path d={HEART} transform="translate(8 -196) scale(1.7)" />
      </g>
    );
  return null;
}
