import { itemById } from '../data/items';
import type { RoomSetup } from '../engine/types';
import { drawPoop, drawToy } from './itemArt';
import { darken, heartPath, lighten, mix, starPath } from './kit';

/**
 * The pet's room: wallpaper, floor, window (showing the real local time of day), bed, bowls,
 * rug, lamp, wall art, furniture, toys and any little messes. Drawn to fill a W x H canvas.
 */

const TAU = Math.PI * 2;
const LINE = '#5A4A5E';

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
  cushion: { x: number; y: number } | null;
  poops: { x: number; y: number }[];
  /** How far the pet may walk. */
  minX: number;
  maxX: number;
}

export function layoutRoom(W: number, H: number, room: RoomSetup): RoomLayout {
  const u = Math.min(W / 420, H / 420) * 1.05;
  const floorTop = H * 0.56;
  const ground = floorTop + (H - floorTop) * 0.5;
  const ww = Math.min(W * 0.26, 120 * u);
  const toys = [room.toy1, room.toy2].filter(Boolean).map((id, i) => ({ id, x: W * (i === 0 ? 0.33 : 0.6), y: ground + (H - ground) * 0.45 }));
  const poops: { x: number; y: number }[] = [];
  const slots = [0.24, 0.72, 0.42, 0.88, 0.14, 0.56, 0.32, 0.8];
  for (let i = 0; i < 8; i++) poops.push({ x: W * slots[i], y: ground + (i % 2 ? 0.62 : 0.3) * (H - ground) });
  return {
    W,
    H,
    floorTop,
    ground,
    u,
    bed: { x: W * 0.82, y: ground - 4 * u },
    bowl: { x: W * 0.13, y: ground + 6 * u },
    window: { x: W * 0.3 - ww / 2, y: H * 0.1, w: ww, h: ww * (room.window === 'win-big' ? 0.95 : 1.05) },
    toys,
    rug: { x: W * 0.5, y: ground + 4 * u },
    cushion: room.furniture === 'furn-cushion' ? { x: W * 0.64, y: floorTop + 22 * u } : null,
    poops,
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
}

export function skyColors(hour: number): { top: string; bottom: string; night: number } {
  // night 0..1: 0 full day, 1 full night
  const h = hour;
  if (h >= 7.5 && h < 17) return { top: '#7CC8FF', bottom: '#CDEBFF', night: 0 };
  if (h >= 17 && h < 19.5) {
    const k = (h - 17) / 2.5;
    return { top: mix('#7CC8FF', '#6B5BB8', k), bottom: mix('#FFD3A8', '#FF9FA8', k), night: k * 0.6 };
  }
  if (h >= 5.5 && h < 7.5) {
    const k = (h - 5.5) / 2;
    return { top: mix('#2C2D6B', '#7CC8FF', k), bottom: mix('#FFB8C9', '#CDEBFF', k), night: 1 - k };
  }
  return { top: '#1E2257', bottom: '#3C3F8F', night: 1 };
}

export function drawRoom(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState, layer: 'back' | 'front') {
  if (layer === 'back') {
    drawWall(c, L, room, s);
    drawFloor(c, L, room);
    drawWindow(c, L, room, s);
    drawArt(c, L, room, s);
    drawLamp(c, L, room, s);
    drawFurniture(c, L, room, s);
    drawRug(c, L, room);
    drawBed(c, L, room, 'back');
    drawBowls(c, L);
    for (const toy of L.toys) {
      const off = s.toyOffset?.[toy.id];
      drawToy(c, toy.id, toy.x + (off?.dx ?? 0), toy.y + (off?.dy ?? 0), 44 * L.u, s.t, off?.spin ?? 0);
    }
    for (let i = 0; i < Math.min(s.poops, L.poops.length); i++) drawPoop(c, L.poops[i].x, L.poops[i].y, 30 * L.u, s.t + i, s.calm);
  } else {
    drawBed(c, L, room, 'front');
    if (s.grime > 0.5) {
      c.fillStyle = `rgba(150,130,90,${(s.grime - 0.5) * 0.25})`;
      c.fillRect(0, L.floorTop, L.W, L.H - L.floorTop);
    }
    // darkness
    const sky = skyColors(s.hour);
    let dark = 0;
    if (!s.lightsOn) dark = 0.55;
    else if (sky.night > 0.5) dark = 0.08;
    if (dark > 0) {
      c.fillStyle = `rgba(16,18,60,${dark})`;
      c.fillRect(0, 0, L.W, L.H);
      if (!s.lightsOn) {
        // moonlight from the window
        const w = L.window;
        const g = c.createRadialGradient(w.x + w.w / 2, w.y + w.h, 4, w.x + w.w / 2, w.y + w.h, L.W * 0.4);
        g.addColorStop(0, `rgba(170,190,255,${0.18 * Math.max(0.3, sky.night)})`);
        g.addColorStop(1, 'rgba(170,190,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, L.W, L.H);
      }
    }
  }
}

function drawWall(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const item = itemById(room.wall);
  const [a, b] = item?.colors ?? ['#FFF3DE', '#F6DDB8'];
  c.fillStyle = a;
  c.fillRect(0, 0, L.W, L.floorTop);
  c.save();
  c.beginPath();
  c.rect(0, 0, L.W, L.floorTop);
  c.clip();
  const u = L.u;
  switch (room.wall) {
    case 'wall-mint':
      c.fillStyle = b;
      for (let x = 0; x < L.W; x += 36 * u) c.fillRect(x, 0, 16 * u, L.floorTop);
      break;
    case 'wall-hearts':
      c.fillStyle = b;
      for (let y = 20 * u, row = 0; y < L.floorTop; y += 40 * u, row++) for (let x = (row % 2) * 24 * u + 12 * u; x < L.W; x += 48 * u) heartPath(c, x, y, 6 * u, true);
      break;
    case 'wall-sky':
      c.fillStyle = b;
      for (let y = 30 * u, row = 0; y < L.floorTop; y += 60 * u, row++)
        for (let x = (row % 2) * 50 * u + 20 * u; x < L.W; x += 100 * u) {
          c.beginPath();
          c.arc(x, y, 10 * u, 0, TAU);
          c.arc(x + 12 * u, y - 5 * u, 12 * u, 0, TAU);
          c.arc(x + 24 * u, y, 10 * u, 0, TAU);
          c.fill();
        }
      break;
    case 'wall-stars':
      c.fillStyle = b;
      for (let y = 20 * u, row = 0; y < L.floorTop; y += 38 * u, row++) for (let x = (row % 2) * 22 * u + 10 * u; x < L.W; x += 44 * u) starPath(c, x, y, 5 * u, true);
      break;
    case 'wall-lemon':
      c.fillStyle = b;
      for (let y = 16 * u, row = 0; y < L.floorTop; y += 34 * u, row++)
        for (let x = (row % 2) * 20 * u + 10 * u; x < L.W; x += 40 * u) {
          c.beginPath();
          c.ellipse(x, y, 6 * u, 4.5 * u, 0.4, 0, TAU);
          c.fill();
        }
      break;
    case 'wall-waves':
      c.strokeStyle = b;
      c.lineWidth = 5 * u;
      for (let y = 24 * u; y < L.floorTop; y += 34 * u) {
        c.beginPath();
        for (let x = 0; x <= L.W + 20; x += 8) c.lineTo(x, y + Math.sin(x / (14 * u)) * 5 * u);
        c.stroke();
      }
      break;
    case 'wall-leaves':
      c.fillStyle = b;
      for (let y = 22 * u, row = 0; y < L.floorTop; y += 40 * u, row++)
        for (let x = (row % 2) * 26 * u + 12 * u; x < L.W; x += 52 * u) {
          c.beginPath();
          c.ellipse(x, y, 9 * u, 4.5 * u, row % 2 ? 0.6 : -0.6, 0, TAU);
          c.fill();
        }
      break;
    default:
      c.fillStyle = b;
      for (let y = 18 * u, row = 0; y < L.floorTop; y += 30 * u, row++)
        for (let x = (row % 2) * 15 * u + 8 * u; x < L.W; x += 30 * u) {
          c.beginPath();
          c.arc(x, y, 3 * u, 0, TAU);
          c.fill();
        }
  }
  c.restore();
  // skirting board
  c.fillStyle = darken(a, 0.12);
  c.fillRect(0, L.floorTop - 8 * L.u, L.W, 8 * L.u);
  void s;
}

function drawFloor(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup) {
  const item = itemById(room.floor);
  const [a, b] = item?.colors ?? ['#E3B07A', '#C98F58'];
  const top = L.floorTop;
  const g = c.createLinearGradient(0, top, 0, L.H);
  g.addColorStop(0, darken(a, 0.06));
  g.addColorStop(1, a);
  c.fillStyle = g;
  c.fillRect(0, top, L.W, L.H - top);
  const u = L.u;
  c.save();
  c.beginPath();
  c.rect(0, top, L.W, L.H - top);
  c.clip();
  switch (room.floor) {
    case 'floor-check': {
      const sz = 34 * u;
      c.fillStyle = b;
      for (let y = top, r = 0; y < L.H; y += sz, r++) for (let x = (r % 2) * sz; x < L.W; x += sz * 2) c.fillRect(x, y, sz, sz);
      break;
    }
    case 'floor-tiles': {
      c.strokeStyle = b;
      c.lineWidth = 2;
      const sz = 40 * u;
      for (let x = 0; x < L.W; x += sz) {
        c.beginPath();
        c.moveTo(x, top);
        c.lineTo(x, L.H);
        c.stroke();
      }
      for (let y = top; y < L.H; y += sz * 0.6) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(L.W, y);
        c.stroke();
      }
      break;
    }
    case 'floor-grass':
    case 'floor-pink':
      c.strokeStyle = b;
      c.lineWidth = 2;
      for (let i = 0; i < 80; i++) {
        const x = ((i * 97) % 1000) / 1000 * L.W;
        const y = top + (((i * 61) % 1000) / 1000) * (L.H - top);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 2 * u, y - 5 * u);
        c.stroke();
      }
      break;
    case 'floor-stone':
      c.fillStyle = b;
      for (let i = 0; i < 26; i++) {
        const x = ((i * 137) % 1000) / 1000 * L.W;
        const y = top + 10 + (((i * 71) % 1000) / 1000) * (L.H - top - 10);
        c.beginPath();
        c.ellipse(x, y, 14 * u, 7 * u, 0, 0, TAU);
        c.fill();
      }
      break;
    default:
      c.strokeStyle = b;
      c.lineWidth = 1.5;
      for (let y = top + 18 * u; y < L.H; y += 22 * u) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(L.W, y);
        c.stroke();
      }
      for (let y = top, r = 0; y < L.H; y += 22 * u, r++)
        for (let x = (r % 2) * 40 * u; x < L.W; x += 80 * u) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x, y + 18 * u);
          c.stroke();
        }
  }
  c.restore();
}

