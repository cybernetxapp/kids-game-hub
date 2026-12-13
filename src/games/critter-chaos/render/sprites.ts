import type { Ctx } from './kit';

/** A picture drawn once and then stamped many times. */
export interface Sprite {
  img: HTMLCanvasElement;
  /** Size and origin in world units. */
  w: number;
  h: number;
  ox: number;
  oy: number;
}

export interface Box {
  /** How far the drawing reaches from its origin, in world units. */
  l: number;
  r: number;
  t: number;
  b: number;
}

/**
 * Turns the vector art into small bitmaps at exactly the size they appear on screen. A crowd of
 * hundreds is then just hundreds of image stamps, which phones are very good at.
 */
export class Sprites {
  private map = new Map<string, Sprite>();
  /** Bitmap pixels per world unit. */
  scale = 2;

  setScale(s: number): void {
    const next = Math.max(0.75, Math.min(3, Math.round(s * 4) / 4));
    if (next === this.scale) return;
    this.scale = next;
    this.clear();
  }

  clear(): void {
    // Shrinking a canvas frees its memory straight away (Safari keeps it otherwise).
    for (const s of this.map.values()) s.img.width = s.img.height = 0;
    this.map.clear();
  }

  get size(): number {
    return this.map.size;
  }

  get(key: string, box: Box, draw: (c: Ctx) => void): Sprite {
    const hit = this.map.get(key);
    if (hit) return hit;
    const w = box.l + box.r;
    const h = box.t + box.b;
    const img = document.createElement('canvas');
    img.width = Math.max(1, Math.ceil(w * this.scale));
    img.height = Math.max(1, Math.ceil(h * this.scale));
    const c = img.getContext('2d');
    if (c) {
      c.scale(this.scale, this.scale);
      c.translate(box.l, box.t);
      draw(c);
    }
    const s: Sprite = { img, w, h, ox: box.l, oy: box.t };
    this.map.set(key, s);
    return s;
  }

  /** The same picture in solid white, for the "ouch!" flash. */
  white(key: string, of: Sprite): Sprite {
    const k = `${key}#w`;
    const hit = this.map.get(k);
    if (hit) return hit;
    const img = document.createElement('canvas');
    img.width = of.img.width;
    img.height = of.img.height;
    const c = img.getContext('2d');
    if (c) {
      c.drawImage(of.img, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(255,255,255,.82)';
      c.fillRect(0, 0, img.width, img.height);
    }
    const s: Sprite = { img, w: of.w, h: of.h, ox: of.ox, oy: of.oy };
    this.map.set(k, s);
    return s;
  }
}

export const box = (r: number): Box => ({ l: r, r, t: r, b: r });
