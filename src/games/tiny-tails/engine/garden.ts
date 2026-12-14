import { HOUR } from './clock';
import type { Crop, GardenState, Plot, Season } from './types';

/**
 * The vegetable patch. Like the pet, plants live in real time: each plot stores how much it had
 * grown at an absolute timestamp, and growth since then is worked out when needed.
 *
 * It is deliberately forgiving. Watering makes plants grow faster, but a dry plant still grows
 * slowly, and nothing ever wilts or dies. There is no reason to hurry back.
 */

export const PLOTS = 5;
export const PER_PICK = 2;

export const CROPS: Record<Crop, { name: string; food: string; hours: number }> = {
  strawberry: { name: 'Strawberries', food: 'strawberry', hours: 4 },
  carrot: { name: 'Carrots', food: 'big-carrot', hours: 6 },
  corn: { name: 'Corn', food: 'corn', hours: 10 },
};
export const CROP_IDS = Object.keys(CROPS) as Crop[];

/** One watering lasts this long. */
export const WET_MS = 6 * HOUR;
/** How fast an unwatered plant grows compared with a watered one. */
export const DRY_RATE = 0.4;

export function newGarden(): GardenState {
  return { plots: Array.from({ length: PLOTS }, () => null), basket: {}, picked: 0 };
}

/** Growth from 0 (just planted) to 1 (ready to pick) at `now`. A clock that went back adds nothing. */
export function growth(plot: Plot, now: number): number {
  const away = Math.max(0, now - plot.at);
  const wet = Math.min(away, Math.max(0, plot.wetUntil - plot.at));
  return Math.min(1, plot.grown + (wet + (away - wet) * DRY_RATE) / (CROPS[plot.crop].hours * HOUR));
}

export function isThirsty(plot: Plot, now: number): boolean {
  return now >= plot.wetUntil && growth(plot, now) < 1;
}

const withPlot = (g: GardenState, i: number, plot: Plot | null): GardenState => ({ ...g, plots: g.plots.map((p, j) => (j === i ? plot : p)) });

/** Seeds are free. New seeds are planted in damp soil, so they get a good start. */
export function plant(g: GardenState, i: number, crop: Crop, now: number): GardenState {
  if (g.plots[i] !== null || !CROPS[crop]) return g;
  return withPlot(g, i, { crop, grown: 0, at: now, wetUntil: now + WET_MS });
}

export function water(g: GardenState, i: number, now: number): GardenState {
  const p = g.plots[i];
  if (!p || !isThirsty(p, now)) return g;
  return withPlot(g, i, { ...p, grown: growth(p, now), at: now, wetUntil: now + WET_MS });
}

export function pick(g: GardenState, i: number, now: number): GardenState {
  const p = g.plots[i];
  if (!p || growth(p, now) < 1) return g;
  const { food } = CROPS[p.crop];
  return { ...withPlot(g, i, null), basket: { ...g.basket, [food]: (g.basket[food] ?? 0) + PER_PICK }, picked: g.picked + 1 };
}

/** If the device clock was set back, plots start counting again from now rather than freezing. */
export function rebaseGarden(g: GardenState, now: number): GardenState {
  if (!g.plots.some((p) => p && p.at > now + WET_MS)) return g;
  return { ...g, plots: g.plots.map((p) => (p && p.at > now + WET_MS ? { ...p, at: now, wetUntil: now } : p)) };
}

/** Repairs a saved garden. Never throws. */
export function sanitizeGarden(raw: unknown): GardenState {
  const g = newGarden();
  if (!raw || typeof raw !== 'object') return g;
  const r = raw as Partial<GardenState>;
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  if (Array.isArray(r.plots)) {
    g.plots = g.plots.map((_, i) => {
      const p = r.plots![i];
      return p && typeof p === 'object' && CROPS[p.crop] && num(p.at) && num(p.wetUntil) ? { crop: p.crop, grown: num(p.grown) ? Math.max(0, Math.min(1, p.grown)) : 0, at: p.at, wetUntil: p.wetUntil } : null;
    });
  }
  if (r.basket && typeof r.basket === 'object') {
    for (const id of CROP_IDS) {
      const n = r.basket[CROPS[id].food];
      if (num(n) && n! > 0) g.basket[CROPS[id].food] = Math.floor(n!);
    }
  }
  if (num(r.picked)) g.picked = Math.max(0, Math.floor(r.picked!));
  return g;
}

/** Season from a local day key ("2026-12-1"), flipped south of the equator. */
export function seasonOf(dayKey: string, southern: boolean): Season {
  const month = Number(dayKey.split('-')[1]) || 1;
  const north: Season = month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn';
  if (!southern) return north;
  return ({ winter: 'summer', spring: 'autumn', summer: 'winter', autumn: 'spring' } as const)[north];
}

/**
 * Best guess at the hemisphere from the device's time zone, with no location access: daylight
 * saving in January means south; otherwise a list of southern zones without daylight saving.
 */
export function isSouthern(year = new Date().getFullYear(), zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''): boolean {
  const jan = new Date(year, 0, 1).getTimezoneOffset();
  const jul = new Date(year, 6, 1).getTimezoneOffset();
  if (jan !== jul) return jan < jul;
  return /^(Australia|Antarctica)\/|^Africa\/(Johannesburg|Harare|Maputo|Lusaka|Windhoek|Gaborone|Luanda)|^America\/(Argentina|Sao_Paulo|Montevideo|Lima|La_Paz|Buenos_Aires|Asuncion|Santiago)|^Pacific\/(Auckland|Fiji|Apia|Tongatapu|Noumea|Port_Moresby)|^Indian\/(Mauritius|Antananarivo|Reunion)/.test(zone);
}