function drawWindow(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const w = L.window;
  const sky = skyColors(s.hour);
  const pane = (p: CanvasRenderingContext2D) => {
    if (room.window === 'win-round') p.ellipse(w.x + w.w / 2, w.y + w.h / 2, w.w / 2, w.h / 2, 0, 0, TAU);
    else if (room.window === 'win-arch') {
      p.moveTo(w.x, w.y + w.h);
      p.lineTo(w.x, w.y + w.w / 2);
      p.arc(w.x + w.w / 2, w.y + w.w / 2, w.w / 2, Math.PI, 0);
      p.lineTo(w.x + w.w, w.y + w.h);
      p.closePath();
    } else p.rect(w.x, w.y, w.w, w.h);
  };
  c.save();
  c.beginPath();
  pane(c);
  c.clip();
  const g = c.createLinearGradient(0, w.y, 0, w.y + w.h);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bottom);
  c.fillStyle = g;
  c.fillRect(w.x, w.y, w.w, w.h);
  const cx = w.x + w.w / 2;
  if (sky.night > 0.5) {
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 9; i++) {
      const sx = w.x + (((i * 53) % 100) / 100) * w.w;
      const sy = w.y + (((i * 37) % 100) / 100) * w.h * 0.8;
      c.globalAlpha = s.calm ? 0.8 : 0.5 + 0.5 * Math.sin(s.t * 2 + i);
      starPath(c, sx, sy, 2 * L.u, true, 4, 0.4);
    }
    c.globalAlpha = 1;
    // moon
    c.fillStyle = '#FFF3B0';
    c.beginPath();
    c.arc(cx + w.w * 0.18, w.y + w.h * 0.3, w.w * 0.14, 0, TAU);
    c.fill();
    c.fillStyle = sky.top;
    c.beginPath();
    c.arc(cx + w.w * 0.24, w.y + w.h * 0.26, w.w * 0.12, 0, TAU);
    c.fill();
  } else {
    // sun moves across the sky during the day
    const k = Math.max(0, Math.min(1, (s.hour - 6) / 13));
    const sx = w.x + w.w * (0.15 + 0.7 * k);
    const sy = w.y + w.h * (0.55 - Math.sin(k * Math.PI) * 0.35);
    c.fillStyle = s.hour > 17 ? '#FFB36B' : '#FFE066';
    c.beginPath();
    c.arc(sx, sy, w.w * 0.12, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    const drift = s.calm ? 0 : (s.t * 4) % (w.w + 60);
    for (const [ox, oy] of [[0, 0.7], [0.55, 0.45]]) {
      const x = w.x + ((ox * w.w + drift) % (w.w + 40)) - 20;
      const y = w.y + w.h * oy;
      c.beginPath();
      c.arc(x, y, 7 * L.u, 0, TAU);
      c.arc(x + 9 * L.u, y - 3 * L.u, 8 * L.u, 0, TAU);
      c.arc(x + 18 * L.u, y, 7 * L.u, 0, TAU);
      c.fill();
    }
  }
  // hills
  c.fillStyle = mix('#7CC46A', '#1E3A4A', sky.night * 0.8);
  c.beginPath();
  c.ellipse(w.x + w.w * 0.3, w.y + w.h * 1.05, w.w * 0.5, w.h * 0.25, 0, 0, TAU);
  c.ellipse(w.x + w.w * 0.85, w.y + w.h * 1.1, w.w * 0.5, w.h * 0.3, 0, 0, TAU);
  c.fill();
  c.restore();
  // frame
  c.beginPath();
  pane(c);
  c.lineWidth = 7 * L.u;
  c.strokeStyle = '#FFFFFF';
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = LINE;
  c.stroke();
  c.strokeStyle = '#FFFFFF';
  c.lineWidth = 4 * L.u;
  c.beginPath();
  c.moveTo(cx, w.y + 4);
  c.lineTo(cx, w.y + w.h - 4);
  c.moveTo(w.x + 4, w.y + w.h / 2);
  c.lineTo(w.x + w.w - 4, w.y + w.h / 2);
  c.stroke();
  // sill
  c.fillStyle = '#FFFFFF';
  c.fillRect(w.x - 8 * L.u, w.y + w.h + 2, w.w + 16 * L.u, 7 * L.u);
  c.strokeStyle = LINE;
  c.lineWidth = 1.5;
  c.strokeRect(w.x - 8 * L.u, w.y + w.h + 2, w.w + 16 * L.u, 7 * L.u);
  // curtains
  const cur = '#FFB3C6';
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? w.x - 14 * L.u : w.x + w.w + 14 * L.u;
    c.fillStyle = cur;
    c.beginPath();
    c.moveTo(x0, w.y - 10 * L.u);
    c.lineTo(x0 - side * 16 * L.u, w.y - 10 * L.u);
    c.quadraticCurveTo(x0 - side * 6 * L.u, w.y + w.h * 0.5, x0 - side * 12 * L.u, w.y + w.h + 6 * L.u);
    c.lineTo(x0, w.y + w.h + 6 * L.u);
    c.closePath();
    c.fill();
    c.strokeStyle = darken(cur, 0.3);
    c.lineWidth = 1.5;
    c.stroke();
  }
  c.fillStyle = '#C98F58';
  c.fillRect(w.x - 22 * L.u, w.y - 13 * L.u, w.w + 44 * L.u, 4 * L.u);
}

