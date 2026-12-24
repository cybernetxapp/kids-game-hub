import { STICKER_BY_ID } from '../data/stickers';
import type { ShopId } from '../data/types';
import type { Placed } from '../engine/scene';
import { dataUrl, dieCut, GRAIN, Pen, svgOf, type Art } from './kit';
import { roomBody, roomSvg } from './rooms';

/** Finished pictures, drawn once and kept. A sticker is one <img>, however detailed it is. */

export interface StickerArt extends Art {
  url: string;
}
const arts = new Map<string, StickerArt>();
export function artOf(id: string, flip = false): StickerArt {
  const key = flip ? `${id}~` : id;
  let art = arts.get(key);
  if (!art) {
    const pen = new Pen(flip ? `${id}-m` : id, flip);
    STICKER_BY_ID.get(id)!.draw(pen);
    const cut = dieCut(pen);
    art = { ...cut, url: dataUrl(svgOf(cut)) };
    arts.set(key, art);
  }
  return art;
}

const rooms = new Map<ShopId, string>();
export function roomUrl(shop: ShopId): string {
  let url = rooms.get(shop);
  if (!url) rooms.set(shop, (url = dataUrl(roomSvg(shop))));
  return url;
}

/** The part of the scene that shows on screen: the room with a little air around it. */
export const VIEW = { x: 26, y: 76, w: 948, h: 1100 } as const;

/** A whole decorated shop as one picture, for cards and saved creations. */
export function sceneSvg(shop: ShopId, stickers: readonly Placed[], width = 420): string {
  const parts = stickers.map((s) => `<g transform="translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.k})">${artOf(s.id, s.f).body}</g>`);
  const { x, y, w, h } = VIEW;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${Math.round((width * h) / w)}"><defs>${GRAIN}</defs>${roomBody(shop)}${parts.join('')}</svg>`;
}
