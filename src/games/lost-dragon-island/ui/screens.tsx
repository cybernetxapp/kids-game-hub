import { useState } from 'react';
import { DECOR_BY_ID } from '../data/decorations';
import { PERSONALITIES, RARITY, SPECIES, SPECIES_BY_ID, STAGE_NAMES, type Stage } from '../data/dragons';
import { ELEMENTS, HABITAT_BY_TYPE, elementOf, type ElementId } from '../data/elements';
import { ISLANDS, islandById, type IslandDef, type IslandId } from '../data/islands';
import { STORIES } from '../data/stories';
import { FOOD_BY_ID, bagEntries, resourceName } from '../data/resources';
import * as L from '../engine/logic';
import type { DecorState, LdiSave } from '../engine/state';
import { mulberry32, shade } from '../render/color';
import { drawBuilding } from '../render/buildingArt';
import { drawDragon } from '../render/dragonArt';
import { drawEgg } from '../render/eggArt';
import { ArtCanvas, CostList, DecorPic, DragonPic, EggPic, ResIcon, Stars } from './art';
import { Icon } from './icons';
import { Bar, Btn, DragonChip, ElementBadge, Panel, Toggle, elementInk } from './kit';

// =================================================================================================
// Dragon Book
// =================================================================================================

export function BookPanel({ save, onClose, onOpenDragon, focus }: { save: LdiSave; onClose: () => void; onOpenDragon: (id: string) => void; focus?: string | null }) {
  const [tab, setTab] = useState<'book' | 'mine'>('book');
  const [el, setEl] = useState<ElementId | 'all'>('all');
  const [pick, setPick] = useState<string | null>(focus ?? null);
  const [favOnly, setFavOnly] = useState(false);
  const discovered = new Set(save.species);
  const list = SPECIES.filter((s) => el === 'all' || s.element === el);

  if (pick) {
    const sp = SPECIES_BY_ID.get(pick)!;
    const known = discovered.has(sp.id);
    const mine = save.dragons.filter((d) => d.species === sp.id);
    const e = elementOf(sp.element);
    return (
      <Panel title={known ? sp.name : 'Undiscovered dragon'} onClose={onClose} wide subtitle={known ? `${e.name} dragon` : 'Still a mystery...'}>
        <button type="button" className="ldi-backlink" onClick={() => setPick(null)}>
          <Icon name="back" size={18} /> All dragons
        </button>
        <div className="ldi-bookdetail">
          <div className="ldi-bookdetail__stages" style={{ background: `linear-gradient(${e.colors.light}, ${shade(e.colors.light, -0.1)})` }}>
            {([0, 1, 2] as Stage[]).map((st) => (
              <figure key={st}>
                <DragonPic species={sp.id} stage={st} size={st === 2 ? 150 : 120} silhouette={known ? undefined : 'rgba(40,30,70,0.55)'} animate={known && st === 2} />
                <figcaption>{known ? STAGE_NAMES[st] : '?'}</figcaption>
              </figure>
            ))}
          </div>
          <div className="ldi-bookdetail__info">
            <div className="ldi-row ldi-row--wrap">
              <ElementBadge element={sp.element} />
              <span style={{ color: RARITY[sp.rarity].color }}>
                <Stars n={RARITY[sp.rarity].stars} color={RARITY[sp.rarity].color} /> {RARITY[sp.rarity].label}
              </span>
            </div>
            {known ? <p>{sp.text}</p> : <p className="ldi-note">You haven't met this dragon yet.</p>}
            <p className="ldi-hint">
              <Icon name="book" size={16} /> {L.speciesHint(save, sp)}
            </p>
            {known && (
              <>
                <p className="ldi-box__text">
                  <strong>Home:</strong> {HABITAT_BY_TYPE.get(e.habitat)!.name}
                </p>
                <p className="ldi-box__text">
                  <strong>Loves:</strong>{' '}
                  {e.favourites.map((f) => (
                    <span key={f} className="ldi-cost__item">
                      <ResIcon id={f} size={18} /> {FOOD_BY_ID.get(f)!.name}
                    </span>
                  ))}
                </p>
                <p className="ldi-box__text">
                  <strong>Usually:</strong> {sp.personalities.map((p) => PERSONALITIES[p].label).join(', ')}
                </p>
                <p className="ldi-box__text">
                  <strong>Helps by:</strong> {e.ability}
                </p>
                {L.buildingLevel(save, 'library') >= 2 && (
                  <p className="ldi-hint">
                    From the Library: {e.name} dragons {e.special}. They make {bagEntries(e.produces)
                      .map(([k]) => resourceName(k).toLowerCase())
                      .join(' and ')}{' '}
                    for the island.
                  </p>
                )}
              </>
            )}
            {mine.length > 0 && (
              <>
                <h3 className="ldi-box__title">Your {sp.name} dragons</h3>
                <div className="ldi-chiprow">
                  {mine.map((d) => (
                    <DragonChip key={d.id} d={d} onClick={() => onOpenDragon(d.id)} note={STAGE_NAMES[d.stage]} />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </Panel>
    );
  }

  const mine = save.dragons.filter((d) => !favOnly || d.favourite);
  return (
    <Panel title="Dragon Book" onClose={onClose} wide subtitle={`${save.species.length} / ${SPECIES.length} dragons discovered`}>
      <div className="ldi-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'book'} className={`ldi-tab${tab === 'book' ? ' is-on' : ''}`} onClick={() => setTab('book')}>
          <Icon name="book" size={18} /> All dragons
        </button>
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={`ldi-tab${tab === 'mine' ? ' is-on' : ''}`} onClick={() => setTab('mine')}>
          <Icon name="heart" size={18} /> My dragons ({save.dragons.length})
        </button>
      </div>
      {tab === 'book' ? (
        <>
          <div className="ldi-elpick">
            <button type="button" className={`ldi-elchip ldi-elchip--all${el === 'all' ? ' is-on' : ''}`} onClick={() => setEl('all')}>
              All
            </button>
            {ELEMENTS.map((e) => (
              <button key={e.id} type="button" className={`ldi-elchip${el === e.id ? ' is-on' : ''}`} style={{ background: e.colors.main, borderColor: e.colors.dark, color: elementInk(e.id), textShadow: elementInk(e.id) === '#fff' ? undefined : 'none' }} onClick={() => setEl(e.id)}>
                {e.name}
              </button>
            ))}
          </div>
          <div className="ldi-bookgrid">
            {list.map((s) => {
              const known = discovered.has(s.id);
              const owned = save.dragons.filter((d) => d.species === s.id).length;
              return (
                <button key={s.id} type="button" className={`ldi-bookcard${known ? '' : ' is-unknown'}`} onClick={() => setPick(s.id)} style={{ borderColor: RARITY[s.rarity].color }}>
                  <span className="ldi-bookcard__pic" style={{ background: known ? elementOf(s.element).colors.light : '#D8D4E8' }}>
                    <DragonPic species={s.id} stage={2} size={96} silhouette={known ? undefined : 'rgba(60,50,100,0.45)'} />
                  </span>
                  <strong>{known ? s.name : '???'}</strong>
                  <span className="ldi-bookcard__meta">
                    <span className="ldi-dot" style={{ background: elementOf(s.element).colors.main }} />
                    <Stars n={RARITY[s.rarity].stars} color={RARITY[s.rarity].color} />
                  </span>
                  {owned > 0 && <span className="ldi-bookcard__count">x{owned}</span>}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <Toggle label="Only favourites" on={favOnly} onChange={setFavOnly} />
          <div className="ldi-chiprow ldi-chiprow--wrap">
            {mine.map((d) => (
              <DragonChip key={d.id} d={d} onClick={() => onOpenDragon(d.id)} note={`${STAGE_NAMES[d.stage]}${d.home ? '' : ' • no home'}`} />
            ))}
          </div>
          {!mine.length && <p className="ldi-note">{favOnly ? 'Tap the heart on a dragon to make it a favourite.' : 'No dragons yet. Hatch your first egg!'}</p>}
        </>
      )}
    </Panel>
  );
}

// =================================================================================================
// Quest book
// =================================================================================================

export function QuestPanel({ save, onClose, onClaim, onGo }: { save: LdiSave; onClose: () => void; onClaim: (id: string) => void; onGo: (questId: string) => void }) {
  const active = L.activeQuests(save);
  return (
    <Panel title="Quest Book" onClose={onClose} subtitle={`${save.quests.length} quest${save.quests.length === 1 ? '' : 's'} finished`}>
      {active.map((q) => (
        <div key={q.quest.id} className={`ldi-quest${q.done ? ' is-done' : ''}`}>
          <div className="ldi-quest__head">
            <Icon name={q.done ? 'check' : 'scroll'} size={22} />
            <strong>{q.quest.title}</strong>
          </div>
          <p className="ldi-hint">{q.quest.hint}</p>
          <div className="ldi-row ldi-row--space">
            <Bar value={q.current} max={q.target} color={q.done ? '#7CC46B' : '#FFB300'} label="Progress" />
            <small>
              {q.current}/{q.target}
            </small>
          </div>
          <div className="ldi-row ldi-row--space">
            <span className="ldi-reward">
              Reward: {q.quest.reward.bag && <CostList cost={q.quest.reward.bag} small />}
              {q.quest.reward.eggs?.map((e, i) => (
                <span key={i} className="ldi-cost__item">
                  <EggPic species={e.species ?? SPECIES.find((s) => s.element === e.element)?.id ?? 'emberwing'} size={22} /> Egg
                </span>
              ))}
              {q.quest.reward.decor?.map((d) => (
                <span key={d} className="ldi-cost__item">
                  <DecorPic art={DECOR_BY_ID.get(d)!.art} color={DECOR_BY_ID.get(d)!.colors[0]} size={22} />
                </span>
              ))}
            </span>
            {q.done ? (
              <Btn kind="gold" icon="star" onClick={() => onClaim(q.quest.id)}>
                Collect!
              </Btn>
            ) : (
              (q.quest.focus || q.quest.island) && (
                <Btn kind="soft" small icon="eye" onClick={() => onGo(q.quest.id)}>
                  Show me
                </Btn>
              )
            )}
          </div>
        </div>
      ))}
      {!active.length && <p className="ldi-note">You've finished every quest. You're a true Dragon Keeper!</p>}
    </Panel>
  );
}

// =================================================================================================
// Island travel map
// =================================================================================================

function IslandArt({ island, size, locked, progress }: { island: IslandDef; size: number; locked: boolean; progress: number }) {
  return (
    <ArtCanvas
      width={size}
      height={size * 0.62}
      draw={(ctx, w, h, t) => {
        const th = island.theme;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, th.sea[0]);
        g.addColorStop(1, th.sea[1]);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const s = Math.min(w / 1700, h / 1150);
        ctx.translate(w / 2 - 800 * s, h / 2 - 560 * s);
        ctx.scale(s, s);
        const circles = island.regions.flatMap((r) => r.circles);
        ctx.fillStyle = th.cliff;
        for (const [x, y, r] of circles) {
          ctx.beginPath();
          ctx.ellipse(x, y + 30, r + 18, (r + 18) * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = th.sand;
        for (const [x, y, r] of circles) {
          ctx.beginPath();
          ctx.ellipse(x, y, r + 20, (r + 20) * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = locked ? th.withered : th.lush;
        for (const [x, y, r] of circles) {
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const rnd = mulberry32(island.id.length * 77);
        for (let i = 0; i < 40; i++) {
          const [x, y, r] = circles[Math.floor(rnd() * circles.length)];
          const a = rnd() * Math.PI * 2;
          const d = rnd() * r * 0.8;
          ctx.fillStyle = shade(locked ? th.withered : th.lush, -0.25);
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 22, 0, Math.PI * 2);
          ctx.fill();
        }
        if (locked) {
          ctx.fillStyle = 'rgba(240,244,250,0.6)';
          for (const [x, y, r] of circles) {
            ctx.beginPath();
            ctx.ellipse(x + Math.sin(t + x) * 10, y, r, r * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = '#FFD54A';
          for (let i = 0; i < Math.round(progress * 8); i++) {
            const [x, y] = circles[i % circles.length];
            ctx.beginPath();
            ctx.arc(x, y - 40, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }}
    />
  );
}

export function MapPanel({ save, onClose, onSail }: { save: LdiSave; onClose: () => void; onSail: (id: IslandId) => void }) {
  return (
    <Panel title="Island Map" onClose={onClose} wide subtitle="Sail between the lost dragon islands">
      <div className="ldi-islands">
        {ISLANDS.map((i) => {
          const unlocked = L.islandUnlocked(save, i.id);
          const here = save.island === i.id;
          const progress = L.islandProgress(save, i.id);
          const dragons = save.dragons.filter((d) => d.home?.island === i.id || (!d.home && i.id === 'lost')).length;
          const species = SPECIES.filter((s) => s.island === i.id);
          const found = species.filter((s) => save.species.includes(s.id)).length;
          return (
            <div key={i.id} className={`ldi-island${unlocked ? '' : ' is-locked'}${here ? ' is-here' : ''}`}>
              <IslandArt island={i} size={260} locked={!unlocked} progress={progress} />
              <h3>{i.name}</h3>
              <p className="ldi-hint">{i.tagline}</p>
              {unlocked ? (
                <>
                  <div className="ldi-row ldi-row--space">
                    <small>Restored</small>
                    <small>{Math.round(progress * 100)}%</small>
                  </div>
                  <Bar value={progress} max={1} color="#7CC46B" />
                  <p className="ldi-box__text">
                    {dragons} dragon{dragons === 1 ? '' : 's'} live here • {found}/{species.length} kinds found
                  </p>
                  {here ? (
                    <span className="ldi-tag ldi-tag--here">
                      <Icon name="home" size={14} /> You are here
                    </span>
                  ) : (
                    <Btn kind="go" icon="boat" onClick={() => onSail(i.id)}>
                      {i.theme.floating ? 'Fly here' : 'Sail here'}
                    </Btn>
                  )}
                </>
              ) : (
                <>
                  <ul className="ldi-features">
                    {i.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <p className="ldi-note">
                    <Icon name="lock" size={16} /> {i.harbourLevel === 1 ? 'Rebuild the Harbour to sail here.' : `Upgrade the Harbour to level ${i.harbourLevel} to ${i.theme.floating ? 'fly' : 'sail'} here.`}
                  </p>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =================================================================================================
// Settings & photo album
// =================================================================================================

export function SettingsPanel({
  save,
  hubSound,
  hubMusic,
  calm,
  onMusic,
  onSound,
  onEvenings,
  onClose,
  onStory,
}: {
  save: LdiSave;
  hubSound: boolean;
  hubMusic: boolean;
  calm: boolean;
  onMusic: (v: boolean) => void;
  onSound: (v: boolean) => void;
  onEvenings: (v: boolean) => void;
  onClose: () => void;
  onStory: () => void;
}) {
  return (
    <Panel title="Settings" onClose={onClose}>
      <Toggle label="Music" on={save.musicOn && hubMusic} disabled={!hubMusic} onChange={onMusic} hint={hubMusic ? undefined : 'Turned off by a grown-up'} />
      <Toggle label="Sounds" on={save.soundOn && hubSound} disabled={!hubSound} onChange={onSound} hint={hubSound ? undefined : 'Turned off by a grown-up'} />
      <Toggle label="Evenings" on={save.evenings} onChange={onEvenings} hint="Lanterns and fireflies now and then" />
      <p className="ldi-hint">{calm ? 'Calm motion is on (set by a grown-up).' : 'A grown-up can turn on calm motion in the Grown-ups area.'}</p>
      <Btn kind="soft" icon="book" onClick={onStory}>
        Watch the story again
      </Btn>
      <h3 className="ldi-box__title">Photo album</h3>
      {save.photos.length ? (
        <div className="ldi-photos">
          {save.photos.map((p, i) => (
            <img key={i} src={p} alt={`Dragon photo ${i + 1}`} className="ldi-photo" />
          ))}
        </div>
      ) : (
        <p className="ldi-note">Take photos of your dragons with the camera button!</p>
      )}
      <p className="ldi-hint">
        {save.dragons.length} dragons • {save.species.length} kinds discovered • {save.quests.length} quests done
      </p>
    </Panel>
  );
}

// =================================================================================================
// Story moments
// =================================================================================================

export function StoryCard({ id, onClose, calm }: { id: string; onClose: () => void; calm: boolean }) {
  const s = STORIES[id];
  if (!s) return null;
  const island = s.scene === 'emberfall' ? islandById('emberfall') : s.scene === 'frostmoon' ? islandById('frostmoon') : s.scene === 'skyhaven' ? islandById('skyhaven') : islandById('lost');
  const sp = s.species ? SPECIES_BY_ID.get(s.species) : s.scene === 'hatch' || s.scene === 'arrival' ? SPECIES_BY_ID.get('emberwing') : s.scene === 'emberfall' ? SPECIES_BY_ID.get('emberling') : s.scene === 'frostmoon' ? SPECIES_BY_ID.get('snowberry') : s.scene === 'skyhaven' ? SPECIES_BY_ID.get('sorbetta') : SPECIES_BY_ID.get('emberwing');
  const tip = s.scene === 'tip';
  return (
    <div className={`ldi-story${tip ? ' ldi-story--tip' : ''}`} role="dialog" aria-label={s.title}>
      <div className="ldi-story__card">
        {!tip && (
          <div className="ldi-story__art">
            <ArtCanvas
              width={420}
              height={200}
              animate={!calm}
              draw={(ctx, w, h, t) => {
                const th = island.theme;
                const sky = ctx.createLinearGradient(0, 0, 0, h);
                sky.addColorStop(0, s.scene === 'legend' || s.scene === 'finale' ? '#FFE9B8' : th.sky);
                sky.addColorStop(1, th.sea[0]);
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, w, h);
                // sun / moon
                ctx.fillStyle = s.scene === 'frostmoon' ? '#F2F6FF' : '#FFF2B8';
                ctx.beginPath();
                ctx.arc(w * 0.82, h * 0.24, 22, 0, Math.PI * 2);
                ctx.fill();
                // distant islands
                ctx.fillStyle = shade(th.sea[1], 0.1);
                ctx.fillRect(0, h * 0.62, w, h);
                ctx.fillStyle = th.lush;
                ctx.beginPath();
                ctx.ellipse(w * 0.5, h * 0.72, w * 0.42, h * 0.16, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = th.cliff;
                ctx.beginPath();
                ctx.ellipse(w * 0.5, h * 0.8, w * 0.42, h * 0.06, 0, 0, Math.PI);
                ctx.fill();
                if (s.scene === 'arrival') {
                  // glowing egg in a nest
                  ctx.save();
                  ctx.translate(w * 0.5, h * 0.62);
                  ctx.scale(0.9, 0.9);
                  ctx.fillStyle = 'rgba(255,220,120,0.4)';
                  ctx.beginPath();
                  ctx.arc(0, -10, 40 + Math.sin(t * 2) * 5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                }
                if (sp) {
                  const flying = sp.flies && s.scene !== 'arrival' && s.scene !== 'hatch';
                  ctx.save();
                  const x = s.scene === 'arrival' ? w * 0.5 : w * 0.5 + Math.sin(t * 0.8) * 30;
                  const y = s.scene === 'arrival' ? h * 0.66 : flying ? h * 0.45 + Math.sin(t * 2) * 6 : h * 0.7;
                  ctx.translate(x, y);
                  const sc = s.scene === 'arrival' ? 0.5 : s.scene === 'legend' ? 0.95 : 0.8;
                  ctx.scale(sc, sc);
                  if (s.scene === 'arrival') ctx.scale(1.4, 1.4);
                  drawStoryCreature(ctx, sp.id, t, s.scene, flying);
                  ctx.restore();
                }
              }}
            />
          </div>
        )}
        {tip && (
          <div className="ldi-story__tipicon">
            <Icon name={s.icon === 'leaf' ? 'leaf' : s.icon ?? 'sparkle'} size={44} />
          </div>
        )}
        <h2>{s.title}</h2>
        <p>{s.text}</p>
        <Btn kind="gold" icon="check" onClick={onClose}>
          {tip ? 'Got it!' : 'Okay!'}
        </Btn>
      </div>
    </div>
  );
}

function drawStoryCreature(ctx: CanvasRenderingContext2D, species: string, t: number, scene: string, flying: boolean) {
  const sp = SPECIES_BY_ID.get(species)!;
  if (scene === 'castle' || scene === 'finale' || scene === 'harbour') {
    // the restored building, with the dragon flying past
    ctx.save();
    ctx.translate(scene === 'harbour' ? -70 : -40, 40);
    ctx.scale(0.75, 0.75);
    drawBuilding(ctx, scene === 'harbour' ? 'harbour' : 'castle', { level: scene === 'finale' ? 4 : scene === 'harbour' ? 1 : 2, t });
    ctx.restore();
    ctx.save();
    ctx.translate(120 + Math.sin(t) * 20, -70);
    ctx.scale(0.6, 0.6);
    drawDragon(ctx, sp, { t, stage: 2, fly: 1, happy: 1 });
    ctx.restore();
    return;
  }
  if (scene === 'arrival') {
    drawEgg(ctx, species, { t, warmth: 20, wobble: 0.1 });
    return;
  }
  drawDragon(ctx, sp, { t, stage: scene === 'hatch' ? 0 : 2, fly: flying ? 1 : 0, happy: 1 });
}

// =================================================================================================
// Decorate mode tray
// =================================================================================================

export function DecorTray({
  save,
  island,
  selected,
  canUndo,
  onPick,
  onUndo,
  onDone,
  onColor,
  onFlip,
  onRemove,
}: {
  save: LdiSave;
  island: IslandId;
  selected: DecorState | null;
  canUndo: boolean;
  onPick: (type: string) => void;
  onUndo: () => void;
  onDone: () => void;
  onColor: () => void;
  onFlip: () => void;
  onRemove: () => void;
}) {
  const items = L.availableDecor(save);
  const def = selected ? DECOR_BY_ID.get(selected.type) : undefined;
  return (
    <div className="ldi-decor">
      <div className="ldi-decor__top">
        <Btn kind="soft" icon="undo" onClick={onUndo} disabled={!canUndo}>
          Undo
        </Btn>
        <span className="ldi-decor__hint">{selected ? 'Drag it to move it!' : 'Pick something from the tray below!'}</span>
        <Btn kind="go" icon="check" onClick={onDone}>
          Done
        </Btn>
      </div>
      {selected && def && (
        <div className="ldi-decor__edit" role="toolbar" aria-label={`${def.name} tools`}>
          <DecorPic art={def.art} color={def.colors[selected.color] ?? def.colors[0]} size={36} />
          <strong>{def.name}</strong>
          {def.colors.length > 1 && (
            <Btn small kind="soft" icon="palette" onClick={onColor}>
              Colour
            </Btn>
          )}
          <Btn small kind="soft" icon="flip" onClick={onFlip}>
            Flip
          </Btn>
          <Btn small kind="danger" icon="trash" onClick={onRemove}>
            Remove
          </Btn>
        </div>
      )}
      <div className="ldi-decor__tray">
        {items.map((d) => (
          <button key={d.id} type="button" className="ldi-decor__item" onClick={() => onPick(d.id)} aria-label={`Add ${d.name}`}>
            <DecorPic art={d.art} color={d.colors[0]} size={44} />
            <small>{d.name}</small>
            <CostList cost={d.cost} have={save.res} small />
          </button>
        ))}
      </div>
      <span className="ldi-sr">{island}</span>
    </div>
  );
}
