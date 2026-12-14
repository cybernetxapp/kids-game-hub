import { useState } from 'react';
import { setPrice } from '../engine/save';
import { DEFAULT_ROOM, ITEMS, ROOM_SETS, ROOM_SLOTS, WEAR_SLOTS, itemById, type ItemDef } from '../data/items';
import type { PetState, RoomSetup, TinySave, WearSlot } from '../engine/types';
import { drawRoom, layoutRoom } from '../render/roomArt';
import { drawToy } from '../render/itemArt';
import { Icon } from './icons';
import { ArtCanvas, Btn, Coins, PetPortrait, Screen } from './kit';

/**
 * Shop, Dress-up and Decorate. Prices are always shown up front; buying asks once to confirm.
 * Cosmetics are purely for looks: they never change needs, health or evolution.
 */

type Tab = 'wear' | 'room' | 'toy';

function itemKind(i: ItemDef): Tab {
  if (i.cat === 'toy') return 'toy';
  if (['hat', 'face', 'neck', 'body', 'sleep', 'effect'].includes(i.cat)) return 'wear';
  return 'room';
}

/** A tidy, empty room at midday. */
function paintRoom(c: CanvasRenderingContext2D, L: ReturnType<typeof layoutRoom>, room: RoomSetup) {
  for (const layer of ['back', 'bed', 'light'] as const) drawRoom(c, L, room, { hour: 12, lightsOn: true, poops: 0, t: 0, calm: true, grime: 0 }, layer);
}

export function ItemPic({ item, size = 64 }: { item: ItemDef; size?: number }) {
  return (
    <ArtCanvas
      size={size}
      deps={item.id}
      draw={(c) => {
        if (item.cat === 'toy') drawToy(c, item.id, size / 2, size * 0.85, size * 0.8);
        else if (['wall', 'floor', 'rug', 'lamp', 'art', 'furniture', 'window', 'bed'].includes(item.cat)) {
          // a little room vignette focused on this item
          const L = layoutRoom(size * 3, size * 3, roomWith(item));
          c.save();
          const focus = focusFor(item.cat, item.id, L);
          c.scale(1, 1);
          c.translate(-focus.x + size / 2, -focus.y + size / 2);
          paintRoom(c, L, roomWith(item));
          c.restore();
        } else {
          c.fillStyle = item.colors[0] ?? '#ccc';
          c.beginPath();
          c.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2);
          c.fill();
        }
      }}
    />
  );
}

function roomWith(item: ItemDef): RoomSetup {
  const base: RoomSetup = { wall: 'wall-cream', floor: 'floor-wood', bed: 'bed-basket', rug: 'rug-none', lamp: 'lamp-fairy', art: 'art-none', furniture: 'furn-none', window: 'win-arch', toy1: '', toy2: '' };
  return { ...base, [item.cat]: item.id } as RoomSetup;
}

function focusFor(cat: string, item: string, L: ReturnType<typeof layoutRoom>) {
  switch (cat) {
    case 'wall':
      return { x: L.W * 0.62, y: L.floorTop * 0.5 };
    case 'floor':
      return { x: L.W * 0.45, y: L.H * 0.84 };
    case 'bed':
      return { x: L.bed.x, y: L.bed.y - 26 * L.u };
    case 'rug':
      return { x: L.rug.x, y: L.rug.y };
    case 'lamp':
      return { x: item === 'lamp-fairy' ? L.W * 0.5 : L.W * 0.1, y: item === 'lamp-fairy' ? 26 * L.u : L.floorTop - 58 * L.u };
    case 'art':
      return { x: L.W * 0.75, y: L.floorTop * (item === 'art-shelf' ? 0.38 : 0.32) };
    case 'furniture':
      return { x: L.furniture.x, y: L.furniture.y - 32 * L.u };
    case 'window':
      return { x: L.window.x + L.window.w / 2, y: L.window.y + L.window.h / 2 };
  }
  return { x: L.W / 2, y: L.H / 2 };
}

function WearPreview({ pet, item, calm }: { pet: PetState; item: ItemDef; calm: boolean }) {
  const slot = item.cat as WearSlot;
  const asleep = slot === 'sleep';
  return <PetPortrait pet={{ species: pet.species, stage: pet.stage === 'egg' ? 'baby' : pet.stage, form: pet.form, look: pet.look, wear: { ...pet.wear, [slot]: item.id } }} size={64} still calm={calm} asleep={asleep} />;
}

