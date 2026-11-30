import { useRef, useState, type ReactNode } from 'react';
import { CharacterPicture } from '../character/Character';
import { useGame, type Screen } from '../state/context';
import { NAME_MAX, type Exterior, type House } from '../state/types';
import { removeHouse, residentOf, updateHouse } from '../state/world';
import { DECOS, DOORS, FENCES, FLOWERS, HOUSE_STYLES, HouseArt, HouseDefs, MAILBOXES, ROOF_COLORS, TREES, TRIM_COLORS, WALL_COLORS, WINDOWS, type Option } from '../world/exterior';
import { Icon, type IconName } from './icons';
import { Dialog, HoldButton, Keyboard, PillBtn, RoundBtn } from './kit';

type Tab = 'style' | 'walls' | 'roof' | 'door' | 'windows' | 'garden' | 'fence' | 'mailbox' | 'name';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'style', label: 'House', icon: 'house' },
  { id: 'walls', label: 'Walls', icon: 'palette' },
  { id: 'roof', label: 'Roof', icon: 'palette' },
  { id: 'door', label: 'Door', icon: 'door' },
  { id: 'windows', label: 'Windows', icon: 'wallpaper' },
  { id: 'garden', label: 'Garden', icon: 'tree' },
  { id: 'fence', label: 'Fence', icon: 'floor' },
  { id: 'mailbox', label: 'Mailbox', icon: 'star' },
  { id: 'name', label: 'Name', icon: 'name' },
];

function ColorRow({ colors, value, onPick, label }: { colors: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <div className="mhs-swatches" role="listbox" aria-label={label}>
      {colors.map((c) => (
        <button key={c} type="button" role="option" aria-selected={c === value} aria-label={c} className={`mhs-swatch${c === value ? ' is-on' : ''}`} style={{ background: c }} onClick={() => onPick(c)} />
      ))}
    </div>
  );
}

