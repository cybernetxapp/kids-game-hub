import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACC_SLOT_NAMES, BY_CAT, isWorn, randomOutfit, sameOutfit, takeOff, wear } from '../character/catalog';
import { Character, CharacterPicture } from '../character/Character';
import { BROWS, EYE_SHAPES, FACE_ART, FACE_SHAPES, MOUTHS, NOSES } from '../character/face';
import { HAIRSTYLES } from '../character/hair';
import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from '../character/palette';
import { NAME_IDEAS, PERSONALITIES, randomLook } from '../character/random';
import type { AccSlot, Anim, Appearance, ClothCat, Expression, Garment, Outfit, Personality } from '../character/types';
import { ACC_SLOTS } from '../character/types';
import { useGame, type Screen, type StudioTab } from '../state/context';
import { MAX_FAVORITES, MAX_RESIDENTS, NAME_MAX, type House } from '../state/types';
import { addFavorite, defaultOutfit, emptyHouses, freePlots, houseLabel, newHouse, newResident, updateResident } from '../state/world';
import { HouseArt, HouseDefs } from '../world/exterior';
import { Icon, type IconName } from './icons';
import { Dialog, Keyboard, PillBtn, RoundBtn } from './kit';

interface Draft {
  look: Appearance;
  outfit: Outfit;
  name: string;
  personality: Personality;
}

const TABS: { id: StudioTab; icon: IconName; label: string; group: 'look' | 'clothes' | 'me' }[] = [
  { id: 'skin', icon: 'skin', label: 'Skin & face shape', group: 'look' },
  { id: 'hair', icon: 'hair', label: 'Hair', group: 'look' },
  { id: 'eyes', icon: 'eye', label: 'Eyes', group: 'look' },
  { id: 'face', icon: 'mouth', label: 'Smile & cheeks', group: 'look' },
  { id: 'tops', icon: 'shirt', label: 'Tops', group: 'clothes' },
  { id: 'bottoms', icon: 'hanger', label: 'Bottoms', group: 'clothes' },
  { id: 'dresses', icon: 'sparkle', label: 'Dresses', group: 'clothes' },
  { id: 'outer', icon: 'hanger', label: 'Coats & jackets', group: 'clothes' },
  { id: 'shoes', icon: 'walk', label: 'Shoes', group: 'clothes' },
  { id: 'acc', icon: 'star', label: 'Accessories', group: 'clothes' },
  { id: 'special', icon: 'party', label: 'Costumes', group: 'clothes' },
  { id: 'saved', icon: 'heart', label: 'Saved outfits', group: 'clothes' },
  { id: 'name', icon: 'name', label: 'Name & personality', group: 'me' },
];

const TAB_CAT: Partial<Record<StudioTab, ClothCat>> = { tops: 'top', bottoms: 'bottom', dresses: 'dress', outer: 'outer', shoes: 'shoes', acc: 'acc', special: 'special' };

/** Region of the body to show on clothing tiles. */
const TILE_VIEW: Record<string, string> = {
  top: '-80 -200 160 130',
  bottom: '-80 -130 160 140',
  dress: '-90 -200 180 210',
  special: '-110 -330 220 340',
  outer: '-90 -200 180 170',
  shoes: '-45 -60 90 70',
  head: '-95 -360 190 210',
  face: '-70 -270 140 100',
  ears: '-75 -280 150 120',
  neck: '-60 -200 120 80',
  wrist: '-80 -140 160 80',
  bag: '-60 -150 140 110',
  waist: '-60 -140 120 60',
  portrait: '-100 -345 200 205',
  full: '-130 -380 260 390',
};

// ---- Tile pictures ------------------------------------------------------------------------

interface MiniProps {
  look: Appearance;
  outfit: Outfit;
  view: string;
  expression?: Expression;
}

const Mini = memo(function Mini({ look, outfit, view, expression }: MiniProps) {
  return (
    <svg className="mhs-tile__pic mhs-static" viewBox={view} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <Character look={look} outfit={outfit} anim="none" expression={expression} />
    </svg>
  );
}, sameMini);

