import { BUILDINGS } from '../data/buildings';
import { DECOR_BY_ID } from '../data/decorations';
import { SPECIES_BY_ID, type Personality, type SpeciesDef, type Stage } from '../data/dragons';
import { elementOf, type ParticleKind } from '../data/elements';
import { ISLANDS, WORLD_H, WORLD_W, islandById, type IslandDef, type SiteDef } from '../data/islands';
import { FOOD_BY_ID, type ResourceId } from '../data/resources';
import * as L from '../engine/logic';
import type { LdiSave } from '../engine/state';
import { drawBuilding, drawCave, drawForage, drawObstacle, farmFieldRects, hatcheryNests } from './buildingArt';
import { clamp, ease, lerp, rgba } from './color';
import { drawDecor, drawTree } from './decorArt';
import { HOP_TIME, drawDragon, dragonHeight, dragonScale, flightHeight, hop, mouthPoint, type DragonPose } from './dragonArt';
import { drawEgg } from './eggArt';
import { drawResourceIcon } from './icons';
import { Particles, type FxKind } from './particles';
import { DAY_LENGTH, drawEvening, eveningAmount, type Light } from './evening';
import { drawHabitat, drawPlot } from './habitatArt';
import { sparkleStar } from './shapes';
import { drawRainbowBridge, drawSky } from './skyArt';
import { TERRAIN_BELOW, buildTerrain, terrainKey, treeSpots } from './terrain';

/**
 * The living island: draws the terrain, buildings, habitats, decorations and dragons, runs the
 * camera (drag to pan, pinch/wheel to zoom), the dragons' little lives, and all the restoration
 * and collection effects. Game rules stay in engine/logic.ts; this only draws and reports taps.
 */

export type Hit =
  | { type: 'site'; id: string }
  | { type: 'dragon'; id: string }
  | { type: 'wish'; id: string }
  | { type: 'decor'; id: string }
  | { type: 'forage'; index: number }
  | { type: 'ground'; x: number; y: number };

export interface WorldCallbacks {
  onTap(hit: Hit): void;
  /** Decorate mode: a decoration was dragged and dropped at a new spot. */
  onDecorDrop(id: string, x: number, y: number): void;
  /** The sun has just gone down. */
  onEvening?(): void;
}

export type WorldMode = 'normal' | 'decor' | 'move';

const DRAGON_WORLD = 0.78; // world units per dragon-art unit
const DECOR_SCALE = 1.45; // decorations are drawn a little larger than their art units
const ICON_HEIGHT: Record<string, number> = {
  castle: 250,
  hatchery: 130,
  farm: 90,
  workshop: 120,
  storage: 110,
  library: 140,
  sanctuary: 90,
  harbour: 70,
  monument: 150,
  nest: 40,
  windmill: 150,
  forge: 110,
  mine: 100,
  lighthouse: 200,
  skytemple: 190,
};

type Mode = 'idle' | 'walk' | 'sleep' | 'fly' | 'play' | 'eat' | 'special' | 'dance' | 'jump' | 'stretch' | 'happy' | 'work';

interface Actor {
  id: string;
  sp: SpeciesDef;
  stage: Stage;
  personality: Personality;
  homeKey: string;
  hx: number;
  hy: number;
  hrx: number;
  hry: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  facing: 1 | -1;
  mode: Mode;
  timer: number;
  phase: number;
  blink: number;
  happy: number;
  buddy: string | null;
  work: { x: number; y: number; until: number; kind: string } | null;
  growPop: number;
  /** World time the current jump or flight began. */
  since: number;
  /** Current squash for hops (-1..1). */
  squash: number;
  /** The loop a flight circles: centre, radii, starting angle and how long it lasts. */
  flight: { cx: number; cy: number; rx: number; ry: number; a0: number; total: number } | null;
  /** Out and about for a wish: over to a friend, or to the pool for a splash. */
  visit: { x: number; y: number; until: number; kind: 'friend' | 'splash'; host?: string; there: boolean } | null;
  /** The last picture of this dragon, reused for a frame or two when the island is busy. */
  sprite: { canvas: HTMLCanvasElement; at: number; scale: number; noShadow: boolean } | null;
}

/** Room around a dragon in its picture, in dragon-art units (wings up, tail out, glow and all). */
const SPRITE = { left: 135, right: 115, up: 190, down: 30 };
/** With more dragons than this on screen, each one is repainted 20 to 30 times a second instead of 60. */
const BUSY = 3;
/** Frames closer together than this are skipped, so a 120 Hz screen doesn't use twice the battery. */
const MIN_FRAME_MS = 10;
/** With more places than this on screen, their flags, smoke and water are repainted about 20 times a second. */
const BUSY_SITES = 2;

interface RestoreFx {
  siteId: string;
  prev: number;
  start: number;
  helper: string | null;
  kind: 'restore' | 'clear' | 'explore';
}

interface Flyer {
  res: ResourceId;
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  delay: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  icon?: ResourceId;
  t: number;
}

const WEIGHTS: Record<Personality, Partial<Record<Mode, number>>> = {
  playful: { walk: 3, jump: 3, play: 3, dance: 1, idle: 2, special: 1, fly: 1 },
  sleepy: { sleep: 5, idle: 3, walk: 2, stretch: 2, play: 0.5 },
  curious: { walk: 5, idle: 2, special: 1, stretch: 1, fly: 1 },
  brave: { walk: 3, fly: 3, special: 2, stretch: 1, idle: 1 },
  shy: { idle: 5, walk: 2, sleep: 1.5, play: 0.5 },
  mischievous: { special: 3, jump: 2, walk: 3, dance: 1.5, play: 1.5 },
  friendly: { play: 4, walk: 3, idle: 2, dance: 1, special: 1 },
};

export class World {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: WorldCallbacks;
  private save: LdiSave | null = null;
  private island: IslandDef = ISLANDS[0];
  private w = 1;
  private h = 1;
  private dpr = 1;
  private cam = { x: 800, y: 700, zoom: 1 };
  private camTarget: { x: number; y: number; zoom: number } | null = null;
  private vel = { x: 0, y: 0 };
  private raf = 0;
  private last = 0;
  private time = 0;
  private paused = false;
  private calm = false;
  private destroyed = false;
  private ground: HTMLCanvasElement | OffscreenCanvas | null = null;
  private fog: HTMLCanvasElement | OffscreenCanvas | null = null;
  private prevGround: HTMLCanvasElement | OffscreenCanvas | null = null;
  private prevFog: HTMLCanvasElement | OffscreenCanvas | null = null;
  private blend = 1;
  private tKey = '';
  private trees: ReturnType<typeof treeSpots> = [];
  private actors = new Map<string, Actor>();
  private fx = new Particles();
  private restores: RestoreFx[] = [];
  private flyers: Flyer[] = [];
  private texts: FloatText[] = [];
  private selected: { site: string | null; dragon: string | null; decor: string | null } = { site: null, dragon: null, decor: null };
  private mode: WorldMode = 'normal';
  private moveFrom: string | null = null;
  private focusSite: string | null = null;
  private evenings = true;
  private dayTime = 0;
  private evening = 0;
  private lights: Light[] = [];
  private drawn = 0;
  private busySites = false;
  private sitePics = new Map<string, { canvas: HTMLCanvasElement; at: number; used: number; scale: number; key: string }>();
  private prunedAt = 0;
  /** Something opaque (the hatching scene) hides the island, so there's nothing to draw. */
  private covered = false;
  private hud: Partial<Record<ResourceId, { x: number; y: number }>> = {};
  private indicators: { siteId: string; kind: 'collect' | 'crop' | 'helper' | 'cave' | 'ruin' | 'plot' | 'egg'; res?: ResourceId; element?: string; full?: boolean }[] = [];
  private indicatorAt = -1;
  private pointers = new Map<number, { x: number; y: number; sx: number; sy: number; t: number }>();
  private gesture: { kind: 'none' | 'pan' | 'pinch' | 'decor'; dist?: number; zoom?: number; decorId?: string; dx?: number; dy?: number; moved?: boolean } = { kind: 'none' };
  private dragDecor: { id: string; x: number; y: number; ok: boolean } | null = null;

  constructor(canvas: HTMLCanvasElement, cb: WorldCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    this.ctx = ctx;
    this.cb = cb;
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.start();
  }

  // ===========================================================================================
  // Public API
  // ===========================================================================================

