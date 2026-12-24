import { useState } from 'react';
import { BUILDINGS, HABITAT_CAPACITY, HABITAT_COSTS, HABITAT_UNLOCKS, RECIPES } from '../data/buildings';
import { SPECIES_BY_ID } from '../data/dragons';
import { HABITATS, HABITAT_BY_TYPE, elementOf, type ElementId, type HabitatType } from '../data/elements';
import { islandById, type IslandId, type SiteDef } from '../data/islands';
import { FOOD_BY_ID, bagEntries, resourceName, type FoodId } from '../data/resources';
import * as L from '../engine/logic';
import type { LdiSave } from '../engine/state';
import { BuildingPic, CostList, HabitatPic, ResIcon } from './art';
import { Icon } from './icons';
import { Bar, Btn, DragonChip, ElementBadge, Panel, article } from './kit';

export interface SiteActions {
  upgrade(siteId: string, helperId?: string): void;
  clear(siteId: string, helperId?: string): void;
  explore(siteId: string, helperId?: string): void;
  build(siteId: string, type: HabitatType): void;
  collect(siteId: string): void;
  plant(siteId: string, field: number, food: FoodId): void;
  tend(siteId: string, field: number): void;
  harvest(siteId: string, field: number): void;
  craft(recipeId: string): void;
  assign(dragonId: string, siteId: string | null): void;
  openDragon(id: string): void;
  startMove(siteId: string): void;
  flip(siteId: string): void;
  openHatchery(): void;
  openBook(): void;
  openMap(): void;
  groupPlay(): void;
}

const KIND_NAMES: Record<string, string> = {
  castle: 'Castle',
  hatchery: 'Hatchery',
  farm: 'Farm',
  workshop: 'Workshop',
  storage: 'Storehouse',
  library: 'Library',
  sanctuary: 'Sanctuary',
  harbour: 'Harbour',
  monument: 'Monument',
  nest: 'Nest',
  windmill: 'Windmill',
  forge: 'Forge',
  mine: 'Mine',
  lighthouse: 'Lighthouse',
  skytemple: 'Sky Temple',
};

function needText(needs?: Partial<Record<string, number>>, save?: LdiSave): string | null {
  if (!needs || !save) return null;
  for (const [k, lvl] of Object.entries(needs)) {
    if (L.buildingLevel(save, k as never) < (lvl ?? 0)) return lvl === 1 ? `First restore the ${KIND_NAMES[k] ?? k}.` : `First upgrade the ${KIND_NAMES[k] ?? k} to level ${lvl}.`;
  }
  return null;
}

/** Choose which dragon helps (defaults to the best one that can). */
function HelperPicker({ save, element, value, onChange }: { save: LdiSave; element?: ElementId | 'any'; value: string | null; onChange: (id: string) => void }) {
  const fits = save.dragons.filter((d) => !element || element === 'any' || L.elementOfDragon(d) === element);
  if (!fits.length) {
    return (
      <p className="ldi-note ldi-note--warn">
        <Icon name="egg" size={18} />
        {element && element !== 'any' ? (
          <>
            You need {article(elementOf(element).name)} <ElementBadge element={element} small /> dragon to help here. Hatch one at the Hatchery!
          </>
        ) : (
          <>You need a dragon to help. Hatch your egg first!</>
        )}
      </p>
    );
  }
  const grown = fits.filter((d) => d.stage >= L.HELPER_STAGE);
  if (!grown.length) {
    const baby = fits[0];
    return (
      <p className="ldi-note ldi-note--warn">
        <Icon name="heart" size={18} /> {baby.name} is still a baby. Feed and pet {baby.name} to grow big enough to help!
      </p>
    );
  }
  const chosen = value ?? L.findHelper(save, element ?? 'any')?.id ?? null;
  return (
    <div className="ldi-helpers">
      <span className="ldi-helpers__label">Helper:</span>
      <div className="ldi-helpers__list">
        {grown.slice(0, 12).map((d) => (
          <DragonChip key={d.id} d={d} size={46} selected={d.id === chosen} onClick={() => onChange(d.id)} />
        ))}
      </div>
    </div>
  );
}

