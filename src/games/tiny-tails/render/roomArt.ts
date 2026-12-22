import { itemById } from '../data/items';
import type { RoomSetup } from '../engine/types';
import { drawPoop, drawToy } from './itemArt';
import { darken, heartPath, lighten, mix, starPath } from './kit';
import { type C, INK, TAU, drawSky, glow, rr, shape, skyColors, vgrad } from './scenery';

/**
 * The pet's room: wallpaper, floor, window (showing the real local time of day), bed, bowls, rug,
 * lamp, wall art, furniture, toys and any little messes. Drawn to fill a W x H canvas.
 *
 * Layers, from the back: `back` (`scenery`: everything against the wall and on the floor, with the
 * bed's headboard; then `things`: toys and messes), `bed` (quilt and front rail), `light` (evening, lights-off and daylight washes).
 * The pet goes in front of `bed` when it is up and behind it when it is tucked in.
 */

export interface RoomLayout {
  W: number;
  H: number;
  floorTop: number;
  /** y of the line the pet walks along. */
  ground: number;
  /** Scale for things in the room (1 at ~400px tall). */
  u: number;
  bed: { x: number; y: number };
  bowl: { x: number; y: number };
  window: { x: number; y: number; w: number; h: number };
  toys: { x: number; y: number; id: string }[];
  rug: { x: number; y: number };
  furniture: { x: number; y: number };
  cushion: { x: number; y: number } | null;
  poops: { x: number; y: number }[];
  /** How far the pet may walk. */
  minX: number;
  maxX: number;
}

export function layoutRoom(W: number, H: number, room: RoomSetup): RoomLayout {
  const u = Math.min(W / 420, H / 420) * 1.05;
  const floorTop = H * 0.58;
  const ground = floorTop + (H - floorTop) * 0.52;
  const below = H - ground;
  const ww = 112 * u * (room.window === 'win-big' ? 1.15 : 1);
  const furniture = { x: W * 0.2, y: floorTop + 18 * u };
  return {
    W,
    H,
    floorTop,
    ground,
    u,
    bed: { x: W * 0.77, y: ground - 27 * u },
    bowl: { x: W * 0.1, y: ground + 16 * u },
    window: { x: W * 0.3 - ww / 2, y: floorTop * 0.2, w: ww, h: 112 * u },
    toys: [room.toy1, room.toy2].filter(Boolean).map((id, i) => ({ id, x: W * (i === 0 ? 0.33 : 0.62), y: ground + below * 0.6 })),
    rug: { x: W * 0.42, y: ground + 4 * u },
    furniture,
    cushion: room.furniture === 'furn-cushion' ? furniture : null,
    poops: [[0.22, 0.72], [0.74, 0.66], [0.46, 0.8], [0.88, 0.82], [0.1, 0.88], [0.56, 0.9], [0.34, 0.93], [0.8, 0.94]].map(([x, y]) => ({ x: W * x, y: ground + below * y })),
    minX: W * 0.1,
    maxX: W * 0.9,
  };
}

export interface RoomState {
  hour: number;
  lightsOn: boolean;
  poops: number;
  t: number;
  calm: boolean;
  /** 0..1 dirtiness of the room (low hygiene). */
  grime: number;
  /** Toy positions overridden by play (ball bounce). */
  toyOffset?: Record<string, { dx: number; dy: number; spin: number }>;
  /** Toys lie tipped over and rolled away. */
  messy?: boolean;
  /** 0..1: how far the pet is tucked in. The quilt rises and breathes with it. */
  tucked?: number;
}

export function drawRoom(c: C, L: RoomLayout, room: RoomSetup, state: RoomState, layer: 'back' | 'scenery' | 'things' | 'bed' | 'light') {
  const s = state.calm ? { ...state, t: state.t * 0.3 } : state;
  if (layer === 'back') {
    drawRoom(c, L, room, state, 'scenery');
    drawRoom(c, L, room, state, 'things');
  } else if (layer === 'scenery') {
    drawWall(c, L, room, s);
    drawFloor(c, L, room);
    drawWindow(c, L, room, s);
    drawArt(c, L, room, s);
    drawLamp(c, L, room, s);
    drawFurniture(c, L, room, s);
    drawSunbeam(c, L, room, s);
    drawRug(c, L, room);
    drawBedBack(c, L, room);
    drawBowls(c, L);
  } else if (layer === 'things') {
    for (const [i, toy] of L.toys.entries()) {
      const off = s.toyOffset?.[toy.id];
      c.fillStyle = 'rgba(70,35,50,0.18)';
      c.beginPath();
      c.ellipse(toy.x, toy.y, 18 * L.u, 4 * L.u, 0, 0, TAU);
      c.fill();
      if (s.messy) {
        // tipped over where they were thrown
        c.save();
        c.translate(toy.x + (i ? 16 : -16) * L.u, toy.y - 7 * L.u);
        c.rotate(i ? -1.4 : 1.4);
        drawToy(c, toy.id, 0, 4 * L.u, 44 * L.u, 0, 0);
        c.restore();
      } else drawToy(c, toy.id, toy.x + (off?.dx ?? 0), toy.y + (off?.dy ?? 0), 44 * L.u, s.t, off?.spin ?? 0);
    }
    for (let i = 0; i < Math.min(s.poops, L.poops.length); i++) drawPoop(c, L.poops[i].x, L.poops[i].y, 30 * L.u, s.t + i, s.calm);
  } else if (layer === 'bed') drawBedFront(c, L, room, s);
  else drawLight(c, L, s);
}

// ---- Wall -------------------------------------------------------------------------------------

/** Repeats a small motif over the wall in a brick pattern. */
function motif(L: RoomLayout, gapX: number, gapY: number, draw: (x: number, y: number, row: number) => void) {
  const { u } = L;
  for (let y = gapY * 0.6 * u, r = 0; y < L.floorTop; y += gapY * u, r++) for (let x = (r % 2 ? 0.75 : 0.25) * gapX * u; x < L.W + gapX * u; x += gapX * u) draw(x, y, r);
}