  setSave(save: LdiSave) {
    const switching = !this.save || this.save.island !== save.island;
    this.save = save;
    if (switching) {
      this.island = islandById(save.island);
      this.trees = treeSpots(this.island);
      this.actors.clear();
      this.sitePics.clear();
      this.fx.clear();
      this.restores = [];
      this.tKey = '';
      this.dropOldGround();
      this.blend = 1;
      this.resetCamera();
    }
    this.syncTerrain();
    this.syncActors();
    this.indicatorAt = -1;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = Math.min(2, dpr || 1);
    // setting the size wipes the picture, so only do it when it really changed
    const cw = Math.round(this.w * this.dpr);
    const ch = Math.round(this.h * this.dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.cam.zoom = clamp(this.cam.zoom, this.minZoom(), this.maxZoom());
    this.clampCam();
    if (this.paused) this.render();
  }

  /** Stop drawing while something opaque is on top. */
  setCovered(on: boolean) {
    if (on === this.covered) return;
    this.covered = on;
    if (!on) this.start();
  }

  /** Seconds into the island's day (kept in the save, so evenings aren't only for long sessions). */
  get clock() {
    return this.dayTime;
  }
  setClock(t: number) {
    this.dayTime = t;
    this.evening = this.evenings ? eveningAmount(t) : 0;
  }

  setPaused(p: boolean) {
    this.paused = p;
    // a finger that was down when the pause menu opened may never report coming up
    this.pointers.clear();
    this.gesture = { kind: 'none' };
    this.dragDecor = null;
    if (!p) {
      this.last = performance.now();
      this.start();
    }
  }

  setReducedMotion(calm: boolean) {
    this.calm = calm;
    this.fx.calm = calm;
  }

  setSelection(sel: { site?: string | null; dragon?: string | null; decor?: string | null }) {
    this.selected = { site: sel.site ?? null, dragon: sel.dragon ?? null, decor: sel.decor ?? null };
  }

  setMode(mode: WorldMode, moveFrom: string | null = null) {
    this.mode = mode;
    this.moveFrom = moveFrom;
    if (mode !== 'decor') this.dragDecor = null;
  }

  /** For checks: where a dragon is and what it's up to. */
  dragonState(id: string) {
    const a = this.actors.get(id);
    return a ? { x: a.x, y: a.y, z: a.z, mode: a.mode, buddy: a.buddy } : null;
  }

  setEvenings(on: boolean) {
    this.evenings = on;
  }

  /** Dev tools: skip to sunset or to morning. */
  jumpToEvening(on: boolean) {
    this.dayTime = on ? DAY_LENGTH.day + DAY_LENGTH.dusk * 0.9 : 0;
  }

  /** Hearts and sparkles when a wish comes true. */
  wishFx(id: string) {
    const a = this.actors.get(id);
    if (!a) return;
    const top = a.y - this.dragonTop(a);
    this.fx.emit('heart', a.x, top, 12, { speed: 60, up: 80, size: 6, life: 1.8 });
    this.fx.emit('sparkle', a.x, top + 10, 18, { speed: 90, color: '#FFF6C2', size: 4 });
  }

  setQuestFocus(siteId: string | null) {
    this.focusSite = siteId;
  }

  setHudAnchors(a: Partial<Record<ResourceId, { x: number; y: number }>>) {
    this.hud = a;
  }

  /** Smoothly moves the camera to a site (or point). */
  focus(target: string | { x: number; y: number }, zoom?: number) {
    const p = typeof target === 'string' ? this.siteXY(target) : target;
    if (!p) return;
    const z = clamp(zoom ?? Math.max(this.cam.zoom, this.defaultZoom()), this.minZoom(), this.maxZoom());
    this.camTarget = { x: p.x, y: p.y - 30, zoom: z };
    if (this.calm) {
      this.cam = { ...this.camTarget };
      this.camTarget = null;
      this.clampCam();
    }
  }

  /** Pans just enough that a world point isn't hidden behind a panel on the right. */
  keepVisible(target: string | { x: number; y: number }, rightInset: number) {
    const p = typeof target === 'string' ? this.siteXY(target) : target;
    if (!p) return;
    const sp = this.worldToScreen(p.x, p.y);
    const visibleW = this.w - rightInset;
    if (visibleW < 160) return;
    const wanted = visibleW / 2;
    if (sp.x > visibleW - 60 || sp.x < 60) {
      const dx = (sp.x - wanted) / this.cam.zoom;
      this.camTarget = { x: this.cam.x + dx, y: this.cam.y, zoom: this.cam.zoom };
      if (this.calm) {
        this.cam = { ...this.camTarget };
        this.camTarget = null;
      }
    }
  }

  dragonXY(id: string) {
    const a = this.actors.get(id);
    return a ? { x: a.x, y: a.y } : null;
  }

  /** The helper flies over and works, then the building pops into its new look. */
  playRestore(siteId: string, prevLevel: number, helperId: string | null, kind: RestoreFx['kind'] = 'restore') {
    this.restores = this.restores.filter((r) => r.siteId !== siteId);
    this.restores.push({ siteId, prev: prevLevel, start: this.time, helper: helperId, kind });
    const p = this.siteXY(siteId);
    if (!p) return;
    if (helperId) {
      const a = this.actors.get(helperId);
      if (a) {
        a.work = { x: p.x, y: p.y, until: this.time + 2.2, kind };
        a.mode = 'work';
      }
    }
  }

  /** Resources fly from a world point to their counter in the HUD. */
  collectFx(x: number, y: number, bag: Partial<Record<ResourceId, number>>) {
    let delay = 0;
    let row = 0;
    for (const [res, amt] of Object.entries(bag) as [ResourceId, number][]) {
      if (!amt || amt < 1) continue;
      const n = Math.min(this.calm ? 2 : 6, Math.max(1, Math.round(amt / 6)));
      const target = this.hud[FOOD_BY_ID.has(res as never) ? 'dragonberry' : res] ?? this.hud.gold ?? { x: this.w - 40, y: 30 };
      const s = this.worldToScreen(x, y - 40);
      for (let i = 0; i < n; i++) {
        this.flyers.push({ res, x: s.x + (Math.random() - 0.5) * 30, y: s.y + (Math.random() - 0.5) * 20, tx: target.x, ty: target.y, t: 0, delay: delay + i * 0.06 });
      }
      this.texts.push({ x, y: y - 60 - row * 26, text: `+${Math.floor(amt)}`, color: '#FFFFFF', icon: res, t: 0 });
      delay += 0.12;
      row++;
    }
    this.fx.emit('sparkle', x, y - 40, 10, { speed: 60, color: '#FFF6C2', size: 3 });
  }

  floatText(x: number, y: number, text: string, color = '#FFFFFF') {
    this.texts.push({ x, y, text, color, t: 0 });
  }

  burst(x: number, y: number, kind: FxKind, n = 14, color?: string) {
    this.fx.emit(kind, x, y, n, { speed: 80, up: 40, color, size: kind === 'confetti' ? 6 : 4, life: 1.4 });
  }

  /** In-world reaction to care (hearts, a hop, element trick...). */
  dragonReact(id: string, action: string) {
    const a = this.actors.get(id);
    if (!a) return;
    const top = a.y - this.dragonTop(a);
    a.happy = 2.5;
    switch (action) {
      case 'pet':
      case 'feed':
        this.fx.emit('heart', a.x, top, 5, { speed: 30, up: 50, size: 5, life: 1.4 });
        a.mode = action === 'feed' ? 'eat' : 'happy';
        a.timer = 2;
        break;
      case 'grow':
        a.growPop = 1;
        this.fx.emit('confetti', a.x, top, 26, { speed: 120, up: 80, size: 6, life: 1.8 });
        this.fx.emit('sparkle', a.x, top + 20, 16, { speed: 70, color: '#FFF6C2' });
        a.mode = 'happy';
        a.timer = 2.5;
        break;
      default:
        if (action === 'fly' && a.sp.flies && a.stage > 0) {
          // a little loop-the-loop right where the dragon is, then land back there
          this.startFly(a, a.x, a.y - 10, 46, 16, 3.4);
        } else if (action === 'jump' || action === 'fly') {
          this.startJump(a, 4);
        } else {
          a.mode = (['dance', 'sleep', 'stretch', 'special', 'play'].includes(action) ? action : 'happy') as Mode;
          a.timer = action === 'sleep' ? 5 : 2.6;
        }
    }
  }

  private startJump(a: Actor, hops: number) {
    a.mode = 'jump';
    a.since = this.time;
    a.timer = HOP_TIME * hops;
    a.tx = a.x;
    a.ty = a.y;
  }

  private startFly(a: Actor, cx: number, cy: number, rx: number, ry: number, total: number) {
    a.mode = 'fly';
    a.since = this.time;
    a.timer = total;
    a.flight = { cx, cy, rx, ry, a0: Math.atan2((a.y - cy) / ry, (a.x - cx) / rx), total };
  }

  worldToScreen(x: number, y: number) {
    return { x: (x - this.cam.x) * this.cam.zoom + this.w / 2, y: (y - this.cam.y) * this.cam.zoom + this.h / 2 };
  }

  screenToWorld(x: number, y: number) {
    return { x: (x - this.w / 2) / this.cam.zoom + this.cam.x, y: (y - this.h / 2) / this.cam.zoom + this.cam.y };
  }

  /** World point at the centre of the screen (for placing new decorations). */
  centre() {
    return { x: this.cam.x, y: this.cam.y - 20 / this.cam.zoom };
  }

  siteXY(siteId: string): { x: number; y: number } | null {
    const s = this.island.sites.find((x) => x.id === siteId);
    return s ? { x: s.x, y: s.y } : null;
  }

  dragonScreen(id: string) {
    const a = this.actors.get(id);
    return a ? this.worldToScreen(a.x, a.y - a.z) : null;
  }

  zoomBy(f: number) {
    this.cam.zoom = clamp(this.cam.zoom * f, this.minZoom(), this.maxZoom());
    this.clampCam();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    // hand the big pictures back straight away: phones are slow to notice unused canvases
    this.dropOldGround();
    for (const c of [this.ground, this.fog]) if (c) c.width = c.height = 0;
    this.ground = null;
    this.fog = null;
    this.sitePics.clear();
    this.actors.clear();
  }

  /** The faded-out picture of the island is about 11 MB, so it goes as soon as it's finished with. */
  private dropOldGround() {
    for (const c of [this.prevGround, this.prevFog]) if (c) c.width = c.height = 0;
    this.prevGround = null;
    this.prevFog = null;
  }

  /** For tests/dev tools. */
  debugInfo() {
    return {
      actors: this.actors.size,
      dragons: [...this.actors.values()].map((a) => ({ id: a.id, mode: a.mode, x: a.x, y: a.y, z: a.z })),
      particles: this.fx.count,
      cam: { ...this.cam },
      island: this.island.id,
    };
  }

  // ===========================================================================================
  // Camera
  // ===========================================================================================

  private fitZoom() {
    return Math.min(this.w / (WORLD_W * 0.92), this.h / (WORLD_H * 0.92));
  }
  private minZoom() {
    return this.fitZoom() * 0.95;
  }
  private maxZoom() {
    return Math.max(this.fitZoom() * 3.6, 1.6);
  }
  private defaultZoom() {
    return clamp(Math.max(this.fitZoom() * 2.1, 0.72), this.minZoom(), this.maxZoom());
  }

  private resetCamera() {
    const home = this.island.home;
    this.cam = { x: home.x, y: home.y - 80, zoom: this.defaultZoom() };
    this.camTarget = null;
    this.clampCam();
  }

  private clampCam() {
    const halfW = this.w / 2 / this.cam.zoom;
    const halfH = this.h / 2 / this.cam.zoom;
    const mx = 80 + this.w * 0.25 / this.cam.zoom;
    const minX = Math.min(WORLD_W / 2, halfW - mx);
    const maxX = Math.max(WORLD_W / 2, WORLD_W - halfW + mx);
    const minY = Math.min(WORLD_H / 2, halfH - mx);
    const maxY = Math.max(WORLD_H / 2, WORLD_H - halfH + mx);
    this.cam.x = clamp(this.cam.x, minX, maxX);
    this.cam.y = clamp(this.cam.y, minY, maxY);
  }

  // ===========================================================================================
  // Input
  // ===========================================================================================

  private onDown = (e: PointerEvent) => {
    if (e.button > 0) return;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic event */
    }
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    this.pointers.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
    this.camTarget = null;
    this.vel = { x: 0, y: 0 };
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.gesture = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.cam.zoom };
      this.dragDecor = null;
      return;
    }
    // In decorate mode, grabbing the selected decoration drags it.
    if (this.mode === 'decor' && this.selected.decor) {
      const d = this.save?.islands[this.island.id].decor.find((o) => o.id === this.selected.decor);
      if (d) {
        const w = this.screenToWorld(x, y);
        const size = (DECOR_BY_ID.get(d.type)?.size ?? 40) * DECOR_SCALE;
        if (Math.abs(w.x - d.x) < size + 14 && w.y < d.y + 24 && w.y > d.y - size * 1.6 - 14) {
          this.gesture = { kind: 'decor', decorId: d.id, dx: d.x - w.x, dy: d.y - w.y, moved: false };
          this.dragDecor = { id: d.id, x: d.x, y: d.y, ok: true };
          return;
        }
      }
    }
    this.gesture = { kind: 'none' };
  };

  private onMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const dx = x - p.x;
    const dy = y - p.y;
    p.x = x;
    p.y = y;
    if (this.gesture.kind === 'pinch' && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const before = this.screenToWorld(mid.x, mid.y);
      this.cam.zoom = clamp((this.gesture.zoom ?? 1) * (dist / (this.gesture.dist || 1)), this.minZoom(), this.maxZoom());
      const after = this.screenToWorld(mid.x, mid.y);
      this.cam.x += before.x - after.x;
      this.cam.y += before.y - after.y;
      this.clampCam();
      return;
    }
    if (this.gesture.kind === 'decor' && this.dragDecor && this.save) {
      const w = this.screenToWorld(x, y);
      this.dragDecor.x = w.x + (this.gesture.dx ?? 0);
      this.dragDecor.y = w.y + (this.gesture.dy ?? 0);
      this.dragDecor.ok = L.isOpenLand(this.save, this.island.id, this.dragDecor.x, this.dragDecor.y, 12, this.dragDecor.id);
      this.gesture.moved = true;
      return;
    }
    if (this.gesture.kind === 'none' && Math.hypot(x - p.sx, y - p.sy) > 9) this.gesture = { kind: 'pan' };
    if (this.gesture.kind === 'pan') {
      this.cam.x -= dx / this.cam.zoom;
      this.cam.y -= dy / this.cam.zoom;
      this.vel = { x: (-dx / this.cam.zoom) * 60, y: (-dy / this.cam.zoom) * 60 };
      this.clampCam();
    }
  };

  private onUp = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.pointers.delete(e.pointerId);
    if (this.gesture.kind === 'pinch') {
      if (this.pointers.size === 0) this.gesture = { kind: 'none' };
      return;
    }
    if (this.gesture.kind === 'decor') {
      const d = this.dragDecor;
      this.gesture = { kind: 'none' };
      if (d && this.gesture && d.ok) this.cb.onDecorDrop(d.id, d.x, d.y);
      this.dragDecor = null;
      return;
    }
    if (this.gesture.kind === 'pan') {
      this.gesture = { kind: 'none' };
      if (this.calm) this.vel = { x: 0, y: 0 };
      return;
    }
    if (e.type === 'pointercancel') return;
    this.vel = { x: 0, y: 0 };
    this.swallowNextClick();
    this.cb.onTap(this.hitTest(p.x, p.y));
  };

  /**
   * On touch screens the browser sends a "click" just after the finger lifts, aimed at whatever is
   * under it by then. A tap on the island opens a panel right there, so that click would press the
   * panel's button (e.g. build the first habitat in the list). Eat that one click.
   */
  private swallowNextClick() {
    const stop = (ev: Event) => {
      ev.stopPropagation();
      ev.preventDefault();
      done();
    };
    const done = () => {
      window.removeEventListener('click', stop, true);
      window.clearTimeout(timer);
    };
    window.addEventListener('click', stop, true);
    const timer = window.setTimeout(done, 500);
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const r = this.canvas.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    const before = this.screenToWorld(mx, my);
    this.cam.zoom = clamp(this.cam.zoom * Math.exp(-e.deltaY * 0.0015), this.minZoom(), this.maxZoom());
    const after = this.screenToWorld(mx, my);
    this.cam.x += before.x - after.x;
    this.cam.y += before.y - after.y;
    this.clampCam();
  };

  hitTest(sx: number, sy: number): Hit {
    const save = this.save;
    const w = this.screenToWorld(sx, sy);
    if (!save) return { type: 'ground', x: w.x, y: w.y };
    const st = save.islands[this.island.id];
    const tol = 10 / this.cam.zoom;
    if (this.mode === 'normal' && save.wish) {
      const b = this.wishBubble();
      if (b && Math.hypot(w.x - b.x, w.y - b.y) < 30 * b.s + tol) return { type: 'wish', id: save.wish.dragon };
    }
    if (this.mode === 'decor') {
      const ds = [...st.decor].sort((a, b) => b.y - a.y);
      for (const d of ds) {
        const size = (DECOR_BY_ID.get(d.type)?.size ?? 40) * DECOR_SCALE;
        if (Math.abs(w.x - d.x) < size * 0.8 + tol && w.y < d.y + 14 + tol && w.y > d.y - size * 1.5 - tol) return { type: 'decor', id: d.id };
      }
      return { type: 'ground', x: w.x, y: w.y };
    }
    // floating bubbles (collect, harvest, eggs) are the easiest thing to tap
    const inv = 1 / Math.max(0.55, Math.min(1.4, this.cam.zoom));
    for (const ind of this.indicators) {
      if (ind.kind !== 'collect' && ind.kind !== 'crop' && ind.kind !== 'egg') continue;
      const s = this.island.sites.find((x) => x.id === ind.siteId);
      if (!s) continue;
      const by = s.y - this.siteHeight(s) - 18;
      if (Math.hypot(w.x - s.x, w.y - by) < (24 * inv) + tol) return { type: 'site', id: s.id };
    }
    // dragons first (front-most)
    const actors = [...this.actors.values()].sort((a, b) => b.y - a.y);
    for (const a of actors) {
      const s = DRAGON_WORLD * dragonScale(a.sp, a.stage);
      const hgt = dragonHeight(a.sp, a.stage) * s;
      const half = Math.max(26, 44 * s);
      if (Math.abs(w.x - a.x) < half + tol && w.y < a.y - a.z + 10 + tol && w.y > a.y - a.z - hgt - tol) return { type: 'dragon', id: a.id };
    }
    for (const [i, f] of st.forage.entries()) if (Math.hypot(w.x - f.x, w.y - f.y + 8) < 26 + tol) return { type: 'forage', index: i };
    // sites: closest whose box contains the point
    let best: { id: string; d: number } | null = null;
    for (const s of this.island.sites) {
      const r = this.siteRadius(s);
      const top = this.siteHeight(s);
      if (Math.abs(w.x - s.x) < r + tol && w.y < s.y + r * 0.38 + tol && w.y > s.y - top - tol) {
        const d = Math.hypot(w.x - s.x, (w.y - (s.y - top * 0.3)) * 0.6);
        if (!best || d < best.d) best = { id: s.id, d };
      }
    }
    if (best) return { type: 'site', id: best.id };
    return { type: 'ground', x: w.x, y: w.y };
  }

  private siteRadius(s: SiteDef) {
    if (s.kind === 'building') return BUILDINGS[s.building].radius;
    if (s.kind === 'plot') return 72;
    return 62;
  }

  private siteHeight(s: SiteDef) {
    if (s.kind === 'building') return ICON_HEIGHT[s.building] ?? 100;
    if (s.kind === 'plot') {
      const hab = this.save?.islands[this.island.id].sites[s.id]?.habitat;
      return hab ? 80 : 46;
    }
    if (s.kind === 'obstacle') return s.style === 'bridge' || s.style === 'lava' ? 30 : s.style === 'rainbow' ? 60 : 90;
    return 80;
  }

  // ===========================================================================================
  // State sync
  // ===========================================================================================

  private syncTerrain() {
    const save = this.save!;
    const id = this.island.id;
    const st = save.islands[id];
    const restored = new Set<string>();
    for (const s of this.island.sites) {
      const ss = st.sites[s.id];
      if (s.kind === 'building' ? ss.level > 0 : s.kind === 'plot' ? !!ss.habitat || st.regions.includes(s.region) : ss.done) restored.add(s.id);
    }
    const input = { island: this.island, open: st.regions, bloom: this.island.regions.map((_, i) => L.regionBloom(save, id, i)), restored };
    this.syncLights(restored);
    const key = terrainKey(input);
    if (key === this.tKey) return;
    const first = !this.tKey;
    this.tKey = key;
    try {
      const t = buildTerrain(input);
      if (!first && !this.calm) {
        this.dropOldGround();
        this.prevGround = this.ground;
        this.prevFog = this.fog;
        this.blend = 0;
      }
      this.ground = t.ground;
      this.fog = t.fog;
    } catch {
      this.ground = null;
      this.fog = null;
    }
  }

  /** Where the light comes from in the evening: lanterns on mended paths, windows, and glowing habitats. */
  private syncLights(restored: Set<string>) {
    const st = this.save!.islands[this.island.id];
    const out: Light[] = [];
    const at = new Map(this.island.sites.map((s) => [s.id, s]));
    for (const s of this.island.sites) {
      const ss = st.sites[s.id];
      if (s.kind === 'building' && ss.level > 0 && s.building !== 'nest') {
        const k = s.building === 'castle' || s.building === 'skytemple' ? 1.7 : 1;
        out.push({ x: s.x, y: s.y - 34 * k, r: 140 * k, color: 'warm', strength: 0.42 });
      }
      if (ss.habitat) out.push({ x: s.x, y: s.y, r: 120, color: ss.habitat === 'fire' ? 'fire' : ss.habitat === 'water' || ss.habitat === 'ice' ? 'blue' : ss.habitat === 'nature' ? 'green' : 'violet', strength: 0.34 });
    }
    for (const [a, b] of this.island.paths) {
      const p = at.get(a);
      const q = at.get(b);
      if (!p || !q || !restored.has(a) || !restored.has(b)) continue;
      const mx = (p.x + q.x) / 2 + (p.y - q.y) * 0.12;
      const my = (p.y + q.y) / 2 + (q.x - p.x) * 0.06;
      for (const u of [0.36, 0.64]) {
        const x = (1 - u) * (1 - u) * p.x + 2 * (1 - u) * u * mx + u * u * q.x;
        const y = (1 - u) * (1 - u) * p.y + 2 * (1 - u) * u * my + u * u * q.y;
        const crowded = this.island.sites.some((s) => s.kind === 'building' && s.building !== 'nest' && Math.hypot(s.x - x, s.y - y) < (s.building === 'castle' ? 150 : 95));
        if (!crowded) out.push({ x: x + 17, y: y - 26, r: 62, color: 'warm', strength: 0.55, post: true });
      }
    }
    this.lights = out;
  }

  private homeFor(d: LdiSave['dragons'][number]): { key: string; x: number; y: number; rx: number; ry: number } | null {
    if (d.home) {
      if (d.home.island !== this.island.id) return null;
      const s = this.island.sites.find((x) => x.id === d.home!.site);
      if (!s) return null;
      return { key: `site:${s.id}`, x: s.x, y: s.y + 6, rx: 64, ry: 22 };
    }
    if (this.island.id !== 'lost') return null;
    const h = this.island.home;
    return { key: 'meadow', x: h.x, y: h.y - 10, rx: 120, ry: 40 };
  }

  private syncActors() {
    const save = this.save!;
    const keep = new Set<string>();
    for (const d of save.dragons) {
      const home = this.homeFor(d);
      if (!home) continue;
      keep.add(d.id);
      const sp = SPECIES_BY_ID.get(d.species);
      if (!sp) continue;
      let a = this.actors.get(d.id);
      if (!a) {
        const ang = Math.random() * Math.PI * 2;
        a = {
          id: d.id,
          sp,
          stage: d.stage,
          personality: d.personality,
          homeKey: home.key,
          hx: home.x,
          hy: home.y,
          hrx: home.rx,
          hry: home.ry,
          x: home.x + Math.cos(ang) * home.rx * 0.6,
          y: home.y + Math.sin(ang) * home.ry * 0.6,
          z: 0,
          tx: home.x,
          ty: home.y,
          facing: Math.random() < 0.5 ? 1 : -1,
          mode: 'idle',
          timer: 1 + Math.random() * 2,
          phase: Math.random() * 10,
          blink: 2 + Math.random() * 3,
          happy: 0,
          buddy: null,
          work: null,
          growPop: 0,
          since: 0,
          squash: 0,
          flight: null,
          visit: null,
          sprite: null,
        };
        this.actors.set(d.id, a);
      } else {
        if (a.homeKey !== home.key) {
          // moving house: hop over to the new home
          a.homeKey = home.key;
          a.visit = null;
          a.timer = 3;
          if (a.sp.flies && a.stage > 0) this.startFly(a, home.x, home.y, home.rx * 0.5, home.ry * 0.5, 3);
          else a.mode = 'walk';
        }
        a.hx = home.x;
        a.hy = home.y;
        a.hrx = home.rx;
        a.hry = home.ry;
        if (a.stage !== d.stage) a.growPop = 1;
        a.stage = d.stage;
        a.personality = d.personality;
      }
    }
    for (const id of [...this.actors.keys()]) if (!keep.has(id)) this.actors.delete(id);
  }

  // ===========================================================================================
  // Simulation
  // ===========================================================================================

  private start() {
    if (this.raf || this.destroyed || this.paused || this.covered) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = 0;
      if (this.destroyed || this.paused || this.covered) return;
      if (now - this.last < MIN_FRAME_MS && now >= this.last) {
        this.raf = requestAnimationFrame(loop);
        return;
      }
      // rAF's timestamp can be a hair earlier than performance.now() on the first frame: never step backwards
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private update(dt: number) {
    this.time += dt;
    const before = this.evening;
    if (this.evenings) {
      this.dayTime += dt;
      this.evening = eveningAmount(this.dayTime);
      if (before < 0.5 && this.evening >= 0.5) this.cb.onEvening?.();
    } else {
      // switched off in Settings: the sun comes straight back up
      this.dayTime = 0;
      this.evening = Math.max(0, before - dt / 2);
    }
    // camera easing & inertia
    if (this.camTarget) {
      const k = 1 - Math.pow(0.0025, dt);
      this.cam.x = lerp(this.cam.x, this.camTarget.x, k);
      this.cam.y = lerp(this.cam.y, this.camTarget.y, k);
      this.cam.zoom = lerp(this.cam.zoom, this.camTarget.zoom, k);
      if (Math.abs(this.cam.x - this.camTarget.x) < 1 && Math.abs(this.cam.y - this.camTarget.y) < 1) this.camTarget = null;
      this.clampCam();
    } else if (this.gesture.kind === 'none' && (Math.abs(this.vel.x) > 1 || Math.abs(this.vel.y) > 1)) {
      this.cam.x += this.vel.x * dt;
      this.cam.y += this.vel.y * dt;
      this.vel.x *= Math.pow(0.04, dt);
      this.vel.y *= Math.pow(0.04, dt);
      this.clampCam();
    }
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / 1.4);
      if (this.blend >= 1) this.dropOldGround();
    }
    for (const a of this.actors.values()) this.updateActor(a, dt);
    this.fx.update(dt);
    this.prunePictures();
    for (const f of this.flyers) f.t += dt;
    this.flyers = this.flyers.filter((f) => f.t - f.delay < 0.75);
    for (const t of this.texts) t.t += dt;
    this.texts = this.texts.filter((t) => t.t < 1.6);
    this.restores = this.restores.filter((r) => this.time - r.start < 3);
    // ambient magic: fireflies near restored places, butterflies
    if (!this.calm && Math.random() < dt * 1.2) {
      const s = this.island.sites[Math.floor(Math.random() * this.island.sites.length)];
      if (this.save?.islands[this.island.id].regions.includes(s.region)) this.fx.emit(this.island.id === 'frostmoon' ? 'snow' : this.island.id === 'emberfall' ? 'ember' : 'sparkle', s.x + (Math.random() - 0.5) * 160, s.y - 20 - Math.random() * 60, 1, { speed: 10, size: 2.5, life: 2.5, color: '#FFF6C2' });
    }
  }

  private pickMode(a: Actor): Mode {
    const w = { ...WEIGHTS[a.personality] };
    const night = a.sp.element === 'shadow';
    if (this.evening > 0.6) {
      // everyone gets sleepy except the night dragons, who have been waiting for this
      if (night) {
        delete w.sleep;
        w.play = 4;
        w.dance = 3;
        w.fly = 3;
      } else w.sleep = (w.sleep ?? 1) * 3;
    } else if (a.sp.id === 'nightbloom') w.sleep = 14;
    const entries = (Object.entries(w) as [Mode, number][]).filter(([m]) => (m === 'fly' ? a.sp.flies && a.stage > 0 && a.homeKey !== 'meadow' : true));
    const total = entries.reduce((n, [, v]) => n + v, 0);
    let r = Math.random() * total;
    for (const [m, v] of entries) {
      r -= v;
      if (r <= 0) return m;
    }
    return 'idle';
  }

  /** A visiting dragon has got where it was going. */
  private arrive(a: Actor) {
    const v = a.visit!;
    v.there = true;
    v.until = this.time + 7;
    if (v.kind === 'splash') {
      this.startJump(a, 7);
      return;
    }
    const host = v.host ? this.actors.get(v.host) : undefined;
    if (!host) return;
    for (const [me, other] of [
      [a, host],
      [host, a],
    ]) {
      me.mode = 'play';
      me.buddy = other.id;
      me.flight = null;
      me.timer = 6.5;
      me.tx = host.hx + (me === a ? 34 : 0);
      me.ty = host.hy;
    }
  }

  /** A friend hurries over to play. False if either of them isn't on this island. */
  visitFriend(friend: string, host: string): boolean {
    const a = this.actors.get(friend);
    const b = this.actors.get(host);
    if (!a || !b || a === b) return false;
    b.visit = null;
    a.visit = { x: b.hx, y: b.hy, until: this.time + 14, kind: 'friend', host, there: false };
    return true;
  }

  /** Off to the nearest Water Habitat for a splash. */
  visitPool(id: string): { x: number; y: number } | null {
    const a = this.actors.get(id);
    if (!a || !this.save) return null;
    const st = this.save.islands[this.island.id];
    const pools = this.island.sites.filter((s) => st.sites[s.id]?.habitat === 'water').sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
    if (!pools.length) return null;
    a.visit = { x: pools[0].x, y: pools[0].y + 10, until: this.time + 14, kind: 'splash', there: false };
    return { x: pools[0].x, y: pools[0].y };
  }

  private updateActor(a: Actor, dt: number) {
    a.phase += dt;
    a.blink -= dt;
    if (a.blink < -0.14) a.blink = 2 + Math.random() * 4;
    a.happy = Math.max(0, a.happy - dt);
    a.growPop = Math.max(0, a.growPop - dt * 0.8);
    a.timer -= dt;
    const speed = (a.stage === 0 ? 26 : a.stage === 1 ? 34 : 40) * (a.personality === 'playful' ? 1.2 : 1);

    // working on a restoration: fly to the site and hover around it
    if (a.work) {
      const left = a.work.until - this.time;
      if (left <= 0) {
        a.work = null;
        a.mode = 'happy';
        a.timer = 1.5;
      } else {
        const ang = this.time * 2.2 + a.phase;
        const tx = a.work.x + Math.cos(ang) * 60;
        const ty = a.work.y + 20 + Math.sin(ang) * 18;
        a.x = lerp(a.x, tx, 1 - Math.pow(0.02, dt));
        a.y = lerp(a.y, ty, 1 - Math.pow(0.02, dt));
        a.z = lerp(a.z, a.sp.flies && a.stage > 0 ? 70 : 20 + Math.abs(Math.sin(this.time * 6)) * 20, 1 - Math.pow(0.05, dt));
        a.facing = Math.cos(ang + Math.PI / 2) > 0 ? 1 : -1;
        if (Math.random() < dt * 14) this.elementFx(a, a.work.x + (Math.random() - 0.5) * 80, a.work.y - 30 - Math.random() * 40);
        return;
      }
    }

    if (a.visit && this.time > a.visit.until) a.visit = null;
    const home = a.visit ? { x: a.visit.x, y: a.visit.y } : { x: a.hx, y: a.hy };
    const far = Math.hypot((a.x - home.x) / a.hrx, (a.y - home.y) / a.hry) > (a.visit && !a.visit.there ? 0.5 : 1.6);
    if (a.visit && !far && !a.visit.there) this.arrive(a);
    if (far && (a.mode !== 'fly' || a.visit)) {
      a.flight = null;
      a.mode = 'walk';
      a.tx = home.x;
      a.ty = home.y;
      a.timer = Math.max(a.timer, 1);
    }

    if (a.timer <= 0) {
      a.buddy = null;
      const m = this.pickMode(a);
      a.mode = m;
      a.timer = m === 'sleep' ? 6 + Math.random() * 6 : m === 'walk' ? 2 + Math.random() * 3 : 1.8 + Math.random() * 2.5;
      if (m === 'fly') this.startFly(a, home.x, home.y, a.hrx * 1.1, a.hry * 1.1, 5 + Math.random() * 3);
      if (m === 'jump') this.startJump(a, 2 + Math.floor(Math.random() * 3));
      if (m === 'walk' || m === 'play') {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 0.9;
        a.tx = home.x + Math.cos(ang) * a.hrx * r;
        a.ty = home.y + Math.sin(ang) * a.hry * r;
      }
      if (m === 'play') {
        // find a friend in the same home to play with
        const friend = [...this.actors.values()].find((b) => b !== a && b.homeKey === a.homeKey && !b.work && b.mode !== 'sleep');
        if (friend) {
          a.buddy = friend.id;
          friend.buddy = a.id;
          friend.mode = 'play';
          friend.timer = a.timer;
          friend.tx = a.tx + 34;
          friend.ty = a.ty;
        } else this.startJump(a, 3);
      }
      if (m === 'sleep') {
        // a friend might snuggle up for a nap too
        const friend = [...this.actors.values()].find((b) => b !== a && b.homeKey === a.homeKey && !b.work && b.mode === 'idle');
        if (friend && friend.personality !== 'playful' && Math.random() < 0.5) {
          friend.mode = 'walk';
          friend.tx = a.x + 30;
          friend.ty = a.y + 2;
          friend.timer = 2;
        }
      }
    }

    const moveTo = (tx: number, ty: number, sp: number) => {
      const dx = tx - a.x;
      const dy = ty - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 3) return true;
      const step = Math.min(d, sp * dt);
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
      if (Math.abs(dx) > 2) a.facing = dx > 0 ? 1 : -1;
      return false;
    };

    switch (a.mode) {
      case 'walk':
        // off to see a friend (or on the way back): hurry along
        if (moveTo(a.tx, a.ty, far ? speed * 5 : speed)) a.mode = 'idle';
        a.z = Math.max(0, a.z - dt * 80);
        break;
      case 'fly': {
        const f = a.flight;
        if (!f) {
          a.mode = 'idle';
          break;
        }
        const k = this.time - a.since;
        const h = flightHeight(k, f.total);
        // eased, so taking off again in mid-air never snaps back to the ground
        a.z = lerp(a.z, h * (60 + Math.sin(k * 2.4) * 8), 1 - Math.pow(0.0002, dt));
        // glide smoothly onto the loop, round it, and come down where the loop ends
        const ang = f.a0 + k * 1.5;
        const reach = Math.min(1, k / 0.8);
        const tx = lerp(a.x, f.cx + Math.cos(ang) * f.rx, reach);
        const ty = lerp(a.y, f.cy + Math.sin(ang) * f.ry, reach);
        const ox = a.x;
        a.x = lerp(a.x, tx, 1 - Math.pow(0.004, dt));
        a.y = lerp(a.y, ty, 1 - Math.pow(0.004, dt));
        if (Math.abs(a.x - ox) > 0.2) a.facing = a.x > ox ? 1 : -1;
        if (a.timer <= 0.05) {
          a.flight = null;
          a.mode = 'happy';
          a.timer = 0.8;
        }
        break;
      }
      case 'play': {
        const b = a.buddy ? this.actors.get(a.buddy) : null;
        if (b) {
          // chase each other in little circles
          const ang = this.time * 2 + (a.id < b.id ? 0 : Math.PI);
          moveTo(a.tx + Math.cos(ang) * 22, a.ty + Math.sin(ang) * 8, speed * 1.4);
          a.z = Math.abs(Math.sin(this.time * 7 + a.phase)) * 12;
          if (Math.random() < dt * 1.5) this.fx.emit('heart', a.x, a.y - this.dragonTop(a), 1, { speed: 20, up: 30, size: 3 });
        } else this.startJump(a, 3);
        break;
      }
      case 'jump': {
        const h = hop(this.time - a.since);
        a.z = Math.max(h.z * (a.stage === 0 ? 16 : 22), a.z - dt * 160);
        a.squash = h.squash;
        if (a.visit?.kind === 'splash' && Math.random() < dt * 14) this.fx.emit('bubble', a.x + (Math.random() - 0.5) * 50, a.y - 4, 2, { speed: 50, up: 60, size: 4, life: 1 });
        if (a.timer <= 0.02) {
          a.z = 0;
          a.squash = 0;
          a.mode = 'happy';
          a.timer = 0.5;
        }
        break;
      }
      case 'dance':
        a.z = Math.abs(Math.sin(a.phase * 8)) * 8;
        if (Math.random() < dt * 3) a.facing = a.facing === 1 ? -1 : 1;
        if (Math.random() < dt * 2) this.fx.emit('note', a.x + a.facing * 20, a.y - this.dragonTop(a), 1, { speed: 20, up: 30, size: 4, color: '#7A4CD9' });
        break;
      case 'sleep':
        a.z = Math.max(0, a.z - dt * 80);
        if (Math.random() < dt * 0.8) this.fx.emit('zzz', a.x + a.facing * 18, a.y - this.dragonTop(a) * 0.6, 1, { speed: 8, up: 20, size: 4, life: 2 });
        break;
      case 'special':
        if (Math.random() < dt * 10) {
          const m = mouthPoint(a.sp, a.stage);
          const s = DRAGON_WORLD * dragonScale(a.sp, a.stage);
          this.elementFx(a, a.x + m.x * s * a.facing, a.y - a.z + m.y * s, true);
        }
        a.z = Math.max(0, a.z - dt * 80);
        break;
      default:
        a.z = Math.max(0, a.z - dt * 80);
    }
  }

  private elementFx(a: Actor, x: number, y: number, fromMouth = false) {
    const el = elementOf(a.sp.element);
    const kind: ParticleKind = el.particle;
    const dir = fromMouth ? (a.facing === 1 ? 0 : Math.PI) : undefined;
    this.fx.emit(kind === 'ember' && fromMouth ? 'flame' : kind, x, y, 2, { speed: fromMouth ? 60 : 30, up: 10, dir, spread: 0.7, size: kind === 'pebble' ? 3 : 3.5, life: 1, color: el.colors.glow });
  }

  private dragonTop(a: Actor) {
    return dragonHeight(a.sp, a.stage) * DRAGON_WORLD * dragonScale(a.sp, a.stage) + a.z;
  }

  private poseFor(a: Actor): DragonPose {
    const t = a.phase;
    const pose: DragonPose = { t, blink: a.blink < 0 };
    switch (a.mode) {
      case 'walk':
        pose.walk = 1;
        break;
      case 'fly':
        pose.fly = a.z > 10 ? 1 : a.z / 10;
        break;
      case 'work':
        pose.fly = a.sp.flies && a.stage > 0 ? 1 : 0;
        pose.walk = a.sp.flies && a.stage > 0 ? 0 : 1;
        pose.breath = 0.6;
        break;
      case 'sleep':
        pose.sleep = 1;
        break;
      case 'eat':
        pose.eat = 1;
        break;
      case 'play':
        pose.walk = 1;
        pose.happy = 1;
        break;
      case 'jump':
        pose.squash = a.squash;
        pose.happy = 0.7;
        break;
      case 'dance':
        pose.happy = 1;
        pose.look = Math.sin(t * 8) * 0.6;
        break;
      case 'special':
        pose.breath = 1;
        pose.look = 0.3;
        break;
      case 'stretch':
        pose.stretch = Math.sin(Math.min(1, (2.5 - a.timer) / 1.2) * Math.PI * 0.5);
        break;
      case 'happy':
        pose.happy = 1;
        break;
      default:
        pose.look = Math.sin(t * 0.6) * 0.4;
    }
    if (a.happy > 0) pose.happy = Math.max(pose.happy ?? 0, Math.min(1, a.happy));
    if (this.calm) {
      pose.t = t * 0.6;
      if (pose.squash) pose.squash *= 0.3;
    }
    return pose;
  }

  // ===========================================================================================
  // Rendering
  // ===========================================================================================

  render() {
    const ctx = this.ctx;
    const save = this.save;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSea(ctx);
    if (!save) return;
    const st = save.islands[this.island.id];
    const z = this.cam.zoom;
    ctx.save();
    ctx.translate(this.w / 2, this.h / 2);
    ctx.scale(z, z);
    ctx.translate(-this.cam.x, -this.cam.y);

    // ground (cross-fading after restorations)
    if (this.ground) {
      if (this.prevGround && this.blend < 1) {
        ctx.drawImage(this.prevGround as CanvasImageSource, 0, 0, WORLD_W, WORLD_H + TERRAIN_BELOW);
        ctx.globalAlpha = ease(this.blend);
      }
      ctx.drawImage(this.ground as CanvasImageSource, 0, 0, WORLD_W, WORLD_H + TERRAIN_BELOW);
      ctx.globalAlpha = 1;
    }
    this.drawWaterLive(ctx);

    // view bounds for culling
    const vx0 = this.cam.x - this.w / 2 / z - 160;
    const vx1 = this.cam.x + this.w / 2 / z + 160;
    const vy0 = this.cam.y - this.h / 2 / z - 60;
    const vy1 = this.cam.y + this.h / 2 / z + 300;
    const visible = (x: number, y: number) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

    const items: { y: number; draw: () => void }[] = [];
    const now = Date.now();

    // flat things under everything: plots and the selection ring
    for (const s of this.island.sites) {
      if (!visible(s.x, s.y)) continue;
      const ss = st.sites[s.id];
      if (s.kind === 'plot' && !ss.habitat) {
        ctx.save();
        ctx.translate(s.x, s.y);
        const highlight = this.mode === 'move' && st.regions.includes(s.region) && s.id !== this.moveFrom;
        drawPlot(ctx, this.time, !st.regions.includes(s.region));
        if (highlight) {
          ctx.strokeStyle = rgba('#FFE14D', 0.6 + Math.sin(this.time * 5) * 0.3);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(0, 0, 72, 30, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (this.selected.site === s.id) {
        const r = this.siteRadius(s);
        ctx.strokeStyle = rgba('#FFFFFF', 0.7 + Math.sin(this.time * 5) * 0.25);
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -this.time * 20;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + 4, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // sites
    this.busySites = this.island.sites.filter((s) => visible(s.x, s.y)).length > BUSY_SITES;
    for (const s of this.island.sites) {
      if (!visible(s.x, s.y)) continue;
      // habitats are flat, so dragons living on them always draw on top
      items.push({ y: s.kind === 'plot' ? s.y - 40 : s.y, draw: () => this.drawSite(ctx, s, now) });
    }
    // trees
    for (const tr of this.trees) {
      if (!visible(tr.x, tr.y)) continue;
      const b = st.regions.includes(tr.region) ? L.regionBloom(save, this.island.id, tr.region) : 0;
      items.push({ y: tr.y, draw: () => this.drawTreeSpot(ctx, tr, b) });
    }
    // decorations
    for (const d of st.decor) {
      const dd = this.dragDecor && this.dragDecor.id === d.id ? this.dragDecor : null;
      const x = dd ? dd.x : d.x;
      const y = dd ? dd.y : d.y;
      if (!visible(x, y)) continue;
      items.push({
        y,
        draw: () => {
          const def = DECOR_BY_ID.get(d.type);
          if (!def) return;
          ctx.save();
          ctx.translate(x, y);
          if (this.mode === 'decor' && this.selected.decor === d.id) {
            ctx.strokeStyle = dd && !dd.ok ? '#FF5A5A' : '#FFE14D';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.ellipse(0, 2, def.size * 0.8 * DECOR_SCALE, def.size * 0.3 * DECOR_SCALE, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          if (d.flip) ctx.scale(-1, 1);
          ctx.scale(DECOR_SCALE, DECOR_SCALE);
          if (dd) ctx.globalAlpha = dd.ok ? 0.85 : 0.5;
          drawDecor(ctx, def.art, def.colors[d.color] ?? def.colors[0], this.time);
          ctx.restore();
        },
      });
    }
    // forage bundles
    for (const f of st.forage) {
      if (!visible(f.x, f.y)) continue;
      items.push({
        y: f.y,
        draw: () => {
          ctx.save();
          ctx.translate(f.x, f.y);
          drawForage(ctx, f.kind, this.time + f.x);
          ctx.restore();
        },
      });
    }
    // dragons
    const inView = [...this.actors.values()].filter((a) => visible(a.x, a.y));
    const busy = inView.length > BUSY;
    for (const a of inView) {
      items.push({ y: a.y, draw: () => this.drawActor(ctx, a, busy) });
    }
    items.sort((p, q) => p.y - q.y);
    for (const it of items) it.draw();

    this.fx.draw(ctx);

    // fog over locked land
    if (this.fog) {
      ctx.globalAlpha = 0.9 + Math.sin(this.time * 0.6) * 0.05;
      if (this.prevFog && this.blend < 1) {
        ctx.globalAlpha *= 1 - ease(this.blend);
        ctx.drawImage(this.prevFog as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
        ctx.globalAlpha = (0.9 + Math.sin(this.time * 0.6) * 0.05) * ease(this.blend);
      }
      ctx.drawImage(this.fog as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
      ctx.globalAlpha = 1;
    }

    if (this.evening > 0) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      // a softer evening while decorating, so colours are easy to see
      drawEvening(ctx, this.evening * (this.mode === 'decor' ? 0.4 : 1), this.w, this.h, z, this.time, this.lights, (x, y) => this.worldToScreen(x, y), this.calm);
      ctx.restore();
    }
    this.drawIndicators(ctx, now);
    if (this.mode === 'normal') this.drawWish(ctx);
    this.drawTexts(ctx);
    ctx.restore();
    this.drawFlyers(ctx);
  }

  private drawSea(ctx: CanvasRenderingContext2D) {
    const [a, b] = this.island.theme.sea;
    if (this.island.theme.floating) {
      drawSky(ctx, this.w, this.h, this.cam, this.calm ? 0 : this.time, [a, b]);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
    // gentle wave marks that move with the camera
    const z = this.cam.zoom;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    const step = 90 * z;
    const gap = step * 0.7;
    const top = this.cam.y * z - this.h / 2;
    const left = this.cam.x * z - this.w / 2;
    ctx.beginPath();
    for (let row = Math.floor(top / gap); row * gap < top + this.h + step; row++) {
      const y = row * gap - top;
      const shift = (row & 1) * step * 0.5;
      for (let col = Math.floor((left - shift) / step); col * step + shift < left + this.w + step; col++) {
        const x = col * step + shift - left + Math.sin(this.time * 1.4 + col * 0.9 + row) * 4 * z;
        ctx.moveTo(x + 10 * z * Math.cos(Math.PI * 1.15), y + 10 * z * Math.sin(Math.PI * 1.15));
        ctx.arc(x, y, 10 * z, Math.PI * 1.15, Math.PI * 1.85);
      }
    }
    ctx.stroke();
  }

  private drawWaterLive(ctx: CanvasRenderingContext2D) {
    const t = this.time;
    for (const w of this.island.water) {
      if (w.kind === 'waterfall') {
        const g = ctx.createLinearGradient(w.x, w.y - w.ry, w.x, w.y + w.ry);
        g.addColorStop(0, 'rgba(200,240,255,0.95)');
        g.addColorStop(1, 'rgba(120,210,245,0.95)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(w.x - w.rx, w.y - w.ry, w.rx * 2, w.ry * 2, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const yy = w.y - w.ry + ((t * 70 + i * 40) % (w.ry * 2));
          ctx.beginPath();
          ctx.moveTo(w.x - w.rx * 0.6 + i * 6, yy);
          ctx.lineTo(w.x - w.rx * 0.6 + i * 6, yy + 16);
          ctx.stroke();
        }
        // splash
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(w.x - w.rx + i * w.rx * 0.6, w.y + w.ry + Math.sin(t * 6 + i) * 3, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }
      if (w.kind === 'pond' || w.kind === 'hotspring') {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
          const k = (((t * 0.4 + i * 0.5) % 1) + 1) % 1 * 0.8;
          ctx.beginPath();
          ctx.ellipse(w.x, w.y, w.rx * k, w.ry * k, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (w.kind === 'hotspring' && Math.random() < 0.08 && !this.calm) this.fx.emit('dust', w.x + (Math.random() - 0.5) * w.rx, w.y, 1, { speed: 6, up: 20, size: 6, gravity: -20 });
      }
      if (w.kind === 'lava') {
        ctx.fillStyle = rgba('#FFE14D', 0.25 + Math.sin(t * 2) * 0.15);
        ctx.beginPath();
        ctx.ellipse(w.x, w.y, w.rx * 0.6, w.ry * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const rv of this.island.rivers) {
      // flowing sparkles along the river
      ctx.fillStyle = rv.kind === 'lava' ? rgba('#FFE14D', 0.8) : 'rgba(255,255,255,0.7)';
      const pts = rv.points;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        for (let k = 0; k < 2; k++) {
          const u = (t * 0.25 + k * 0.5 + i * 0.13) % 1;
          ctx.beginPath();
          ctx.ellipse(lerp(x0, x1, u), lerp(y0, y1, u), 5, 2.2, Math.atan2(y1 - y0, x1 - x0), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private drawTreeSpot(ctx: CanvasRenderingContext2D, tr: { x: number; y: number; size: number; kind: number }, bloom: number) {
    const theme = this.island.theme.trees;
    ctx.save();
    ctx.translate(tr.x, tr.y);
    let kind: Parameters<typeof drawTree>[1];
    let color: string;
    if (theme === 'green') {
      kind = bloom < 0.35 ? 'dead' : tr.kind === 3 && bloom > 0.6 ? 'blossom' : 'green';
      color = kind === 'blossom' ? '#FFB8D9' : ['#5DB04C', '#6CC05A', '#4FA84A', '#5DB04C'][tr.kind];
      if (kind === 'green' && bloom < 0.6) color = '#8AA84E';
    } else if (theme === 'volcanic') {
      kind = bloom < 0.35 ? 'ash' : tr.kind % 2 ? 'palm' : 'green';
      color = tr.kind % 2 ? '#4FA84A' : '#E8743A';
    } else if (theme === 'sky') {
      kind = bloom < 0.35 ? 'dead' : tr.kind % 2 ? 'blossom' : 'green';
      color = tr.kind % 2 ? '#F3B6F2' : '#58C6A0';
    } else {
      kind = 'snowy';
      color = bloom < 0.35 ? '#5A7A70' : ['#3E8E5A', '#2F6F6A', '#4A9A6A', '#3E8E5A'][tr.kind];
    }
    drawTree(ctx, kind, color, tr.size, this.calm ? 0 : this.time + tr.x * 0.01);
    ctx.restore();
  }

  /** Paints a place, or stamps its last picture when a lot of the island is on screen at once. */
  /** Every couple of seconds, lets go of pictures of things that have moved off the screen. */
  private prunePictures() {
    if (this.time - this.prunedAt < 2) return;
    this.prunedAt = this.time;
    for (const [id, p] of this.sitePics) if (this.time - p.used > 2) this.sitePics.delete(id);
    for (const a of this.actors.values()) if (a.sprite && this.time - a.sprite.at > 2) a.sprite = null;
  }

  private picBox(s: SiteDef): { side: number; up: number; down: number } {
    const kind = s.kind === 'building' ? s.building : s.kind;
    return {
      side: kind === 'lighthouse' ? 230 : this.siteRadius(s) * 1.45 + 26,
      up: kind === 'monument' ? 415 : kind === 'castle' ? 370 : this.siteHeight(s) + 75,
      down: kind === 'harbour' || kind === 'farm' ? 112 : 64,
    };
  }

  private stampSite(ctx: CanvasRenderingContext2D, s: SiteDef, key: string, paint: (c: CanvasRenderingContext2D) => void) {
    if (!this.busySites) {
      this.sitePics.delete(s.id);
      paint(ctx);
      return;
    }
    const scale = Math.min(3.2, Math.max(0.4, this.cam.zoom * this.dpr));
    const id = s.id;
    const box = this.picBox(s);
    let pic = this.sitePics.get(id);
    if (!pic || pic.key !== key || Math.abs(pic.scale / scale - 1) > 0.15 || (!this.calm && this.time - pic.at > 1 / 20) || this.time < pic.at) {
      const canvas = pic?.canvas ?? document.createElement('canvas');
      const w = Math.ceil(box.side * 2 * scale);
      const h = Math.ceil((box.up + box.down) * scale);
      const c = canvas.getContext('2d');
      if (!c) {
        paint(ctx);
        return;
      }
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      } else {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, w, h);
      }
      c.setTransform(scale, 0, 0, scale, box.side * scale, box.up * scale);
      paint(c);
      pic = { canvas, at: this.time - (pic ? 0 : (this.drawn++ % 6) / 90), used: this.time, scale, key };
      this.sitePics.set(id, pic);
    }
    pic.used = this.time;
    ctx.drawImage(pic.canvas, -box.side, -box.up, pic.canvas.width / pic.scale, pic.canvas.height / pic.scale);
  }

  private drawSite(ctx: CanvasRenderingContext2D, s: SiteDef, now: number) {
    const save = this.save!;
    const st = save.islands[this.island.id];
    const ss = st.sites[s.id];
    const fx = this.restores.find((r) => r.siteId === s.id);
    const age = fx ? this.time - fx.start : 99;
    const working = age < 1.8;
    let pop = 1;
    if (fx && !working && age < 2.6) {
      const k = (age - 1.8) / 0.8;
      pop = 1 + Math.sin(k * Math.PI) * 0.12;
    }
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(pop, pop);
    const regionOpen = st.regions.includes(s.region);
    if (s.kind === 'building') {
      const level = working && fx ? fx.prev : ss.level;
      this.stampSite(ctx, s, `b${level}`, (c) => drawBuilding(c, s.building, { level, t: this.calm ? 0 : this.time, island: this.island.id, activity: s.building === 'windmill' ? 0.5 : 0 }));
      if (s.building === 'farm' && level > 0) this.drawCrops(ctx, s.id, now);
      // eggs in nests
      if (s.building === 'hatchery' || (s.building === 'nest' && s.id === 'oldnest')) this.drawNestEggs(ctx, s, level);
    } else if (s.kind === 'plot') {
      if (ss.habitat && !(working && fx?.prev === 0)) {
        const type = ss.habitat;
        const level = working && fx ? Math.max(1, fx.prev) : ss.level;
        this.stampSite(ctx, s, `${type}${level}${ss.flip ? 'f' : ''}`, (c) => drawHabitat(c, type, level, this.calm ? 0 : this.time, ss.flip));
      }
    } else if (s.kind === 'obstacle') {
      const done = !!ss.done && !working;
      if (s.style === 'rainbow') drawRainbowBridge(ctx, s.span ?? [150, 0], done, this.calm ? 0 : this.time);
      else if (s.style === 'bridge' || s.style === 'lava') drawObstacle(ctx, s.style, done, this.time, s.angle ?? 0);
      else drawObstacle(ctx, s.style, done, this.time);
    } else if (s.kind === 'cave') {
      const tint = s.reward.eggs?.[0]?.species ? (SPECIES_BY_ID.get(s.reward.eggs[0].species)?.art.colors.accent ?? '#B98CFF') : '#B98CFF';
      const done = !!ss.done && !working;
      this.stampSite(ctx, s, `c${done}`, (c) => drawCave(c, done, this.time, tint));
    }
    ctx.restore();
    if (fx) this.drawRestoreFx(ctx, s, age);
    void regionOpen;
  }

  private drawRestoreFx(ctx: CanvasRenderingContext2D, s: SiteDef, age: number) {
    const h = this.siteHeight(s);
    if (age < 1.8) {
      // dust and sparkles while the dragon helps
      if (Math.random() < 0.5) this.fx.emit('dust', s.x + (Math.random() - 0.5) * this.siteRadius(s) * 1.4, s.y - Math.random() * h * 0.5, 1, { speed: 20, up: 10, size: 6, life: 0.8 });
      if (Math.random() < 0.3) this.fx.emit('sparkle', s.x + (Math.random() - 0.5) * this.siteRadius(s), s.y - Math.random() * h, 1, { speed: 30, size: 3, color: '#FFF6C2' });
    } else if (age < 1.9) {
      // the big reveal
      this.fx.emit('confetti', s.x, s.y - h * 0.6, this.calm ? 8 : 40, { speed: 160, up: 120, size: 6, life: 1.8 });
      this.fx.emit('sparkle', s.x, s.y - h * 0.5, 20, { speed: 120, color: '#FFF6C2', size: 4 });
      this.restores = this.restores.map((r) => (r.siteId === s.id ? { ...r, start: r.start - 0.1 } : r));
    }
    if (age > 1.7 && age < 2.4) {
      const k = 1 - (age - 1.7) / 0.7;
      ctx.fillStyle = rgba('#FFFBEA', 0.6 * k);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y - h * 0.4, this.siteRadius(s) * (1.6 - k * 0.6), h * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCrops(ctx: CanvasRenderingContext2D, siteId: string, now: number) {
    const save = this.save!;
    const fields = L.farmFields(save, this.island.id, siteId);
    const crops = save.islands[this.island.id].sites[siteId].crops ?? [];
    for (const [i, f] of farmFieldRects(fields).entries()) {
      const c = crops[i];
      if (!c) continue;
      const def = FOOD_BY_ID.get(c.food)!;
      const p = L.cropProgress(c, now);
      for (let k = 0; k < 6; k++) {
        const x = f.x + 8 + (k % 3) * ((f.w - 16) / 2);
        const y = f.y + 10 + Math.floor(k / 3) * (f.h * 0.45);
        const hgt = 4 + p * 12;
        ctx.strokeStyle = '#4FA84A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - hgt);
        ctx.stroke();
        ctx.fillStyle = '#5DBB53';
        ctx.beginPath();
        ctx.ellipse(x - 3, y - hgt * 0.6, 3.5 * (0.4 + p), 1.8 * (0.4 + p), -0.5, 0, Math.PI * 2);
        ctx.ellipse(x + 3, y - hgt * 0.7, 3.5 * (0.4 + p), 1.8 * (0.4 + p), 0.5, 0, Math.PI * 2);
        ctx.fill();
        if (p > 0.55) {
          const r = 1.5 + (p - 0.55) * 7;
          ctx.fillStyle = def.colors[0];
          ctx.beginPath();
          ctx.arc(x, y - hgt - r * 0.3, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (p >= 1) sparkleStar(ctx, f.x + f.w - 6, f.y + 4 + Math.sin(this.time * 4 + i) * 2, 3.5, '#FFF6C2');
    }
  }

  private drawNestEggs(ctx: CanvasRenderingContext2D, s: SiteDef, level: number) {
    const save = this.save!;
    if (this.island.id !== 'lost') return;
    const hatcheryLevel = save.islands.lost.sites.hatchery?.level ?? 0;
    let spots: { x: number; y: number }[] = [];
    if (s.id === 'hatchery' && hatcheryLevel > 0) spots = hatcheryNests(level).map((p) => ({ x: p.x, y: p.y - 6 }));
    if (s.id === 'oldnest' && hatcheryLevel === 0) spots = [{ x: 0, y: -6 }];
    spots.forEach((p, i) => {
      const n = save.nests[i];
      if (!n) return;
      ctx.save();
      ctx.translate(p.x, p.y - 14);
      ctx.scale(0.5, 0.5);
      drawEgg(ctx, n.egg.species, { t: this.time, warmth: n.warmth, wobble: n.warmth > 0 ? 0.15 : 0 });
      ctx.restore();
    });
  }

  /** Paints a dragon straight on, or (when the island is busy) stamps a picture that's a frame or two old. */
  private paintDragon(ctx: CanvasRenderingContext2D, a: Actor, s: number, busy: boolean) {
    const noShadow = a.z > 2;
    const opts = { ...this.poseFor(a), stage: a.stage, noShadow };
    if (!busy) {
      a.sprite = null;
      drawDragon(ctx, a.sp, opts);
      return;
    }
    const scale = Math.min(3, Math.max(0.5, s * this.cam.zoom * this.dpr));
    const old = a.sprite;
    const stale = !old || old.noShadow !== noShadow || Math.abs(old.scale / scale - 1) > 0.15 || this.time - old.at > (this.actors.size > 16 ? 1 / 20 : 1 / 30) || this.time < old.at;
    if (stale) {
      const canvas = old?.canvas ?? document.createElement('canvas');
      const w = Math.ceil((SPRITE.left + SPRITE.right) * scale);
      const h = Math.ceil((SPRITE.up + SPRITE.down) * scale);
      const c = canvas.getContext('2d');
      if (!c) {
        drawDragon(ctx, a.sp, opts);
        return;
      }
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      } else {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, w, h);
      }
      c.setTransform(scale, 0, 0, scale, SPRITE.left * scale, SPRITE.up * scale);
      drawDragon(c, a.sp, opts);
      // spread the repaints out, so they don't all land on the same frame
      a.sprite = { canvas, at: this.time - (old ? 0 : (this.drawn++ % 5) / 120), scale, noShadow };
    }
    const sp = a.sprite!;
    ctx.drawImage(sp.canvas, -SPRITE.left, -SPRITE.up, sp.canvas.width / sp.scale, sp.canvas.height / sp.scale);
  }

  /** Where the thought bubble floats, if the wishing dragon is on this island. */
  private wishBubble(): { x: number; y: number; s: number; a: Actor } | null {
    const w = this.save?.wish;
    const a = w ? this.actors.get(w.dragon) : undefined;
    if (!a) return null;
    const s = 1 / Math.max(0.55, Math.min(1.4, this.cam.zoom));
    return { a, s, x: a.x + a.facing * 26 * s, y: a.y - this.dragonTop(a) - 40 * s + (this.calm ? 0 : Math.sin(this.time * 2) * 3) };
  }

  private drawWish(ctx: CanvasRenderingContext2D) {
    const w = this.save?.wish;
    const b = this.wishBubble();
    if (!w || !b) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.s, b.s);
    const d = b.a.facing;
    for (const [pad, fill] of [
      [3.5, '#FF8FB9'],
      [0, '#FFFFFF'],
    ] as const) {
      ctx.fillStyle = fill;
      for (const [x, y, r] of [
        [0, 0, 24],
        [-18, 4, 15],
        [18, 4, 15],
        [-d * 16, 27, 5],
        [-d * 22, 36, 3],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, r + pad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const heart = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y + r);
      ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
      ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.6, y - r * 0.2, x, y + r);
      ctx.fill();
    };
    switch (w.kind) {
      case 'snack':
        drawResourceIcon(ctx, w.food ?? 'dragonberry', 0, 1, 15);
        break;
      case 'splash':
        for (const [x, y, r] of [
          [-11, 4, 6],
          [0, -5, 8.5],
          [12, 5, 5.5],
        ]) {
          ctx.fillStyle = '#2E9BE6';
          ctx.beginPath();
          ctx.moveTo(x, y - r * 1.5);
          ctx.quadraticCurveTo(x + r * 1.3, y + r * 0.2, x, y + r);
          ctx.quadraticCurveTo(x - r * 1.3, y + r * 0.2, x, y - r * 1.5);
          ctx.fill();
        }
        break;
      case 'friend':
        heart(-8, 2, 9, '#FF6F9C');
        heart(10, -2, 7, '#FFB13D');
        break;
      case 'song':
        ctx.fillStyle = ctx.strokeStyle = '#7A4CD9';
        ctx.lineWidth = 3;
        for (const [x, y] of [
          [-9, 7],
          [8, 3],
        ]) {
          ctx.beginPath();
          ctx.ellipse(x, y, 5, 3.8, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x + 4, y);
          ctx.lineTo(x + 4, y - 16);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-5, -9);
        ctx.lineTo(12, -13);
        ctx.stroke();
        break;
      case 'cuddle':
        heart(0, 1, 14, '#E8466E');
        break;
    }
    ctx.restore();
  }

  private drawActor(ctx: CanvasRenderingContext2D, a: Actor, busy = false) {
    const s = DRAGON_WORLD * dragonScale(a.sp, a.stage) * (1 + Math.sin(a.growPop * Math.PI) * 0.25);
    ctx.save();
    // shadow stays on the ground while flying
    if (a.z > 2) {
      ctx.fillStyle = `rgba(30,40,20,${0.22 * Math.max(0.3, 1 - a.z / 120)})`;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y + 1, 30 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(a.x, a.y - a.z);
    ctx.scale(s * a.facing, s);
    this.paintDragon(ctx, a, s, busy);
    ctx.restore();
    if (this.selected.dragon === a.id) {
      const top = a.y - this.dragonTop(a) - 16;
      ctx.fillStyle = '#FFE14D';
      ctx.beginPath();
      ctx.moveTo(a.x - 8, top - 12 + Math.sin(this.time * 5) * 3);
      ctx.lineTo(a.x + 8, top - 12 + Math.sin(this.time * 5) * 3);
      ctx.lineTo(a.x, top + Math.sin(this.time * 5) * 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#B5791E';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  private refreshIndicators(now: number) {
    const save = this.save!;
    const id = this.island.id;
    const st = save.islands[id];
    const out: typeof this.indicators = [];
    for (const s of this.island.sites) {
      if (!st.regions.includes(s.region)) continue;
      const ss = st.sites[s.id];
      if (s.kind === 'obstacle' && !ss.done) out.push({ siteId: s.id, kind: 'helper', element: s.helper ?? 'any' });
      else if (s.kind === 'cave' && !ss.done) out.push({ siteId: s.id, kind: 'cave', element: s.helper });
      else if (s.kind === 'plot' && !ss.habitat) out.push({ siteId: s.id, kind: 'plot' });
      else if (s.kind === 'building' && ss.level === 0) out.push({ siteId: s.id, kind: 'ruin' });
      if (s.kind === 'building' && s.building === 'farm' && ss.level > 0) {
        const ready = (ss.crops ?? []).find((c) => c && L.cropReady(c, now));
        if (ready) out.push({ siteId: s.id, kind: 'crop', res: ready.food });
      }
      if ((s.kind === 'plot' && ss.habitat) || (s.kind === 'building' && ss.since !== undefined && ss.level > 0)) {
        const p = L.pending(save, id, s.id, now);
        const frac = L.pendingFraction(save, id, s.id, now);
        const best = (Object.entries(p) as [ResourceId, number][]).sort((x, y) => y[1] - x[1])[0];
        if (best && best[1] >= 1 && frac > 0.12) out.push({ siteId: s.id, kind: 'collect', res: best[0], full: frac >= 0.99 });
      }
    }
    if (id === 'lost') {
      const hl = st.sites.hatchery?.level ?? 0;
      if (save.nests.some((n) => n)) out.push({ siteId: hl > 0 ? 'hatchery' : 'oldnest', kind: 'egg' });
    }
    this.indicators = out;
  }

  private drawIndicators(ctx: CanvasRenderingContext2D, now: number) {
    if (this.time - this.indicatorAt > 0.5 || this.indicatorAt < 0) {
      this.indicatorAt = this.time;
      this.refreshIndicators(now);
    }
    const z = this.cam.zoom;
    const inv = 1 / Math.max(0.55, Math.min(1.4, z));
    for (const ind of this.indicators) {
      const s = this.island.sites.find((x) => x.id === ind.siteId);
      if (!s) continue;
      if (this.restores.some((r) => r.siteId === s.id)) continue;
      if (ind.kind !== 'collect' && ind.kind !== 'crop' && this.focusSite === s.id) continue;
      const h = this.siteHeight(s);
      const bob = this.calm ? 0 : Math.sin(this.time * 3 + s.x) * 4;
      const x = s.x;
      const y = s.y - h - 18 + bob;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(inv, inv);
      const bubble = (fill: string, ring: string, r = 17) => {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 4, r, r * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fill;
        ctx.strokeStyle = ring;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, r - 1);
        ctx.lineTo(0, r + 8);
        ctx.lineTo(5, r - 1);
        ctx.fillStyle = fill;
        ctx.fill();
      };
      switch (ind.kind) {
        case 'collect':
        case 'crop':
          bubble('#FFFFFF', ind.full ? '#FF9A2E' : '#7CC46B', 19);
          drawResourceIcon(ctx, ind.res!, 0, 0, 11);
          break;
        case 'egg':
          bubble('#FFF6D6', '#FFB300', 18);
          ctx.fillStyle = '#F2552C';
          ctx.beginPath();
          ctx.ellipse(0, 1, 7, 9.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath();
          ctx.ellipse(-2.5, -3, 2, 3.5, -0.4, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'helper':
        case 'cave': {
          const el = ind.element && ind.element !== 'any' ? elementOf(ind.element as never) : null;
          bubble(el ? el.colors.light : '#FFFFFF', el ? el.colors.dark : '#8A93A3', 16);
          if (el) {
            ctx.fillStyle = el.colors.main;
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(ind.kind === 'cave' ? '?' : '!', 0, 1);
          } else {
            ctx.strokeStyle = '#6E5236';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-6, 6);
            ctx.lineTo(4, -4);
            ctx.stroke();
            ctx.fillStyle = '#8A93A3';
            ctx.fillRect(1, -9, 9, 6);
          }
          break;
        }
        case 'ruin':
          if (z < 0.5) break;
          ctx.globalAlpha = 0.85;
          bubble('#FFFFFF', '#C9B99A', 13);
          ctx.strokeStyle = '#8A6440';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-5, 5);
          ctx.lineTo(3, -3);
          ctx.stroke();
          ctx.fillStyle = '#8A93A3';
          ctx.fillRect(0, -7, 7, 5);
          break;
        case 'plot':
          if (z < 0.5) break;
          bubble('#FFFFFF', '#7CC46B', 13);
          ctx.strokeStyle = '#4FA84A';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(6, 0);
          ctx.moveTo(0, -6);
          ctx.lineTo(0, 6);
          ctx.stroke();
          break;
      }
      ctx.restore();
    }
    // quest arrow
    if (this.focusSite) {
      const s = this.island.sites.find((x) => x.id === this.focusSite);
      if (s && this.save!.islands[this.island.id].regions.includes(s.region)) {
        const h = this.siteHeight(s);
        const y = s.y - h - 62 + Math.sin(this.time * 4) * 8;
        ctx.save();
        ctx.translate(s.x, y);
        ctx.scale(inv * 1.2, inv * 1.2);
        ctx.fillStyle = '#FFD23F';
        ctx.strokeStyle = '#B5791E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, -16);
        ctx.lineTo(10, -16);
        ctx.lineTo(10, 0);
        ctx.lineTo(18, 0);
        ctx.lineTo(0, 18);
        ctx.lineTo(-18, 0);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawTexts(ctx: CanvasRenderingContext2D) {
    const inv = 1 / Math.max(0.55, Math.min(1.4, this.cam.zoom));
    for (const t of this.texts) {
      const k = t.t / 1.6;
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.translate(t.x, t.y - k * 50);
      ctx.scale(inv, inv);
      ctx.font = 'bold 22px Fredoka, "Fredoka Variable", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(40,30,60,0.75)';
      const textX = t.icon ? 10 : 0;
      ctx.strokeText(t.text, textX, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, textX, 0);
      if (t.icon) {
        const w = ctx.measureText(t.text).width;
        drawResourceIcon(ctx, t.icon, textX - w / 2 - 14, 0, 11);
      }
      ctx.restore();
    }
  }

  private drawFlyers(ctx: CanvasRenderingContext2D) {
    for (const f of this.flyers) {
      const k = (f.t - f.delay) / 0.7;
      if (k < 0) continue;
      const e = ease(clamp(k));
      const x = lerp(f.x, f.tx, e);
      const y = lerp(f.y, f.ty, e) - Math.sin(e * Math.PI) * 80;
      drawResourceIcon(ctx, f.res, x, y, 10 + Math.sin(e * Math.PI) * 4);
    }
  }
}

export { DRAGON_WORLD };