export function ExteriorEditor({ houseId, back }: { houseId: string; back: Screen }) {
  const g = useGame();
  const house = g.world.houses.find((h) => h.id === houseId);
  const [tab, setTab] = useState<Tab>('style');
  const [undo, setUndo] = useState<House[]>([]);
  const [knock, setKnock] = useState(false);
  const houseRef = useRef(house);
  houseRef.current = house;
  if (!house) return null;
  const owner = residentOf(g.world, house);
  const ext = house.ext;

  const set = (patch: Partial<Exterior>) => {
    const h = houseRef.current!;
    setUndo((u) => [...u.slice(-29), h]);
    g.update((w) => updateHouse(w, houseId, (x) => ({ ...x, ext: { ...x.ext, ...patch } })));
    g.sfx('swap');
  };
  const setName = (name: string) => {
    const h = houseRef.current!;
    setUndo((u) => [...u.slice(-29), h]);
    g.update((w) => updateHouse(w, houseId, (x) => ({ ...x, name })));
  };

  const optionTiles = (opts: Option[], value: string, key: keyof Exterior, pic: (id: string) => ReactNode) => (
    <div className="mhs-grid">
      {opts.map((o) => (
        <button key={o.id} type="button" className={`mhs-tile${value === o.id ? ' is-on' : ''}`} aria-label={o.name} title={o.name} aria-pressed={value === o.id} onClick={() => set({ [key]: o.id } as Partial<Exterior>)}>
          {pic(o.id)}
          <span className="mhs-tile__label">{o.name}</span>
        </button>
      ))}
    </div>
  );
  const pic = (patch: Partial<Exterior>, view = '-300 -460 600 520', garden = true) => (
    <svg className="mhs-tile__pic" viewBox={view} aria-hidden="true">
      <HouseDefs />
      <HouseArt ext={{ ...ext, ...patch }} garden={garden} />
    </svg>
  );

  const panel = () => {
    switch (tab) {
      case 'style':
        return optionTiles(HOUSE_STYLES, ext.style, 'style', (id) => pic({ style: id }, '-260 -480 520 520', false));
      case 'walls':
        return <ColorRow colors={WALL_COLORS} value={ext.wall} onPick={(c) => set({ wall: c })} label="Wall colour" />;
      case 'roof':
        return <ColorRow colors={ROOF_COLORS} value={ext.roof} onPick={(c) => set({ roof: c })} label="Roof colour" />;
      case 'door':
        return (
          <>
            <ColorRow colors={TRIM_COLORS} value={ext.doorColor} onPick={(c) => set({ doorColor: c })} label="Door colour" />
            {optionTiles(DOORS, ext.door, 'door', (id) => pic({ door: id }, '-80 -150 160 160', false))}
          </>
        );
      case 'windows':
        return optionTiles(WINDOWS, ext.window, 'window', (id) => pic({ window: id }, '-170 -170 140 140', false));
      case 'garden':
        return (
          <>
            <h3 className="mhs-sec__title">Flowers</h3>
            {optionTiles(FLOWERS, ext.flowers, 'flowers', (id) => pic({ flowers: id }, '-180 -80 180 100'))}
            <h3 className="mhs-sec__title">Tree</h3>
            {optionTiles(TREES, ext.tree, 'tree', (id) => pic({ tree: id }, '-500 -330 300 340'))}
            <h3 className="mhs-sec__title">Garden fun</h3>
            {optionTiles(DECOS, ext.deco, 'deco', (id) => pic({ deco: id }, '140 -170 200 190'))}
            <h3 className="mhs-sec__title">More garden fun</h3>
            {optionTiles(DECOS, ext.deco2, 'deco2', (id) => pic({ deco2: id }, '-290 -170 200 190'))}
          </>
        );
      case 'fence':
        return (
          <>
            <ColorRow colors={TRIM_COLORS} value={ext.fenceColor} onPick={(c) => set({ fenceColor: c })} label="Fence colour" />
            {optionTiles(FENCES, ext.fence, 'fence', (id) => pic({ fence: id }, '-300 -40 240 100'))}
          </>
        );
      case 'mailbox':
        return optionTiles(MAILBOXES, ext.mailbox, 'mailbox', (id) => pic({ mailbox: id }, '40 -100 100 150'));
      case 'name':
        return (
          <>
            <div className="mhs-namebox">
              <span className={`mhs-namebox__text${house.name ? '' : ' is-empty'}`}>{house.name || (owner ? `${owner.name}'s House` : 'Name this house')}</span>
              {house.name && <RoundBtn icon="close" label="Clear name" size="s" onClick={() => setName('')} />}
            </div>
            <Keyboard value={house.name} max={NAME_MAX + 4} onChange={setName} />
          </>
        );
    }
  };

  return (
    <div className="mhs-exterior mhs-screen-in">
      <div className="mhs-exterior__stage">
        <svg viewBox="-330 -560 660 640" aria-label="Your house" className="mhs-exterior__svg">
          <HouseDefs />
          <rect x={-3000} y={-3000} width={6000} height={3020} fill="url(#mhs-ext-sky)" />
          <defs>
            <linearGradient id="mhs-ext-sky" gradientUnits="userSpaceOnUse" x1={0} y1={-700} x2={0} y2={0}>
              <stop offset={0} stopColor="#9FD8FF" />
              <stop offset={1} stopColor="#E8F7FF" />
            </linearGradient>
          </defs>
          <rect x={-3000} y={-30} width={6000} height={3000} fill="#8FD67E" />
          <HouseArt ext={ext} name={house.name || (owner ? owner.name : undefined)} />
        </svg>
        {owner && (
          <div className="mhs-exterior__owner">
            <CharacterPicture className="mhs-static" look={owner.look} outfit={owner.outfit} anim="wave" />
          </div>
        )}
      </div>
      <div className="mhs-studio__panel">
        <div className="mhs-tabs" role="tablist" aria-label="What to change">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-label={t.label} title={t.label} className={`mhs-tab${tab === t.id ? ' is-on' : ''}`} onClick={() => { g.sfx('tap'); setTab(t.id); }}>
              {t.id === 'walls' ? <span className="mhs-tab__dot" style={{ background: ext.wall }} /> : t.id === 'roof' ? <span className="mhs-tab__dot" style={{ background: ext.roof }} /> : <Icon name={t.icon} />}
              <span className="mhs-tab__label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="mhs-studio__options" key={tab}>
          {panel()}
          {!owner && tab === 'style' && (
            <div className="mhs-row-actions">
              <PillBtn icon="trash" tone="white" onClick={() => setKnock(true)}>
                Take this house away
              </PillBtn>
            </div>
          )}
        </div>
      </div>
      <div className="mhs-studio__top">
        <RoundBtn icon="undo" label="Undo" disabled={!undo.length} onClick={() => {
          const prev = undo[undo.length - 1];
          if (!prev) return;
          setUndo((u) => u.slice(0, -1));
          g.update((w) => updateHouse(w, houseId, () => prev));
        }} />
        <PillBtn icon="check" tone="green" sfx="yay" onClick={() => g.go(back)}>
          Done
        </PillBtn>
      </div>
      {knock && (
        <Dialog onClose={() => setKnock(false)}>
          <h2>Take this house away?</h2>
          <p>The house and all the furniture inside will disappear, and the lot will be empty again. Nobody lives here, so no friends will move.</p>
          <div className="mhs-dialog__row">
            <PillBtn tone="green" icon="heart" onClick={() => setKnock(false)}>
              Keep it
            </PillBtn>
            <HoldButton
              label="Take away"
              onConfirm={() => {
                g.update((w) => removeHouse(w, houseId));
                g.go({ name: 'street', focusX: house.plot });
              }}
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}