function drawWall(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { W, floorTop, u } = L;
  const [a, b] = itemById(room.wall)?.colors ?? ['#FFEFD8', '#FBD9C4'];
  const ocean = room.wall === 'wall-ocean';
  const space = room.wall === 'wall-space';
  c.save();
  c.beginPath();
  c.rect(0, 0, W, floorTop);
  c.clip();
  const cream = room.wall === 'wall-cream';
  c.fillStyle = cream || ocean || space ? vgrad(c, 0, floorTop, a, b) : vgrad(c, 0, floorTop, lighten(a, 0.25), mix(a, b, 0.35));
  c.fillRect(0, 0, W, floorTop);
  c.fillStyle = b;
  switch (room.wall) {
    case 'wall-mint':
      for (let x = 0; x < W; x += 36 * u) c.fillRect(x, 0, 16 * u, floorTop);
      break;
    case 'wall-hearts':
      motif(L, 46, 38, (x, y) => heartPath(c, x, y, 6 * u, true));
      break;
    case 'wall-sky':
      motif(L, 96, 56, (x, y) => {
        c.beginPath();
        c.arc(x - 12 * u, y, 9 * u, 0, TAU);
        c.arc(x, y - 5 * u, 12 * u, 0, TAU);
        c.arc(x + 13 * u, y, 10 * u, 0, TAU);
        c.fill();
      });
      break;
    case 'wall-stars':
      motif(L, 44, 38, (x, y) => starPath(c, x, y, 5.5 * u, true));
      break;
    case 'wall-lemon':
      motif(L, 42, 36, (x, y, r) => {
        c.fillStyle = b;
        c.beginPath();
        c.ellipse(x, y, 7 * u, 5 * u, r % 2 ? 0.5 : -0.5, 0, TAU);
        c.fill();
        c.fillStyle = '#9ED27E';
        c.beginPath();
        c.ellipse(x + 7 * u, y - 5 * u, 4 * u, 2 * u, -0.5, 0, TAU);
        c.fill();
      });
      break;
    case 'wall-waves':
      c.strokeStyle = b;
      c.lineWidth = 4.5 * u;
      for (let y = 24 * u; y < floorTop; y += 32 * u) {
        c.beginPath();
        for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, y + Math.sin(x / (14 * u)) * 5 * u);
        c.stroke();
      }
      break;
    case 'wall-leaves':
      motif(L, 50, 38, (x, y, r) => {
        c.beginPath();
        c.ellipse(x, y, 10 * u, 4.6 * u, r % 2 ? 0.6 : -0.6, 0, TAU);
        c.fill();
      });
      break;
    case 'wall-ocean':
      c.fillStyle = 'rgba(255,255,255,0.2)';
      for (let i = 0; i < 6; i++) {
        const x = W * (0.1 + i * 0.2) + Math.sin(s.t * 0.4 + i) * 10 * u;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + 26 * u, 0);
        c.lineTo(x - 30 * u, floorTop);
        c.lineTo(x - 90 * u, floorTop);
        c.fill();
      }
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.arc((((i * 97) % 100) / 100) * W + Math.sin(s.t + i) * 4, floorTop - ((s.t * (10 + (i % 4) * 4) + i * 53) % floorTop), (2 + (i % 3) * 1.6) * u, 0, TAU);
        c.stroke();
      }
      c.lineCap = 'round';
      c.lineWidth = 7 * u;
      for (let i = 0; i < 9; i++) {
        const x = W * (0.02 + i * 0.125);
        const h = (34 + ((i * 29) % 34)) * u;
        c.strokeStyle = i % 2 ? '#2F9C86' : '#55BE84';
        c.beginPath();
        c.moveTo(x, floorTop);
        c.bezierCurveTo(x - 12 * u, floorTop - h * 0.4, x + 14 * u, floorTop - h * 0.7, x + Math.sin(s.t * 1.3 + i) * 7 * u, floorTop - h);
        c.stroke();
      }
      break;
    case 'wall-space':
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 46; i++) {
        c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(s.t * 0.9 + i * 1.7));
        starPath(c, (((i * 137) % 997) / 997) * W, (((i * 71 + (i % 7) * 43) % 499) / 499) * floorTop * 0.75, (i % 5 === 0 ? 4 : 2) * u, true, 4, 0.35);
      }
      c.globalAlpha = 1;
      if (room.art === 'art-none') {
        planet(c, W * 0.72, floorTop * 0.32 + Math.sin(s.t * 0.7) * 3 * u, 24 * u, '#FF9F7A', '#FFE08A');
        planet(c, W * 0.9, floorTop * 0.6 + Math.sin(s.t * 0.9 + 2) * 3 * u, 12 * u, '#62D2C3', '');
      }
      break;
    default:
      motif(L, 44, 34, (x, y, r) => {
        c.fillStyle = r % 2 ? 'rgba(255,150,150,0.28)' : 'rgba(255,255,255,0.75)';
        if (r % 2) heartPath(c, x, y, 4 * u, true);
        else {
          c.beginPath();
          c.arc(x, y, 2.6 * u, 0, TAU);
          c.fill();
        }
      });
  }
  // panelling along the bottom of the wall
  const pt = floorTop * 0.8;
  if (space) {
    c.fillStyle = '#3F3890';
    c.fillRect(0, pt, W, floorTop - pt);
    for (let i = 0, x = 12 * u; x < W; x += 26 * u, i++) {
      c.fillStyle = ['#FF7A70', '#FFE08A', '#62D2C3'][i % 3];
      c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(s.t * 0.8 + i));
      c.beginPath();
      c.arc(x, pt + 13 * u, 3.4 * u, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  } else if (!ocean) {
    const panel = mix('#FFFDF8', b, 0.1);
    c.fillStyle = vgrad(c, pt, floorTop, panel, darken(panel, 0.06));
    c.fillRect(0, pt, W, floorTop - pt);
    c.fillStyle = 'rgba(160,110,100,0.2)';
    for (let x = 14 * u; x < W; x += 30 * u) c.fillRect(x, pt + 6 * u, 1.4, floorTop - pt);
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, pt, W, 6 * u);
    c.fillRect(0, floorTop - 7 * u, W, 7 * u);
    c.fillStyle = 'rgba(150,90,90,0.2)';
    c.fillRect(0, pt + 6 * u, W, 2 * u);
  }
  c.restore();
}

// ---- Floor ------------------------------------------------------------------------------------