function drawArt(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const u = L.u;
  const x = L.W * 0.72;
  const y = L.H * 0.13;
  const fw = 58 * u;
  const fh = 46 * u;
  const item = itemById(room.art);
  const [a, b] = item?.colors ?? ['#FFD34D', '#8ED0FF'];
  if (room.art === 'art-clock') {
    c.fillStyle = a;
    c.beginPath();
    c.moveTo(x, y - 10 * u);
    c.lineTo(x + 24 * u, y + 6 * u);
    c.lineTo(x + 20 * u, y + 46 * u);
    c.lineTo(x - 20 * u, y + 46 * u);
    c.lineTo(x - 24 * u, y + 6 * u);
    c.closePath();
    c.fill();
    c.strokeStyle = LINE;
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = b;
    c.beginPath();
    c.arc(x, y + 24 * u, 13 * u, 0, TAU);
    c.fill();
    c.stroke();
    // real hands showing the local time
    const hr = ((s.hour % 12) / 12) * TAU - Math.PI / 2;
    const mn = ((s.hour % 1) * TAU) - Math.PI / 2;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y + 24 * u);
    c.lineTo(x + Math.cos(hr) * 7 * u, y + 24 * u + Math.sin(hr) * 7 * u);
    c.moveTo(x, y + 24 * u);
    c.lineTo(x + Math.cos(mn) * 10 * u, y + 24 * u + Math.sin(mn) * 10 * u);
    c.stroke();
    // pendulum
    const sw = s.calm ? 0 : Math.sin(s.t * 3) * 0.3;
    c.beginPath();
    c.moveTo(x, y + 46 * u);
    c.lineTo(x + Math.sin(sw) * 18 * u, y + 46 * u + Math.cos(sw) * 18 * u);
    c.stroke();
    c.fillStyle = '#FFD34D';
    c.beginPath();
    c.arc(x + Math.sin(sw) * 18 * u, y + 46 * u + Math.cos(sw) * 18 * u, 4 * u, 0, TAU);
    c.fill();
    return;
  }
  if (room.art === 'art-shelf') {
    c.fillStyle = a;
    c.fillRect(x - 34 * u, y + 30 * u, 68 * u, 6 * u);
    c.strokeStyle = LINE;
    c.lineWidth = 1.5;
    c.strokeRect(x - 34 * u, y + 30 * u, 68 * u, 6 * u);
    for (const dx of [-20, 4, 22]) {
      c.fillStyle = '#D9774A';
      c.fillRect(x + dx * u - 6 * u, y + 18 * u, 12 * u, 12 * u);
      c.fillStyle = b;
      c.beginPath();
      c.ellipse(x + dx * u - 4 * u, y + 12 * u, 5 * u, 8 * u, -0.4, 0, TAU);
      c.ellipse(x + dx * u + 4 * u, y + 12 * u, 5 * u, 8 * u, 0.4, 0, TAU);
      c.fill();
    }
    return;
  }
  // framed picture
  c.fillStyle = '#C98F58';
  c.fillRect(x - fw / 2 - 5 * u, y - 5 * u, fw + 10 * u, fh + 10 * u);
  c.fillStyle = room.art === 'art-map' ? a : '#FFFFFF';
  c.fillRect(x - fw / 2, y, fw, fh);
  c.save();
  c.beginPath();
  c.rect(x - fw / 2, y, fw, fh);
  c.clip();
  if (room.art === 'art-sun') {
    c.fillStyle = b;
    c.fillRect(x - fw / 2, y, fw, fh);
    c.fillStyle = a;
    c.beginPath();
    c.arc(x, y + fh * 0.45, 10 * u, 0, TAU);
    c.fill();
    c.fillStyle = '#7CC46A';
    c.beginPath();
    c.ellipse(x, y + fh, fw * 0.7, fh * 0.35, 0, 0, TAU);
    c.fill();
  } else if (room.art === 'art-rainbow') {
    ['#FF6F6F', '#FFD34D', '#7CD67C', '#6FB6FF', '#B78CFF'].forEach((col, i) => {
      c.strokeStyle = col;
      c.lineWidth = 4 * u;
      c.beginPath();
      c.arc(x, y + fh, fw * 0.42 - i * 4 * u, Math.PI, 0);
      c.stroke();
    });
  } else if (room.art === 'art-map') {
    c.strokeStyle = b;
    c.lineWidth = 2;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(x - fw * 0.4, y + fh * 0.8);
    c.quadraticCurveTo(x, y, x + fw * 0.3, y + fh * 0.4);
    c.stroke();
    c.setLineDash([]);
    c.font = `bold ${12 * u}px sans-serif`;
    c.fillStyle = b;
    c.fillText('x', x + fw * 0.28, y + fh * 0.5);
  } else if (room.art === 'art-portrait') {
    c.fillStyle = '#FFE9F2';
    c.fillRect(x - fw / 2, y, fw, fh);
    c.fillStyle = '#FF7AA8';
    heartPath(c, x, y + fh * 0.5, 12 * u, true);
  }
  c.restore();
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  c.strokeRect(x - fw / 2 - 5 * u, y - 5 * u, fw + 10 * u, fh + 10 * u);
}