export function ShopScreen({ save, calm, onBack, onBuy, onSet }: { save: TinySave; calm: boolean; onBack: () => void; onBuy: (id: string) => boolean; onSet: (id: string) => void }) {
  const [tab, setTab] = useState<Tab>('wear');
  const [confirm, setConfirm] = useState<ItemDef | null>(null);
  const items = ITEMS.filter((i) => itemKind(i) === tab && (i.price > 0 || i.earn));
  const pet = save.pet;
  return (
    <Screen title="Shop" subtitle="Spend Pet Coins on treats for your pet and room" onBack={onBack} right={<Coins n={save.coins} />}>
      <div className="tt-tabs" role="tablist">
        {(
          [
            ['wear', 'Accessories'],
            ['room', 'Room'],
            ['toy', 'Toys'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tt-tab${tab === id ? ' is-on' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'room' && (
        <div className="tt-sets">
          {ROOM_SETS.map((set) => {
            const price = setPrice(save, set.id);
            const on = Object.entries(set.room).every(([k, v]) => save.room[k as keyof RoomSetup] === v);
            return (
              <div key={set.id} className="tt-set">
                <ArtCanvas size={150} deps={set.id} draw={(c) => {
                  const room = { ...DEFAULT_ROOM, ...set.room, toy1: '' };
                  paintRoom(c, layoutRoom(150, 150, room), room);
                }} />
                <div>
                  <b>{set.name}</b>
                  <small>{set.text}</small>
                  <Btn kind={price ? 'go' : 'soft'} icon={on ? 'check' : price ? 'coin' : 'room'} disabled={on || price > save.coins} onClick={() => onSet(set.id)} label={on ? `${set.name} is in your room` : price ? `Buy the ${set.name} set for ${price} coins` : `Use the ${set.name} set`}>
                    {on ? 'In your room' : price ? `${price} · Buy set` : 'Use set'}
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="tt-shopgrid">
        {items.map((i) => {
          const owned = save.owned.includes(i.id);
          const afford = i.price <= save.coins;
          return (
            <button key={i.id} type="button" className={`tt-shopitem${owned ? ' is-owned' : ''}`} disabled={owned || !!i.earn || !afford} onClick={() => setConfirm(i)} aria-label={`${i.name}${owned ? ', owned' : i.earn ? `, earned by: ${i.earn.label}` : `, ${i.price} coins`}`}>
              {pet && itemKind(i) === 'wear' ? <WearPreview pet={pet} item={i} calm={calm} /> : <ItemPic item={i} />}
              <b>{i.name}</b>
              <small>{owned ? <><Icon name="check" size={14} /> Owned</> : i.earn ? <><Icon name="award" size={14} /> {i.earn.label}</> : <><Icon name="coin" size={14} /> {i.price}</>}</small>
            </button>
          );
        })}
      </div>
      <p className="tt-hint">Basic food and medicine are always free, so you never need coins to look after your pet. Earn coins by playing mini-games and growing your pet up.</p>
      {confirm && (
        <div className="tt-sheet-back" onClick={() => setConfirm(null)}>
          <div className="tt-sheet tt-confirm" role="dialog" aria-modal="true" aria-label={`Buy ${confirm.name}?`} onClick={(e) => e.stopPropagation()}>
            {pet && itemKind(confirm) === 'wear' ? <WearPreview pet={pet} item={confirm} calm={calm} /> : <ItemPic item={confirm} size={90} />}
            <h2>Buy {confirm.name}?</h2>
            <p>
              It costs <Icon name="coin" size={16} /> {confirm.price}. You'll have {save.coins - confirm.price} left.
            </p>
            <div className="tt-row">
              <Btn kind="ghost" onClick={() => setConfirm(null)}>
                Not now
              </Btn>
              <Btn
                kind="go"
                icon="check"
                onClick={() => {
                  onBuy(confirm.id);
                  setConfirm(null);
                }}
              >
                Yes, buy it
              </Btn>
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}

export function WardrobeScreen({ save, calm, onBack, onWear, onShop }: { save: TinySave; calm: boolean; onBack: () => void; onWear: (slot: WearSlot, id: string | null) => void; onShop: () => void }) {
  const pet = save.pet;
  const [slot, setSlot] = useState<WearSlot>('hat');
  if (!pet) return null;
  const owned = ITEMS.filter((i) => i.cat === slot && save.owned.includes(i.id));
  const look = { species: pet.species, stage: pet.stage === 'egg' ? ('baby' as const) : pet.stage, form: pet.form, look: pet.look, wear: pet.wear };
  return (
    <Screen title="Dress up" subtitle={`Accessories are just for fun. They don't change how ${pet.name} feels.`} onBack={onBack}>
      <div className="tt-wardrobe">
        <div className="tt-card tt-wardrobe__preview">
          <PetPortrait pet={look} size={180} expr="happy" calm={calm} asleep={slot === 'sleep'} />
          {slot === 'sleep' && <small>Sleepwear is worn automatically at bedtime.</small>}
        </div>
        <div className="tt-card tt-wardrobe__pick">
          <div className="tt-tabs tt-tabs--wrap" role="tablist">
            {WEAR_SLOTS.map((w) => (
              <button key={w.slot} type="button" role="tab" aria-selected={slot === w.slot} className={`tt-tab${slot === w.slot ? ' is-on' : ''}`} onClick={() => setSlot(w.slot)}>
                {w.label}
              </button>
            ))}
          </div>
          <div className="tt-shopgrid tt-shopgrid--small">
            <button type="button" className={`tt-shopitem${!pet.wear[slot] ? ' is-on' : ''}`} onClick={() => onWear(slot, null)}>
              <Icon name="close" size={36} />
              <b>None</b>
            </button>
            {owned.map((i) => (
              <button key={i.id} type="button" className={`tt-shopitem${pet.wear[slot] === i.id ? ' is-on' : ''}`} onClick={() => onWear(slot, i.id)} aria-pressed={pet.wear[slot] === i.id}>
                <WearPreview pet={pet} item={i} calm={calm} />
                <b>{i.name}</b>
              </button>
            ))}
          </div>
          {owned.length === 0 && (
            <p className="tt-hint">
              Nothing here yet. Visit the <button type="button" className="tt-link" onClick={onShop}>Shop</button> or earn some with awards!
            </p>
          )}
        </div>
      </div>
    </Screen>
  );
}

export function DecorateScreen({ save, onBack, onSet, onShop }: { save: TinySave; onBack: () => void; onSet: (slot: keyof RoomSetup, id: string) => void; onShop: () => void }) {
  const [slot, setSlot] = useState<keyof RoomSetup>('wall');
  const def = ROOM_SLOTS.find((s) => s.slot === slot)!;
  const owned = ITEMS.filter((i) => i.cat === def.cat && save.owned.includes(i.id));
  const current = save.room[slot];
  return (
    <Screen title="Decorate" subtitle="Make the room cosy. Your pet will use its bed, toys and cushion." onBack={onBack}>
      <div className="tt-decorate">
        <div className="tt-card tt-decorate__preview">
          <ArtCanvas
            size={220}
            deps={JSON.stringify(save.room)}
            draw={(c) => {
              const L = layoutRoom(220, 220, save.room);
              paintRoom(c, L, save.room);
            }}
          />
        </div>
        <div className="tt-card tt-decorate__pick">
          <div className="tt-tabs tt-tabs--wrap" role="tablist">
            {ROOM_SLOTS.map((s) => (
              <button key={s.slot} type="button" role="tab" aria-selected={slot === s.slot} className={`tt-tab${slot === s.slot ? ' is-on' : ''}`} onClick={() => setSlot(s.slot)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="tt-shopgrid tt-shopgrid--small">
            {def.cat === 'toy' && (
              <button type="button" className={`tt-shopitem${current === '' ? ' is-on' : ''}`} onClick={() => onSet(slot, '')}>
                <Icon name="close" size={36} />
                <b>None</b>
              </button>
            )}
            {owned.map((i) => (
              <button key={i.id} type="button" className={`tt-shopitem${current === i.id ? ' is-on' : ''}`} onClick={() => onSet(slot, i.id)} aria-pressed={current === i.id}>
                <ItemPic item={i} size={56} />
                <b>{itemById(i.id)?.name}</b>
              </button>
            ))}
          </div>
          <p className="tt-hint">
            Want more? Visit the <button type="button" className="tt-link" onClick={onShop}>Shop</button>.
          </p>
        </div>
      </div>
    </Screen>
  );
}