function drawFloor(c: C, L: RoomLayout, room: RoomSetup) {
  const { W, H, floorTop: top, u } = L;
  const [a, b] = itemById(room.floor)?.colors ?? ['#F0BE85', '#B97A48'];
  c.save();
  c.beginPath();
  c.rect(0, top, W, H - top);
  c.clip();
  c.fillStyle = vgrad(c, top, H, darken(a, 0.1), a);
  c.fillRect(0, top, W, H - top);
  // rows get taller towards you, which gives the floor its depth
  const rows = (draw: (y: number, h: number, i: number) => void) => {
    let y = top;
    for (let i = 0; y < H; i++) {
      const h = (12 + i * 5) * u;
      draw(y, h, i);
      y += h;
    }
  };
  switch (room.floor) {
    case 'floor-check':
    case 'floor-tiles':
      rows((y, h, i) => {
        // columns fan out from a vanishing point above the middle
        const at = (n: number, yy: number) => W / 2 + n * 46 * u * (0.62 + (0.75 * (yy - top)) / Math.max(1, H - top));
        for (let n = -14; n < 14; n++) {
          if (room.floor === 'floor-check' && (n + i) % 2 === 0) continue;
          c.beginPath();
          c.moveTo(at(n, y), y);
          c.lineTo(at(n + 1, y), y);
          c.lineTo(at(n + 1, y + h), y + h);
          c.lineTo(at(n, y + h), y + h);
          c.closePath();
          if (room.floor === 'floor-check') {
            c.fillStyle = b;
            c.fill();
          } else {
            c.strokeStyle = b;
            c.lineWidth = 2;
            c.stroke();
          }
        }
      });
      break;
    case 'floor-grass':
    case 'floor-pink':
      c.strokeStyle = b;
      c.lineWidth = 2.2 * u;
      c.lineCap = 'round';
      for (let i = 0; i < 150; i++) {
        const x = (((i * 97) % 1000) / 1000) * W;
        const k = ((i * 61) % 1000) / 1000;
        const y = top + k * (H - top);
        c.beginPath();
        c.moveTo(x - 2 * u, y - (3 + k * 3) * u);
        c.lineTo(x, y);
        c.lineTo(x + 2 * u, y - (4 + k * 3) * u);
        c.stroke();
      }
      break;
    case 'floor-stone':
      rows((y, h, i) => {
        for (let x = -(i % 2) * 30 * u; x < W; x += (54 + i * 5) * u) shape(c, (Math.round(x) + i) % 3 ? mix(a, b, 0.45) : b, () => rr(c, x + 2 * u, y + 2 * u, (50 + i * 5) * u, h - 4 * u, 7 * u), null);
      });
      break;
    case 'floor-sand':
      c.strokeStyle = b;
      c.globalAlpha = 0.6;
      c.lineWidth = 2;
      rows((y, _h, i) => {
        c.beginPath();
        for (let x = 0; x <= W; x += 12) c.lineTo(x, y + 8 * u + Math.sin(x / (26 * u) + i) * 3 * u);
        c.stroke();
      });
      c.globalAlpha = 1;
      shape(c, '#FF8F7A', () => starPath(c, W * 0.93, H - 18 * u, 12 * u), '#C95B4C', 1.6);
      break;
    default:
      rows((y, h, i) => {
        for (let j = 0, x = -((i * 67) % 90) * u; x < W; j++) {
          const w = (90 + ((i * 41 + j * 57) % 60)) * u;
          const k = (i * 3 + j * 5) % 4;
          if (k < 2) {
            c.fillStyle = k ? 'rgba(90,40,30,0.07)' : 'rgba(255,255,255,0.13)';
            c.fillRect(x, y, w, h);
          }
          c.fillStyle = b;
          c.globalAlpha = 0.5;
          c.fillRect(x, y, 1.5, h);
          c.globalAlpha = 1;
          x += w;
        }
        c.globalAlpha = 0.5;
        c.fillStyle = b;
        c.fillRect(0, y, W, 1.4);
        c.globalAlpha = 1;
      });
  }
  c.fillStyle = vgrad(c, top, top + 22 * u, 'rgba(90,40,50,0.22)', 'rgba(90,40,50,0)');
  c.fillRect(0, top, W, 22 * u);
  c.restore();
}

function drawSunbeam(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const night = skyColors(s.hour).night;
  if (night > 0.4 || !s.lightsOn || room.window === 'win-porthole' || room.window === 'win-space') return;
  const { W, H, floorTop, u } = L;
  c.fillStyle = `rgba(255,246,190,${0.26 * (1 - night)})`;
  for (const dx of [0, 62]) {
    c.beginPath();
    c.moveTo(W * 0.3 + (dx - 20) * u, floorTop);
    c.lineTo(W * 0.3 + (dx + 32) * u, floorTop);
    c.lineTo(W * 0.3 + (dx * 1.25 + 108) * u, H);
    c.lineTo(W * 0.3 + (dx * 1.25 + 36) * u, H);
    c.fill();
  }
}

// ---- Window -----------------------------------------------------------------------------------

function drawWindow(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { u } = L;
  const { x, y, w, h } = L.window;
  const id = room.window;
  const port = id === 'win-porthole' || id === 'win-space';
  const pane = () => {
    if (port || id === 'win-round') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU);
    else if (id === 'win-big') rr(c, x, y, w, h, 8 * u);
    else rr(c, x, y, w, h, [w / 2, w / 2, 6 * u, 6 * u]);
  };
  c.save();
  c.beginPath();
  pane();
  c.clip();
  const night = skyColors(s.hour).night;
  if (id === 'win-porthole') {
    c.fillStyle = vgrad(c, y, y + h, mix('#4FC3E8', '#173A78', night), mix('#1B7FB8', '#0B2050', night));
    c.fillRect(x, y, w, h);
    ['#FFB648', '#FF8FB4', '#B7F0A6'].forEach((col, i) => {
      const fx = x - 20 * u + ((s.t * (12 + i * 6) + i * 50) % (w / u + 40)) * u;
      const fy = y + h * (0.28 + i * 0.23) + Math.sin(s.t * 1.5 + i) * 4 * u;
      fish(c, fx, fy, u, col);
    });
  } else if (id === 'win-space') {
    c.fillStyle = vgrad(c, y, y + h, '#0E0D33', '#2B2470');
    c.fillRect(x, y, w, h);
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 14; i++) {
      c.globalAlpha = 0.5 + 0.5 * Math.sin(s.t * 2 + i);
      starPath(c, x + (((i * 53) % 100) / 100) * w, y + (((i * 37) % 100) / 100) * h, 2.2 * u, true, 4, 0.35);
    }
    c.globalAlpha = 1;
    const ex = x + w * 0.45;
    const ey = y + h * 0.95;
    shape(c, '#5FB7F2', () => c.arc(ex, ey, w * 0.46, 0, TAU), null);
    c.beginPath();
    c.arc(ex, ey, w * 0.46, 0, TAU);
    c.clip();
    c.fillStyle = '#8CD58A';
    for (const [dx, dy, rx, ry] of [[-18, -32, 20, 10], [20, -22, 16, 13], [2, -46, 9, 4]]) {
      c.beginPath();
      c.ellipse(ex + dx * u, ey + dy * u, rx * u, ry * u, 0.3, 0, TAU);
      c.fill();
    }
  } else {
    drawSky(c, s.hour, s.t, x, y, w, h, u);
    for (const [cx, cy, ry, day, dark] of [[0.2, 1.02, 0.28, '#A9DB8C', '#2F4A78'], [0.9, 1.08, 0.34, '#79C26A', '#233A62']] as [number, number, number, string, string][]) {
      c.fillStyle = mix(day, dark, night);
      c.beginPath();
      c.ellipse(x + w * cx, y + h * cy, w * 0.6, h * ry, 0, 0, TAU);
      c.fill();
    }
  }
  c.fillStyle = 'rgba(255,255,255,0.15)';
  c.beginPath();
  c.moveTo(x + w * 0.08, y + h);
  c.lineTo(x + w * 0.62, y);
  c.lineTo(x + w * 0.8, y);
  c.lineTo(x + w * 0.26, y + h);
  c.fill();
  c.restore();

  const frame = id === 'win-porthole' ? '#F5C66A' : id === 'win-space' ? '#D9D7F2' : '#FFFFFF';
  c.beginPath();
  pane();
  c.lineWidth = 12 * u;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 9 * u;
  c.strokeStyle = frame;
  c.stroke();
  if (port) {
    c.fillStyle = darken(frame, 0.2);
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.arc(x + w / 2 + Math.cos(i * 0.785) * (w / 2), y + h / 2 + Math.sin(i * 0.785) * (h / 2), 2 * u, 0, TAU);
      c.fill();
    }
    return;
  }
  c.lineWidth = 4.5 * u;
  c.beginPath();
  c.moveTo(x + w / 2, y);
  c.lineTo(x + w / 2, y + h);
  c.moveTo(x, y + h / 2);
  c.lineTo(x + w, y + h / 2);
  c.stroke();
  // sill with a little flower pot
  shape(c, '#FFFFFF', () => rr(c, x - 14 * u, y + h, w + 28 * u, 10 * u, 4 * u));
  const px = x + w * 0.8;
  c.strokeStyle = '#5FA653';
  c.lineWidth = 2.5 * u;
  c.beginPath();
  c.moveTo(px, y + h - 10 * u);
  c.quadraticCurveTo(px + Math.sin(s.t) * 2, y + h - 22 * u, px + 2 * u, y + h - 30 * u);
  c.stroke();
  for (let i = 0; i < 5; i++) shape(c, '#FF8FB4', () => c.arc(px + 2 * u + Math.cos(i * 1.257) * 5 * u, y + h - 32 * u + Math.sin(i * 1.257) * 5 * u, 4 * u, 0, TAU), null);
  shape(c, '#FFE08A', () => c.arc(px + 2 * u, y + h - 32 * u, 3 * u, 0, TAU), null);
  shape(c, '#E58A5C', () => {
    c.moveTo(px - 10 * u, y + h - 14 * u);
    c.lineTo(px + 10 * u, y + h - 14 * u);
    c.lineTo(px + 7 * u, y + h);
    c.lineTo(px - 7 * u, y + h);
    c.closePath();
  }, INK, 1.6);
  // curtains with folds, tied back
  const mid = x + w / 2;
  const cy = y - 20 * u;
  const ty = y + h * 0.66;
  for (const side of [-1, 1]) {
    const ox = mid + side * (w / 2 + 30 * u);
    const ix = mid + side * (w / 2 - 14 * u);
    const tx = mid + side * (w / 2 + 14 * u);
    shape(c, vgrad(c, cy, y + h, '#FFA9C0', '#F98BAA'), () => {
      c.moveTo(ox, cy);
      c.lineTo(ix, cy);
      c.bezierCurveTo(ix, y + h * 0.3, tx - side * 2 * u, y + h * 0.5, tx, ty);
      c.quadraticCurveTo(tx - side * 10 * u, y + h * 0.9, tx - side * 6 * u, y + h + 14 * u);
      c.lineTo(ox, y + h + 14 * u);
      c.closePath();
    }, '#B9546F', 1.8);
    c.strokeStyle = 'rgba(185,70,110,0.35)';
    c.lineWidth = 2 * u;
    for (const f of [0.25, 0.5, 0.75]) {
      c.beginPath();
      c.moveTo(ox + (ix - ox) * f, cy + 4 * u);
      c.quadraticCurveTo(ox + (ix - ox) * f, y + h * 0.4, ox + (tx - ox) * f, ty);
      c.stroke();
    }
    shape(c, '#FFE08A', () => rr(c, Math.min(ox, tx) - u, ty - 4 * u, Math.abs(ox - tx) + 2 * u, 8 * u, 4 * u), '#B9853A', 1.4);
  }
  shape(c, '#C98450', () => rr(c, x - 42 * u, cy - 7 * u, w + 84 * u, 8 * u, 4 * u));
  for (const side of [-1, 1]) shape(c, '#E0A266', () => c.arc(mid + side * (w / 2 + 43 * u), cy - 3 * u, 7 * u, 0, TAU));
}

