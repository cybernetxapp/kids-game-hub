import { useEffect, useRef, type CSSProperties } from 'react';
import { abilityById, type AbilityId } from '../data/abilities';
import { isBossId, type CreatureId } from '../data/creatures';
import type { CritterId } from '../data/critters';
import type { HatId, OutfitId } from '../data/outfits';
import type { PassiveId } from '../data/passives';
import type { PerkId } from '../data/perks';
import type { WorldId } from '../data/worlds';
import { drawCreature } from '../render/creatureArt';
import { drawCritter, IDLE, wearableIcon, type Pose } from '../render/critterArt';
import type { Ctx } from '../render/kit';
import * as P from '../render/propArt';
import { decorAt, DECOR_CELL, drawDecor, drawGround } from '../render/worldArt';

/** The game's drawings as React elements. They are the same vector drawings the run uses. */

const dpr = () => Math.min(2.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);

/** A still picture. `r` is how far the drawing reaches from its middle. */
export function Art({ draw, id, size, r = 32, oy = 0, className, label, dark }: { draw: (c: Ctx) => void; /** Changes when the picture does. */ id: string; size: number; r?: number; /** Moves the drawing down, in art units. */ oy?: number; className?: string; label?: string; /** Undiscovered: just a silhouette. */ dark?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(draw);
  fn.current = draw;
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const px = Math.round(size * dpr());
    cv.width = cv.height = px;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const k = px / (r * 2);
    c.translate(px / 2, px / 2 + oy * k);
    c.scale(k, k);
    fn.current(c);
    if (dark) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = '#4a3a6a';
      c.fillRect(0, 0, px, px);
      c.globalCompositeOperation = 'source-over';
    }
  }, [id, size, r, oy, dark]);
  return <canvas ref={ref} className={className} style={{ width: size, height: size, flex: 'none' }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export const AbilityIcon = ({ id, evolved = false, size, dark }: { id: AbilityId; evolved?: boolean; size: number; dark?: boolean }) => (
  <Art id={`a:${id}:${evolved}`} size={size} r={31} dark={dark} draw={(c) => P.abilityIcon(c, id, evolved)} />
);
export const PassiveIcon = ({ id, size }: { id: PassiveId; size: number }) => <Art id={`p:${id}`} size={size} r={31} draw={(c) => P.passiveIcon(c, id)} />;
export const PerkIcon = ({ id, size }: { id: PerkId; size: number }) => <Art id={`k:${id}`} size={size} r={31} draw={(c) => P.perkIcon(c, id)} />;
export const CoinIcon = ({ size }: { size: number }) => <Art id="coin" size={size} r={21} draw={(c) => P.coin(c)} />;
export const CreatureArt = ({ id, size, dark }: { id: CreatureId; size: number; dark?: boolean }) => (
  <Art id={`c:${id}`} size={size} r={isBossId(id) ? 42 : 28} oy={isBossId(id) ? 31 : 21} dark={dark} draw={(c) => drawCreature(c, id, 0.2)} />
);
export const WearableArt = ({ id, slot, size }: { id: HatId | OutfitId; slot: 'hat' | 'outfit'; size: number }) => <Art id={`w:${id}`} size={size} r={27} draw={(c) => wearableIcon(c, id, slot)} />;

/** A critter, breathing and blinking (or running, or cheering). */
export function CritterView({ id, size, hat, outfit, run = 0, win, sleepy, dark, still, className, style }: { id: CritterId; size: number; hat?: HatId | null; outfit?: OutfitId | null; run?: number; win?: boolean; sleepy?: boolean; dark?: boolean; still?: boolean; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const px = Math.round(size * dpr());
    cv.width = cv.height = px;
    let raf = 0;
    let t = 1;
    let last = 0;
    const paint = () => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, px, px);
      const k = px / 92;
      c.translate(px * 0.53, px * 0.93);
      c.scale(k, k);
      const pose: Pose = { ...IDLE, t, run, win: !!win, sleepy, hat, outfit };
      drawCritter(c, id, pose);
      if (dark) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = '#5a4a7a';
        c.fillRect(0, 0, px, px);
        c.globalCompositeOperation = 'source-over';
      }
    };
    paint();
    if (still || dark) return;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // half speed is plenty for a menu, and kind to the battery
      if (now - last < 30) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      paint();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, size, hat, outfit, run, win, sleepy, dark, still]);
  return <canvas ref={ref} className={className} style={{ width: size, height: size, flex: 'none', ...style }} aria-hidden="true" />;
}

const SQUEEZE = 0.52;
/** Finished pictures of the worlds: they never change, and take a while to draw. */
const WORLD_PICS = new Map<string, HTMLCanvasElement>();

/** A little window onto a world. */
export function WorldPic({ id, w, h }: { id: WorldId; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const k = dpr();
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    const key = `${id}:${cv.width}x${cv.height}`;
    const done = WORLD_PICS.get(key);
    if (done) {
      c.drawImage(done, 0, 0);
      return;
    }
    const z = (cv.width / 520) * 1.05;
    const [ox, oy] = { woods: [700, 1330], sugar: [700, 1330], bay: [700, 1330], starfall: [700, 1330] }[id];
    c.setTransform(z, 0, 0, z, -ox * z, -oy * z);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 512;
    const tc = tile.getContext('2d');
    if (tc) drawGround(tc, id);
    for (let y = Math.floor(oy / 512); y * 512 < oy + cv.height / z; y++)
      for (let x = Math.floor(ox / 512); x * 512 < ox + cv.width / z; x++) {
        // a hair bigger, so no line shows where two squares meet
        c.drawImage(tile, x * 512, y * 512, 512.6, 512.6);
      }
    // squeeze the scenery together so a small picture still shows what lives here
    const all = [];
    const cell = DECOR_CELL * SQUEEZE;
    for (let y = Math.floor(oy / cell) - 1; y * cell < oy + cv.height / z + 160; y++) for (let x = Math.floor(ox / cell) - 1; x * cell < ox + cv.width / z + 60; x++) all.push(decorAt(id, x, y));
    for (const d of all.filter((x) => !!x).sort((a, b) => a.y - b.y)) {
      c.save();
      c.translate(d.x * SQUEEZE, d.y * SQUEEZE);
      if (d.flip) c.scale(-1, 1);
      drawDecor(c, d.def.kind, d.v);
      c.restore();
    }
    tile.width = tile.height = 0;
    const keep = document.createElement('canvas');
    keep.width = cv.width;
    keep.height = cv.height;
    keep.getContext('2d')?.drawImage(cv, 0, 0);
    WORLD_PICS.set(key, keep);
  }, [id, w, h]);
  return <canvas ref={ref} style={{ width: '100%', height: '100%' }} aria-hidden="true" />;
}

/** Ability + helper item = evolution. Undiscovered evolutions stay a mystery. */
export function Recipe({ id, known, hasPassive, size = 34 }: { id: AbilityId; known: boolean; hasPassive?: boolean; size?: number }) {
  const a = abilityById(id);
  return (
    <span className="cc-recipe">
      <AbilityIcon id={id} size={size} />
      <b>+</b>
      <span className={`cc-recipe__need${hasPassive ? ' has' : ''}`}>
        <PassiveIcon id={a.evo.needs} size={size} />
      </span>
      <b>=</b>
      {known ? <AbilityIcon id={id} evolved size={size} /> : <span className="cc-recipe__q" style={{ width: size, height: size, fontSize: size * 0.62 }}>?</span>}
    </span>
  );
}
