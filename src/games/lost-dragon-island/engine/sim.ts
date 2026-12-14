import { HABITAT_CAPACITY, RECIPES } from '../data/buildings';
import { SPECIES, growthNeeded } from '../data/dragons';
import { HABITATS, elementOf, habitatFor, type HabitatType } from '../data/elements';
import { ISLANDS, type IslandId } from '../data/islands';
import { FOODS, type FoodId } from '../data/resources';
import * as L from './logic';
import { defaultSave, type LdiSave } from './state';

/**
 * A simple autopilot that plays Lost Dragon Island the way a child might: claim quests, hatch eggs,
 * collect, farm, feed, restore whatever it can afford next. The balance test uses it to check the
 * journey from the first egg to the third island is reachable and paced sensibly, with no dead ends.
 */

export interface SimReport {
  save: LdiSave;
  /** Simulated minutes of play when each milestone was reached. */
  milestones: Record<string, number>;
  actions: number;
  minutes: number;
  stuckAt: string | null;
}

const TICK = 6000; // a child does something every few seconds

export function runSim(opts: { minutes: number; until?: (s: LdiSave) => boolean; seed?: number; log?: (line: string) => void }): SimReport {
  let now = 1_000_000;
  const start = now;
  let save = defaultSave(now, opts.seed ?? 7);
  const milestones: Record<string, number> = {};
  let actions = 0;
  let lastProgress = now;
  let lastSig = '';
  const mark = (k: string) => {
    if (!(k in milestones)) milestones[k] = Math.round(((now - start) / 60000) * 10) / 10;
  };
  const apply = (r: { ok: boolean; save?: LdiSave }) => {
    if (r.ok && r.save) {
      save = r.save;
      actions++;
      return true;
    }
    return false;
  };

  while (now - start < opts.minutes * 60000) {
    now += TICK;
    // Quests
    for (const q of L.activeQuests(save)) if (q.done) apply(L.claimQuest(save, q.quest.id));

    // Eggs: fill nests, warm and hatch.
    for (const e of [...save.eggs]) if (!apply(L.placeEgg(save, e.id))) break;
    save.nests.forEach((n, i) => {
      if (!n) return;
      for (const _ of L.HATCH_STEPS) apply(L.tendEgg(save, i, 100));
      if (apply(L.hatch(save, i, now))) mark(`hatch${save.stats.hatched}`);
    });

    // Homes for everyone.
    for (const d of save.dragons) {
      if (d.home) continue;
      for (const island of L.unlockedIslands(save)) {
        const site = Object.entries(save.islands[island].sites).find(
          ([id, st]) => st.habitat && L.habitatAccepts(st.habitat, d) && L.residents(save, island, id).length < HABITAT_CAPACITY[st.level],
        );
        if (site && apply(L.assignDragon(save, d.id, island, site[0], now))) break;
      }
    }
    // Build a habitat for homeless dragons, or upgrade a full one.
    const homeless = save.dragons.filter((d) => !d.home);
    for (const d of homeless) {
      const type = habitatFor(elementOf(L.elementOfDragon(d)).id) as HabitatType;
      if (!L.habitatUnlocked(save, type)) continue;
      const full = L.unlockedIslands(save)
        .flatMap((i) => Object.entries(save.islands[i].sites).map(([id, st]) => ({ i, id, st })))
        .find((x) => x.st.habitat === type && x.st.level < 3);
      let built = false;
      for (const island of [save.island, ...L.unlockedIslands(save)]) {
        const plot = ISLANDS.find((x) => x.id === island)!.sites.find(
          (s) => s.kind === 'plot' && !save.islands[island].sites[s.id].habitat && L.regionOpen(save, island, s.region),
        );
        if (plot && apply(L.buildHabitat(save, island, plot.id, type, now))) {
          built = true;
          break;
        }
      }
      if (!built && full) apply(L.upgradeSite(save, full.i, full.id, now));
    }

    // The "upgrade a habitat" quest.
    if (L.activeQuests(save).some((q) => q.quest.goal.type === 'habitatLevel')) {
      for (const island of L.unlockedIslands(save)) {
        for (const [id, st] of Object.entries(save.islands[island].sites)) if (st.habitat && st.level === 1) apply(L.upgradeSite(save, island, id, now));
      }
    }

    // Collect and forage everywhere.
    for (const island of L.unlockedIslands(save)) {
      if (!save.islands[island].visited) continue;
      for (const id of Object.keys(save.islands[island].sites)) apply(L.collect(save, island, id, now));
      save = L.refreshForage(save, island, now);
      for (let i = save.islands[island].forage.length - 1; i >= 0; i--) if (apply(L.pickForage(save, island, i))) mark('forage');
    }

    // Farming.
    for (const island of L.unlockedIslands(save)) {
      for (const s of ISLANDS.find((x) => x.id === island)!.sites) {
        if (s.kind !== 'building' || s.building !== 'farm') continue;
        const fields = L.farmFields(save, island, s.id);
        for (let f = 0; f < fields; f++) {
          const c = save.islands[island].sites[s.id].crops?.[f];
          if (c) {
            if (!apply(L.harvest(save, island, s.id, f, now))) apply(L.tendCrop(save, island, s.id, f, now));
          } else {
            const crops = L.cropsFor(save, island, s.id);
            const pick = crops[(save.stats.planted ?? 0) % crops.length];
            if (pick && save.res.gold > 150) apply(L.plant(save, island, s.id, f, pick.id, now));
            else if (crops[0]) apply(L.plant(save, island, s.id, f, crops[0].id, now));
          }
        }
      }
    }

    // Feed and care for growing dragons.
    for (const d of save.dragons) {
      if (d.stage >= 2) continue;
      apply(L.careFor(save, d.id, 'pet', now));
      const foods = FOODS.filter((f) => save.res[f.id] > 4).sort((a, b) => Number(L.isFavouriteFood(d, b.id)) - Number(L.isFavouriteFood(d, a.id)));
      if (foods[0] && L.foodTotal(save) > 12) apply(L.feedDragon(save, d.id, foods[0].id as FoodId, now));
    }
    apply(L.groupPlay(save, now));

    // Wishes: feed the snack it wants if there is one, otherwise do the little activity.
    save = L.refreshWish(save, now);
    const w = save.wish;
    if (w && w.kind === 'snack') {
      if (!apply(L.feedDragon(save, w.dragon, w.food!, now))) save = L.skipWish(save, now);
    } else if (w) apply(L.grantWish(save, now));

    // Unlocking new land and caves.
    for (const island of L.unlockedIslands(save)) {
      for (const s of ISLANDS.find((x) => x.id === island)!.sites) {
        if (s.kind === 'obstacle' && apply(L.clearObstacle(save, island, s.id))) mark(`clear-${s.id}`);
        if (s.kind === 'cave' && apply(L.exploreCave(save, island, s.id))) mark(`cave-${s.id}`);
      }
    }

    // Quests first, then everything else, cheapest first.
    const focus = L.activeQuests(save)
      .map((q) => q.quest)
      .filter((q) => q.goal.type === 'restore')
      .map((q) => ({ island: (q.goal as { island?: IslandId }).island ?? 'lost', id: (q.goal as { site: string }).site }));
    for (const f of focus) if (apply(L.upgradeSite(save, f.island, f.id, now))) mark(`up-${f.id}-${save.islands[f.island].sites[f.id].level}`);
    const candidates: { island: IslandId; id: string; cost: number }[] = [];
    for (const island of L.unlockedIslands(save)) {
      for (const s of ISLANDS.find((x) => x.id === island)!.sites) {
        if (s.kind !== 'building') continue;
        const info = L.upgradeInfo(save, island, s.id);
        if (!info.next) continue;
        candidates.push({ island, id: s.id, cost: Object.values(info.next.cost).reduce((a, b) => a + (b ?? 0), 0) });
      }
    }
    candidates.sort((a, b) => a.cost - b.cost);
    for (const c of candidates.slice(0, 3)) if (apply(L.upgradeSite(save, c.island, c.id, now))) mark(`up-${c.id}-${save.islands[c.island].sites[c.id].level}`);

    // Craft crystals when short.
    if (save.res.crystals < 40) for (const r of RECIPES) if (r.output.crystals) apply(L.craft(save, r.id));
    if (save.res.gold < 100 && save.res.wood > 200) apply(L.craft(save, 'sell-wood'));
    if (save.res.gold < 100 && save.res.stone > 200) apply(L.craft(save, 'sell-stone'));
    if (save.res.wood < 60 && save.res.gold > 300) apply(L.craft(save, 'wood-from-gold'));
    if (save.res.stone < 60 && save.res.gold > 300) apply(L.craft(save, 'stone-from-gold'));

    // New eggs when there's a free nest.
    if (!save.eggs.length && save.nests.some((n, i) => !n && i < L.nestCount(save))) {
      const missingEls = L.searchableElements(save).filter((el) => L.eggPool(save, el).some((s) => !save.species.includes(s.id)));
      const el = missingEls[0];
      if (el && save.res.gold > 200) apply(L.findEgg(save, el));
    }

    // Decorate a little once possible.
    if (L.canDecorate(save) && (save.stats.decorPlaced ?? 0) < 3) {
      const h = ISLANDS[0].home;
      apply(L.placeDecor(save, 'lost', 'flowerbed', h.x + 60 + (save.stats.decorPlaced ?? 0) * 30, h.y - 40));
      apply(L.placeDecor(save, 'lost', 'flowerbed', h.x - 120, h.y - 30 - (save.stats.decorPlaced ?? 0) * 30));
    }

    // Sail when a quest asks.
    for (const q of L.activeQuests(save)) if (q.quest.goal.type === 'island' && apply(L.travel(save, q.quest.goal.island))) mark(`island-${q.quest.goal.island}`);
    for (const i of L.unlockedIslands(save)) if (!save.islands[i].visited) apply(L.travel(save, i));

    for (const st of [0, 1, 2] as const) if (save.dragons.some((d) => d.stage >= st)) mark(`stage${st}`);
    mark(`species${save.species.length}`);
    mark(`quests${save.quests.length}`);

    if (opts.log && (now - start) % (5 * 60000) < TICK) {
      const r = save.res;
      opts.log(`${Math.round((now - start) / 60000)}m g${r.gold} w${r.wood} s${r.stone} c${r.crystals} e${r.embers} f${r.frost} food${L.foodTotal(save)} cap${L.storageCap(save)} drg${save.dragons.length} q:${L.activeQuests(save).map((q) => q.quest.id).join(',')}`);
    }
    const sig = `${save.quests.length}|${save.species.length}|${save.stats.restored ?? 0}`;
    if (sig !== lastSig) {
      lastSig = sig;
      lastProgress = now;
    }
    if (opts.until?.(save)) break;
    if (now - lastProgress > 30 * 60000) {
      const q = L.activeQuests(save)[0];
      return { save, milestones, actions, minutes: (now - start) / 60000, stuckAt: q ? q.quest.id : 'none' };
    }
  }
  return { save, milestones, actions, minutes: (now - start) / 60000, stuckAt: null };
}

/** Checks the data for anything a bot can't reach (used in tests). */
export function unobtainableSpecies(): string[] {
  const out: string[] = [];
  for (const s of SPECIES) {
    if (s.source === 'cave' || s.source === 'monument') {
      const found = ISLANDS.some((i) => i.sites.some((x) => (x.kind === 'cave' || x.kind === 'building') && x.reward?.eggs?.some((e) => e.species === s.id)));
      if (!found) out.push(s.id);
    }
    if (growthNeeded(s, 0) <= 0) out.push(s.id);
  }
  void HABITATS;
  return out;
}