function fish(c: C, x: number, y: number, u: number, col: string) {
  shape(c, col, () => {
    c.ellipse(x, y, 9 * u, 6 * u, 0, 0, TAU);
    c.moveTo(x - 7 * u, y);
    c.lineTo(x - 15 * u, y - 6 * u);
    c.lineTo(x - 15 * u, y + 6 * u);
    c.closePath();
  }, 'rgba(20,40,80,0.45)', 1.4);
  c.fillStyle = '#20304A';
  c.beginPath();
  c.arc(x + 4 * u, y - 1.5 * u, 1.4 * u, 0, TAU);
  c.fill();
}

// ---- Wall art ---------------------------------------------------------------------------------

function drawArt(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { u } = L;
  const x = L.W * 0.75;
  if (room.art === 'art-none') return;
  if (room.art === 'art-shelf') return drawShelf(c, x, L.floorTop * 0.42, u);
  const y = L.floorTop * 0.18;
  if (room.art === 'art-clock') return drawClock(c, x, y, u, s);
  const [a, b] = itemById(room.art)?.colors ?? ['#FFD34D', '#8ED0FF'];
  const w = 66 * u;
  const h = 52 * u;
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - w * 0.3, y - 6 * u);
  c.lineTo(x, y - 18 * u);
  c.lineTo(x + w * 0.3, y - 6 * u);
  c.stroke();
  c.fillStyle = 'rgba(80,40,50,0.15)';
  c.fillRect(x - w / 2 - 4 * u, y - 2 * u, w + 14 * u, h + 14 * u);
  shape(c, vgrad(c, y - 7 * u, y + h + 7 * u, '#E0A266', '#B87A46'), () => rr(c, x - w / 2 - 7 * u, y - 7 * u, w + 14 * u, h + 14 * u, 5 * u));
  c.save();
  c.beginPath();
  c.rect(x - w / 2, y, w, h);
  c.clip();
  c.fillStyle = room.art === 'art-map' ? a : room.art === 'art-portrait' ? '#FFE9F2' : '#CDEBFF';
  c.fillRect(x - w / 2, y, w, h);
  if (room.art === 'art-sun') {
    c.strokeStyle = a;
    c.lineWidth = 2.5 * u;
    for (let i = 0; i < 10; i++) {
      c.beginPath();
      c.moveTo(x + Math.cos(i * 0.628) * 14 * u, y + h * 0.44 + Math.sin(i * 0.628) * 14 * u);
      c.lineTo(x + Math.cos(i * 0.628) * 19 * u, y + h * 0.44 + Math.sin(i * 0.628) * 19 * u);
      c.stroke();
    }
    shape(c, a, () => c.arc(x, y + h * 0.44, 10 * u, 0, TAU), null);
    shape(c, '#7CC46A', () => c.ellipse(x, y + h, w * 0.7, h * 0.35, 0, 0, TAU), null);
  } else if (room.art === 'art-rainbow') {
    c.lineWidth = 4.5 * u;
    ['#FF6F6F', '#FFB347', '#FFD34D', '#7CD67C', '#6FB6FF', '#B78CFF'].forEach((col, i) => {
      c.strokeStyle = col;
      c.beginPath();
      c.arc(x, y + h, w * 0.46 - i * 4.4 * u, Math.PI, 0);
      c.stroke();
    });
  } else if (room.art === 'art-map') {
    c.fillStyle = '#CFE5C0';
    c.beginPath();
    c.ellipse(x - 8 * u, y + h * 0.55, 20 * u, 13 * u, 0.3, 0, TAU);
    c.fill();
    c.strokeStyle = b;
    c.lineWidth = 2 * u;
    c.setLineDash([4 * u, 4 * u]);
    c.beginPath();
    c.moveTo(x - w * 0.4, y + h * 0.8);
    c.quadraticCurveTo(x, y, x + w * 0.28, y + h * 0.4);
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = 3 * u;
    c.beginPath();
    for (const d of [-1, 1]) {
      c.moveTo(x + w * 0.3 - 5 * u, y + h * 0.44 - 5 * d * u);
      c.lineTo(x + w * 0.3 + 5 * u, y + h * 0.44 + 5 * d * u);
    }
    c.stroke();
  } else {
    c.fillStyle = '#FF7AA8';
    heartPath(c, x, y + h * 0.5, 13 * u, true);
  }
  c.restore();
}

