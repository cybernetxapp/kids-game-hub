import { useEffect, useRef, useState } from 'react';
import { PERSONALITIES, RARITY, SPECIES_BY_ID, STAGE_NAMES, growthNeeded, type Stage } from '../data/dragons';
import { HABITAT_CAPACITY } from '../data/buildings';
import { HABITAT_BY_TYPE, elementOf } from '../data/elements';
import { islandById, type IslandId } from '../data/islands';
import { FOODS, type FoodId } from '../data/resources';
import * as L from '../engine/logic';
import type { LdiSave } from '../engine/state';
import { HOP_TIME, drawDragon, dragonHeight, dragonScale, flightHeight, hop, type DragonPose } from '../render/dragonArt';
import { DragonPic, ResIcon, Stars } from './art';
import { Icon, type IconName } from './icons';
import { Bar, Btn, ElementBadge, Panel } from './kit';
import { wishText } from './WishPanel';

export interface DragonActions {
  care(id: string, action: L.CareAction): void;
  feed(id: string, food: FoodId): void;
  rename(id: string): void;
  favourite(id: string): void;
  move(id: string, island: IslandId | null, siteId: string | null): void;
  visit(id: string): void;
  photo(id: string, dataUrl: string): void;
  wish(): void;
}

const CARE: { action: L.CareAction; label: string; icon: IconName }[] = [
  { action: 'pet', label: 'Pet', icon: 'heart' },
  { action: 'play', label: 'Play', icon: 'ball' },
  { action: 'dance', label: 'Dance', icon: 'music' },
  { action: 'jump', label: 'Jump', icon: 'jump' },
  { action: 'fly', label: 'Fly', icon: 'wing' },
  { action: 'sleep', label: 'Nap', icon: 'moon' },
  { action: 'stretch', label: 'Stretch', icon: 'stretch' },
  { action: 'special', label: 'Magic', icon: 'magic' },
];

const ACTION_TIME = 3.2;

/** Four bouncy hops, then standing still (the portrait's jump). */
function hops(k: number): Partial<DragonPose> {
  if (k >= HOP_TIME * 4) return { happy: 0.8 };
  const h = hop(k);
  return { lift: h.z * 0.16, squash: h.squash, happy: 0.8 };
}

/** Pose for the big portrait while an action plays. */
function poseFor(action: string | null, since: number, canFly: boolean): (t: number) => Partial<DragonPose> {
  return (t) => {
    const k = t - since;
    if (!action || k > ACTION_TIME) return { look: Math.sin(t * 0.7) * 0.3, blink: t % 4 > 3.85 };
    switch (action) {
      case 'pet':
        return { happy: 1, blink: true };
      case 'feed':
        return { eat: 1, happy: 0.4 };
      case 'play':
        return { happy: 1, squash: Math.sin(k * 9) * 0.7, walk: 1 };
      case 'dance':
        return { happy: 1, look: Math.sin(k * 8) * 0.7, squash: Math.sin(k * 16) * 0.3 };
      case 'jump':
        return hops(k);
      case 'fly': {
        if (!canFly) return hops(k);
        const h = flightHeight(k, ACTION_TIME);
        return { fly: Math.min(1, h * 3), lift: h * (0.15 + Math.sin(k * 5) * 0.02), happy: 0.5 };
      }
      case 'sleep':
        return { sleep: 1 };
      case 'stretch':
        return { stretch: Math.sin(Math.min(1, k / 1.2) * Math.PI * 0.5) };
      case 'special':
        return { breath: 1, look: 0.3 };
      default:
        return {};
    }
  };
}

