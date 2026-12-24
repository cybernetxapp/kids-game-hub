import { WORLD_H, WORLD_W, type IslandDef } from '../data/islands';
import { paintFloatingBase } from './skyArt';
import { mix, mulberry32, rgba, shade } from './color';

/**
 * Paints an island's ground into an offscreen canvas: cliffs, beach, grass that turns from withered
 * to lush as each region is restored, flowers, paths and the still parts of ponds and rivers.
 * Rebuilt only when restoration changes (see `terrainKey`). Trees are separate (they sway and are
 * depth-sorted with dragons and buildings).
 */

export const TERRAIN_SCALE = 1.25;
/** Extra room below the map, so cliffs, floating rock and waterfalls aren't sliced off flat. */
export const TERRAIN_BELOW = 130;

export interface TerrainInput {
  island: IslandDef;
  open: number[];
  /** 0..1 per region (0 for locked). */
  bloom: number[];
  /** Sites whose paths should look repaired. */
  restored: Set<string>;
}

export function terrainKey(i: TerrainInput): string {
  return `${i.island.id}|${i.open.join(',')}|${i.bloom.map((b) => b.toFixed(2)).join(',')}|${[...i.restored].sort().join(',')}`;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

type C2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function circles(ctx: C2D, cs: [number, number, number][], grow = 0, dy = 0) {
  ctx.beginPath();
  for (const [x, y, r] of cs) {
    ctx.moveTo(x + r + grow, y + dy);
    ctx.ellipse(x, y + dy, r + grow, (r + grow) * 0.92, 0, 0, Math.PI * 2);
  }
}

export function buildTerrain(input: TerrainInput): { ground: HTMLCanvasElement | OffscreenCanvas; fog: HTMLCanvasElement | OffscreenCanvas } {
  const { island, open, bloom } = input;
  const th = island.theme;
  const S = TERRAIN_SCALE;
  const ground = makeCanvas(Math.round(WORLD_W * S), Math.round((WORLD_H + TERRAIN_BELOW) * S));
  const ctx = ground.getContext('2d') as C2D;
  ctx.scale(S, S);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const all = island.regions.flatMap((r) => r.circles);

  if (th.floating) paintFloatingBase(ctx, island);
  else {
    // Shallow water glow around the island
    ctx.fillStyle = rgba('#FFFFFF', 0.18);
    circles(ctx, all, 52);
    ctx.fill();
    ctx.fillStyle = rgba('#FFFFFF', 0.16);
    circles(ctx, all, 34);
    ctx.fill();
    // Cliffs (island thickness)
    ctx.fillStyle = shade(th.cliff, -0.2);
    circles(ctx, all, 18, 30);
    ctx.fill();
    ctx.fillStyle = mix(shade(th.cliff, -0.42), '#2B1B52', 0.25);
    circles(ctx, all, 19, 34);
    ctx.fill();
    ctx.fillStyle = shade(th.cliff, -0.16);
    circles(ctx, all, 18, 26);
    ctx.fill();
    ctx.fillStyle = th.cliff;
    circles(ctx, all, 18, 15);
    ctx.fill();
    ctx.fillStyle = shade(th.cliff, 0.2);
    circles(ctx, all, 18, 6);
    ctx.fill();
    // Beach
    ctx.fillStyle = th.sand;
    circles(ctx, all, 20);
    ctx.fill();
    ctx.strokeStyle = rgba('#FFFFFF', 0.5);
    ctx.lineWidth = 3;
    circles(ctx, all, 20);
    ctx.stroke();

    ctx.fillStyle = shade(th.sand, 0.22);
    circles(ctx, all, 13);
    ctx.fill();
  }

  // Ground per region: locked first, open on top.
  const order = island.regions.map((_, i) => i).sort((a, b) => Number(open.includes(a)) - Number(open.includes(b)));
  for (const ri of order) {
    const r = island.regions[ri];
    const isOpen = open.includes(ri);
    const b = isOpen ? bloom[ri] : 0;
    const col = mix(th.withered, th.lush, b);
    const col2 = mix(th.withered2, th.lush2, b);
    ctx.fillStyle = mix(shade(col2, -0.17), '#2B1B52', 0.05);
    circles(ctx, r.circles, 3, 7);
    ctx.fill();
    ctx.fillStyle = shade(col, 0.22);
    circles(ctx, r.circles, 2, -1);
    ctx.fill();
    ctx.fillStyle = col;
    circles(ctx, r.circles);
    ctx.fill();
    // texture: soft patches, tufts, flowers or weeds
    ctx.save();
    circles(ctx, r.circles, -6);
    ctx.clip();
    const rnd = mulberry32(ri * 977 + island.id.length * 31);
    for (const [cx, cy, rad] of r.circles) {
      for (let i = 0; i < rad / 9; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * rad;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d * 0.92;
        const pr = 40 + rnd() * 60,
          pc = rnd() < 0.5 ? shade(col2, -0.06) : shade(col, 0.24);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.46);
        const pg = ctx.createRadialGradient(0, 0, 0, 0, 0, pr);
        pg.addColorStop(0, rgba(pc, 0.6));
        pg.addColorStop(1, rgba(pc, 0));
        ctx.fillStyle = pg;
        ctx.fillRect(-pr, -pr, pr * 2, pr * 2);
        ctx.restore();
        rnd();
      }
      for (let i = 0; i < rad / 2.2; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * rad;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d * 0.92;
        const kind = rnd();
        if (isOpen && kind < b * 0.45) {
          // flower
          ctx.fillStyle = th.flowers[Math.floor(rnd() * th.flowers.length)];
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(x + Math.cos(pa) * 2.4, y + Math.sin(pa) * 2, 2.1, 1.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#FFD84A';
          ctx.fillRect(x - 1, y - 1, 2, 2);
        } else if (kind < 0.75) {
          // grass tuft
          if (rnd() < 0.55)
            for (const [d, hh, c] of [
              [-2.4, 6, -0.22],
              [2.4, 6, -0.22],
              [0, 9, -0.12],
              [1.2, 7, 0.22],
            ]) {
              ctx.strokeStyle = shade(col2, c);
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(x + d * 0.5, y);
              ctx.quadraticCurveTo(x + d * 0.7, y - hh * 0.6, x + d * 1.9, y - hh);
              ctx.stroke();
            }
        } else if (b < 0.6) {
          // withered weeds and pebbles
          ctx.strokeStyle = rgba('#7A6A40', 0.7);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + 4, y - 6, x + 8, y - 4);
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x - 3, y - 7, x - 6, y - 8);
          ctx.stroke();
          ctx.fillStyle = rgba('#8C8676', 0.7);
          ctx.beginPath();
          ctx.ellipse(x + 6, y + 2, 3, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Rivers (lava or water) with banks
  for (const rv of island.rivers) {
    const pts = rv.points;
    const stroke = (w: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      ctx.stroke();
    };
    if (rv.kind === 'lava') {
      stroke(rv.width + 16, '#3A2A28');
      stroke(rv.width, '#E8501E');
      stroke(rv.width * 0.5, '#FFB13D');
    } else {
      stroke(rv.width + 12, shade(th.sand, -0.05));
      stroke(rv.width, '#3FB4E0');
      stroke(rv.width * 0.4, '#7FE0F2');
    }
  }

  // Paths between places
  const siteXY = new Map(island.sites.map((s) => [s.id, s]));
  for (const [a, b] of island.paths) {
    const sa = siteXY.get(a);
    const sb = siteXY.get(b);
    if (!sa || !sb) continue;
    const ok = open.includes(sa.region) && open.includes(sb.region);
    const fixed = input.restored.has(a) && input.restored.has(b);
    const mx = (sa.x + sb.x) / 2 + (sa.y - sb.y) * 0.12;
    const my = (sa.y + sb.y) / 2 + (sb.x - sa.x) * 0.06;
    ctx.globalAlpha = ok ? 1 : 0.45;
    ctx.strokeStyle = rgba(shade(th.path, -0.3), 0.35);
    ctx.lineWidth = 32;
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y + 2);
    ctx.quadraticCurveTo(mx, my + 2, sb.x, sb.y + 2);
    ctx.stroke();
    ctx.strokeStyle = shade(th.path, -0.16);
    ctx.lineWidth = 25;
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.quadraticCurveTo(mx, my, sb.x, sb.y);
    ctx.stroke();
    ctx.strokeStyle = th.path;
    ctx.lineWidth = 20;
    if (!fixed) ctx.setLineDash([16, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (fixed) {
      // stepping stones
      ctx.strokeStyle = rgba(shade(th.path, 0.35), 0.6);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y - 4);
      ctx.quadraticCurveTo(mx, my - 4, sb.x, sb.y - 4);
      ctx.stroke();
      ctx.fillStyle = rgba(shade(th.path, -0.2), 0.75);
      for (let u = 0.15; u < 0.9; u += 0.12) {
        const x = (1 - u) * (1 - u) * sa.x + 2 * (1 - u) * u * mx + u * u * sb.x;
        const y = (1 - u) * (1 - u) * sa.y + 2 * (1 - u) * u * my + u * u * sb.y;
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Ponds, frozen lakes and hot springs (animated shimmer is drawn live)
  for (const w of island.water) {
    if (w.kind === 'waterfall') continue;
    const colors =
      w.kind === 'ice' ? ['#D6F2FF', '#9AC4E0'] : w.kind === 'lava' ? ['#E8501E', '#3A2A28'] : w.kind === 'hotspring' ? ['#7FE0D2', '#5A8A80'] : ['#3FB4E0', shade(th.sand, -0.1)];
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + 3, w.rx + 9, w.ry + 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (w.kind === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x - w.rx * 0.5, w.y - 4);
      ctx.lineTo(w.x - w.rx * 0.1, w.y + 4);
      ctx.moveTo(w.x + w.rx * 0.2, w.y - 6);
      ctx.lineTo(w.x + w.rx * 0.45, w.y);
      ctx.stroke();
    }
  }

  // Fog over locked regions (drawn above everything else in the world)
  const FS = 0.5;
  const fog = makeCanvas(Math.round(WORLD_W * FS), Math.round(WORLD_H * FS));
  const f = fog.getContext('2d') as C2D;
  f.scale(FS, FS);
  const rnd = mulberry32(99);
  for (const [ri, r] of island.regions.entries()) {
    if (open.includes(ri)) continue;
    f.fillStyle = 'rgba(235,240,248,0.62)';
    circles(f, r.circles, 10);
    f.fill();
    for (const [cx, cy, rad] of r.circles) {
      for (let i = 0; i < 6; i++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * rad * 0.8;
        f.fillStyle = 'rgba(255,255,255,0.5)';
        f.beginPath();
        f.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 50 + rnd() * 40, 26 + rnd() * 16, 0, 0, Math.PI * 2);
        f.fill();
      }
    }
  }
  // Open regions punch the fog back out, so open land is always clear.
  f.globalCompositeOperation = 'destination-out';
  for (const ri of open) {
    f.fillStyle = 'rgba(0,0,0,1)';
    circles(f, island.regions[ri].circles, -14);
    f.fill();
  }
  f.globalCompositeOperation = 'source-over';
  return { ground, fog };
}

/** Deterministic tree spots for an island (avoiding sites, water and paths). */
export function treeSpots(island: IslandDef): { x: number; y: number; region: number; size: number; kind: number }[] {
  const rnd = mulberry32(island.id.charCodeAt(0) * 131 + 7);
  const out: { x: number; y: number; region: number; size: number; kind: number }[] = [];
  const near = (x: number, y: number) => {
    for (const s of island.sites) {
      const r = s.kind === 'building' ? (s.building === 'castle' ? 150 : s.building === 'farm' ? 125 : 100) : 90;
      if (Math.hypot(x - s.x, (y - s.y) * 1.2) < r) return true;
    }
    for (const w of island.water) if (((x - w.x) / (w.rx + 30)) ** 2 + ((y - w.y) / (w.ry + 30)) ** 2 < 1) return true;
    for (const rv of island.rivers) for (const [px, py] of rv.points) if (Math.hypot(x - px, y - py) < rv.width + 30) return true;
    for (const [a, b] of island.paths) {
      const sa = island.sites.find((s) => s.id === a);
      const sb = island.sites.find((s) => s.id === b);
      if (!sa || !sb) continue;
      const dx = sb.x - sa.x;
      const dy = sb.y - sa.y;
      const l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - sa.x) * dx + (y - sa.y) * dy) / l2));
      if (Math.hypot(x - (sa.x + u * dx), y - (sa.y + u * dy)) < 34) return true;
    }
    for (const o of out) if (Math.hypot(x - o.x, y - o.y) < 46) return true;
    return false;
  };
  for (const [ri, r] of island.regions.entries()) {
    for (const [cx, cy, rad] of r.circles) {
      for (let i = 0; i < rad / 9; i++) {
        const a = rnd() * Math.PI * 2;
        const d = (0.35 + 0.6 * Math.sqrt(rnd())) * (rad - 24);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d * 0.9;
        if (near(x, y)) continue;
        out.push({ x, y, region: ri, size: 0.8 + rnd() * 0.5, kind: Math.floor(rnd() * 4) });
      }
    }
  }
  return out;
}