export function UpgradeBox({ save, island, site, onUpgrade }: { save: LdiSave; island: IslandId; site: SiteDef; onUpgrade: (helper?: string) => void }) {
  const [helper, setHelper] = useState<string | null>(null);
  const info = L.upgradeInfo(save, island, site.id);
  if (!info.next) {
    return (
      <div className="ldi-box ldi-box--done">
        <Icon name="star" size={20} /> Fully upgraded. Amazing!
      </div>
    );
  }
  const restoring = info.level === 0;
  const need = needText(info.next.needs, save);
  const afford = L.canAfford(save, info.next.cost);
  const helperOk = !info.next.helper || !!L.findHelper(save, info.next.helper);
  return (
    <div className="ldi-box">
      <h3 className="ldi-box__title">{restoring ? 'Restore it' : `Upgrade to level ${info.level + 1}`}</h3>
      <p className="ldi-box__text">
        <Icon name="sparkle" size={16} /> {info.next.unlock}
      </p>
      <CostList cost={info.next.cost} have={save.res} />
      {need && <p className="ldi-note ldi-note--warn">{need}</p>}
      {info.next.helper && <HelperPicker save={save} element={info.next.helper} value={helper} onChange={setHelper} />}
      <Btn kind={afford && !need && helperOk ? 'gold' : 'soft'} icon={restoring ? 'magic' : 'arrowUp'} onClick={() => onUpgrade(helper ?? undefined)}>
        {restoring ? 'Restore!' : 'Upgrade!'}
      </Btn>
      {!afford &&
        (L.overStorage(save, info.next.cost) ? (
          <p className="ldi-note ldi-note--warn">This needs more than your Storehouse can hold. {L.buildingLevel(save, 'storage') ? 'Upgrade' : 'Fix'} the Storehouse first!</p>
        ) : (
          <p className="ldi-hint">Collect from habitats, pick up logs and stones, or finish quests to earn more.</p>
        ))}
    </div>
  );
}

function CollectBox({ save, island, siteId, now, onCollect }: { save: LdiSave; island: IslandId; siteId: string; now: number; onCollect: () => void }) {
  const rate = L.productionRate(save, island, siteId);
  const pend = L.pending(save, island, siteId, now);
  const frac = L.pendingFraction(save, island, siteId, now);
  const rateEntries = bagEntries(rate).filter(([, v]) => v >= 0.05);
  if (!rateEntries.length) return null;
  const ready = Object.values(pend).some((v) => (v ?? 0) >= 1);
  return (
    <div className="ldi-box ldi-box--collect">
      <div className="ldi-row">
        <span className="ldi-box__text">Makes every minute:</span>
        {rateEntries.map(([k, v]) => (
          <span key={k} className="ldi-cost__item">
            <ResIcon id={k} size={18} />
            {v >= 10 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '')}
          </span>
        ))}
      </div>
      <Bar value={frac} max={1} color={frac >= 1 ? '#FF9A2E' : '#7CC46B'} label="Ready to collect" />
      <div className="ldi-row ldi-row--space">
        <span className="ldi-cost">
          {bagEntries(pend)
            .filter(([, v]) => v >= 1)
            .map(([k, v]) => (
              <span key={k} className="ldi-cost__item">
                <ResIcon id={k} size={20} />
                {Math.floor(v)}
              </span>
            ))}
          {frac >= 1 && <em className="ldi-full">Full!</em>}
        </span>
        <Btn kind="go" icon="check" onClick={onCollect} disabled={!ready}>
          Collect
        </Btn>
      </div>
    </div>
  );
}

