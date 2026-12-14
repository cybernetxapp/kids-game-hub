import { PLOTS } from './types';

/** Geometry shared by the street and rooms (kept apart from world.ts so artwork can use it). */

export const STAGE = { w: 1200, h: 700, wall: 440, floorMin: 470, floorMax: 690 } as const;
export const STREET = { plotW: 600, margin: 420, h: 800, ground: 520, walkMin: 610, walkMax: 660 } as const;
export const STREET_W = STREET.margin * 2 + STREET.plotW * PLOTS;
export const plotX = (plot: number) => STREET.margin + STREET.plotW * (plot + 0.5);
/** The street also runs this far to the left of plot 1, where the shops are. */
export const STREET_MIN = -920;
export const SHOP_X = { bakery: -596, van: -196 } as const;