function drawShelf(c: C, x: number, y: number, u: number) {
  shape(c, '#D6965C', () => rr(c, x - 58 * u, y, 116 * u, 9 * u, 4 * u));
  for (const side of [-1, 1]) shape(c, '#B87A46', () => {
    c.moveTo(x + side * 40 * u, y + 9 * u);
    c.lineTo(x + side * 40 * u, y + 20 * u);
    c.lineTo(x + side * 30 * u, y + 9 * u);
    c.closePath();
  }, INK, 1.4);
  ([['#FF8FA3', 26], ['#7FC4EE', 31], ['#FFD36B', 24], ['#A993EA', 29]] as [string, number][]).forEach(([col, h], i) => {
    shape(c, col, () => rr(c, x + (-52 + i * 10) * u, y - h * u, 9 * u, h * u, 2 * u), INK, 1.4);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.fillRect(x + (-50 + i * 10) * u, y - (h - 6) * u, 5 * u, 2 * u);
  });
  shape(c, '#FFF8EC', () => rr(c, x - 6 * u, y - 31 * u, 26 * u, 31 * u, 3 * u));
  shape(c, '#BFE6FF', () => rr(c, x - 2.5 * u, y - 27 * u, 19 * u, 23 * u, 2 * u), null);
  c.fillStyle = '#FF7AA8';
  heartPath(c, x + 7 * u, y - 15 * u, 6 * u, true);
  shape(c, '#FFFFFF', () => rr(c, x + 30 * u, y - 16 * u, 20 * u, 16 * u, 4 * u));
  for (const [dx, dy, r] of [[34, -22, -0.7], [40, -27, 0], [47, -22, 0.7], [51, -8, 1.8], [53, 5, 1.5], [50, 17, 1.8]]) shape(c, dy > -10 ? '#8BCB74' : '#6DB85C', () => c.ellipse(x + dx * u, y + dy * u, 4.4 * u, 8 * u, r, 0, TAU), '#3F7A3A', 1.2);
}

function drawClock(c: C, x: number, y: number, u: number, s: RoomState) {
  // pendulum swings behind the little house
  const sw = s.calm ? 0 : Math.sin(s.t * 3) * 0.3;
  const bx = x + Math.sin(sw) * 22 * u;
  const by = y + 52 * u + Math.cos(sw) * 20 * u;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y + 48 * u);
  c.lineTo(bx, by);
  c.stroke();
  shape(c, '#FFD34D', () => c.arc(bx, by, 5 * u, 0, TAU));
  shape(c, vgrad(c, y, y + 54 * u, '#E0A266', '#C98450'), () => rr(c, x - 24 * u, y + 8 * u, 48 * u, 46 * u, 5 * u));
  shape(c, '#F98BAA', () => {
    c.moveTo(x, y - 16 * u);
    c.lineTo(x + 33 * u, y + 12 * u);
    c.lineTo(x - 33 * u, y + 12 * u);
    c.closePath();
  });
  const cy = y + 32 * u;
  shape(c, '#FFF8EC', () => c.arc(x, cy, 16 * u, 0, TAU));
  const hand = (a: number, len: number) => {
    c.beginPath();
    c.moveTo(x, cy);
    c.lineTo(x + Math.cos(a) * len * u, cy + Math.sin(a) * len * u);
    c.stroke();
  };
  c.lineWidth = 2.4;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  hand(((s.hour % 12) / 12) * TAU - Math.PI / 2, 8);
  hand((s.hour % 1) * TAU - Math.PI / 2, 12);
}

// ---- Lamp and furniture -----------------------------------------------------------------------

function drawLamp(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { u, W } = L;
  const on = s.lightsOn;
  const night = skyColors(s.hour).night > 0.4;
  if (room.lamp === 'lamp-fairy') {
    const cols = itemById(room.lamp)?.colors ?? ['#FFD34D'];
    const y = (x: number) => 8 * u + Math.abs(Math.sin((x / W) * Math.PI * 2)) * 16 * u;
    c.strokeStyle = '#6A8A5A';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = 0; x <= W; x += 8) c.lineTo(x, y(x));
    c.stroke();
    for (let i = 1; i < 14; i++) {
      const x = (i / 14) * W;
      const col = cols[i % cols.length];
      if (on) glow(c, x, y(x) + 5 * u, 18 * u, '255,225,150', night ? 0.7 : 0.35);
      shape(c, on ? col : darken(col, 0.35), () => c.ellipse(x, y(x) + 5 * u, 4 * u, 5.5 * u, 0, 0, TAU), 'rgba(80,50,70,0.4)', 1);
    }
    return;
  }
  const x = W * 0.07;
  const y = L.floorTop + 24 * u;
  if (on) glow(c, x, y - 88 * u, 120 * u, '255,222,140', night ? 0.75 : 0.28);
  shape(c, '#C98450', () => c.ellipse(x, y, 16 * u, 5 * u, 0, 0, TAU));
  shape(c, '#E0A266', () => rr(c, x - 2.6 * u, y - 74 * u, 5.2 * u, 74 * u, 2 * u), INK, 1.6);
  if (room.lamp === 'lamp-moon') {
    shape(c, on ? '#FFF1B8' : '#B8AFA0', () => c.arc(x, y - 88 * u, 19 * u, 0, TAU));
    for (const [dx, dy, r] of [[-7, -5, 4], [6, 3, 5], [3, -10, 2.6]]) shape(c, on ? '#FFE08A' : '#A69C8E', () => c.arc(x + dx * u, y + (dy - 88) * u, r * u, 0, TAU), null);
  } else if (room.lamp === 'lamp-mushroom') {
    shape(c, on ? vgrad(c, y - 112 * u, y - 70 * u, '#FF7A7A', '#FFA79A') : '#A86A6A', () => {
      c.moveTo(x - 25 * u, y - 74 * u);
      c.bezierCurveTo(x - 25 * u, y - 122 * u, x + 25 * u, y - 122 * u, x + 25 * u, y - 74 * u);
      c.quadraticCurveTo(x, y - 66 * u, x - 25 * u, y - 74 * u);
    });
    for (const [dx, dy, r] of [[-11, -88, 4], [4, -98, 4.6], [13, -84, 3.4]]) shape(c, on ? '#FFFFFF' : '#C9BDB8', () => c.arc(x + dx * u, y + dy * u, r * u, 0, TAU), null);
  } else shape(c, on ? vgrad(c, y - 110 * u, y - 70 * u, '#FFD98A', '#FFF4CF') : '#D6B28C', () => {
    c.moveTo(x - 12 * u, y - 108 * u);
    c.lineTo(x + 12 * u, y - 108 * u);
    c.quadraticCurveTo(x + 16 * u, y - 84 * u, x + 24 * u, y - 72 * u);
    c.quadraticCurveTo(x, y - 65 * u, x - 24 * u, y - 72 * u);
    c.quadraticCurveTo(x - 16 * u, y - 84 * u, x - 12 * u, y - 108 * u);
  });
}

