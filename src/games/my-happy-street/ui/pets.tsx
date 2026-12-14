import { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from '../state/context';
import type { Resident } from '../state/types';
import { setPet } from '../state/world';
import { COLLARS, PetArt, petDef, PetFx, PETS, type Pet, type PetMood } from '../world/pets';
import { pickOne } from './hooks';
import { Dialog, PillBtn, RoundBtn } from './kit';
import { SvgBubble } from './scene';

type PetAct = 'stroke' | 'feed' | 'trick' | 'nap' | 'party';
interface Feeling {
  mood: PetMood;
  bubble?: string;
}

/** How each pet (keyed by its owner's id) is feeling right now. Naps last until it's woken. */
export function usePets() {
  const g = useGame();
  const [feelings, setFeelings] = useState<Record<string, Feeling>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((x) => clearTimeout(x));
  }, []);

  const feel = useCallback((id: string, f: Feeling | null, ms?: number) => {
    const t = timers.current;
    clearTimeout(t.get(id));
    const clear = () =>
      setFeelings((m) => {
        const n = { ...m };
        delete n[id];
        return n;
      });
    if (!f) return clear();
    setFeelings((m) => ({ ...m, [id]: f }));
    if (ms) t.set(id, setTimeout(clear, ms));
  }, []);

  const act = (r: Resident, what: PetAct) => {
    if (!r.pet) return;
    const d = petDef(r.pet.kind);
    switch (what) {
      case 'stroke':
        g.sfx(d.sfx);
        feel(r.id, { mood: 'happy', bubble: pickOne(d.say) }, 2000);
        break;
      case 'feed':
        g.sfx('munch');
        feel(r.id, { mood: 'eat', bubble: 'Yum yum!' }, 2200);
        break;
      case 'trick':
        g.sfx(r.pet.kind === 'puppy' ? 'whee' : 'boing');
        feel(r.id, { mood: 'trick', bubble: d.trickSay }, 2400);
        break;
      case 'party':
        feel(r.id, { mood: 'happy' }, 4200);
        break;
      case 'nap':
        g.sfx('pop');
        feel(r.id, feelings[r.id]?.mood === 'nap' ? null : { mood: 'nap' });
    }
  };
  return { feelings, act };
}

/** A pet in a scene. It trails just behind its owner when they move. */
export function PetSprite({ r, x, y, s, feeling, mood, walkMs, selected, onTap }: { r: Resident; x: number; y: number; s: number; feeling?: Feeling; mood?: PetMood; walkMs?: number; selected?: boolean; onTap?: () => void }) {
  if (!r.pet) return null;
  const m = mood === 'walk' ? 'walk' : (feeling?.mood ?? mood ?? 'sit');
  return (
    <g
      className={`mhs-placed mhs-petspot${onTap ? '' : ' is-off'}`}
      style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, transition: `transform ${walkMs ?? 450}ms ${walkMs ? 'linear' : 'ease-out'} ${walkMs ? 160 : 60}ms` }}
      role="button"
      aria-label={`${r.name}'s ${petDef(r.pet.kind).name}`}
      onPointerDown={(e) => onTap && e.stopPropagation()}
      onClick={onTap}
    >
      {selected && <ellipse cx={0} cy={2} rx={66} ry={13} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeDasharray="12 9" className="mhs-ring" />}
      <rect x={-72} y={-190} width={150} height={200} fill="transparent" />
      <PetArt pet={r.pet} mood={m} />
      <PetFx pet={r.pet} mood={m} />
      {feeling?.bubble && <SvgBubble x={0} y={-212} text={feeling.bubble} size={44} />}
    </g>
  );
}

export const PetPicture = ({ pet }: { pet: Pet }) => (
  <svg viewBox="-92 -232 184 244" aria-hidden="true" className="mhs-static">
    <PetArt pet={pet} />
  </svg>
);

