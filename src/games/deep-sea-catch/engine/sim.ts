import { itemById, itemsFor, type Category } from '../data/equipment';
import { MAX_PIECES } from '../data/places';
import type { PlaceId } from '../data/zones';
import { applyDive, buy, defaultSave, ownedLevel, type DeepSeaSave, type DiveResult } from '../progress/save';
import { botStep, createBot } from './bot';
import { Dive, type DiveEvent } from './Dive';
import { computeLoadout } from './loadout';

/**
 * Headless play-throughs for tests and balancing: runs whole dives with the autopilot and
 * a simple "spend sensibly" shopping plan, with no drawing or sound.
 */

export interface SimDive {
  result: DiveResult;
  seconds: number;
  bumps: number;
  events: DiveEvent['type'][];
}

export function simulateDive(save: DeepSeaSave, seed: number, opts: { dt?: number; maxSeconds?: number; steer?: boolean } = {}): SimDive {
  const dt = opts.dt ?? 1 / 30;
  const d = new Dive(computeLoadout(save), seed);
  const bot = createBot();
  d.drop();
  let t = 0;
  let bumps = 0;
  let catchDepth = 0;
  const events: DiveEvent['type'][] = [];
  while (d.mode !== 'landed' && t < (opts.maxSeconds ?? 600)) {
    d.viewTop = d.hook.y - 4;
    d.viewBottom = d.hook.y + 6;
    const input = opts.steer === false ? { steer: 0, dragX: null } : botStep(d, bot, dt);
    d.step(dt, input);
    for (const e of d.events) {
      events.push(e.type);
      if (e.type === 'bump') bumps++;
      if (e.type === 'hooked') catchDepth = d.depthM;
    }
    d.events.length = 0;
    t += dt;
  }
  const fish = d.hooked;
  return {
    result: { id: `sim-${seed}`, maxDepth: d.maxDepthM, place: d.world.id, finds: d.finds, catch: fish ? { speciesId: fish.def.id, depth: Math.max(1, Math.round(catchDepth)) } : null },
    seconds: t,
    bumps,
    events,
  };
}

function cheapestUnowned(save: DeepSeaSave, category: Category) {
  return itemsFor(category, save.place).filter((i) => !save.owned[i.id]).sort((a, b) => a.price - b.price)[0];
}

/** Spends coins like a sensible child: lines first, then the gear that helps reach and land fish. */
export function shop(save: DeepSeaSave): { save: DeepSeaSave; bought: string[] } {
  let s = save;
  const bought: string[] = [];
  const tryBuy = (id: string | undefined) => {
    if (!id) return false;
    const res = buy(s, id);
    if (res.ok) {
      s = res.save;
      bought.push(id);
    }
    return res.ok;
  };
  for (let guard = 0; guard < 20; guard++) {
    const line = cheapestUnowned(s, 'line');
    if (line && tryBuy(line.id)) continue;
    const budget = line ? line.price : Infinity;
    const rod = cheapestUnowned(s, 'rod');
    if (rod && rod.price <= budget * 0.6 && tryBuy(rod.id)) continue;
    let any = false;
    for (const cat of ['sinker', 'hook', 'bait'] as const) {
      const it = cheapestUnowned(s, cat);
      if (it && it.price <= budget * 0.3 && tryBuy(it.id)) {
        any = true;
        break;
      }
    }
    if (any) continue;
    for (const g of ['gadget-reel', 'gadget-fins', 'gadget-shield']) {
      const item = itemById(g)!;
      const lvl = ownedLevel(s, g);
      if (lvl < (item.levels?.length ?? 1) && item.levels![lvl] <= budget * 0.25 && tryBuy(g)) {
        any = true;
        break;
      }
    }
    if (!any) break;
  }
  return { save: s, bought };
}

export interface Campaign {
  save: DeepSeaSave;
  /** Dive number on which each line was bought. */
  lineAt: Record<string, number>;
  dives: number;
  minutes: number;
}

/** Plays dive after dive from a fresh save until the deepest line is bought (or `maxDives`). In another place, the save starts there with every map piece. */
export function simulateCampaign(seed: number, maxDives: number, easy = false, place: PlaceId = 'ocean'): Campaign {
  let save: DeepSeaSave = { ...defaultSave(), easyMode: easy, place, mapPieces: place === 'ocean' ? 0 : MAX_PIECES };
  const last = itemsFor('line', place).at(-1)!.id;
  const lineAt: Record<string, number> = {};
  let seconds = 0;
  let n = 0;
  for (; n < maxDives; n++) {
    const dive = simulateDive(save, (seed * 7919 + n * 104729) >>> 0);
    seconds += dive.seconds + 8; // a few seconds on the result screen
    const applied = applyDive(save, dive.result, computeLoadout(save).coinBonus);
    if (applied) save = applied.save;
    const res = shop(save);
    save = res.save;
    for (const id of res.bought) if (itemById(id)?.category === 'line') lineAt[id] = n + 1;
    if (save.owned[last]) {
      n++;
      break;
    }
  }
  return { save, lineAt, dives: n, minutes: seconds / 60 };
}
