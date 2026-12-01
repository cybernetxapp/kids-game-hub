import { memo, useEffect, useRef } from 'react';
import type { Look } from '../data/cosmetics';
import { SPECIES_BY_ID } from '../data/species';
import { artHeight, drawInsect, IDLE, type Pose } from '../render/insectArt';

/**
 * Canvas pictures for the interface: insect portraits (still or gently animated), used on
 * cards, the Bug Book, the wardrobe preview and the results screen.
 */

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

export function ArtCanvas({ draw, width, height, animate = false, className, label, redraw }: { draw: Draw; width: number; height: number; animate?: boolean; className?: string; label?: string; redraw?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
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

export const InsectPic = memo(function InsectPic({
  species,
  size,
  height,
  animate = false,
  look,
  pose,
  silhouette,
  flip,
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
    const s = Math.min((w * 0.86) / 125, (hh * 0.8) / ah);
    ctx.save();
    ctx.translate(w / 2 - 4 * s * (flip ? -1 : 1), hh * 0.9);
    ctx.scale(flip ? -s : s, s);
    // soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const extra = poseRef.current?.(t) ?? {};
    const air = sp.art.plan === 'odonata' || sp.art.plan === 'bee' ? -14 : 0;
    ctx.translate(0, air);
    drawInsect(ctx, sp.art, { ...IDLE, t: animate ? t : 0.6, ...extra }, silhouette ? undefined : lookRef.current, { silhouette });
    ctx.restore();
  };
  return <ArtCanvas draw={draw} width={size} height={h} animate={animate} label={label} className={className} redraw={`${species}|${silhouette ?? ''}|${flip ? 1 : 0}|${JSON.stringify(look ?? {})}`} />;
});