function drawFurniture(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { u } = L;
  const { x, y } = L.furniture;
  if (room.furniture === 'furn-none' || !itemById(room.furniture)) return;
  c.fillStyle = 'rgba(80,40,50,0.18)';
  c.beginPath();
  c.ellipse(x, y, 34 * u, 6 * u, 0, 0, TAU);
  c.fill();
  switch (room.furniture) {
    case 'furn-plant':
      for (const [dx, dy, r] of [[-15, -34, -1], [15, -34, 1], [-9, -46, -0.5], [9, -48, 0.5], [0, -58, 0]]) shape(c, dx % 2 ? '#6DB85C' : '#8BCB74', () => c.ellipse(x + dx * u, y + dy * u, 7 * u, 16 * u, r + Math.sin(s.t + dx) * 0.03, 0, TAU), '#3F7A3A', 1.6);
      shape(c, vgrad(c, y - 26 * u, y, '#F0A070', '#D9774A'), () => {
        c.moveTo(x - 17 * u, y - 24 * u);
        c.lineTo(x + 17 * u, y - 24 * u);
        c.lineTo(x + 12 * u, y);
        c.lineTo(x - 12 * u, y);
        c.closePath();
      });
      shape(c, '#F0A070', () => rr(c, x - 19 * u, y - 28 * u, 38 * u, 8 * u, 3 * u));
      break;
    case 'furn-cushion':
      shape(c, vgrad(c, y - 18 * u, y + 4 * u, '#C9A6FF', '#A57BEA'), () => {
        c.moveTo(x - 36 * u, y - 4 * u);
        c.bezierCurveTo(x - 40 * u, y - 24 * u, x - 20 * u, y - 18 * u, x, y - 18 * u);
        c.bezierCurveTo(x + 20 * u, y - 18 * u, x + 40 * u, y - 24 * u, x + 36 * u, y - 4 * u);
        c.bezierCurveTo(x + 40 * u, y + 10 * u, x - 40 * u, y + 10 * u, x - 36 * u, y - 4 * u);
      });
      shape(c, '#FFE27A', () => c.arc(x, y - 9 * u, 4 * u, 0, TAU), INK, 1.4);
      break;
    case 'furn-books':
      shape(c, vgrad(c, y - 70 * u, y, '#DDA066', '#C08048'), () => rr(c, x - 31 * u, y - 70 * u, 62 * u, 71 * u, 5 * u));
      for (const sh of [0, 1]) {
        const by = y - (sh ? 6 : 38) * u;
        shape(c, '#8E5A34', () => rr(c, x - 26 * u, by - 27 * u, 52 * u, 27 * u, 2 * u), null);
        ['#FF8FA3', '#7FC4EE', '#8BCB74', '#FFD36B', '#A993EA'].forEach((_, i, all) => {
          const h = (17 + ((i * 5 + sh * 7) % 8)) * u;
          shape(c, all[(i + sh * 2) % 5], () => rr(c, x + (-24 + i * 9.6) * u, by - h, 8.6 * u, h, 1.6 * u), 'rgba(70,40,50,0.6)', 1.2);
        });
      }
      break;
    case 'furn-fishbowl':
      shape(c, vgrad(c, y - 24 * u, y, '#E0A266', '#C98450'), () => rr(c, x - 26 * u, y - 24 * u, 52 * u, 25 * u, 4 * u));
      shape(c, 'rgba(205,238,255,0.9)', () => c.arc(x, y - 44 * u, 21 * u, -1.05, Math.PI + 1.05), '#6E93B5');
      fish(c, x + Math.sin(s.t * 1.2) * 6 * u, y - 43 * u, u * 0.85, '#FF9F45');
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.beginPath();
      c.ellipse(x - 12 * u, y - 52 * u, 2.6 * u, 6 * u, 0.6, 0, TAU);
      c.fill();
      break;
    case 'furn-chest':
      shape(c, '#CB8450', () => {
        c.moveTo(x - 32 * u, y - 34 * u);
        c.quadraticCurveTo(x, y - 74 * u, x + 32 * u, y - 34 * u);
        c.quadraticCurveTo(x, y - 46 * u, x - 32 * u, y - 34 * u);
      });
      shape(c, '#B5713F', () => rr(c, x - 30 * u, y - 24 * u, 60 * u, 26 * u, 4 * u));
      for (const [dx, dy] of [[-18, -27], [-6, -31], [8, -29], [19, -27], [0, -25]]) shape(c, '#FFD36B', () => c.arc(x + dx * u, y + dy * u, 6 * u, 0, TAU), '#B9853A', 1.3);
      shape(c, '#FFD36B', () => rr(c, x - 6 * u, y - 20 * u, 12 * u, 13 * u, 3 * u));
      break;
    case 'furn-telescope':
      c.strokeStyle = '#3A3478';
      c.lineWidth = 5 * u;
      c.lineCap = 'round';
      for (const dx of [-20, 0, 20]) {
        c.beginPath();
        c.moveTo(x, y - 46 * u);
        c.lineTo(x + dx * u, y);
        c.stroke();
      }
      c.save();
      c.translate(x, y - 52 * u);
      c.rotate(-0.6);
      shape(c, '#62D2C3', () => rr(c, -26 * u, -9 * u, 46 * u, 18 * u, 4 * u), '#2A2560');
      shape(c, '#FFE08A', () => rr(c, 16 * u, -12 * u, 14 * u, 24 * u, 4 * u), '#2A2560');
      c.restore();
      break;
  }
}

function planet(c: C, x: number, y: number, r: number, col: string, ring: string) {
  const half = (a: number, b: number) => {
    if (!ring) return;
    c.strokeStyle = ring;
    c.lineWidth = r * 0.22;
    c.beginPath();
    c.ellipse(x, y, r * 1.7, r * 0.5, -0.3, a, b);
    c.stroke();
  };
  half(Math.PI, TAU);
  shape(c, col, () => c.arc(x, y, r, 0, TAU), null);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.fillRect(x - r, y - r * 0.35, r * 2, r * 0.22);
  c.fillRect(x - r, y + r * 0.2, r * 2, r * 0.16);
  c.restore();
  half(0, Math.PI);
}

// ---- Rug and bowls ----------------------------------------------------------------------------

