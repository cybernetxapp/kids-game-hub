import { useState } from 'react';
import { CharacterPicture, PORTRAIT_VIEWBOX } from '../character/Character';
import { FurnitureDefs } from '../home/furniture';
import { TREATS } from '../home/playroom';
import { useGame } from '../state/context';
import type { Resident } from '../state/types';
import { deliverTreat } from '../state/world';
import { Cone, FLAVOURS } from '../world/shops';
import { Dialog, PillBtn } from './kit';

function Friends({ list, value, onPick, badge, label }: { list: Resident[]; value: string | undefined; onPick: (id: string) => void; badge?: (id: string) => React.ReactNode; label: string }) {
  return (
    <div className="mhs-friends" role="listbox" aria-label={label}>
      {list.map((r) => (
        <button key={r.id} type="button" role="option" aria-selected={value === r.id} className={`mhs-friends__who${value === r.id ? ' is-on' : ''}`} onClick={() => onPick(r.id)}>
          <CharacterPicture className="mhs-static" look={r.look} outfit={r.outfit} anim="none" viewBox={PORTRAIT_VIEWBOX} />
          <span>{r.name}</span>
          {badge?.(r.id)}
        </button>
      ))}
    </div>
  );
}

/** The ice cream van: pick a friend, then a flavour. Moves on to the next friend by itself. */
export function IceCreamShop({ friends, cones, onGive, onCallOut, onDone }: { friends: Resident[]; cones: Record<string, string>; onGive: (id: string, flavour: string) => void; onCallOut: () => void; onDone: () => void }) {
  const g = useGame();
  const [who, setWho] = useState<string | undefined>(() => friends.find((f) => !cones[f.id])?.id ?? friends[0]?.id);
  const current = friends.find((f) => f.id === who) ?? friends[0];
  if (!current)
    return (
      <Dialog onClose={onDone}>
        <h2>Ice cream!</h2>
        <p>{g.world.residents.length ? 'Everyone is indoors. Call them out for a treat!' : 'Make a friend first, then come back for a treat!'}</p>
        <div className="mhs-dialog__row">
          <PillBtn tone="white" icon="back" onClick={onDone}>
            Back
          </PillBtn>
          {g.world.residents.length > 0 && (
            <PillBtn tone="green" icon="people" sfx={null} onClick={onCallOut}>
              Call everyone out
            </PillBtn>
          )}
        </div>
      </Dialog>
    );
  return (
    <Dialog onClose={onDone} className="mhs-dialog--wide">
      <h2>What would {current.name} like?</h2>
      <Friends
        list={friends}
        value={current.id}
        label="Friends"
        onPick={(id) => {
          g.sfx('tap');
          setWho(id);
        }}
        badge={(id) =>
          cones[id] && (
            <svg viewBox="-24 -76 48 82" aria-hidden="true">
              <Cone id={cones[id]} />
            </svg>
          )
        }
      />
      <div className="mhs-treats">
        {FLAVOURS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`mhs-tile${cones[current.id] === f.id ? ' is-on' : ''}`}
            aria-label={f.name}
            onClick={() => {
              g.sfx('pop');
              onGive(current.id, f.id);
              const next = friends.find((x) => x.id !== current.id && !cones[x.id]);
              if (next) setWho(next.id);
            }}
          >
            <svg viewBox="-30 -78 60 86" aria-hidden="true">
              <Cone id={f.id} />
            </svg>
            <span className="mhs-tile__label">{f.name}</span>
          </button>
        ))}
      </div>
      <div className="mhs-dialog__row">
        <PillBtn tone="green" icon="check" sfx="yay" onClick={onDone}>
          Yum!
        </PillBtn>
      </div>
    </Dialog>
  );
}

/** The bakery: pick a treat and whose kitchen it goes to. */
export function BakeryShop({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const w = g.world;
  const [treat, setTreat] = useState(TREATS[0].id);
  const [who, setWho] = useState<string | undefined>(w.residents[0]?.id);
  const [note, setNote] = useState<{ text: string; houseId?: string } | null>(null);
  const owner = w.residents.find((r) => r.id === who);
  return (
    <Dialog onClose={onClose} className="mhs-dialog--wide">
      <h2 role="status">{note ? note.text : 'Something yummy to take home?'}</h2>
      <div className="mhs-treats">
        {TREATS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`mhs-tile${treat === t.id ? ' is-on' : ''}`}
            aria-pressed={treat === t.id}
            aria-label={t.name}
            onClick={() => {
              g.sfx('tap');
              setTreat(t.id);
              setNote(null);
            }}
          >
            <svg viewBox={`-62 ${-t.h - 12} 124 ${t.h + 18}`} aria-hidden="true">
              <FurnitureDefs />
              {t.draw(t.colors[0], false)}
            </svg>
            <span className="mhs-tile__label">{t.name}</span>
          </button>
        ))}
      </div>
      {owner ? (
        <Friends
          list={w.residents}
          value={owner.id}
          label="Whose house?"
          onPick={(id) => {
            g.sfx('tap');
            setWho(id);
            setNote(null);
          }}
        />
      ) : (
        <p>Make a friend first, then you can send treats to their kitchen.</p>
      )}
      <div className="mhs-dialog__row">
        <PillBtn tone="white" icon="back" onClick={onClose}>
          Back
        </PillBtn>
        {note?.houseId && (
          <PillBtn tone="purple" icon="kitchen" onClick={() => g.go({ name: 'house', houseId: note.houseId!, room: 'kitchen' })}>
            Go and see
          </PillBtn>
        )}
        {owner && (
          <PillBtn
            tone="green"
            icon="cake"
            sfx={null}
            onClick={() => {
              const next = deliverTreat(w, owner.houseId, treat);
              if (!next) {
                g.sfx('click');
                setNote({ text: `${owner.name}’s kitchen is full! Put something away first.` });
                return;
              }
              g.update((cur) => deliverTreat(cur, owner.houseId, treat) ?? cur);
              g.sfx('yay');
              setNote({ text: `Delivered to ${owner.name}’s kitchen!`, houseId: owner.houseId });
            }}
          >
            Send to {owner.name}
          </PillBtn>
        )}
      </div>
    </Dialog>
  );
}