/**
 * Tiles are given a freshly made look and outfit every time, so compare what's in them. Without
 * this, all 30 little people were redrawn several times on every tap.
 */
function sameMini(a: MiniProps, b: MiniProps) {
  if (a.view !== b.view || a.expression !== b.expression) return false;
  if (a.look !== b.look && (Object.keys(a.look) as (keyof Appearance)[]).some((k) => a.look[k] !== b.look[k])) return false;
  return a.outfit === b.outfit || sameOutfit(a.outfit, b.outfit);
}

function Tile({ selected, onClick, label, children, className }: { selected?: boolean; onClick: () => void; label: string; children: ReactNode; className?: string }) {
  return (
    <button type="button" role="option" aria-selected={!!selected} aria-label={label} title={label} className={`mhs-tile${selected ? ' is-on' : ''}${className ? ` ${className}` : ''}`} onClick={onClick}>
      {children}
      {selected && (
        <span className="mhs-tile__tick">
          <Icon name="check" />
        </span>
      )}
    </button>
  );
}

function Swatches({ items, value, onPick, label, round = true }: { items: { id: string; hex: string; name: string }[]; value: string; onPick: (id: string) => void; label: string; round?: boolean }) {
  return (
    <div className="mhs-swatches" role="listbox" aria-label={label}>
      {items.map((s) => (
        <button
          key={s.id}
          type="button"
          role="option"
          aria-selected={s.id === value}
          aria-label={s.name}
          title={s.name}
          className={`mhs-swatch${round ? '' : ' is-square'}${s.id === value ? ' is-on' : ''}${s.id === 'rainbow' ? ' is-rainbow' : ''}`}
          style={{ background: s.hex }}
          onClick={() => onPick(s.id)}
        />
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mhs-sec">
      <h3 className="mhs-sec__title">{title}</h3>
      {children}
    </section>
  );
}

// ---- Studio --------------------------------------------------------------------------------

export function Studio({ residentId, initialTab, back }: { residentId: string | null; initialTab?: StudioTab; back: Screen }) {
  const g = useGame();
  const existing = residentId ? g.world.residents.find((r) => r.id === residentId) : undefined;
  const [draft, setDraft] = useState<Draft>(() =>
    existing
      ? { look: existing.look, outfit: existing.outfit, name: existing.name, personality: existing.personality }
      : { look: randomLook(), outfit: defaultOutfit(), name: '', personality: 'cheerful' },
  );
  const [tab, setTab] = useState<StudioTab>(initialTab ?? (existing ? 'tops' : 'skin'));
  const [accSlot, setAccSlot] = useState<AccSlot>('head');
  const [history, setHistory] = useState<Draft[]>([]);
  const [react, setReact] = useState<{ anim: Anim; expr: Expression } | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [moveIn, setMoveIn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  /** saved outfit whose ✕ has been tapped once */
  const [forget, setForget] = useState<string | null>(null);
  const reactTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => {
    clearTimeout(reactTimer.current);
    clearTimeout(bubbleTimer.current);
  }, []);

  const favorites = existing ? g.world.residents.find((r) => r.id === existing.id)?.favorites ?? [] : [];

  const doReact = (anim: Anim, expr: Expression, ms = 900) => {
    if (g.calm) return;
    clearTimeout(reactTimer.current);
    setReact({ anim, expr });
    reactTimer.current = setTimeout(() => setReact(null), ms);
  };
  const say = (text: string) => {
    clearTimeout(bubbleTimer.current);
    setBubble(text);
    bubbleTimer.current = setTimeout(() => setBubble(null), 2200);
  };

  /** Apply a change, remember the previous state for Undo, and save live when editing. */
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const change = (fn: (d: Draft) => Draft, kind: 'look' | 'clothes' | 'name' = 'look') => {
    const d = draftRef.current;
    const next = fn(d);
    // Tapping what's already chosen isn't a change, so it mustn't use up an Undo.
    if (next.name === d.name && next.personality === d.personality && JSON.stringify(next.look) === JSON.stringify(d.look) && sameOutfit(next.outfit, d.outfit)) {
      if (kind !== 'name') g.sfx('tap');
      return;
    }
    draftRef.current = next;
    setHistory((h) => [...h.slice(-29), d]);
    setDraft(next);
    if (existing) g.update((w) => updateResident(w, existing.id, (r) => ({ ...r, look: next.look, outfit: next.outfit, name: next.name.trim() || r.name, personality: next.personality })));
    if (kind === 'clothes') {
      g.sfx('swap');
      doReact('twirl', 'happy', 900);
    } else if (kind === 'look') {
      g.sfx('sparkle');
      doReact('none', 'wink', 700);
    }
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setDraft(prev);
    if (existing) g.update((w) => updateResident(w, existing.id, (r) => ({ ...r, look: prev.look, outfit: prev.outfit, name: prev.name.trim() || r.name, personality: prev.personality })));
  };

  const setLook = <K extends keyof Appearance>(k: K, val: Appearance[K]) => change((d) => ({ ...d, look: { ...d.look, [k]: val } }));
  const setOutfit = (o: Outfit) => change((d) => ({ ...d, outfit: o }), 'clothes');

  const pers = PERSONALITIES.find((p) => p.id === draft.personality) ?? PERSONALITIES[0];
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current?.querySelector('.is-on')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [tab]);

  const finish = () => {
    if (!draft.name.trim()) {
      setTab('name');
      say('What is my name?');
      g.sfx('hello');
      return;
    }
    if (existing) {
      g.sfx('yay');
      g.go(back);
    } else {
      setMoveIn(true);
    }
  };

  const pickHouse = (house: House | null, plot?: number) => {
    const plotNum = house?.plot ?? plot ?? 0;
    g.update((w) => {
      let world = w;
      let h = house;
      if (!h) {
        h = newHouse(plotNum, plotNum + w.houses.length);
        world = { ...world, houses: [...world.houses, h] };
      }
      const r = newResident(draft.name.trim().slice(0, NAME_MAX), draft.look, draft.outfit, draft.personality, h);
      return { ...world, residents: [...world.residents, r] };
    });
    g.sfx('build');
    g.go({ name: 'street', focusX: plotNum, celebrate: draft.name.trim() });
  };

  // ---- Panels ----------------------------------------------------------------------------

  const lookTile = (patch: Partial<Appearance>, view = TILE_VIEW.portrait, expr?: Expression) => <Mini look={{ ...draft.look, ...patch }} outfit={draft.outfit} view={view} expression={expr} />;

  const renderPanel = () => {
    switch (tab) {
      case 'skin':
        return (
          <>
            <Section title="Skin">
              <Swatches items={SKIN_TONES} value={draft.look.skin} onPick={(id) => setLook('skin', id)} label="Skin colour" />
            </Section>
            <Section title="Face shape">
              <div className="mhs-grid">
                {FACE_SHAPES.map((f) => (
                  <Tile key={f.id} label={f.name} selected={draft.look.faceShape === f.id} onClick={() => setLook('faceShape', f.id)}>
                    {lookTile({ faceShape: f.id })}
                  </Tile>
                ))}
              </div>
            </Section>
          </>
        );
      case 'hair':
        return (
          <>
            <Section title="Hair colour">
              <Swatches items={HAIR_COLORS} value={draft.look.hairColor} onPick={(id) => setLook('hairColor', id)} label="Hair colour" />
            </Section>
            <Section title="Hairstyle">
              <div className="mhs-grid">
                {HAIRSTYLES.map((h) => (
                  <Tile key={h.id} label={h.name} selected={draft.look.hair === h.id} onClick={() => setLook('hair', h.id)}>
                    {lookTile({ hair: h.id }, h.kind === 'long' || h.kind === 'fantasy' || h.kind === 'braids' ? '-110 -330 220 290' : TILE_VIEW.portrait)}
                  </Tile>
                ))}
              </div>
            </Section>
            <Section title="Magic tips">
              <Swatches items={[{ id: '', hex: '#FFFFFF', name: 'No tips' }, ...HAIR_COLORS.slice(8)]} value={draft.look.hairTips} onPick={(id) => setLook('hairTips', id)} label="Hair tips colour" />
            </Section>
          </>
        );
      case 'eyes':
        return (
          <>
            <Section title="Eyes">
              <div className="mhs-grid">
                {EYE_SHAPES.map((e) => (
                  <Tile key={e.id} label={e.name} selected={draft.look.eyes === e.id} onClick={() => setLook('eyes', e.id)}>
                    {lookTile({ eyes: e.id }, TILE_VIEW.face)}
                  </Tile>
                ))}
              </div>
            </Section>
            <Section title="Eye colour">
              <Swatches items={EYE_COLORS} value={draft.look.eyeColor} onPick={(id) => setLook('eyeColor', id)} label="Eye colour" />
            </Section>
            <Section title="Eyebrows">
              <div className="mhs-grid mhs-grid--small">
                {BROWS.map((b) => (
                  <Tile key={b.id} label={b.name} selected={draft.look.brows === b.id} onClick={() => setLook('brows', b.id)}>
                    {lookTile({ brows: b.id }, TILE_VIEW.face)}
                  </Tile>
                ))}
              </div>
            </Section>
            <Section title="Eyelashes">
              <div className="mhs-grid mhs-grid--small">
                {[true, false].map((on) => (
                  <Tile key={String(on)} label={on ? 'Lashes' : 'No lashes'} selected={draft.look.lashes === on} onClick={() => setLook('lashes', on)}>
                    {lookTile({ lashes: on }, TILE_VIEW.face)}
                  </Tile>
                ))}
              </div>
            </Section>
          </>
        );
      case 'face':
        return (
          <>
            <Section title="Smile">
              <div className="mhs-grid mhs-grid--small">
                {MOUTHS.map((m) => (
                  <Tile key={m.id} label={m.name} selected={draft.look.mouth === m.id} onClick={() => setLook('mouth', m.id)}>
                    {lookTile({ mouth: m.id }, '-60 -240 120 80')}
                  </Tile>
                ))}
              </div>
            </Section>
            <Section title="Nose">
              <div className="mhs-grid mhs-grid--small">
                {NOSES.map((n) => (
                  <Tile key={n.id} label={n.name} selected={draft.look.nose === n.id} onClick={() => setLook('nose', n.id)}>
                    {lookTile({ nose: n.id }, '-50 -245 100 70')}
                  </Tile>
                ))}
              </div>
            </Section>
            <Section title="Cheeks">
              <div className="mhs-grid mhs-grid--small">
                {([0, 1, 2] as const).map((b) => (
                  <Tile key={b} label={['No blush', 'Soft blush', 'Rosy cheeks'][b]} selected={draft.look.blush === b} onClick={() => setLook('blush', b)}>
                    {lookTile({ blush: b, faceArt: 'none' }, TILE_VIEW.face)}
                  </Tile>
                ))}
                <Tile label="Freckles" selected={draft.look.freckles} onClick={() => setLook('freckles', !draft.look.freckles)}>
                  {lookTile({ freckles: true }, TILE_VIEW.face)}
                </Tile>
                <Tile label="Beauty mark" selected={draft.look.beautyMark !== 'none'} onClick={() => setLook('beautyMark', draft.look.beautyMark === 'none' ? 'cheek' : draft.look.beautyMark === 'cheek' ? 'chin' : 'none')}>
                  {lookTile({ beautyMark: draft.look.beautyMark === 'none' ? 'cheek' : draft.look.beautyMark }, TILE_VIEW.face)}
                </Tile>
              </div>
            </Section>
            <Section title="Face paint">
              <div className="mhs-grid mhs-grid--small">
                {FACE_ART.map((f) => (
                  <Tile key={f.id} label={f.name} selected={draft.look.faceArt === f.id} onClick={() => setLook('faceArt', f.id)}>
                    {lookTile({ faceArt: f.id }, TILE_VIEW.face)}
                  </Tile>
                ))}
              </div>
            </Section>
          </>
        );
      case 'saved':
        return (
          <>
            <div className="mhs-row-actions">
              <PillBtn
                icon="save"
                tone="pink"
                sfx="sparkle"
                disabled={!existing || favorites.length >= MAX_FAVORITES}
                onClick={() => {
                  if (!existing) return;
                  if (!favorites.some((f) => sameOutfit(f.outfit, draft.outfit))) g.update((w) => updateResident(w, existing.id, (r) => addFavorite({ ...r, outfit: draft.outfit })));
                  doReact('cheer', 'love', 1200);
                }}
              >
                Save this outfit
              </PillBtn>
            </div>
            {!existing && <p className="mhs-note">Finish making your friend first, then you can save outfits here.</p>}
            <div className="mhs-grid mhs-grid--tall">
              {favorites.map((f) => (
                <div key={f.id} className="mhs-fav">
                  <Tile label="Wear saved outfit" onClick={() => setOutfit(f.outfit)}>
                    <Mini look={draft.look} outfit={f.outfit} view={TILE_VIEW.full} />
                  </Tile>
                  <button
                    type="button"
                    className={`mhs-fav__x${forget === f.id ? ' is-sure' : ''}`}
                    aria-label={forget === f.id ? 'Yes, forget this outfit' : 'Forget this outfit'}
                    onClick={() => {
                      // the first tap asks, the second one does it: small fingers slip
                      if (forget !== f.id) {
                        g.sfx('tap');
                        setForget(f.id);
                        return;
                      }
                      setForget(null);
                      g.sfx('trash');
                      if (existing) g.update((w) => updateResident(w, existing.id, (r) => ({ ...r, favorites: r.favorites.filter((x) => x.id !== f.id) })));
                    }}
                  >
                    <Icon name={forget === f.id ? 'trash' : 'close'} />
                  </button>
                </div>
              ))}
            </div>
          </>
        );
      case 'name':
        return (
          <>
            <Section title="Name">
              <div className="mhs-namebox">
                <span className={`mhs-namebox__text${draft.name ? '' : ' is-empty'}`}>{draft.name || 'Type a name'}</span>
                <RoundBtn icon="dice" label="Pick a name for me" tone="yellow" size="s" sfx="pop" onClick={() => change((d) => ({ ...d, name: NAME_IDEAS[Math.floor(Math.random() * NAME_IDEAS.length)] }), 'name')} />
              </div>
              <Keyboard value={draft.name} max={NAME_MAX} onChange={(v) => change((d) => ({ ...d, name: v }), 'name')} />
            </Section>
            <Section title="Personality">
              <div className="mhs-pers">
                {PERSONALITIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`mhs-pers__card${draft.personality === p.id ? ' is-on' : ''}`}
                    style={{ ['--pc' as string]: p.color }}
                    aria-pressed={draft.personality === p.id}
                    onClick={() => {
                      change((d) => ({ ...d, personality: p.id }), 'name');
                      g.sfx('hello');
                      say(p.hello[0]);
                      doReact(p.id === 'sporty' ? 'jump' : p.id === 'silly' ? 'laugh' : p.id === 'shy' ? 'none' : 'wave', p.id === 'shy' ? 'shy' : p.id === 'dreamy' ? 'love' : 'happy', 1200);
                    }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </Section>
          </>
        );
      default: {
        const cat = TAB_CAT[tab]!;
        let items = BY_CAT[cat];
        if (cat === 'acc') items = items.filter((i) => i.slot === accSlot);
        const worn = items.map((i) => ({ i, w: isWorn(draft.outfit, i) })).find((x) => x.w);
        const view = (it: Garment) => TILE_VIEW[cat === 'acc' ? it.slot! : cat] ?? TILE_VIEW.full;
        const removeLabel = cat === 'acc' ? `No ${ACC_SLOT_NAMES[accSlot].toLowerCase()}` : 'Take off';
        const anyWorn = cat === 'acc' ? !!draft.outfit.acc[accSlot] : cat === 'top' ? !!draft.outfit.top : cat === 'bottom' ? !!draft.outfit.bottom : !!draft.outfit[cat as 'dress' | 'shoes' | 'outer' | 'special'];
        return (
          <>
            {cat === 'acc' && (
              <div className="mhs-chips" role="tablist" aria-label="Accessory type">
                {ACC_SLOTS.map((s) => (
                  <button key={s} type="button" role="tab" aria-selected={accSlot === s} className={`mhs-chip${accSlot === s ? ' is-on' : ''}`} onClick={() => setAccSlot(s)}>
                    {ACC_SLOT_NAMES[s]}
                  </button>
                ))}
              </div>
            )}
            {worn && worn.i.variants.length > 1 && (
              <Section title="Colours">
                <div className="mhs-swatches" role="listbox" aria-label="Colour">
                  {worn.i.variants.map(([c, a], vi) => (
                    <button
                      key={vi}
                      type="button"
                      role="option"
                      aria-selected={worn.w!.v === vi}
                      aria-label={`Colour ${vi + 1}`}
                      className={`mhs-swatch is-duo${worn.w!.v === vi ? ' is-on' : ''}`}
                      style={{ background: `linear-gradient(135deg, ${c} 0 62%, ${a} 62% 100%)` }}
                      onClick={() => setOutfit(wear(draft.outfit, worn.i, vi))}
                    />
                  ))}
                </div>
              </Section>
            )}
            <div className="mhs-grid">
              <Tile label={removeLabel} selected={!anyWorn} onClick={() => setOutfit(worn ? takeOff(draft.outfit, worn.i) : draft.outfit)} className="mhs-tile--none">
                <span className="mhs-tile__none">
                  <Icon name="close" />
                </span>
              </Tile>
              {items.map((it) => {
                const w = isWorn(draft.outfit, it);
                const preview = wear(draft.outfit, it, w?.v ?? 0);
                return (
                  <Tile key={it.id} label={it.name} selected={!!w} onClick={() => setOutfit(w ? takeOff(draft.outfit, it) : wear(draft.outfit, it, 0))}>
                    <Mini look={draft.look} outfit={preview} view={view(it)} />
                  </Tile>
                );
              })}
            </div>
          </>
        );
      }
    }
  };

  const anim: Anim = react?.anim ?? 'idle';
  const expr: Expression = react?.expr ?? 'happy';

  return (
    <div className="mhs-studio mhs-screen-in">
      <div className="mhs-studio__stage">
        <div className="mhs-studio__spot" />
        <button
          type="button"
          className="mhs-studio__char"
          aria-label={`${draft.name || 'Your friend'} — tap to say hello`}
          onClick={() => {
            const opts: [Anim, Expression][] = [
              ['dance', 'happy'],
              ['laugh', 'laugh'],
              ['wave', 'happy'],
              ['jump', 'surprised'],
              ['spin', 'love'],
            ];
            const [a, e] = opts[Math.floor(Math.random() * opts.length)];
            g.sfx(a === 'laugh' ? 'giggle' : 'hello');
            say(pers.hello[Math.floor(Math.random() * pers.hello.length)]);
            doReact(a, e, 1600);
          }}
        >
          <CharacterPicture look={draft.look} outfit={draft.outfit} anim={anim} expression={expr} />
        </button>
        {bubble && <div className="mhs-bubble mhs-bubble--studio">{bubble}</div>}
        <div className="mhs-studio__name">{draft.name || (existing ? existing.name : 'New friend')}</div>
        <div className="mhs-studio__tools">
          <RoundBtn
            icon="dice"
            label={tab === 'skin' || tab === 'hair' || tab === 'eyes' || tab === 'face' ? 'Surprise look' : 'Surprise outfit'}
            tone="yellow"
            sfx="sparkle"
            onClick={() => {
              const lookTabs: StudioTab[] = ['skin', 'hair', 'eyes', 'face', 'name'];
              if (lookTabs.includes(tab)) change((d) => ({ ...d, look: randomLook() }));
              else change((d) => ({ ...d, outfit: randomOutfit() }), 'clothes');
              doReact('spin', 'love', 900);
            }}
          />
          <RoundBtn icon="undo" label="Undo" tone="white" disabled={!history.length} onClick={undo} />
        </div>
      </div>

      <div className="mhs-studio__panel">
        <div className="mhs-tabs" role="tablist" aria-label="What to change" ref={tabsRef}>
          {TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-label={t.label}
              title={t.label}
              className={`mhs-tab mhs-tab--${t.group}${tab === t.id ? ' is-on' : ''}${i > 0 && TABS[i - 1].group !== t.group ? ' is-gap' : ''}`}
              onClick={() => {
                g.sfx('tap');
                setForget(null);
                setTab(t.id);
              }}
            >
              <TabPic tab={t.id} look={draft.look} />
              <span className="mhs-tab__label">{t.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
        <div className="mhs-studio__options" key={tab + accSlot}>
          {renderPanel()}
        </div>
      </div>

      <div className="mhs-studio__top">
        <RoundBtn icon={existing ? 'back' : 'close'} label={existing ? 'Back' : 'Stop'} onClick={() => (existing ? g.go(back) : setLeaving(true))} />
        <PillBtn icon="check" tone="green" sfx={null} onClick={finish}>
          {existing ? 'Done' : 'Move in!'}
        </PillBtn>
      </div>

      {leaving && (
        <Dialog onClose={() => setLeaving(false)}>
          <h2>Stop making this friend?</h2>
          <p>Your new friend won’t be saved.</p>
          <div className="mhs-dialog__row">
            <PillBtn tone="white" icon="back" onClick={() => setLeaving(false)}>
              Keep going
            </PillBtn>
            <PillBtn tone="pink" icon="close" onClick={() => g.go(back)}>
              Stop
            </PillBtn>
          </div>
        </Dialog>
      )}

      {moveIn && <MoveIn name={draft.name.trim()} onPick={pickHouse} onClose={() => setMoveIn(false)} />}
    </div>
  );
}

/** Little picture on each tab. */
function TabPic({ tab, look }: { tab: StudioTab; look: Appearance }) {
  const icon = TABS.find((t) => t.id === tab)!.icon;
  if (tab === 'skin') return <span className="mhs-tab__dot" style={{ background: SKIN_TONES.find((s) => s.id === look.skin)?.hex }} />;
  if (tab === 'hair') return <span className="mhs-tab__dot" style={{ background: look.hairColor === 'rainbow' ? 'linear-gradient(90deg,#FF8A8A,#FFE97A,#8FE39B,#7EC8FF,#B99BFF)' : HAIR_COLORS.find((s) => s.id === look.hairColor)?.hex }} />;
  return <Icon name={icon} />;
}

/** Choose (or build) a house for a new resident. */
function MoveIn({ name, onPick, onClose }: { name: string; onPick: (h: House | null, plot?: number) => void; onClose: () => void }) {
  const g = useGame();
  const empty = emptyHouses(g.world);
  const plots = freePlots(g.world);
  const full = g.world.residents.length >= MAX_RESIDENTS;
  const preview = useMemo(() => (plots.length ? newHouse(plots[0], plots[0] + g.world.houses.length) : null), [plots, g.world.houses.length]);
  return (
    <Dialog onClose={onClose} className="mhs-dialog--wide">
      <h2>Where will {name} live?</h2>
      {full ? (
        <p>Your street is full of friends! Say goodbye to someone to make room.</p>
      ) : (
        <div className="mhs-movein">
          {empty.map((h) => (
            <button key={h.id} type="button" className="mhs-movein__house" onClick={() => onPick(h)} aria-label={`Move into ${houseLabel(g.world, h)}`}>
              <svg viewBox="-240 -420 480 470" aria-hidden="true">
                <HouseDefs />
                <HouseArt ext={h.ext} garden={false} />
              </svg>
              <span>{h.name || 'Empty house'}</span>
            </button>
          ))}
          {preview && (
            <button type="button" className="mhs-movein__house is-new" onClick={() => onPick(null, plots[0])} aria-label="Build a brand new house">
              <svg viewBox="-240 -420 480 470" aria-hidden="true" className="mhs-ghost">
                <HouseDefs />
                <HouseArt ext={preview.ext} garden={false} />
              </svg>
              <span>
                <Icon name="plus" /> Build a new house
              </span>
            </button>
          )}
          {!empty.length && !preview && <p>There’s no room left on the street.</p>}
        </div>
      )}
      <div className="mhs-dialog__row">
        <PillBtn tone="white" icon="back" onClick={onClose}>
          Back
        </PillBtn>
      </div>
    </Dialog>
  );
}