/** Buttons for the pet that was tapped. */
export function PetBar({ r, napping, onAct, onChange, onClose }: { r: Resident; napping: boolean; onAct: (a: PetAct) => void; onChange: () => void; onClose: () => void }) {
  if (!r.pet) return null;
  const d = petDef(r.pet.kind);
  return (
    <div className="mhs-actionbar" key={`pet-${r.id}`}>
      <div className="mhs-actionbar__who mhs-actionbar__who--pet">
        <PetPicture pet={r.pet} />
        <span>
          {r.name}’s {d.name}
        </span>
      </div>
      <div className="mhs-actionbar__btns">
        <RoundBtn icon="heart" label="Stroke" size="s" tone="pink" sfx={null} onClick={() => onAct('stroke')} />
        <RoundBtn icon="food" label="Feed" size="s" tone="yellow" sfx={null} onClick={() => onAct('feed')} />
        <RoundBtn icon="star" label={d.trick} size="s" tone="green" sfx={null} onClick={() => onAct('trick')} />
        <RoundBtn icon={napping ? 'sun' : 'moon'} label={napping ? 'Wake up' : 'Nap time'} size="s" tone="blue" sfx={null} onClick={() => onAct('nap')} />
        <span className="mhs-actionbar__sep" />
        <RoundBtn icon="paw" label="Change pet" size="s" tone="purple" onClick={onChange} />
      </div>
      <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={onClose} />
    </div>
  );
}

/** Choose a pet, its coat and its collar. */
export function PetPicker({ r, onClose }: { r: Resident; onClose: () => void }) {
  const g = useGame();
  const [pet, setDraft] = useState<Pet>(r.pet ?? { kind: 'puppy', v: 0, collar: 0 });
  const d = petDef(pet.kind);
  const set = (p: Partial<Pet>) => {
    g.sfx('swap');
    setDraft((x) => ({ ...x, ...p }));
  };
  return (
    <Dialog onClose={onClose} className="mhs-dialog--wide">
      <h2>{r.pet ? `${r.name}’s pet` : `A pet for ${r.name}!`}</h2>
      <div className="mhs-petpick">
        <div className="mhs-petpick__kinds" role="listbox" aria-label="Pets">
          {PETS.map((p) => (
            <button key={p.id} type="button" role="option" aria-selected={pet.kind === p.id} className={`mhs-petpick__kind${pet.kind === p.id ? ' is-on' : ''}`} onClick={() => set({ kind: p.id, v: 0 })}>
              <PetPicture pet={pet.kind === p.id ? pet : { kind: p.id, v: 0, collar: pet.collar }} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        <div className="mhs-petpick__rows">
          <div className="mhs-swatches" role="listbox" aria-label="Fur colour">
            <span>Colour</span>
            {d.colors.map((c, i) => (
              <button key={c} type="button" role="option" aria-selected={pet.v === i} aria-label={`Colour ${i + 1}`} className={`mhs-swatch mhs-swatch--s${pet.v === i ? ' is-on' : ''}`} style={{ background: c }} onClick={() => set({ v: i })} />
            ))}
          </div>
          <div className="mhs-swatches" role="listbox" aria-label="Collar colour">
            <span>Collar</span>
            {COLLARS.map((c, i) => (
              <button key={c} type="button" role="option" aria-selected={pet.collar === i} aria-label={`Collar ${i + 1}`} className={`mhs-swatch mhs-swatch--s${pet.collar === i ? ' is-on' : ''}`} style={{ background: c }} onClick={() => set({ collar: i })} />
            ))}
          </div>
        </div>
      </div>
      <div className="mhs-dialog__row">
        <PillBtn tone="white" icon="back" onClick={onClose}>
          {r.pet ? 'Back' : 'Not now'}
        </PillBtn>
        {r.pet && (
          <PillBtn
            tone="white"
            icon="close"
            onClick={() => {
              g.update((w) => setPet(w, r.id, undefined));
              onClose();
            }}
          >
            No pet
          </PillBtn>
        )}
        <PillBtn
          tone="green"
          icon="check"
          sfx="yay"
          onClick={() => {
            g.update((w) => setPet(w, r.id, pet));
            onClose();
          }}
        >
          {r.pet ? 'Done' : 'Adopt!'}
        </PillBtn>
      </div>
    </Dialog>
  );
}