function drawRug(c: C, L: RoomLayout, room: RoomSetup) {
  if (room.rug === 'rug-none') return;
  const { u } = L;
  const { x, y } = L.rug;
  const cols = itemById(room.rug)?.colors ?? ['#7FC4EE', '#FFF6E4'];
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  c.fillStyle = 'rgba(80,40,50,0.15)';
  c.beginPath();
  c.ellipse(0, 4, 98, 24, 0, 0, TAU);
  c.fill();
  if (room.rug === 'rug-heart') {
    c.scale(1, 0.3);
    for (const [k, col] of [[66, '#FFE3EC'], [58, cols[0]], [42, cols[1]]] as [number, string][]) {
      c.fillStyle = col;
      heartPath(c, 0, 4, k, true);
    }
  } else if (room.rug === 'rug-flower') {
    c.scale(1, 0.26);
    for (const [k, col] of [[36, lighten(cols[1], 0.5)], [31, cols[1]]] as [number, string][]) for (let i = 0; i < 8; i++) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(Math.cos(i * 0.785) * 56, Math.sin(i * 0.785) * 56, k, 0, TAU);
      c.fill();
    }
    c.fillStyle = cols[0];
    c.beginPath();
    c.arc(0, 0, 46, 0, TAU);
    c.fill();
  } else {
    // round rugs with a pom-pom edge
    const edge = cols[1];
    for (let i = 0; i < 44; i++) {
      c.fillStyle = room.rug === 'rug-rainbow' ? cols[i % cols.length] : edge;
      c.beginPath();
      c.arc(Math.cos((i / 44) * TAU) * 97, Math.sin((i / 44) * TAU) * 23, 4.4, 0, TAU);
      c.fill();
    }
    const rings: [number, string][] = room.rug === 'rug-rainbow' ? cols.map((col, i) => [96 - i * 16, col] as [number, string]) : [[96, cols[0]], [78, edge], [70, cols[0]], [44, lighten(cols[0], 0.35)]];
    for (const [r, col] of rings) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.232, 0, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}

function drawBowls(c: C, L: RoomLayout) {
  const { u } = L;
  for (const [dx, a, b, full] of [[0, '#FF9F6B', '#E8B86A', true], [44, '#7FC4EE', '#CDEFFF', false]] as [number, string, string, boolean][]) {
    const x = L.bowl.x + dx * u;
    const y = L.bowl.y;
    c.fillStyle = 'rgba(80,40,50,0.2)';
    c.beginPath();
    c.ellipse(x, y + 14 * u, 22 * u, 5 * u, 0, 0, TAU);
    c.fill();
    shape(c, vgrad(c, y, y + 15 * u, lighten(a, 0.15), darken(a, 0.12)), () => {
      c.moveTo(x - 16 * u, y);
      c.lineTo(x - 21 * u, y + 12 * u);
      c.quadraticCurveTo(x, y + 18 * u, x + 21 * u, y + 12 * u);
      c.lineTo(x + 16 * u, y);
    });
    shape(c, darken(a, 0.15), () => c.ellipse(x, y, 17 * u, 5.5 * u, 0, 0, TAU));
    shape(c, b, () => c.ellipse(x, y + u, 13 * u, 3.6 * u, 0, 0, TAU), null);
    if (full) for (const [px, py] of [[-7, -1], [-1, -3], [6, -1], [2, 1], [-4, 1.5]]) shape(c, '#C98D4B', () => c.ellipse(x + px * u, y + py * u, 3.2 * u, 2.4 * u, 0, 0, TAU), '#8F5F2E', 1);
    c.fillStyle = '#FFFFFF';
    heartPath(c, x, y + 9.5 * u, 3 * u, true);
  }
}

// ---- Bed --------------------------------------------------------------------------------------

function drawBedBack(c: C, L: RoomLayout, room: RoomSetup) {
  const { u } = L;
  const { x, y: g } = L.bed;
  const [frame] = itemById(room.bed)?.colors ?? ['#C98450'];
  c.fillStyle = 'rgba(80,40,50,0.2)';
  c.beginPath();
  c.ellipse(x, g + 26 * u, 92 * u, 10 * u, 0, 0, TAU);
  c.fill();
  switch (room.bed) {
    case 'bed-shell':
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.1 + i * 0.1333);
        shape(c, i % 2 ? frame : lighten(frame, 0.25), () => {
          c.moveTo(x, g + 6 * u);
          c.lineTo(x + Math.cos(a - 0.21) * 80 * u, g + Math.sin(a - 0.21) * 80 * u);
          c.arc(x + Math.cos(a) * 80 * u, g + Math.sin(a) * 80 * u, 17 * u, a - 1.57, a + 1.57);
          c.closePath();
        }, '#C2685C', 1.8);
      }
      break;
    case 'bed-rocket':
      shape(c, '#FF7A70', () => {
        c.moveTo(x - 60 * u, g - 34 * u);
        c.quadraticCurveTo(x - 104 * u, g - 18 * u, x - 60 * u, g + 18 * u);
        c.closePath();
      });
      shape(c, '#FF7A70', () => {
        c.moveTo(x + 46 * u, g - 34 * u);
        c.lineTo(x + 84 * u, g - 66 * u);
        c.lineTo(x + 80 * u, g);
        c.closePath();
      });
      shape(c, frame, () => rr(c, x - 66 * u, g - 54 * u, 140 * u, 70 * u, 26 * u));
      for (const dx of [-34, 0, 34]) shape(c, '#8FD6FF', () => c.arc(x + dx * u, g - 44 * u, 6 * u, 0, TAU));
      break;
    case 'bed-cloud':
      for (const [dx, dy, r] of [[-58, -24, 24], [58, -24, 24], [-30, -46, 28], [30, -46, 28], [0, -56, 30]]) shape(c, vgrad(c, g - 86 * u, g, '#FFFFFF', '#DCEBFF'), () => c.arc(x + dx * u, g + dy * u, r * u, 0, TAU), '#8FA6CC', 1.8);
      shape(c, '#F3F8FF', () => c.ellipse(x, g - 28 * u, 62 * u, 32 * u, 0, 0, TAU), null);
      break;
    case 'bed-star':
      shape(c, vgrad(c, g - 96 * u, g, lighten(frame, 0.3), frame), () => {
        starPath(c, x, g - 42 * u, 58 * u, false, 5, 0.6);
      });
      shape(c, lighten(frame, 0.45), () => starPath(c, x, g - 46 * u, 34 * u, false, 5, 0.6), null);
      break;
    case 'bed-mushroom':
      shape(c, vgrad(c, g - 92 * u, g - 20 * u, lighten(frame, 0.15), frame), () => {
        c.moveTo(x - 84 * u, g - 22 * u);
        c.bezierCurveTo(x - 80 * u, g - 112 * u, x + 80 * u, g - 112 * u, x + 84 * u, g - 22 * u);
        c.quadraticCurveTo(x, g - 6 * u, x - 84 * u, g - 22 * u);
      });
      for (const [dx, dy, r] of [[-46, -44, 9], [-18, -70, 8], [20, -74, 10], [52, -46, 9]]) shape(c, '#FFFFFF', () => c.arc(x + dx * u, g + dy * u, r * u, 0, TAU), null);
      break;
    default:
      for (const [w, top, col] of [[78, 88, frame], [64, 73, darken(frame, 0.1)]] as [number, number, string][]) shape(c, w > 70 ? vgrad(c, g - 84 * u, g, lighten(col, 0.15), col) : col, () => {
        c.moveTo(x - w * u, g + 8 * u);
        c.lineTo(x - w * u, g - top * 0.5 * u);
        c.bezierCurveTo(x - w * u, g - top * u, x + w * u, g - top * u, x + w * u, g - top * 0.5 * u);
        c.lineTo(x + w * u, g + 8 * u);
        c.closePath();
      }, w > 70 ? INK : null);
      c.fillStyle = lighten(frame, 0.45);
      heartPath(c, x, g - 52 * u, 8 * u, true);
  }
  // plump pillow and mattress
  shape(c, vgrad(c, g - 40 * u, g, '#FFFFFF', '#E9E1F4'), () => {
    c.moveTo(x - 50 * u, g - 6 * u);
    c.bezierCurveTo(x - 64 * u, g - 42 * u, x - 34 * u, g - 36 * u, x, g - 36 * u);
    c.bezierCurveTo(x + 34 * u, g - 36 * u, x + 64 * u, g - 42 * u, x + 50 * u, g - 6 * u);
    c.closePath();
  }, '#A798B5', 1.8);
  shape(c, '#FFFDF8', () => rr(c, x - 74 * u, g - 12 * u, 148 * u, 26 * u, 12 * u), '#A798B5', 1.8);
}

