import { memo, useEffect, useRef } from 'react';
import type { Look } from '../data/cosmetics';
import { SPECIES_BY_ID } from '../data/species';
import { artHeight, drawInsect, IDLE, type Pose } from '../render/insectArt';

/**
 * Canvas pictures for the interface: insect portraits (still or gently animated), used on
 * cards, the Bug Book, the wardrobe preview and the results screen.
 */

/** Flyers hover a little above their shadow. */
const AIR = (plan: string) => (plan === 'odonata' || plan === 'bee' ? -14 : 0);

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

export function ArtCanvas({ draw, width, height, animate = false, className, label, redraw }: { draw: Draw; width: number; height: number; animate?: boolean; className?: string; label?: string; redraw?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = 2; // the interface is drawn larger on big screens, so always keep pictures sharp
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = c.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, width, height);
      try {
        drawRef.current(ctx!, width, height, Math.max(0, (now - start) / 1000));
      } catch {
        /* drawing must never crash the interface */
      }
      if (animate) raf = requestAnimationFrame(frame);
    };
    frame(start);
    return () => cancelAnimationFrame(raf);
  }, [width, height, animate, redraw]);
  return <canvas ref={ref} className={className} style={{ width, height }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const boxes = new Map<string, Box | null>();

/** Where a still insect's ink really is (feet at 0,0), so long horns and legs are never cut off. */
function inkBox(key: string, paint: (ctx: CanvasRenderingContext2D) => void): Box | null {
  const known = boxes.get(key);
  if (known !== undefined) return known;
  const size = 240; // measured at half size: plenty for a frame, and quick on phones
  const ox = 120;
  const oy = 170;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  let box: Box | null = null;
  if (ctx) {
    ctx.translate(ox, oy);
    ctx.scale(0.5, 0.5);
    paint(ctx);
    const px = ctx.getImageData(0, 0, size, size).data;
    let x0 = size;
    let x1 = -1;
    let y0 = size;
    let y1 = -1;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (px[(y * size + x) * 4 + 3] > 20) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = y;
        }
    if (x1 >= 0) box = { left: (x0 - ox) * 2, right: (x1 + 1 - ox) * 2, top: (y0 - oy) * 2, bottom: (y1 + 1 - oy) * 2 };
  }
  boxes.set(key, box);
  return box;
}

/** The same, for one species wearing a look. */
export function insectBox(species: string, look: Look | undefined): Box | null {
  const sp = SPECIES_BY_ID.get(species);
  if (!sp) return null;
  return inkBox(`${species}|${JSON.stringify(look ?? {})}`, (c) => {
    c.translate(0, AIR(sp.art.plan));
    drawInsect(c, sp.art, { ...IDLE, t: 0.6 }, look);
  });
}

export const InsectPic = memo(function InsectPic({
  species,
  size,
  height,
  animate = false,
  look,
  pose,
  silhouette,
  flip,
  fit,
  label,
  className,
}: {
  species: string;
  size: number;
  height?: number;
  animate?: boolean;
  look?: Look;
  pose?: (t: number) => Partial<Pose>;
  silhouette?: string;
  flip?: boolean;
  /** Size the picture to the whole insect, horns and all. */
  fit?: boolean;
  label?: string;
  className?: string;
}) {
  const sp = SPECIES_BY_ID.get(species);
  const poseRef = useRef(pose);
  poseRef.current = pose;
  const lookRef = useRef(look);
  lookRef.current = look;
  if (!sp) return null;
  const h = height ?? size;
  const draw: Draw = (ctx, w, hh, t) => {
    const ah = artHeight(sp.art);
    let s = Math.min((w * 0.86) / 125, (hh * 0.8) / ah);
    let x = w / 2 - 4 * s * (flip ? -1 : 1);
    let y = hh * 0.9;
    if (fit) {
      const b = insectBox(species, lookRef.current);
      if (b) {
        const bottom = Math.max(b.bottom, 7);
        const room = animate ? 0.86 : 0.96; // moving bugs need a little space to move in
        s = Math.min((w * room) / (b.right - b.left), (hh * room) / (bottom - b.top));
        x = w / 2 - ((b.left + b.right) / 2) * s * (flip ? -1 : 1);
        y = hh * 0.98 - bottom * s;
      }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -s : s, s);
    // soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const extra = poseRef.current?.(t) ?? {};
    ctx.translate(0, AIR(sp.art.plan));
    drawInsect(ctx, sp.art, { ...IDLE, t: animate ? t : 0.6, ...extra }, silhouette ? undefined : lookRef.current, { silhouette });
    ctx.restore();
  };
  return <ArtCanvas draw={draw} width={size} height={h} animate={animate} label={label} className={className} redraw={`${species}|${silhouette ?? ''}|${flip ? 1 : 0}|${JSON.stringify(look ?? {})}`} />;
});