function Residents({ save, island, siteId, actions }: { save: LdiSave; island: IslandId; siteId: string; actions: SiteActions }) {
  const st = save.islands[island].sites[siteId];
  const type = st.habitat!;
  const cap = HABITAT_CAPACITY[st.level];
  const living = L.residents(save, island, siteId);
  const [adding, setAdding] = useState(false);
  const candidates = save.dragons.filter((d) => L.habitatAccepts(type, d) && !(d.home?.island === island && d.home.site === siteId));
  const elements = HABITAT_BY_TYPE.get(type)!.elements;
  return (
    <div className="ldi-box">
      <h3 className="ldi-box__title">
        Dragons living here ({living.length}/{cap})
      </h3>
      <p className="ldi-box__text">
        For {elements.map((e, i) => (
          <span key={e}>
            {i > 0 && (i === elements.length - 1 ? ' and ' : ', ')}
            <ElementBadge element={e} small />
          </span>
        ))}{' '}
        dragons.
      </p>
      <div className="ldi-chiprow">
        {living.map((d) => (
          <DragonChip key={d.id} d={d} onClick={() => actions.openDragon(d.id)} />
        ))}
        {Array.from({ length: Math.max(0, cap - living.length) }, (_, i) => (
          <button key={`e${i}`} type="button" className="ldi-dchip ldi-dchip--empty" onClick={() => setAdding(true)} aria-label="Add a dragon">
            <Icon name="plus" size={28} />
          </button>
        ))}
      </div>
      {living.length >= cap && <p className="ldi-note">This habitat is full. Upgrade it to make room for more dragons, or build another one.</p>}
      {adding && (
        <div className="ldi-pick">
          <h4>Who should live here?</h4>
          {candidates.length ? (
            <div className="ldi-chiprow">
              {candidates.map((d) => (
                <DragonChip
                  key={d.id}
                  d={d}
                  note={d.home ? 'moves here' : 'needs a home'}
                  onClick={() => {
                    actions.assign(d.id, siteId);
                    setAdding(false);
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="ldi-note">No other {elements.map((e) => elementOf(e).name).join(' or ')} dragons yet. Hatch one at the Hatchery!</p>
          )}
        </div>
      )}
      {!adding && living.length < cap && candidates.length > 0 && (
        <Btn kind="soft" icon="plus" onClick={() => setAdding(true)} small>
          Add a dragon
        </Btn>
      )}
    </div>
  );
}

function BuildMenu({ save, island, siteId, actions }: { save: LdiSave; island: IslandId; siteId: string; actions: SiteActions }) {
  const homeless = save.dragons.filter((d) => !d.home);
  const wanted = new Set(homeless.map((d) => elementOf(L.elementOfDragon(d)).habitat));
  // Tapping a card only chooses it; the Build button below spends the resources.
  const [picked, setPicked] = useState<HabitatType | null>(null);
  const choice = picked ? HABITAT_BY_TYPE.get(picked)! : null;
  const unlocked = picked ? L.habitatUnlocked(save, picked) : false;
  const cost = picked ? HABITAT_COSTS[picked][0] : {};
  const afford = L.canAfford(save, cost);
  return (
    <div className="ldi-build">
      <p className="ldi-box__text">Choose a habitat to build here. Each element needs its own kind of home.</p>
      <div className="ldi-build__grid" role="radiogroup" aria-label="Habitats">
        {HABITATS.map((h) => {
          const open = L.habitatUnlocked(save, h.type);
          return (
            <button
              key={h.type}
              type="button"
              role="radio"
              aria-checked={picked === h.type}
              className={`ldi-build__card${open ? '' : ' is-locked'}${wanted.has(h.type) ? ' is-wanted' : ''}${picked === h.type ? ' is-picked' : ''}`}
              onClick={() => setPicked(h.type)}
              aria-label={`${h.name}${open ? '' : ' (locked)'}`}
            >
              {wanted.has(h.type) && <span className="ldi-build__flag">A dragon needs this!</span>}
              <HabitatPic type={h.type} level={1} size={120} />
              <strong>{h.name}</strong>
              <span className="ldi-build__els">
                {h.elements.map((e) => (
                  <ElementBadge key={e} element={e} small />
                ))}
              </span>
              {open ? (
                <CostList cost={HABITAT_COSTS[h.type][0]} have={save.res} small />
              ) : (
                <span className="ldi-lock">
                  <Icon name="lock" size={14} /> {HABITAT_UNLOCKS[h.type].text}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="ldi-build__confirm">
        {!choice && <p className="ldi-hint">Tap a habitat to choose it.</p>}
        {choice && !unlocked && (
          <p className="ldi-hint">
            <Icon name="lock" size={14} /> {choice.name}: {HABITAT_UNLOCKS[picked!].text}
          </p>
        )}
        {choice && unlocked && !afford && <p className="ldi-hint">Collect from habitats, pick up logs and stones, or finish quests to earn more.</p>}
        {choice && (
          <Btn kind={unlocked && afford ? 'gold' : 'soft'} icon="build" disabled={!unlocked || !afford} onClick={() => actions.build(siteId, picked!)}>
            Build {choice.name}
          </Btn>
        )}
      </div>
      {homeless.length > 0 && <p className="ldi-hint">Dragons without a home relax in the meadow, but they help the island more in a habitat.</p>}
      <span className="ldi-sr">{island}</span>
    </div>
  );
}

function FarmBox({ save, island, siteId, now, actions }: { save: LdiSave; island: IslandId; siteId: string; now: number; actions: SiteActions }) {
  const fields = L.farmFields(save, island, siteId);
  const crops = save.islands[island].sites[siteId].crops ?? [];
  const options = L.cropsFor(save, island, siteId);
  const [choosing, setChoosing] = useState<number | null>(null);
  return (
    <div className="ldi-box">
      <h3 className="ldi-box__title">Fields</h3>
      <div className="ldi-fields">
        {Array.from({ length: fields }, (_, i) => {
          const c = crops[i];
          if (!c) {
            return (
              <button key={i} type="button" className={`ldi-field ldi-field--empty${choosing === i ? ' is-choosing' : ''}`} onClick={() => setChoosing(i)}>
                <Icon name="plus" size={26} />
                <span>Plant</span>
              </button>
            );
          }
          const def = FOOD_BY_ID.get(c.food)!;
          const p = L.cropProgress(c, now);
          const ready = p >= 1;
          return (
            <button
              key={i}
              type="button"
              className={`ldi-field${ready ? ' is-ready' : ''}`}
              onClick={() => (ready ? actions.harvest(siteId, i) : actions.tend(siteId, i))}
              aria-label={ready ? `Pick ${def.name}` : `${def.name} growing. Tap to help it grow.`}
            >
              <ResIcon id={c.food} size={34} />
              <span>{ready ? 'Pick!' : 'Growing'}</span>
              {!ready && <Bar value={p} max={1} color="#7CC46B" />}
              {!ready && <small>Tap to help</small>}
            </button>
          );
        })}
      </div>
      {choosing !== null && (
        <div className="ldi-pick">
          <h4>{fields > 1 ? `What shall we grow in field ${choosing + 1}?` : 'What shall we grow?'}</h4>
          <div className="ldi-seeds">
            {options.map((f) => (
              <button
                key={f.id}
                type="button"
                className="ldi-seed"
                onClick={() => {
                  actions.plant(siteId, choosing, f.id);
                  // straight on to the next empty field, so a whole farm is just a few taps
                  const next = Array.from({ length: fields }, (_, i) => i).find((i) => i !== choosing && !crops[i]);
                  setChoosing(next ?? null);
                }}
              >
                <ResIcon id={f.id} size={34} />
                <strong>{f.name}</strong>
                <small>{f.growSeconds} sec</small>
                <CostList cost={{ gold: f.seedCost }} have={save.res} small />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function WorkshopBox({ save, actions }: { save: LdiSave; actions: SiteActions }) {
  const level = L.buildingLevel(save, 'workshop');
  return (
    <div className="ldi-box">
      <h3 className="ldi-box__title">Make things</h3>
      <div className="ldi-recipes">
        {RECIPES.map((r) => {
          const open = level >= r.workshopLevel;
          return (
            <div key={r.id} className={`ldi-recipe${open ? '' : ' is-locked'}`}>
              <CostList cost={r.input} have={save.res} small />
              <Icon name="back" size={18} className="ldi-recipe__arrow" />
              <CostList cost={r.output} small />
              {open ? (
                <Btn small kind="go" onClick={() => actions.craft(r.id)} label={`Make ${r.name}`}>
                  Make
                </Btn>
              ) : (
                <span className="ldi-lock">
                  <Icon name="lock" size={14} /> Level {r.workshopLevel}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SitePanel({ save, island, siteId, now, actions, onClose }: { save: LdiSave; island: IslandId; siteId: string; now: number; actions: SiteActions; onClose: () => void }) {
  const [helper, setHelper] = useState<string | null>(null);
  const site = islandById(island).sites.find((s) => s.id === siteId);
  if (!site) return null;
  const st = save.islands[island].sites[siteId];
  const open = save.islands[island].regions.includes(site.region);
  const name = L.siteName(island, siteId, save);
  const regionName = islandById(island).regions[site.region]?.name;

  if (!open) {
    return (
      <Panel title={name} onClose={onClose} subtitle={regionName}>
        <p className="ldi-note">
          <Icon name="lock" size={18} /> This place is hidden in the fog. Clear the way to {regionName} to reach it!
        </p>
      </Panel>
    );
  }

  if (site.kind === 'obstacle') {
    return (
      <Panel title={site.name} onClose={onClose} subtitle={st.done ? 'Cleared!' : `Opens: ${islandById(island).regions[site.unlocks].name}`}>
        {st.done ? (
          <p className="ldi-note">All clear! The path is open.</p>
        ) : (
          <div className="ldi-box">
            <p className="ldi-box__text">{site.text}</p>
            <CostList cost={site.cost} have={save.res} />
            <HelperPicker save={save} element={site.helper ?? 'any'} value={helper} onChange={setHelper} />
            <Btn kind="gold" icon="magic" onClick={() => actions.clear(siteId, helper ?? undefined)}>
              Clear the way!
            </Btn>
          </div>
        )}
      </Panel>
    );
  }

  if (site.kind === 'cave') {
    const eggSp = site.reward.eggs?.[0]?.species ? SPECIES_BY_ID.get(site.reward.eggs[0].species) : undefined;
    return (
      <Panel title={site.name} onClose={onClose} subtitle={st.done ? 'Explored' : 'A mysterious cave'}>
        {st.done ? (
          <p className="ldi-note">You explored this cave{eggSp ? ` and found ${article(eggSp.name)} ${eggSp.name} egg` : ''}!</p>
        ) : (
          <div className="ldi-box">
            <p className="ldi-box__text">{site.text}</p>
            <div className="ldi-row">
              <span className="ldi-box__text">Treasure inside:</span>
              <span className="ldi-mystery">
                <Icon name="egg" size={22} /> ?
              </span>
            </div>
            <HelperPicker save={save} element={site.helper} value={helper} onChange={setHelper} />
            <Btn kind="gold" icon="eye" onClick={() => actions.explore(siteId, helper ?? undefined)}>
              Explore!
            </Btn>
          </div>
        )}
      </Panel>
    );
  }

  if (site.kind === 'plot') {
    if (!st.habitat) {
      return (
        <Panel title="Empty plot" onClose={onClose} subtitle="Build a habitat here" wide>
          <BuildMenu save={save} island={island} siteId={siteId} actions={actions} />
        </Panel>
      );
    }
    const hab = HABITAT_BY_TYPE.get(st.habitat)!;
    return (
      <Panel title={hab.name} onClose={onClose} subtitle={`Level ${st.level} of 3`}>
        <div className="ldi-hero">
          <HabitatPic type={st.habitat} level={st.level} size={200} animate />
        </div>
        <CollectBox save={save} island={island} siteId={siteId} now={now} onCollect={() => actions.collect(siteId)} />
        <Residents save={save} island={island} siteId={siteId} actions={actions} />
        <UpgradeBox save={save} island={island} site={site} onUpgrade={(h) => actions.upgrade(siteId, h)} />
        <div className="ldi-row">
          <Btn kind="soft" icon="move" small onClick={() => actions.startMove(siteId)}>
            Move
          </Btn>
          <Btn kind="soft" icon="flip" small onClick={() => actions.flip(siteId)}>
            Turn around
          </Btn>
        </div>
      </Panel>
    );
  }

  // Buildings
  const b = BUILDINGS[site.building];
  const level = st.level;
  const max = (site.levels ?? b.levels).length;
  return (
    <Panel title={name} onClose={onClose} subtitle={level === 0 ? 'Needs restoring' : max > 1 ? `Level ${level} of ${max}` : 'Restored'}>
      <div className="ldi-hero">
        <BuildingPic kind={site.building} level={level} size={220} island={island} animate />
      </div>
      <p className="ldi-box__text">{b.text}</p>
      {level > 0 && site.building === 'hatchery' && (
        <Btn kind="go" icon="egg" onClick={actions.openHatchery}>
          Open the Hatchery
        </Btn>
      )}
      {level === 0 && site.building === 'hatchery' && save.nests.some((n) => n) && (
        <Btn kind="go" icon="egg" onClick={actions.openHatchery}>
          Eggs
        </Btn>
      )}
      {level > 0 && site.building === 'farm' && <FarmBox save={save} island={island} siteId={siteId} now={now} actions={actions} />}
      {level > 0 && site.building === 'workshop' && <WorkshopBox save={save} actions={actions} />}
      {level > 0 && site.building === 'library' && (
        <div className="ldi-box">
          <p className="ldi-box__text">
            {level >= 2
              ? 'The old books tell how the dragons left long ago when the island’s magic fell asleep. Every restored place helps wake it up again!'
              : 'Dusty books full of dragon drawings and clues. The Dragon Book now shows where to find each dragon.'}
          </p>
          <Btn kind="go" icon="book" onClick={actions.openBook}>
            Open the Dragon Book
          </Btn>
        </div>
      )}
      {level > 0 && site.building === 'sanctuary' && (
        <div className="ldi-box">
          <p className="ldi-box__text">Gather all your dragons for Play Time. Everyone grows a little!</p>
          {now - save.groupPlayAt < L.GROUP_PLAY_COOLDOWN ? (
            <p className="ldi-note">That was fun! The dragons are catching their breath. They'll be ready again soon.</p>
          ) : (
            <Btn kind="go" icon="heart" onClick={actions.groupPlay}>
              Play Time!
            </Btn>
          )}
        </div>
      )}
      {level > 0 && site.building === 'harbour' && (
        <Btn kind="go" icon="map" onClick={actions.openMap}>
          Sail to another island
        </Btn>
      )}
      {level > 0 && site.building === 'storage' && (
        <p className="ldi-note">
          Holds up to {L.storageCap(save)} of each: wood, stone, crystals{islandById(island).resource ? `, ${resourceName(islandById(island).resource!)}` : ''} and food.
        </p>
      )}
      {st.since !== undefined && level > 0 && <CollectBox save={save} island={island} siteId={siteId} now={now} onCollect={() => actions.collect(siteId)} />}
      <UpgradeBox save={save} island={island} site={site} onUpgrade={(h) => actions.upgrade(siteId, h)} />
      {level === 0 && site.reward?.eggs?.length ? (
        <p className="ldi-hint">
          <Icon name="egg" size={16} /> Something special might be hiding here...
        </p>
      ) : null}
    </Panel>
  );
}