function drawBedFront(c: C, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const { u } = L;
  const { x, y: g } = L.bed;
  const [frame, quiltA, quiltB] = itemById(room.bed)?.colors ?? ['#C98450', '#7FC4EE', '#FFE08A'];
  const tucked = s.tucked ?? 0;
  const top = g - (10 + 16 * tucked + Math.sin(s.t * 1.4) * 1.6 * tucked) * u;
  const quilt = () => {
    c.moveTo(x - 80 * u, g + 18 * u);
    c.bezierCurveTo(x - 82 * u, g - 2 * u, x - 62 * u, top, x - 34 * u, top);
    c.bezierCurveTo(x - 12 * u, top - 5 * u, x + 12 * u, top - 5 * u, x + 34 * u, top);
    c.bezierCurveTo(x + 62 * u, top, x + 82 * u, g - 2 * u, x + 80 * u, g + 18 * u);
    c.closePath();
  };
  shape(c, quiltA, quilt);
  c.save();
  c.beginPath();
  quilt();
  c.clip();
  c.fillStyle = quiltB;
  c.globalAlpha = 0.85;
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 3; j++) {
    if ((i + j) % 2) continue;
    const px = x + i * 19 * u;
    const py = g + (-18 + j * 16) * u;
    if (room.bed === 'bed-rocket' || room.bed === 'bed-star') starPath(c, px, py, 5.5 * u, true);
    else if (room.bed === 'bed-basket') heartPath(c, px, py, 5 * u, true);
    else {
      c.beginPath();
      c.arc(px, py, 5 * u, 0, TAU);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  c.fillStyle = vgrad(c, g - 4 * u, g + 18 * u, 'rgba(60,30,80,0)', 'rgba(60,30,80,0.2)');
  c.fillRect(x - 90 * u, g - 4 * u, 180 * u, 24 * u);
  c.restore();
  // folded sheet edge
  shape(c, '#FFFFFF', () => {
    c.moveTo(x - 50 * u, top + 2 * u);
    c.quadraticCurveTo(x, top - 10 * u, x + 50 * u, top + 2 * u);
    c.lineTo(x + 54 * u, top + 11 * u);
    c.quadraticCurveTo(x, top - u, x - 54 * u, top + 11 * u);
    c.closePath();
  }, '#A798B5', 1.6);
  if (room.bed === 'bed-basket' || room.bed === 'bed-star') {
    const wood = room.bed === 'bed-star' ? '#8A7FDB' : frame;
    shape(c, vgrad(c, g + 10 * u, g + 28 * u, lighten(wood, 0.2), darken(wood, 0.05)), () => rr(c, x - 84 * u, g + 10 * u, 168 * u, 16 * u, 8 * u));
    for (const side of [-1, 1]) shape(c, lighten(wood, 0.2), () => rr(c, x + side * 82 * u - 7 * u, g - 6 * u, 14 * u, 34 * u, 6 * u));
  } else if (room.bed === 'bed-cloud') {
    for (let i = -3; i <= 3; i++) shape(c, '#FFFFFF', () => c.arc(x + i * 25 * u, g + (14 + (i % 2 ? 2 : 0)) * u, 14 * u, 0, TAU), null);
    c.strokeStyle = '#8FA6CC';
    c.lineWidth = 1.8;
    c.beginPath();
    for (let i = -3; i <= 3; i++) c.arc(x + i * 25 * u, g + (14 + (i % 2 ? 2 : 0)) * u, 14 * u, 2.6, 0.55, true);
    c.stroke();
  } else shape(c, room.bed === 'bed-mushroom' ? '#FFF3E0' : room.bed === 'bed-rocket' ? '#D9D7F2' : lighten(frame, 0.15), () => {
    c.moveTo(x - 86 * u, g + 4 * u);
    c.quadraticCurveTo(x, g + 22 * u, x + 86 * u, g + 4 * u);
    c.quadraticCurveTo(x + 70 * u, g + 27 * u, x, g + 29 * u);
    c.quadraticCurveTo(x - 70 * u, g + 27 * u, x - 86 * u, g + 4 * u);
  });
}

// ---- Light ------------------------------------------------------------------------------------

function drawLight(c: C, L: RoomLayout, s: RoomState) {
  const { W, H, u, floorTop } = L;
  if (s.grime > 0.5) {
    c.fillStyle = `rgba(150,130,90,${(s.grime - 0.5) * 0.25})`;
    c.fillRect(0, floorTop, W, H - floorTop);
  }
  const night = skyColors(s.hour).night;
  if (!s.lightsOn) {
    // a deep blue wash you can still see colours through, moonlight and a star night-light
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = vgrad(c, 0, H, '#6F78D2', '#6A68BE');
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'screen';
    const wx = W * 0.3;
    glow(c, wx, floorTop * 0.5, 130 * u, '120,150,255', 0.16 + night * 0.12);
    c.fillStyle = vgrad(c, floorTop, H, 'rgba(120,150,255,0.26)', 'rgba(120,150,255,0.04)');
    c.beginPath();
    c.moveTo(wx - 34 * u, floorTop);
    c.lineTo(wx + 42 * u, floorTop);
    c.lineTo(wx + 150 * u, H);
    c.lineTo(wx + 6 * u, H);
    c.fill();
    const nx = L.bed.x + 66 * u;
    const ny = L.bed.y - 84 * u;
    glow(c, nx, ny, 150 * u, '255,190,120', 0.42);
    c.restore();
    c.fillStyle = '#FFE9A0';
    starPath(c, nx, ny, 9 * u, true);
  } else if (night > 0.5) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgba(255,214,190,0.75)';
    c.fillRect(0, 0, W, H);
    c.restore();
    glow(c, W * 0.07, floorTop - 60 * u, W * 0.6, '255,214,130', 0.28);
  }
  const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(70,20,60,0)');
  g.addColorStop(1, 'rgba(70,20,60,0.18)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
