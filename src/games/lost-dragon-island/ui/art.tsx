import { createContext, memo, useContext, useEffect, useRef } from 'react';
import { SPECIES_BY_ID, type Stage } from '../data/dragons';
import { RESOURCE_IDS, resourceName, type Bag, type ResourceId } from '../data/resources';
import { drawBuilding } from '../render/buildingArt';
import { drawHabitat } from '../render/habitatArt';
import { drawDecor } from '../render/decorArt';
import { drawDragon, dragonHeight, dragonScale, type DragonPose } from '../render/dragonArt';
import { drawEgg } from '../render/eggArt';
import { drawResourceIcon } from '../render/icons';
import type { BuildingKind } from '../data/buildings';
import type { HabitatType } from '../data/elements';
import type { DecorArt } from '../data/decorations';

/**
 * Small canvas pictures for the interface: dragon portraits, eggs, resource icons, building and
 * habitat previews. Animated ones pause when `still` (calm motion) is set.
 */

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

/** True while the hub's pause menu is open: moving pictures hold still. */
export const ArtPaused = createContext(false);

export function ArtCanvas({ draw, width, height, animate = false, className, label }: { draw: Draw; width: number; height: number; animate?: boolean; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const start = useRef(performance.now());
  const moving = animate && !useContext(ArtPaused);

  const paint = useRef((now: number) => void now);
  paint.current = (now) => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    try {
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height, Math.max(0, (now - start.current) / 1000));
    } catch {
      /* drawing must never crash the interface */
    }
  };

  // Still pictures repaint whenever they change (a dragon grew, a habitat was upgraded...).
  useEffect(() => {
    if (!moving) paint.current(performance.now());
  });
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 10) return;
      last = now;
      paint.current(now);
    };
    paint.current(performance.now());
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [moving]);
  return <canvas ref={ref} className={className} style={{ width, height }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export const DragonPic = memo(function DragonPic({
  species,
  stage,
  size,
  animate = false,
  pose,
  silhouette,
  flip,
}: {
  species: string;
  stage: Stage;
  size: number;
  animate?: boolean;
  pose?: (t: number) => Partial<DragonPose>;
  silhouette?: string;
  flip?: boolean;
}) {
  const sp = SPECIES_BY_ID.get(species);
  const poseRef = useRef(pose);
  poseRef.current = pose;
  if (!sp) return null;
  const draw: Draw = (ctx, w, h, t) => {
    // Fit the adult-sized frame so growth stages look smaller/bigger inside the same box.
    // Fit each stage to the box, babies a little smaller so growing up still feels big.
    const stageH = dragonHeight(sp, stage) * dragonScale(sp, stage);
    const s = ((h * 0.74 * [0.8, 0.9, 1][stage]) / Math.max(40, stageH)) * dragonScale(sp, stage);
    const p = poseRef.current?.(t) ?? {};
    ctx.translate(w / 2 + (flip ? 1 : -1) * w * 0.04, h * 0.9);
    ctx.scale(s * (flip ? -1 : 1), s);
    // a preview's `lift` is a fraction of the dragon's height, so hops look the same at every size
    drawDragon(ctx, sp, { t, stage, silhouette, ...p, lift: (p.lift ?? 0) * dragonHeight(sp, stage) });
  };
  return <ArtCanvas draw={draw} width={size} height={size} animate={animate} label={silhouette ? 'Undiscovered dragon' : sp.name} />;
});

export const EggPic = memo(function EggPic({ species, size, warmth = 0, animate = false, wobble = 0, silhouette }: { species: string; size: number; warmth?: number; animate?: boolean; wobble?: number; silhouette?: string }) {
  const draw: Draw = (ctx, w, h, t) => {
    ctx.translate(w / 2, h * 0.52);
    const s = (h * 0.8) / 64;
    ctx.scale(s, s);
    drawEgg(ctx, species, { t, warmth, wobble, silhouette });
  };
  return <ArtCanvas draw={draw} width={size} height={size} animate={animate} label="Dragon egg" />;
});

export const ResIcon = memo(function ResIcon({ id, size = 22 }: { id: ResourceId; size?: number }) {
  return <ArtCanvas draw={(ctx, w, h) => drawResourceIcon(ctx, id, w / 2, h / 2, w * 0.42)} width={size} height={size} label={resourceName(id)} />;
});

export const BuildingPic = memo(function BuildingPic({ kind, level, size, island, animate = false }: { kind: Exclude<BuildingKind, 'habitat'>; level: number; size: number; island?: string; animate?: boolean }) {
  const draw: Draw = (ctx, w, h, t) => {
    const s = w / 300;
    ctx.translate(w / 2, h * 0.8);
    ctx.scale(s, s);
    drawBuilding(ctx, kind, { level, t, island });
  };
  return <ArtCanvas draw={draw} width={size} height={size * 0.8} animate={animate} />;
});

export const HabitatPic = memo(function HabitatPic({ type, level, size, animate = false }: { type: HabitatType; level: number; size: number; animate?: boolean }) {
  const draw: Draw = (ctx, w, h, t) => {
    const s = w / 190;
    ctx.translate(w / 2, h * 0.72);
    ctx.scale(s, s);
    drawHabitat(ctx, type, level, t);
  };
  return <ArtCanvas draw={draw} width={size} height={size * 0.75} animate={animate} />;
});

export const DecorPic = memo(function DecorPic({ art, color, size }: { art: DecorArt; color: string; size: number }) {
  const draw: Draw = (ctx, w, h, t) => {
    const s = w / 80;
    ctx.translate(w / 2, h * 0.82);
    ctx.scale(s, s);
    drawDecor(ctx, art, color, t);
  };
  return <ArtCanvas draw={draw} width={size} height={size} />;
});

/** "20 [wood] 15 [stone]" with missing amounts highlighted. */
export function CostList({ cost, have, small }: { cost: Bag; have?: Partial<Record<ResourceId, number>>; small?: boolean }) {
  const entries = RESOURCE_IDS.filter((r) => (cost[r] ?? 0) > 0);
  if (!entries.length) return <span className="ldi-cost ldi-cost--free">Free</span>;
  return (
    <span className={`ldi-cost${small ? ' ldi-cost--small' : ''}`}>
      {entries.map((r) => {
        const need = cost[r]!;
        const short = have ? (have[r] ?? 0) < need : false;
        return (
          <span key={r} className={`ldi-cost__item${short ? ' is-short' : ''}`} aria-label={`${need} ${resourceName(r)}${short ? ' (not enough yet)' : ''}`}>
            <ResIcon id={r} size={small ? 18 : 22} />
            {need}
          </span>
        );
      })}
    </span>
  );
}

export function Stars({ n, max = 5, color = '#FFB300' }: { n: number; max?: number; color?: string }) {
  return (
    <span className="ldi-stars" aria-label={`${n} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" fill={i < n ? color : 'rgba(0,0,0,0.15)'} />
        </svg>
      ))}
    </span>
  );
}