function drawLamp(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const u = L.u;
  const on = s.lightsOn;
  const item = itemById(room.lamp);
  const [a, b, d] = item?.colors ?? ['#FFE9A8', '#8C7A66'];
  if (room.lamp === 'lamp-fairy') {
    c.strokeStyle = '#6A8A5A';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = 0; x <= L.W; x += 10) c.lineTo(x, 14 * u + Math.sin(x / L.W * Math.PI) * 22 * u);
    c.stroke();
    for (let i = 1; i < 12; i++) {
      const x = (i / 12) * L.W;
      const y = 16 * u + Math.sin(x / L.W * Math.PI) * 22 * u;
      const col = [a, b, d][i % 3];
      if (on || !s.calm) {
        c.fillStyle = on ? col : darken(col, 0.4);
        c.beginPath();
        c.ellipse(x, y + 4 * u, 3.5 * u, 5 * u, 0, 0, TAU);
        c.fill();
        if (on) {
          const g = c.createRadialGradient(x, y + 4 * u, 1, x, y + 4 * u, 14 * u);
          g.addColorStop(0, col + 'AA');
          g.addColorStop(1, col + '00');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y + 4 * u, 14 * u, 0, TAU);
          c.fill();
        }
      }
    }
    return;
  }
  const x = L.W * 0.06;
  const base = L.floorTop + 26 * u;
  if (on) {
    const g = c.createRadialGradient(x, base - 70 * u, 4, x, base - 70 * u, 90 * u);
    g.addColorStop(0, 'rgba(255,236,170,0.55)');
    g.addColorStop(1, 'rgba(255,236,170,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, base - 70 * u, 90 * u, 0, TAU);
    c.fill();
  }
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  c.fillStyle = b;
  c.fillRect(x - 2.5 * u, base - 70 * u, 5 * u, 70 * u);
  c.beginPath();
  c.ellipse(x, base, 14 * u, 4 * u, 0, 0, TAU);
  c.fill();
  c.stroke();
  const shade = on ? a : darken(a, 0.35);
  c.fillStyle = shade;
  c.beginPath();
  if (room.lamp === 'lamp-moon') {
    c.arc(x, base - 80 * u, 16 * u, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = on ? lighten(a, 0.4) : darken(a, 0.5);
    c.beginPath();
    c.arc(x + 6 * u, base - 84 * u, 12 * u, 0, TAU);
    c.fill();
  } else if (room.lamp === 'lamp-mushroom') {
    c.moveTo(x - 22 * u, base - 72 * u);
    c.quadraticCurveTo(x, base - 105 * u, x + 22 * u, base - 72 * u);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = on ? '#FFFFFF' : '#C9C0B8';
    for (const dx of [-10, 3, 12]) {
      c.beginPath();
      c.arc(x + dx * u, base - 80 * u - (dx === 3 ? 6 : 0) * u, 3 * u, 0, TAU);
      c.fill();
    }
  } else {
    c.moveTo(x - 16 * u, base - 66 * u);
    c.lineTo(x - 10 * u, base - 90 * u);
    c.lineTo(x + 10 * u, base - 90 * u);
    c.lineTo(x + 16 * u, base - 66 * u);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

function drawFurniture(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, s: RoomState) {
  const u = L.u;
  const x = L.W * 0.64;
  const y = L.floorTop + 14 * u;
  const item = itemById(room.furniture);
  if (!item || room.furniture === 'furn-none') return;
  const [a, b, d] = item.colors;
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  switch (room.furniture) {
    case 'furn-plant':
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(x - 12 * u, y - 22 * u);
      c.lineTo(x + 12 * u, y - 22 * u);
      c.lineTo(x + 9 * u, y);
      c.lineTo(x - 9 * u, y);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = a;
      for (const [dx, dy, r] of [[-8, -40, -0.6], [8, -42, 0.6], [0, -52, 0], [-12, -30, -1], [12, -30, 1]]) {
        c.beginPath();
        c.ellipse(x + dx * u, y + dy * u, 6 * u, 13 * u, r, 0, TAU);
        c.fill();
        c.stroke();
      }
      break;
    case 'furn-cushion':
      c.fillStyle = a;
      c.beginPath();
      c.ellipse(x, y + 6 * u, 26 * u, 10 * u, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = b;
      c.beginPath();
      c.arc(x, y + 4 * u, 3 * u, 0, TAU);
      c.fill();
      break;
    case 'furn-books':
      c.fillStyle = a;
      c.fillRect(x - 26 * u, y - 60 * u, 52 * u, 62 * u);
      c.strokeRect(x - 26 * u, y - 60 * u, 52 * u, 62 * u);
      for (let sh = 0; sh < 2; sh++) {
        const sy = y - 56 * u + sh * 30 * u;
        for (let i = 0; i < 5; i++) {
          c.fillStyle = [b, d, '#7CD67C', '#FFD34D', '#B78CFF'][(i + sh) % 5];
          c.fillRect(x - 22 * u + i * 9 * u, sy + (i % 2) * 3 * u, 7 * u, 24 * u - (i % 2) * 3 * u);
        }
      }
      break;
    case 'furn-fishbowl': {
      c.fillStyle = darken(L.W > 0 ? '#C98F58' : a, 0);
      c.fillRect(x - 20 * u, y - 18 * u, 40 * u, 18 * u);
      c.strokeRect(x - 20 * u, y - 18 * u, 40 * u, 18 * u);
      c.fillStyle = 'rgba(191,233,255,0.85)';
      c.beginPath();
      c.arc(x, y - 34 * u, 16 * u, 0, TAU);
      c.fill();
      c.stroke();
      const fx = x + (s.calm ? 0 : Math.sin(s.t * 1.2) * 7 * u);
      c.fillStyle = b;
      c.beginPath();
      c.ellipse(fx, y - 34 * u, 5 * u, 3.5 * u, 0, 0, TAU);
      c.moveTo(fx + 4 * u, y - 34 * u);
      c.lineTo(fx + 9 * u, y - 38 * u);
      c.lineTo(fx + 9 * u, y - 30 * u);
      c.fill();
      break;
    }
  }
}

function drawRug(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup) {
  if (room.rug === 'rug-none') return;
  const u = L.u;
  const { x, y } = L.rug;
  const item = itemById(room.rug);
  const cols = item?.colors ?? ['#8ED0FF', '#5FB4EC'];
  c.save();
  c.translate(x, y);
  if (room.rug === 'rug-rainbow') {
    cols.forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, (90 - i * 12) * u, (20 - i * 2.6) * u, 0, 0, TAU);
      c.fill();
    });
  } else if (room.rug === 'rug-heart') {
    c.scale(1, 0.3);
    c.fillStyle = cols[0];
    heartPath(c, 0, 0, 60 * u, true);
    c.fillStyle = cols[1];
    heartPath(c, 0, 0, 44 * u, true);
  } else if (room.rug === 'rug-flower') {
    c.scale(1, 0.25);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      c.fillStyle = cols[1];
      c.beginPath();
      c.arc(Math.cos(a) * 44 * u, Math.sin(a) * 44 * u, 30 * u, 0, TAU);
      c.fill();
    }
    c.fillStyle = cols[0];
    c.beginPath();
    c.arc(0, 0, 40 * u, 0, TAU);
    c.fill();
  } else {
    c.fillStyle = cols[1];
    c.beginPath();
    c.ellipse(0, 0, 86 * u, 20 * u, 0, 0, TAU);
    c.fill();
    c.fillStyle = cols[0];
    c.beginPath();
    c.ellipse(0, 0, 74 * u, 15 * u, 0, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** The bed is drawn in two halves so a sleeping pet can be tucked in between them. */
function drawBed(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, half: 'back' | 'front') {
  const u = L.u;
  const { x, y } = L.bed;
  const item = itemById(room.bed);
  const [a, b, d] = item?.colors ?? ['#D99A55', '#FFFFFF', '#8ED0FF'];
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  const w = 64 * u;
  if (half === 'back') {
    // headboard / back of bed
    c.fillStyle = a;
    c.beginPath();
    if (room.bed === 'bed-star') starPath(c, x, y - 40 * u, 36 * u, false, 5, 0.6);
    else if (room.bed === 'bed-mushroom') {
      c.moveTo(x - w, y - 22 * u);
      c.quadraticCurveTo(x, y - 90 * u, x + w, y - 22 * u);
      c.closePath();
    } else if (room.bed === 'bed-shell') {
      for (let i = 0; i <= 6; i++) {
        const ang = Math.PI + (i / 6) * Math.PI;
        c.lineTo(x + Math.cos(ang) * w, y - 14 * u + Math.sin(ang) * 54 * u);
      }
      c.closePath();
    } else if (room.bed === 'bed-cloud') {
      for (const [dx, r] of [[-40, 20], [-15, 28], [15, 28], [40, 20]]) {
        c.moveTo(x + dx * u + r * u, y - 26 * u);
        c.arc(x + dx * u, y - 26 * u, r * u, 0, TAU);
      }
    } else c.ellipse(x, y - 14 * u, w, 30 * u, 0, Math.PI, TAU);
    c.fill();
    c.stroke();
    if (room.bed === 'bed-mushroom') {
      c.fillStyle = b;
      for (const [dx, dy] of [[-30, -40], [0, -58], [28, -42]]) {
        c.beginPath();
        c.arc(x + dx * u, y + dy * u, 7 * u, 0, TAU);
        c.fill();
      }
    }
    // mattress + pillow
    c.fillStyle = b;
    c.beginPath();
    c.ellipse(x, y - 6 * u, w * 0.85, 12 * u, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(x + w * 0.45, y - 14 * u, 16 * u, 8 * u, -0.2, 0, TAU);
    c.fill();
    c.stroke();
  } else {
    // front rim + blanket edge
    c.fillStyle = room.bed === 'bed-cloud' ? '#FFFFFF' : a;
    c.beginPath();
    c.moveTo(x - w, y - 8 * u);
    c.quadraticCurveTo(x, y + 20 * u, x + w, y - 8 * u);
    c.lineTo(x + w * 0.95, y + 8 * u);
    c.quadraticCurveTo(x, y + 26 * u, x - w * 0.95, y + 8 * u);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = d;
    c.globalAlpha = 0.6;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.arc(x + i * 18 * u, y + 8 * u + (2 - Math.abs(i)) * 2 * u, 3 * u, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
}

/** Blanket over a sleeping pet (drawn after the pet, before the bed's front rim). */
export function drawBlanket(c: CanvasRenderingContext2D, L: RoomLayout, room: RoomSetup, petY: number) {
  const u = L.u;
  const { x } = L.bed;
  const item = itemById(room.bed);
  const col = item?.colors[2] ?? '#8ED0FF';
  c.fillStyle = col;
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - 58 * u, petY + 4 * u);
  c.quadraticCurveTo(x - 20 * u, petY - 22 * u, x + 30 * u, petY - 16 * u);
  c.quadraticCurveTo(x + 58 * u, petY - 10 * u, x + 58 * u, petY + 4 * u);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(x - 35 * u + i * 22 * u, petY - 6 * u - (i % 2) * 4 * u, 3 * u, 0, TAU);
    c.fill();
  }
}

function drawBowls(c: CanvasRenderingContext2D, L: RoomLayout) {
  const u = L.u;
  const { x, y } = L.bowl;
  c.strokeStyle = LINE;
  c.lineWidth = 2;
  // water bowl
  c.fillStyle = '#7CB8F0';
  c.beginPath();
  c.ellipse(x + 30 * u, y, 15 * u, 5 * u, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#B8E2FF';
  c.beginPath();
  c.ellipse(x + 30 * u, y - 1 * u, 11 * u, 3 * u, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#7CB8F0';
  c.beginPath();
  c.moveTo(x + 15 * u, y);
  c.quadraticCurveTo(x + 17 * u, y + 11 * u, x + 30 * u, y + 11 * u);
  c.quadraticCurveTo(x + 43 * u, y + 11 * u, x + 45 * u, y);
  c.fill();
  c.stroke();
  // food bowl
  c.fillStyle = '#FF9F6B';
  c.beginPath();
  c.ellipse(x, y, 17 * u, 6 * u, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(x - 17 * u, y);
  c.quadraticCurveTo(x - 15 * u, y + 12 * u, x, y + 12 * u);
  c.quadraticCurveTo(x + 15 * u, y + 12 * u, x + 17 * u, y);
  c.fill();
  c.stroke();
  c.fillStyle = '#FFFFFF';
  heartPath(c, x, y + 6 * u, 3 * u, true);
}