export function DragonPanel({ save, id, actions, onClose, calm }: { save: LdiSave; id: string; actions: DragonActions; onClose: () => void; calm: boolean }) {
  const d = L.dragonById(save, id);
  const [action, setAction] = useState<{ name: string; at: number } | null>(null);
  const [feeding, setFeeding] = useState(false);
  const [moving, setMoving] = useState(false);
  const [flash, setFlash] = useState(false);
  const start = useRef(performance.now());
  // "+16" floats up beside the growth bar, so children see what each treat and cuddle did
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null);
  const seen = useRef({ id, stage: d?.stage ?? 0, xp: d?.xp ?? 0 });
  const xp = d?.xp ?? 0;
  const stage = d?.stage ?? 0;
  useEffect(() => {
    const was = seen.current;
    seen.current = { id, stage, xp };
    if (was.id === id && was.stage === stage && xp > was.xp) setGain((g) => ({ n: Math.round(xp - was.xp), key: (g?.key ?? 0) + 1 }));
    else if (was.id !== id || was.stage !== stage) setGain(null);
  }, [id, stage, xp]);
  if (!d) return null;
  const sp = SPECIES_BY_ID.get(d.species)!;
  const el = elementOf(sp.element);
  const need = growthNeeded(sp, d.stage);
  const t = () => Math.max(0, (performance.now() - start.current) / 1000);
  const play = (name: string) => setAction({ name, at: t() });
  const homeName = d.home ? `${L.siteName(d.home.island, d.home.site, save)} on ${islandById(d.home.island).name}` : 'The meadow (no habitat yet)';
  const hab = HABITAT_BY_TYPE.get(el.habitat)!;

  const takePhoto = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 240;
      c.height = 180;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const g = ctx.createLinearGradient(0, 0, 0, 180);
      g.addColorStop(0, el.colors.light);
      g.addColorStop(1, el.colors.main);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 240, 180);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(120, 160, 110, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      const unit = 130 / Math.max(90, dragonHeight(sp, 2) * dragonScale(sp, 2));
      ctx.translate(112, 160);
      ctx.scale(unit * dragonScale(sp, d.stage), unit * dragonScale(sp, d.stage));
      drawDragon(ctx, sp, { t: t(), stage: d.stage as Stage, happy: 1 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 16px Fredoka, sans-serif';
      ctx.fillText(d.name, 10, 22);
      actions.photo(id, c.toDataURL('image/jpeg', 0.72));
      setFlash(true);
      window.setTimeout(() => setFlash(false), 450);
      play('pet');
    } catch {
      /* camera is just for fun */
    }
  };

  // habitats this dragon could move into
  const homes: { island: IslandId; siteId: string; free: number; here: boolean }[] = [];
  for (const i of L.unlockedIslands(save)) {
    for (const [sid, st] of Object.entries(save.islands[i].sites)) {
      if (!st.habitat || !L.habitatAccepts(st.habitat, d)) continue;
      const here = d.home?.island === i && d.home.site === sid;
      homes.push({ island: i, siteId: sid, free: HABITAT_CAPACITY[st.level] - L.residents(save, i, sid).length, here });
    }
  }

  return (
    <Panel
      title={
        <span className="ldi-dname">
          {d.name}
          <button type="button" className="ldi-round ldi-round--small" onClick={() => actions.rename(id)} aria-label="Rename">
            <Icon name="pencil" size={16} />
          </button>
        </span>
      }
      subtitle={sp.name}
      onClose={onClose}
      className="ldi-panel--dragon"
      wide
    >
      {save.wish?.dragon === id && (
        <button type="button" className="ldi-wishbar" onClick={actions.wish}>
          <Icon name="heart" size={20} /> {wishText(save)} <span>Help</span>
        </button>
      )}
      <div className="ldi-dgrid">
      <div className="ldi-dgrid__col">
      <div className={`ldi-portrait${flash ? ' is-flash' : ''}`} style={{ background: `radial-gradient(circle at 50% 70%, ${el.colors.light}, ${el.colors.main})` }}>
        <DragonPic species={d.species} stage={d.stage as Stage} size={200} animate={!calm || !!action} pose={poseFor(action?.name ?? null, action?.at ?? -10, sp.flies && d.stage > 0)} />
        <button type="button" className={`ldi-favbtn${d.favourite ? ' is-on' : ''}`} onClick={() => actions.favourite(id)} aria-pressed={d.favourite} aria-label={d.favourite ? 'Favourite' : 'Make favourite'}>
          <Icon name={d.favourite ? 'heart' : 'heart'} size={26} />
        </button>
      </div>
      <div className="ldi-row ldi-row--wrap">
        <ElementBadge element={sp.element} />
        <span className="ldi-rarity" style={{ color: RARITY[sp.rarity].color }}>
          <Stars n={RARITY[sp.rarity].stars} color={RARITY[sp.rarity].color} /> {RARITY[sp.rarity].label}
        </span>
        <span className="ldi-tag">{PERSONALITIES[d.personality].label}</span>
      </div>
      <div className="ldi-box">
        <div className="ldi-row ldi-row--space">
          <strong>{STAGE_NAMES[d.stage]} dragon</strong>
          {d.stage < 2 ? <small>Next: {STAGE_NAMES[d.stage + 1]}</small> : <small>All grown up!</small>}
        </div>
        {d.stage < 2 && (
          <div className="ldi-grow">
            <Bar value={d.xp} max={need} color="#FF8FB1" label="Growing up" />
            {gain && (
              <span key={gain.key} className="ldi-grow__gain" aria-live="polite">
                +{gain.n}
              </span>
            )}
          </div>
        )}
        {d.stage < 2 && <p className="ldi-hint">Feed and play to help {d.name} grow. Favourite foods count double!</p>}
      </div>
      <p className="ldi-hint">{PERSONALITIES[d.personality].text}</p>
      </div>
      <div className="ldi-dgrid__col">
      <div className="ldi-care">
        <button type="button" className="ldi-care__btn ldi-care__btn--feed" onClick={() => setFeeding((f) => !f)} aria-expanded={feeding}>
          <Icon name="food" size={26} />
          <span>Feed</span>
        </button>
        {CARE.map((c) => (
          <button
            key={c.action}
            type="button"
            className="ldi-care__btn"
            onClick={() => {
              actions.care(id, c.action);
              play(c.action);
            }}
          >
            <Icon name={c.icon} size={26} />
            <span>{c.label}</span>
          </button>
        ))}
        <button type="button" className="ldi-care__btn" onClick={takePhoto}>
          <Icon name="camera" size={26} />
          <span>Photo</span>
        </button>
      </div>
      {feeding && (
        <div className="ldi-pick">
          <h4>Pick a treat</h4>
          <div className="ldi-seeds">
            {FOODS.filter((f) => (save.res[f.id] ?? 0) > 0).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`ldi-seed${L.isFavouriteFood(d, f.id) ? ' is-fav' : ''}`}
                onClick={() => {
                  actions.feed(id, f.id);
                  play('feed');
                }}
              >
                <ResIcon id={f.id} size={34} />
                <strong>{f.name}</strong>
                <small>You have {save.res[f.id]}</small>
                {L.isFavouriteFood(d, f.id) && (
                  <span className="ldi-seed__fav">
                    <Icon name="heart" size={12} /> Favourite!
                  </span>
                )}
              </button>
            ))}
            {!FOODS.some((f) => (save.res[f.id] ?? 0) > 0) && <p className="ldi-note">No food yet. Grow some on the farm or pick berries around the island!</p>}
          </div>
        </div>
      )}
      <div className="ldi-box">
        <p className="ldi-box__text">
          <Icon name="home" size={16} /> {homeName}
        </p>
        <p className="ldi-hint">
          Lives in a {hab.name}. {el.ability}
        </p>
        <div className="ldi-row">
          <Btn kind="soft" icon="move" small onClick={() => setMoving((m) => !m)}>
            Move home
          </Btn>
          <Btn kind="soft" icon="eye" small onClick={() => actions.visit(id)}>
            Visit
          </Btn>
        </div>
        {moving && (
          <div className="ldi-pick">
            <h4>Where should {d.name} live?</h4>
            {homes.length === 0 && <p className="ldi-note">Build a {hab.name} first. Tap an empty plot with a + sign!</p>}
            <div className="ldi-homes">
              {homes.map((h) => (
                <button
                  key={`${h.island}-${h.siteId}`}
                  type="button"
                  className={`ldi-home${h.here ? ' is-here' : ''}`}
                  disabled={h.here || h.free <= 0}
                  onClick={() => {
                    actions.move(id, h.island, h.siteId);
                    setMoving(false);
                  }}
                >
                  <strong>{L.siteName(h.island, h.siteId, save)}</strong>
                  <small>{islandById(h.island).name}</small>
                  <small>{h.here ? 'Lives here now' : h.free > 0 ? `${h.free} space${h.free > 1 ? 's' : ''} free` : 'Full'}</small>
                </button>
              ))}
              {d.home && (
                <button
                  type="button"
                  className="ldi-home"
                  onClick={() => {
                    actions.move(id, null, null);
                    setMoving(false);
                  }}
                >
                  <strong>The meadow</strong>
                  <small>Relax by the Old Nest</small>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
      </div>
    </Panel>
  );
}
