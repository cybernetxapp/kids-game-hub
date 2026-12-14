import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CharacterPicture, PORTRAIT_VIEWBOX } from '../character/Character';
import type { Anim, Expression } from '../character/types';
import { PERSONALITIES } from '../character/random';
import { FURN_CATS, FURNITURE, furn, type FurnCat, type FurnitureDef } from '../home/furniture';
import { FurnitureDefs } from '../home/furniture';
import { floorsFor, surface, wallsFor, type Surface } from '../home/surfaces';
import { useGame } from '../state/context';
import { MAX_ITEMS_PER_ROOM, ROOM_IDS, type House, type PlacedItem, type Resident, type Room as RoomData, type RoomId } from '../state/types';
import { houseLabel, moveResident, newId, plotX, residentOf, STAGE, updateRoom } from '../state/world';
import { Icon, type IconName } from './icons';
import { PHRASES, pickOne, useReactions, useSize } from './hooks';
import { Dialog, PillBtn, RoundBtn } from './kit';
import { PetBar, PetPicker, PetSprite, usePets } from './pets';
import { Confetti, PhotoFlash, Placed, SvgBubble } from './scene';

const CS = 0.8; // character scale in rooms
const PS = 0.66; // pet scale in rooms
const ROOM_META: Record<RoomId, { name: string; icon: IconName }> = {
  living: { name: 'Living room', icon: 'sofa' },
  bedroom: { name: 'Bedroom', icon: 'bed' },
  kitchen: { name: 'Kitchen', icon: 'kitchen' },
  bathroom: { name: 'Bathroom', icon: 'bath' },
  playroom: { name: 'Playroom', icon: 'blocks' },
  garden: { name: 'Garden', icon: 'tree' },
};
const TABLE_TOP: Record<string, number> = { 'dining-table': -112, 'round-table': -104, 'picnic-table': -112, 'coffee-table': -68, desk: -122 };
const SEAT_ACTS = new Set(['sit', 'lie', 'bathe', 'swing', 'slide', 'jump']);

type Event = 'party' | 'photo' | 'meal' | 'birthday' | null;

function clampItem(def: FurnitureDef, x: number, y: number) {
  const cx = Math.max(def.w * 0.3, Math.min(STAGE.w - def.w * 0.3, Math.round(x / 10) * 10));
  let cy = y;
  switch (def.place) {
    case 'wall':
      cy = Math.max(def.h + 20, Math.min(STAGE.wall - 6, Math.round(y / 10) * 10));
      break;
    case 'rug':
      cy = Math.max(STAGE.floorMin + 20, Math.min(STAGE.floorMax + 6, y));
      break;
    case 'floor':
      cy = Math.max(STAGE.floorMin, Math.min(STAGE.floorMax, y));
      if (cy < STAGE.floorMin + 14) cy = STAGE.floorMin; // snap against the wall
      break;
    default:
      cy = Math.max(def.h + 10, Math.min(STAGE.floorMax, y));
  }
  return { x: cx, y: Math.round(cy) };
}

/** Furniture thumbnail for the catalogue. */
const FurnThumb = memo(function FurnThumb({ def, v = 0 }: { def: FurnitureDef; v?: number }) {
  const pad = 14;
  return (
    <svg className="mhs-tile__pic" viewBox={`${-def.w / 2 - pad} ${-def.h - pad} ${def.w + pad * 2} ${def.h + pad * 2}`} aria-hidden="true">
      <FurnitureDefs />
      {def.draw(def.colors[v] ?? def.colors[0], false)}
      {def.front?.(def.colors[v] ?? def.colors[0], false)}
    </svg>
  );
});

function SurfaceThumb({ s }: { s: Surface }) {
  const id = `mhs-sf-${s.id}`;
  return (
    <svg className="mhs-tile__pic" viewBox="0 0 120 90" aria-hidden="true">
      <defs>{s.pattern(id)}</defs>
      <rect width={120} height={90} rx={10} fill={`url(#${id})`} />
    </svg>
  );
}

// ---- Backgrounds -----------------------------------------------------------------------------

function Backdrop({ room, data }: { room: RoomId; data: RoomData }) {
  const wall = surface(data.wallpaper);
  const floor = surface(data.floor);
  const wid = `mhs-wp-${wall.id}`;
  const fid = `mhs-fl-${floor.id}`;
  if (room === 'garden') {
    return (
      <g>
        <defs>
          {wall.pattern(wid)}
          {floor.pattern(fid)}
        </defs>
        <rect x={-400} y={-1200} width={STAGE.w + 800} height={STAGE.wall + 1200} fill={`url(#${wid})`} />
        {wall.id === 'sky-night' ? (
          <g fill="#FFFFFF">
            {Array.from({ length: 24 }, (_, i) => (
              <circle key={i} cx={(i * 173) % 1200} cy={30 + ((i * 97) % 260)} r={1.6 + (i % 3)} className={i % 4 ? undefined : 'mhs-twinkle'} />
            ))}
            <path d="M 1020,60 A 40 40 0 1 0 1060,130 A 32 32 0 1 1 1020,60 Z" fill="#FFF3B0" />
          </g>
        ) : (
          <g>
            <circle cx={1040} cy={90} r={44} fill="#FFE14D" opacity={wall.id === 'sky-sunset' ? 0.8 : 1} />
            {[
              [200, 90],
              [620, 150],
            ].map(([x, y]) => (
              <g key={x} className="mhs-cloud" transform={`translate(${x} ${y})`}>
                <ellipse rx={70} ry={26} fill="#FFFFFF" opacity={0.95} />
                <circle cx={-24} cy={-16} r={26} fill="#FFFFFF" />
                <circle cx={20} cy={-22} r={30} fill="#FFFFFF" />
              </g>
            ))}
          </g>
        )}
        <path d={`M -400,${STAGE.wall - 30} Q 200,${STAGE.wall - 110} 600,${STAGE.wall - 40} Q 1000,${STAGE.wall - 110} 1600,${STAGE.wall - 30} L 1600,${STAGE.wall + 10} L -400,${STAGE.wall + 10} Z`} fill="#A9DE9C" />
        {Array.from({ length: 30 }, (_, i) => (
          <path key={i} d={`M ${-380 + i * 70},${STAGE.wall + 6} L ${-380 + i * 70},${STAGE.wall - 70} l 14,-16 l 14,16 L ${-352 + i * 70},${STAGE.wall + 6}`} fill="#FFFFFF" stroke="#E2DCEC" strokeWidth={3} />
        ))}
        <rect x={-400} y={STAGE.wall - 50} width={STAGE.w + 800} height={10} fill="#FFFFFF" stroke="#E2DCEC" strokeWidth={2} />
        <rect x={-400} y={STAGE.wall} width={STAGE.w + 800} height={STAGE.h - STAGE.wall + 1200} fill={`url(#${fid})`} />
      </g>
    );
  }
  return (
    <g>
      <defs>
        {wall.pattern(wid)}
        {floor.pattern(fid)}
        <linearGradient id="mhs-floor-shade" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#3a1f5c" stopOpacity={0.18} />
          <stop offset={0.3} stopColor="#3a1f5c" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="mhs-wall-shade" x1={0} y1={0} x2={1} y2={0}>
          <stop offset={0} stopColor="#3a1f5c" stopOpacity={0.12} />
          <stop offset={0.12} stopColor="#3a1f5c" stopOpacity={0} />
          <stop offset={0.88} stopColor="#3a1f5c" stopOpacity={0} />
          <stop offset={1} stopColor="#3a1f5c" stopOpacity={0.12} />
        </linearGradient>
      </defs>
      <rect x={-400} y={-1200} width={STAGE.w + 800} height={STAGE.wall + 1200} fill={`url(#${wid})`} />
      <rect x={-400} y={-1200} width={STAGE.w + 800} height={STAGE.wall + 1200} fill="url(#mhs-wall-shade)" />
      <rect x={-400} y={-1200} width={STAGE.w + 800} height={30 + 1200} fill="#FFFFFF" opacity={0.55} />
      <rect x={-400} y={STAGE.wall} width={STAGE.w + 800} height={STAGE.h - STAGE.wall + 1200} fill={`url(#${fid})`} />
      <rect x={-400} y={STAGE.wall} width={STAGE.w + 800} height={STAGE.h - STAGE.wall} fill="url(#mhs-floor-shade)" />
      <rect x={-400} y={STAGE.wall - 22} width={STAGE.w + 800} height={24} fill="#FFFFFF" />
      <rect x={-400} y={STAGE.wall - 2} width={STAGE.w + 800} height={6} fill="#E4DCEE" />
    </g>
  );
}

// ---- Room --------------------------------------------------------------------------------------

export function Room({ houseId, room }: { houseId: string; room: RoomId }) {
  const g = useGame();
  const house = g.world.houses.find((h) => h.id === houseId);
  const [stageRef, size] = useSize<HTMLDivElement>();
  const [decor, setDecor] = useState(false);
  const [undo, setUndo] = useState<RoomData[]>([]);
  const [selItem, setSelItem] = useState<string | null>(null);
  const [selChar, setSelChar] = useState<string | null>(null);
  const [selPet, setSelPet] = useState<string | null>(null);
  const [petFor, setPetFor] = useState<string | null>(null);
  const { feelings, act: petAct } = usePets();
  const [cat, setCat] = useState<FurnCat | 'wallpaper' | 'floor'>('seats');
  const [drag, setDrag] = useState<{ kind: 'item' | 'char' | 'new'; id: string; x: number; y: number } | null>(null);
  const [temp, setTemp] = useState<Record<string, boolean>>({});
  const [watering, setWatering] = useState<string | null>(null);
  const [event, setEvent] = useState<Event>(null);
  const [candles, setCandles] = useState(true);
  const [invite, setInvite] = useState(false);
  const [fun, setFun] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [panX, setPanX] = useState<number | null>(null);
  const panRef = useRef<{ x: number; start: number } | null>(null);
  const { reactions, react } = useReactions();
  const svgRef = useRef<SVGSVGElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    setSelItem(null);
    setSelChar(null);
    setSelPet(null);
    setEvent(null);
    setUndo([]);
  }, [room]);

  const decorItems = useMemo(() => (cat === 'wallpaper' || cat === 'floor' ? [] : FURNITURE.filter((f) => f.cat === cat).sort((a, b) => Number(b.rooms.includes(room)) - Number(a.rooms.includes(room)))), [cat, room]);
  const catOrder = useMemo(() => {
    const score = (c: FurnCat) => (FURNITURE.some((f) => f.cat === c && f.rooms.includes(room)) ? 0 : 1);
    return [...FURN_CATS].sort((a, b) => score(a.id) - score(b.id));
  }, [room]);

  if (!house) return null;
  const data = house.rooms[room];
  const here = g.world.residents.filter((r) => r.at.place === 'house' && r.at.houseId === houseId && r.at.room === room);
  const owner = residentOf(g.world, house);

  // ---- coordinate mapping (stage is letterboxed into the available area) ----
  // Landscape: the whole room fits. Portrait: zoom in and let the child pan sideways.
  const portrait = size.w < size.h;
  const scale = portrait ? Math.min(size.h / STAGE.h, size.w / 640) : Math.min(size.w / STAGE.w, size.h / STAGE.h);
  const viewW = size.w / scale;
  const maxPan = Math.max(0, STAGE.w - viewW);
  const pan = Math.max(0, Math.min(maxPan, panX ?? maxPan / 2));
  const offX = viewW >= STAGE.w ? (size.w - STAGE.w * scale) / 2 : -pan * scale;
  const offY = (size.h - STAGE.h * scale) / 2;
  const toStage = (cx: number, cy: number) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: (cx - rect.left - offX) / scale, y: (cy - rect.top - offY) / scale };
  };

  // ---- world updates ----
  const setRoom = (fn: (r: RoomData) => RoomData, remember = true) => {
    if (remember) setUndo((u) => [...u.slice(-39), data]);
    g.update((w) => updateRoom(w, houseId, room, fn));
  };
  const setItem = (uid: string, patch: Partial<PlacedItem>, remember = true) => setRoom((r) => ({ ...r, items: r.items.map((i) => (i.uid === uid ? { ...i, ...patch } : i)) }), remember);
  const moveChar = (r: Resident, patch: Partial<{ x: number; y: number; on?: string; seat?: number }>) =>
    g.update((w) => {
      const cur = w.residents.find((x) => x.id === r.id)!;
      if (cur.at.place !== 'house') return w;
      const at = { ...cur.at, ...patch };
      if (!('on' in patch)) {
        /* keep */
      } else if (patch.on === undefined) {
        delete at.on;
        delete at.seat;
      }
      return moveResident(w, r.id, at);
    });

  const addItem = (def: FurnitureDef, x?: number, y?: number) => {
    if (data.items.length >= MAX_ITEMS_PER_ROOM) {
      g.sfx('click');
      return;
    }
    const defaultY = def.place === 'wall' ? 300 : def.place === 'free' ? 560 : 620;
    const p = clampItem(def, x ?? STAGE.w / 2 + (Math.random() * 200 - 100), y ?? defaultY);
    const it: PlacedItem = { uid: newId('i'), id: def.id, x: p.x, y: p.y, flip: false, v: 0 };
    setRoom((r) => ({ ...r, items: [...r.items, it] }));
    setSelItem(it.uid);
    g.sfx('place');
  };

  // ---- seats ----
  const occupied = (uid: string, seat: number) => here.some((r) => r.at.place === 'house' && r.at.on === uid && r.at.seat === seat);
  const seatPos = (it: PlacedItem, def: FurnitureDef, s: number) => ({ x: it.x + (def.seats![s].x * (it.flip ? -1 : 1)), y: it.y + def.seats![s].y });
  const findSeat = (x: number, y: number, maxD = 110): { it: PlacedItem; def: FurnitureDef; s: number } | null => {
    let best: { it: PlacedItem; def: FurnitureDef; s: number; d: number } | null = null;
    for (const it of data.items) {
      const def = furn(it.id);
      if (!def?.seats || !def.act || !SEAT_ACTS.has(def.act)) continue;
      def.seats.forEach((_, s) => {
        if (occupied(it.uid, s)) return;
        const p = seatPos(it, def, s);
        // generous hit: anywhere over the furniture counts
        const over = Math.abs(x - it.x) < def.w / 2 && y > it.y - def.h - 40 && y < it.y + 40;
        const d = over ? Math.hypot(x - p.x, (y - p.y) * 0.5) * 0.5 : Math.hypot(x - p.x, y - p.y);
        if (d < maxD && (!best || d < best.d)) best = { it, def, s, d };
      });
    }
    return best;
  };

  const seatOn = (r: Resident, it: PlacedItem, def: FurnitureDef, s: number) => {
    moveChar(r, { on: it.uid, seat: s });
    const act = def.act!;
    const say = (phrases: readonly string[]) => pickOne(def.say ?? phrases);
    g.sfx(def.sfx ?? (act === 'lie' ? 'pop' : 'place'));
    if (act === 'lie') react(r.id, { anim: 'sleep', expr: 'sleepy', bubble: pickOne(PHRASES.sleep) }, 2600);
    else if (act === 'bathe') react(r.id, { anim: 'idle', expr: 'laugh', bubble: say(PHRASES.bath) }, 2600);
    else if (act === 'slide') {
      react(r.id, { anim: 'idle', expr: 'surprised', bubble: 'Wheee!' }, 1600);
      later(() => moveChar(r, { on: undefined, x: it.x + (it.flip ? -170 : 170), y: Math.min(STAGE.floorMax, it.y + 10) }), 1500);
    } else if (act === 'jump') react(r.id, { anim: 'jump', expr: 'laugh', bubble: pickOne(PHRASES.jump) }, 3000);
    else if (act === 'swing') react(r.id, { anim: 'swing', expr: 'laugh', bubble: 'Higher!' }, 2600);
    else react(r.id, { anim: 'idle', expr: 'happy', bubble: say(PHRASES.sit) }, 2200);
  };

  const greetNearby = (r: Resident, x: number, y: number) => {
    const o = here.find((q) => q.id !== r.id && q.at.place === 'house' && !q.at.on && Math.hypot(q.at.x - x, (q.at.y - y) * 2) < 170);
    if (!o) return;
    g.sfx('hello');
    react(r.id, { anim: 'wave', expr: 'happy', bubble: pickOne(PHRASES.greet(o.name)) }, 2200);
    later(() => react(o.id, { anim: pickOne(['wave', 'dance', 'clap'] as const), expr: 'love', bubble: pickOne(PHRASES.greet(r.name)) }, 2200), 600);
  };

  // ---- interactions ----
  const interact = (it: PlacedItem, def: FurnitureDef) => {
    const act = def.act;
    if (!act) {
      g.sfx('tap');
      return;
    }
    if (SEAT_ACTS.has(act)) {
      const who = (selChar && here.find((r) => r.id === selChar)) || here.find((r) => r.at.place === 'house' && !r.at.on);
      const s = def.seats!.findIndex((_, i) => !occupied(it.uid, i));
      if (who && s >= 0) seatOn(who, it, def, s);
      else {
        g.sfx(def.sfx ?? 'boing');
        flash(it.uid, 1400);
      }
      return;
    }
    if (act === 'toggle' || act === 'open') {
      setItem(it.uid, { on: !it.on }, false);
      g.sfx(def.sfx ?? 'click');
      return;
    }
    if (act === 'water') {
      setWatering(it.uid);
      g.sfx('water');
      later(() => {
        setWatering(null);
        setItem(it.uid, { on: true }, false);
        g.sfx('sparkle');
      }, 1300);
      return;
    }
    if (act === 'cook') {
      flash(it.uid, 3000);
      g.sfx(def.sfx === 'ding' ? 'sizzle' : def.sfx ?? 'sizzle');
      if (def.sfx === 'ding') later(() => g.sfx('ding'), 2600);
      here.slice(0, 2).forEach((r) => later(() => react(r.id, { anim: 'clap', expr: 'love', bubble: pickOne(PHRASES.eat) }, 2000), 2700));
      return;
    }
    if (act === 'paint') {
      // a dab of paint, then ta-da: a new picture on the easel
      g.sfx('swap');
      const artist = (selChar && here.find((r) => r.id === selChar)) || here.find((r) => r.at.place === 'house' && !r.at.on);
      if (artist) react(artist.id, { anim: 'wave', expr: 'happy', bubble: 'Swish swish!' }, 1000);
      later(() => {
        setItem(it.uid, { on: !it.on }, false);
        g.sfx('sparkle');
        if (artist) react(artist.id, { anim: 'clap', expr: 'proud', bubble: 'Ta-da!' }, 2200);
      }, 1000);
      return;
    }
    if (act === 'dress') {
      const who = (selChar && here.find((r) => r.id === selChar)) || here[0] || owner;
      g.sfx('sparkle');
      if (who) g.go({ name: 'studio', residentId: who.id, tab: 'special', back: { name: 'house', houseId, room } });
      return;
    }
    if (act === 'eat') {
      flash(it.uid, 1400);
      g.sfx('munch');
      here.slice(0, 3).forEach((r, i) => later(() => react(r.id, { anim: 'idle', expr: 'love', bubble: pickOne(PHRASES.eat) }, 2200), 200 + i * 350));
      return;
    }
    // music, pet, bounce, shake
    flash(it.uid, act === 'music' ? 2600 : 1600);
    g.sfx(def.sfx ?? 'pop');
    if (act === 'music') here.forEach((r, i) => later(() => react(r.id, { anim: i % 2 ? 'dance' : 'clap', expr: 'sing' }, 2400), i * 150));
  };
  const flash = (uid: string, ms: number) => {
    setTemp((t) => ({ ...t, [uid]: true }));
    later(() => setTemp((t) => ({ ...t, [uid]: false })), ms);
  };

  // ---- pointer: items ----
  const startItemPointer = (it: PlacedItem, def: FurnitureDef) => (e: React.PointerEvent) => {
    e.stopPropagation();
    if (event) return;
    const start = { x: e.clientX, y: e.clientY };
    const p0 = toStage(e.clientX, e.clientY);
    const off = { x: it.x - p0.x, y: it.y - p0.y };
    const canDrag = decor || def.place === 'free';
    let moved = false;
    let snapshot = false;
    const move = (ev: PointerEvent) => {
      if (!canDrag) return;
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8) {
        moved = true;
        if (decor) setSelItem(it.uid);
      }
      if (moved) {
        if (!snapshot) {
          snapshot = true;
          setUndo((u) => [...u.slice(-39), data]);
        }
        const p = toStage(ev.clientX, ev.clientY);
        const c = clampItem(def, p.x + off.x, p.y + off.y);
        setDrag({ kind: 'item', id: it.uid, x: c.x, y: c.y });
      }
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (moved) {
        const p = toStage(ev.clientX, ev.clientY);
        const c = clampItem(def, p.x + off.x, p.y + off.y);
        setItem(it.uid, { x: c.x, y: c.y }, false);
        setDrag(null);
        g.sfx('place');
        // characters sitting on it come along
      } else if (decor) {
        g.sfx('tap');
        setSelItem((s) => (s === it.uid ? null : it.uid));
      } else interact(it, def);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---- pointer: characters ----
  const startCharPointer = (r: Resident) => (e: React.PointerEvent) => {
    e.stopPropagation();
    if (decor || event) return;
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) {
        moved = true;
        setSelChar(r.id);
      }
      if (moved) {
        const p = toStage(ev.clientX, ev.clientY);
        setDrag({ kind: 'char', id: r.id, x: Math.max(60, Math.min(STAGE.w - 60, p.x)), y: Math.max(STAGE.floorMin - 200, Math.min(STAGE.floorMax, p.y + 60)) });
      }
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!moved) {
        setSelPet(null);
        setSelChar(r.id);
        const p = PERSONALITIES.find((x) => x.id === r.personality) ?? PERSONALITIES[0];
        g.sfx('hello');
        const opts: [Anim, Expression][] = [
          ['wave', 'happy'],
          ['laugh', 'laugh'],
          ['dance', 'happy'],
          ['jump', 'surprised'],
        ];
        const [a, ex] = pickOne(opts);
        react(r.id, { anim: r.at.place === 'house' && r.at.on ? 'idle' : a, expr: ex, bubble: pickOne(p.hello) }, 2000);
        return;
      }
      const p = toStage(ev.clientX, ev.clientY);
      const x = Math.max(60, Math.min(STAGE.w - 60, p.x));
      const y = Math.max(STAGE.floorMin, Math.min(STAGE.floorMax, p.y + 60));
      setDrag(null);
      const seat = findSeat(p.x, p.y + 60);
      if (seat) {
        moveChar(r, { x, y, on: undefined });
        seatOn(r, seat.it, seat.def, seat.s);
        return;
      }
      moveChar(r, { x, y, on: undefined });
      g.sfx('place');
      greetNearby(r, x, y);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---- pointer: new item from catalogue ----
  /**
   * Catalogue tiles: a TAP adds the item, dragging UP into the room places it where it's dropped,
   * and a sideways swipe only scrolls the catalogue (it never adds anything).
   */
  const startNewPointer = (def: FurnitureDef) => (e: React.PointerEvent) => {
    const start = { x: e.clientX, y: e.clientY };
    let mode: 'pending' | 'drag' | 'scroll' = 'pending';
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (mode === 'pending') {
        if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
          mode = 'scroll';
          stop();
          return;
        }
        if (dy < -14 && Math.abs(dy) > Math.abs(dx)) mode = 'drag';
        else return;
      }
      const p = toStage(ev.clientX, ev.clientY);
      const c = clampItem(def, p.x, p.y + def.h / 3);
      setDrag({ kind: 'new', id: def.id, x: c.x, y: c.y });
    };
    const cancel = () => {
      stop();
      setDrag(null);
    };
    const up = (ev: PointerEvent) => {
      stop();
      setDrag(null);
      if (mode === 'pending') {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 10) addItem(def);
        return;
      }
      if (mode !== 'drag') return;
      const rect = svgRef.current!.getBoundingClientRect();
      if (ev.clientY > rect.bottom || ev.clientY < rect.top) return;
      const p = toStage(ev.clientX, ev.clientY);
      addItem(def, p.x, p.y + def.h / 3);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  // ---- events (party, photo, meal, birthday) ----
  const startEvent = (ev: Exclude<Event, null>) => {
    setFun(false);
    setEvent(ev);
    setSelChar(null);
    const free = here;
    if (ev === 'party') {
      g.sfx('cheer');
      setConfetti(true);
      free.forEach((r, i) => react(r.id, { anim: (['dance', 'spin', 'jump', 'clap'] as const)[i % 4], expr: i % 2 ? 'laugh' : 'sing', bubble: i === 0 ? pickOne(PHRASES.dance) : undefined }, 5000));
      later(() => {
        setEvent(null);
        setConfetti(false);
      }, 5200);
    } else if (ev === 'photo') {
      free.forEach((r, i) => react(r.id, { anim: i % 2 ? 'cheer' : 'wave', expr: i % 3 === 0 ? 'wink' : 'happy', bubble: i === 0 ? pickOne(PHRASES.photo) : undefined }, 2600));
      later(() => g.sfx('camera'), 1000);
      later(() => setEvent(null), 2800);
    } else if (ev === 'meal') {
      g.sfx('ding');
      // sit everyone on free seats near tables, if any
      const chairs = data.items.filter((i) => ['chair', 'stool', 'garden-chair', 'garden-bench', 'sofa', 'loveseat', 'armchair'].includes(i.id));
      let ci = 0;
      free.forEach((r, i) => {
        while (ci < chairs.length) {
          const it = chairs[ci];
          const def = furn(it.id)!;
          const s = def.seats!.findIndex((_, k) => !occupied(it.uid, k));
          if (s >= 0) {
            moveChar(r, { on: it.uid, seat: s });
            break;
          }
          ci++;
        }
        later(() => react(r.id, { anim: 'clap', expr: 'love', bubble: pickOne(PHRASES.eat) }, 2400), 600 + i * 500);
      });
      later(() => setEvent(null), 6000);
    } else if (ev === 'birthday') {
      setCandles(true);
      g.sfx('sparkle');
      free.forEach((r, i) => react(r.id, { anim: 'cheer', expr: 'happy', bubble: i === 0 ? pickOne(PHRASES.birthday) : undefined }, 2600));
    }
  };
  const blowCandles = () => {
    if (!candles) return;
    setCandles(false);
    setConfetti(true);
    g.sfx('yay');
    here.forEach((r, i) => later(() => react(r.id, { anim: i % 2 ? 'jump' : 'clap', expr: 'laugh', bubble: i === 0 ? 'Happy birthday!' : i === 1 ? 'Hooray!' : undefined }, 3000), i * 120));
    later(() => {
      setConfetti(false);
      setEvent(null);
    }, 3600);
  };

  // ---- invite ----
  const bringHere = (r: Resident) => {
    g.update((w) => moveResident(w, r.id, { place: 'house', houseId, room, x: 300 + Math.random() * 600, y: 600 + Math.random() * 60 }));
    g.sfx('doorbell');
    later(() => react(r.id, { anim: 'wave', expr: 'happy', bubble: owner && owner.id !== r.id ? pickOne(PHRASES.visit(owner.name)) : pickOne(PHRASES.home) }, 2200), 50);
    setInvite(false);
  };
  const sendOutside = (r: Resident) => {
    g.update((w) => moveResident(w, r.id, { place: 'street', x: plotX(house.plot) + 140 + Math.random() * 60 }));
    g.sfx('door');
    setSelChar(null);
  };

  // ---- decorate helpers ----
  const enterDecor = () => {
    g.sfx('sparkle');
    setDecor(true);
    setSelChar(null);
    setSelPet(null);
    setUndo([]);
    setCat(room === 'garden' ? 'outdoor' : room === 'kitchen' ? 'kitchen' : room === 'bathroom' ? 'bath' : room === 'bedroom' ? 'beds' : room === 'playroom' ? 'fun' : 'seats');
  };
  const doUndo = () => {
    const prev = undo[undo.length - 1];
    if (!prev) return;
    setUndo((u) => u.slice(0, -1));
    g.update((w) => updateRoom(w, houseId, room, () => prev));
    g.sfx('swap');
  };
  const selected = selItem ? data.items.find((i) => i.uid === selItem) : undefined;
  const selDef = selected ? furn(selected.id) : undefined;

  // ---- render lists ----
  const items = data.items.map((it) => (drag && (drag.kind === 'item') && drag.id === it.uid ? { ...it, x: drag.x, y: drag.y } : it));
  const wallItems = items.filter((i) => furn(i.id)?.place === 'wall').sort((a, b) => a.y - b.y);
  const rugs = items.filter((i) => furn(i.id)?.place === 'rug').sort((a, b) => a.y - b.y);
  const floorItems = items.filter((i) => {
    const p = furn(i.id)?.place;
    return p === 'floor' || p === 'free';
  });
  const freeChars = here.filter((r) => r.at.place === 'house' && (!r.at.on || !data.items.some((i) => i.uid === (r.at as { on?: string }).on)));
  const usersOf = (uid: string) => here.filter((r) => r.at.place === 'house' && r.at.on === uid);

  const charNode = (r: Resident, x: number, y: number, inSeat?: { def: FurnitureDef }) => {
    const re = reactions[r.id];
    const isDrag = drag?.kind === 'char' && drag.id === r.id;
    const act = inSeat?.def.act;
    const lie = act === 'lie';
    const pose = act === 'sit' || act === 'bathe' || act === 'swing' || act === 'slide' ? 'sit' : 'stand';
    let anim: Anim = isDrag ? 'jump' : re?.anim ?? (event === 'party' ? 'dance' : lie ? 'sleep' : act === 'swing' ? 'swing' : act === 'jump' ? 'jump' : 'idle');
    if (!isDrag && pose === 'sit' && (anim === 'walk' || anim === 'jump')) anim = 'idle';
    const expr: Expression = isDrag ? 'surprised' : re?.expr ?? (lie ? 'sleepy' : 'happy');
    return (
      <Placed key={r.id} x={x} y={y} s={CS} look={r.look} outfit={r.outfit} anim={anim} expr={expr} pose={pose} lie={lie} selected={selChar === r.id && !decor} onPointerDown={startCharPointer(r)} label={r.name}>
        {re?.bubble &&
          (lie ? (
            // lying down turns the character on their side; turn the bubble back upright
            <g transform="translate(0 -220) rotate(90)">
              <SvgBubble x={0} y={-66} text={re.bubble} size={34} />
            </g>
          ) : (
            <SvgBubble x={0} y={-330} text={re.bubble} size={34} />
          ))}
      </Placed>
    );
  };

  /** Pets sit beside their owner, or next to whatever the owner is using. */
  const petSpot = (r: Resident) => {
    const at = r.at as { x: number; y: number; on?: string };
    const dragging = drag?.kind === 'char' && drag.id === r.id;
    const it = !dragging && at.on ? data.items.find((i) => i.uid === at.on) : undefined;
    const base = dragging ? { x: drag.x, y: Math.max(STAGE.floorMin, drag.y) } : it ? { x: it.x, y: Math.min(STAGE.floorMax, it.y + 16) } : { x: at.x, y: at.y };
    const gap = it ? (furn(it.id)?.w ?? 100) / 2 + 46 : 92;
    const x = base.x + gap > STAGE.w - 50 ? base.x - gap : base.x + gap;
    return { x: Math.max(50, x), y: Math.min(STAGE.floorMax, base.y + 5) };
  };
  const petNode = (r: Resident) => {
    const p = petSpot(r);
    const at = r.at as { on?: string };
    const bed = at.on ? furn(data.items.find((i) => i.uid === at.on)?.id ?? '')?.act === 'lie' : false;
    return (
      <PetSprite
        key={`pet-${r.id}`}
        r={r}
        x={p.x}
        y={p.y}
        s={PS}
        feeling={feelings[r.id]}
        mood={event === 'party' ? 'happy' : bed ? 'nap' : undefined}
        selected={selPet === r.id && !decor}
        onTap={
          decor || event
            ? undefined
            : () => {
                setSelChar(null);
                setSelPet(r.id);
                petAct(r, 'stroke');
              }
        }
      />
    );
  };

  const itemNode = (it: PlacedItem) => {
    const def = furn(it.id);
    if (!def) return null;
    const c = def.colors[it.v] ?? def.colors[0];
    const on = !!it.on || !!temp[it.uid];
    const users = usersOf(it.uid);
    const isSel = decor && selItem === it.uid;
    const busy = (def.act === 'swing' && users.length > 0) || (def.act === 'slide' && users.length > 0);
    const seatChars = users.map((r) => {
      const at = r.at as { seat?: number };
      const s = def.seats?.[at.seat ?? 0] ?? def.seats?.[0] ?? { x: 0, y: 0 };
      return charNode(r, s.x, s.y, { def });
    });
    return (
      <g key={it.uid} transform={`translate(${it.x} ${it.y}) scale(${it.flip ? -1 : 1} 1)`} className={`mhs-item${isSel ? ' is-selected' : ''}${decor ? ' is-decor' : ''}`} onPointerDown={startItemPointer(it, def)} role="button" aria-label={def.name}>
        <rect x={-def.w / 2} y={-def.h} width={def.w} height={def.h} fill="transparent" />
        {(def.place === 'floor' || def.place === 'free') && <ellipse cx={4} cy={1} rx={def.w * 0.5} ry={Math.max(5, def.w * 0.04)} fill="#3a1f5c" opacity={0.15} />}
        {def.draw(c, on)}
        {def.act === 'swing' ? (
          <g className={busy ? 'mhs-swing-seat is-swinging' : 'mhs-swing-seat'}>
            {seatChars}
            {def.front?.(c, on)}
          </g>
        ) : def.act === 'slide' && busy ? (
          <g className="mhs-sliding">{seatChars}</g>
        ) : (
          <>
            {def.act === 'bathe' && users.length > 0 ? (
              // long skirts stay inside the bath, pool or ball pit
              <g clipPath={`url(#dip-${it.uid})`}>
                <clipPath id={`dip-${it.uid}`}>
                  <rect x={-600} y={-1000} width={1200} height={994} />
                </clipPath>
                {seatChars}
              </g>
            ) : (
              seatChars
            )}
            {def.front?.(c, on || users.length > 0)}
          </>
        )}
        {watering === it.uid && (
          <g className="mhs-watering" transform={`translate(${def.w * 0.3} ${-def.h - 20}) scale(${it.flip ? -1 : 1} 1)`}>
            <path d="M -30,0 L 20,0 L 16,40 L -26,40 Z" fill="#7EC8FF" stroke="#3F7FD8" strokeWidth={3} />
            <path d="M 20,10 L 50,-10" stroke="#3F7FD8" strokeWidth={6} strokeLinecap="round" />
            <path d="M 52,-8 L 46,30 M 56,-6 L 56,34 M 60,-8 L 66,30" stroke="#7EC8FF" strokeWidth={3} strokeDasharray="5 6" className="mhs-rain" />
          </g>
        )}
        {isSel && <rect x={-def.w / 2 - 10} y={-def.h - 10} width={def.w + 20} height={def.h + 20} rx={16} fill="none" stroke="#7C5CFF" strokeWidth={5} strokeDasharray="14 10" className="mhs-ring" />}
      </g>
    );
  };

  // depth sort: floor items and standing characters by baseline y
  const sortedFloor: { y: number; node: ReactNode }[] = [
    ...floorItems.map((it) => ({ y: it.y + (furn(it.id)!.place === 'free' ? 0.5 : 0), node: itemNode(it) })),
    ...freeChars.map((r) => {
      const isDrag = drag?.kind === 'char' && drag.id === r.id;
      const at = r.at as { x: number; y: number };
      const x = isDrag ? drag.x : at.x;
      const y = isDrag ? drag.y : at.y;
      return { y: y + 1, node: charNode(r, x, y) };
    }),
    ...here.filter((r) => r.pet).map((r) => ({ y: petSpot(r).y + 2, node: petNode(r) })),
  ].sort((a, b) => a.y - b.y);

  const tableItem = data.items.find((i) => TABLE_TOP[i.id] !== undefined);
  const feast = (event === 'meal' || event === 'birthday') && (
    <g transform={tableItem ? `translate(${tableItem.x} ${tableItem.y + TABLE_TOP[tableItem.id]})` : `translate(600 660)`} className="mhs-pop-up">
      {!tableItem && <ellipse cx={0} cy={0} rx={220} ry={40} fill="#FF8FB1" stroke="#E0567F" strokeWidth={4} />}
      {!tableItem && <path d="M -200,-6 L 200,-6 M -150,12 L 150,12" stroke="#FFFFFF" strokeWidth={6} strokeDasharray="20 20" />}
      {event === 'birthday' ? (
        <g onPointerDown={(e) => { e.stopPropagation(); blowCandles(); }} role="button" aria-label="Blow out the candles" className="mhs-cake">
          <rect x={-60} y={-70} width={120} height={70} rx={14} fill="#FFB8D6" stroke="#E0567F" strokeWidth={4} />
          <path d="M -60,-50 Q -45,-36 -30,-50 Q -15,-36 0,-50 Q 15,-36 30,-50 Q 45,-36 60,-50 L 60,-70 L -60,-70 Z" fill="#FFFFFF" />
          {[-30, 0, 30].map((x) => (
            <g key={x}>
              <rect x={x - 4} y={-100} width={8} height={30} rx={3} fill={x === 0 ? '#7EC8FF' : '#FFE14D'} />
              {candles && <path className="mhs-flicker" d={`M ${x},-118 C ${x - 7},-108 ${x - 4},-100 ${x},-100 C ${x + 4},-100 ${x + 7},-108 ${x},-118 Z`} fill="#FF9F43" />}
            </g>
          ))}
          {candles && (
            <text x={0} y={-130} textAnchor="middle" fontSize={26} fontWeight={700} fill="#7C5CFF" fontFamily="Fredoka Variable, Fredoka, sans-serif" className="mhs-bob">
              Tap to blow!
            </text>
          )}
        </g>
      ) : (
        <g>
          <ellipse cx={-70} cy={-6} rx={44} ry={10} fill="#FFFFFF" stroke="#D8D0EA" strokeWidth={3} />
          <path d="M -96,-12 L -44,-12 L -50,-34 L -90,-34 Z" fill="#F6C27A" stroke="#C98B5E" strokeWidth={3} />
          <path d="M -92,-30 Q -70,-40 -48,-30" stroke="#7ED97E" strokeWidth={6} fill="none" />
          <ellipse cx={20} cy={-6} rx={40} ry={9} fill="#FFFFFF" stroke="#D8D0EA" strokeWidth={3} />
          <circle cx={6} cy={-20} r={13} fill="#E5484D" stroke="#B0263F" strokeWidth={2.5} />
          <circle cx={32} cy={-18} r={12} fill="#FF9F43" stroke="#C96A1A" strokeWidth={2.5} />
          <path d="M 76,0 L 104,0 L 100,-40 L 80,-40 Z" fill="#CDEBFF" stroke="#7EC8FF" strokeWidth={3} />
          <rect x={82} y={-28} width={16} height={22} fill="#FFB0CF" />
        </g>
      )}
    </g>
  );

  const roomName = ROOM_META[room].name;

  return (
    <div className={`mhs-room mhs-screen-in${decor ? ' is-decor' : ''}`} key={room}>
      <div className="mhs-room__stage" ref={stageRef}>
        <svg
          ref={svgRef}
          className="mhs-room__svg"
          viewBox={`${-offX / scale} ${-offY / scale} ${size.w / scale} ${size.h / scale}`}
          onPointerDown={(e) => {
            setSelItem(null);
            setSelChar(null);
            setSelPet(null);
            if (maxPan > 0) panRef.current = { x: e.clientX, start: pan };
          }}
          onPointerMove={(e) => {
            const p = panRef.current;
            if (p) setPanX(Math.max(0, Math.min(maxPan, p.start - (e.clientX - p.x) / scale)));
          }}
          onPointerUp={() => (panRef.current = null)}
          onPointerCancel={() => (panRef.current = null)}
          role="application"
          aria-label={`${roomName} of ${houseLabel(g.world, house)}`}
        >
          <FurnitureDefs />
          <Backdrop room={room} data={data} />
          {wallItems.map(itemNode)}
          {rugs.map(itemNode)}
          {sortedFloor.map((n) => n.node)}
          {feast}
          {drag?.kind === 'new' && (
            <g transform={`translate(${drag.x} ${drag.y})`} opacity={0.75} pointerEvents="none">
              {furn(drag.id)!.draw(furn(drag.id)!.colors[0], false)}
            </g>
          )}
          {event === 'party' && <g className="mhs-disco" pointerEvents="none">{['#FF7FB0', '#7EC8FF', '#FFE14D', '#7ED97E'].map((c, i) => <circle key={c} cx={200 + i * 260} cy={120 + (i % 2) * 60} r={90} fill={c} opacity={0.18} style={{ animationDelay: `${i * 0.25}s` }} />)}</g>}
        </svg>
        {confetti && <Confetti />}
        {event === 'photo' && <PhotoFlash />}
        {maxPan > 0 && (
          <div className="mhs-pan">
            <RoundBtn icon="left" label="Look left" size="s" onClick={() => setPanX(Math.max(0, pan - viewW * 0.5))} />
            <RoundBtn icon="right" label="Look right" size="s" onClick={() => setPanX(Math.min(maxPan, pan + viewW * 0.5))} />
          </div>
        )}
      </div>

      {/* top bar */}
      <div className="mhs-topbar">
        <RoundBtn icon="outside" label="Back to the street" onClick={() => g.go({ name: 'street', focusX: house.plot })} />
        {/* while decorating, a selected item's tools take the room tabs' place so they never cover the room */}
        {decor && selected && selDef ? (
          <div className="mhs-itemtools" role="toolbar" aria-label={selDef.name}>
          <span className="mhs-itemtools__name">{selDef.name}</span>
          <RoundBtn icon="flip" label="Turn around" size="s" sfx="swap" onClick={() => setItem(selected.uid, { flip: !selected.flip })} />
          {selDef.colors.length > 1 &&
            selDef.colors.map((c, i) => (
              <button key={c + i} type="button" aria-label={`Colour ${i + 1}`} className={`mhs-swatch mhs-swatch--s${selected.v === i ? ' is-on' : ''}`} style={{ background: c }} onClick={() => { g.sfx('swap'); setItem(selected.uid, { v: i }); }} />
            ))}
          <RoundBtn
            icon="trash"
            label="Put away"
            size="s"
            tone="red"
            sfx="trash"
            onClick={() => {
              setRoom((r) => ({ ...r, items: r.items.filter((i) => i.uid !== selected.uid) }));
              // anyone using it stands up
              usersOf(selected.uid).forEach((u) => moveChar(u, { on: undefined, x: selected.x, y: Math.max(STAGE.floorMin, Math.min(STAGE.floorMax, selected.y)) }));
              setSelItem(null);
            }}
          />
        </div>
        ) : (
        <div className="mhs-roomtabs" role="tablist" aria-label="Rooms">
          {ROOM_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={room === id}
              aria-label={ROOM_META[id].name}
              title={ROOM_META[id].name}
              className={`mhs-roomtab${room === id ? ' is-on' : ''}`}
              onClick={() => {
                if (id === room) return;
                g.sfx('whoosh');
                g.go({ name: 'house', houseId, room: id });
              }}
            >
              <Icon name={ROOM_META[id].icon} />
            </button>
          ))}
        </div>
        )}
        <div className="mhs-topbar__spacer" />
        {decor ? (
          <>
            <RoundBtn icon="undo" label="Undo" disabled={!undo.length} onClick={doUndo} />
            <PillBtn icon="check" tone="green" sfx="yay" onClick={() => { setDecor(false); setSelItem(null); }}>
              Done
            </PillBtn>
          </>
        ) : (
          <>
            <RoundBtn icon="person-plus" label="Invite a friend" tone="pink" onClick={() => setInvite(true)} />
            <RoundBtn icon="party" label="Fun things to do" tone="yellow" active={fun} disabled={!here.length} onClick={() => setFun((f) => !f)} />
            <RoundBtn icon="brush" label="Decorate" tone="purple" onClick={enterDecor} />
          </>
        )}
      </div>
      <div className="mhs-room__title">{houseLabel(g.world, house)} · {roomName}</div>

      {fun && !decor && (
        <div className="mhs-funmenu">
          {(
            [
              ['party', 'party', 'Dance party'],
              ['photo', 'camera', 'Group photo'],
              ['meal', 'picnic', room === 'garden' ? 'Picnic' : 'Yummy meal'],
              ['birthday', 'cake', 'Birthday party'],
            ] as const
          ).map(([ev, icon, label]) => (
            <PillBtn key={ev} icon={icon} tone="white" sfx="tap" onClick={() => startEvent(ev)}>
              {label}
            </PillBtn>
          ))}
        </div>
      )}

      {!here.length && !decor && (
        <div className="mhs-hint mhs-hint--room">
          <PillBtn icon="person-plus" tone="pink" onClick={() => setInvite(true)}>
            Invite someone in!
          </PillBtn>
        </div>
      )}

      {/* selected character actions */}
      {!decor && selChar && here.some((r) => r.id === selChar) && (() => {
        const r = here.find((x) => x.id === selChar)!;
        const seated = r.at.place === 'house' && !!r.at.on;
        return (
          <div className="mhs-actionbar">
            <div className="mhs-actionbar__who">
              <CharacterPicture className="mhs-static" look={r.look} outfit={r.outfit} anim="none" viewBox={PORTRAIT_VIEWBOX} />
              <span>{r.name}</span>
            </div>
            <div className="mhs-actionbar__btns">
              {seated ? (
                <RoundBtn icon="jump" label="Get up" size="s" onClick={() => { moveChar(r, { on: undefined }); react(r.id, { anim: 'jump', expr: 'happy' }, 900); }} />
              ) : (
                (
                  [
                    ['wave', 'wave', 'happy', 'Wave', PHRASES.wave],
                    ['dance', 'dance', 'happy', 'Dance', PHRASES.dance],
                    ['jump', 'jump', 'surprised', 'Jump', PHRASES.jump],
                    ['laugh', 'laugh', 'laugh', 'Laugh', PHRASES.laugh],
                    ['spin', 'twirl', 'love', 'Twirl', PHRASES.spin],
                    ['clap', 'clap', 'proud', 'Clap', PHRASES.clap],
                  ] as const
                ).map(([icon, anim, expr, label, ph]) => (
                  <RoundBtn key={icon} icon={icon} label={label} size="s" sfx={anim === 'laugh' ? 'giggle' : 'pop'} onClick={() => react(r.id, { anim, expr, bubble: pickOne(ph) }, 2400)} />
                ))
              )}
              <RoundBtn icon="smile" label="Smile" size="s" sfx="sparkle" onClick={() => react(r.id, { anim: 'idle', expr: pickOne(['love', 'wink', 'proud'] as const), bubble: 'Hee hee!' }, 1800)} />
              <span className="mhs-actionbar__sep" />
              <RoundBtn icon="paw" label={r.pet ? 'Pet' : 'Choose a pet'} size="s" tone="yellow" onClick={() => { if (r.pet) { setSelChar(null); setSelPet(r.id); } else setPetFor(r.id); }} />
              <RoundBtn icon="shirt" label="Change clothes" size="s" tone="pink" onClick={() => g.go({ name: 'studio', residentId: r.id, tab: 'tops', back: { name: 'house', houseId, room } })} />
              <RoundBtn icon="outside" label="Go outside" size="s" tone="green" onClick={() => sendOutside(r)} />
            </div>
            <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={() => setSelChar(null)} />
          </div>
        );
      })()}

      {/* selected pet actions */}
      {!decor && selPet && (() => {
        const r = here.find((x) => x.id === selPet && x.pet);
        return r && <PetBar r={r} napping={feelings[r.id]?.mood === 'nap'} onAct={(a) => petAct(r, a)} onChange={() => setPetFor(r.id)} onClose={() => setSelPet(null)} />;
      })()}
      {petFor && (() => {
        const r = g.world.residents.find((x) => x.id === petFor);
        return r && <PetPicker r={r} onClose={() => setPetFor(null)} />;
      })()}

      {/* decorate: catalogue */}
      {decor && (
        <div className="mhs-catalog">
          <div className="mhs-chips" role="tablist" aria-label="Catalogue">
            <button type="button" role="tab" aria-selected={cat === 'wallpaper'} className={`mhs-chip${cat === 'wallpaper' ? ' is-on' : ''}`} onClick={() => setCat('wallpaper')}>
              <Icon name="wallpaper" /> {room === 'garden' ? 'Sky' : 'Wallpaper'}
            </button>
            <button type="button" role="tab" aria-selected={cat === 'floor'} className={`mhs-chip${cat === 'floor' ? ' is-on' : ''}`} onClick={() => setCat('floor')}>
              <Icon name="floor" /> {room === 'garden' ? 'Ground' : 'Floor'}
            </button>
            {catOrder.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={`mhs-chip${cat === c.id ? ' is-on' : ''}`} onClick={() => setCat(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="mhs-catalog__items">
            {cat === 'wallpaper' &&
              wallsFor(room).map((s) => (
                <button key={s.id} type="button" className={`mhs-tile${data.wallpaper === s.id ? ' is-on' : ''}`} aria-label={s.name} title={s.name} onClick={() => { g.sfx('swap'); setRoom((r) => ({ ...r, wallpaper: s.id })); }}>
                  <SurfaceThumb s={s} />
                </button>
              ))}
            {cat === 'floor' &&
              floorsFor(room).map((s) => (
                <button key={s.id} type="button" className={`mhs-tile${data.floor === s.id ? ' is-on' : ''}`} aria-label={s.name} title={s.name} onClick={() => { g.sfx('swap'); setRoom((r) => ({ ...r, floor: s.id })); }}>
                  <SurfaceThumb s={s} />
                </button>
              ))}
            {decorItems.map((def) => (
              <button key={def.id} type="button" className="mhs-tile mhs-tile--furn" aria-label={`Add ${def.name}`} title={def.name} onPointerDown={startNewPointer(def)}>
                <FurnThumb def={def} />
              </button>
            ))}
          </div>
          {data.items.length >= MAX_ITEMS_PER_ROOM && <p className="mhs-note">This room is full! Put something away to add more.</p>}
        </div>
      )}

      {invite && <InviteSheet house={house} room={room} onPick={bringHere} onClose={() => setInvite(false)} />}
    </div>
  );
}

function InviteSheet({ house, room, onPick, onClose }: { house: House; room: RoomId; onPick: (r: Resident) => void; onClose: () => void }) {
  const g = useGame();
  const list = g.world.residents.filter((r) => !(r.at.place === 'house' && r.at.houseId === house.id && r.at.room === room));
  return (
    <Dialog onClose={onClose} className="mhs-dialog--wide">
      <h2>Who’s coming over?</h2>
      {list.length ? (
        <div className="mhs-invite">
          {list.map((r) => (
            <button key={r.id} type="button" className="mhs-invite__who" onClick={() => onPick(r)}>
              <CharacterPicture className="mhs-static" look={r.look} outfit={r.outfit} anim="none" viewBox={PORTRAIT_VIEWBOX} />
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <p>{g.world.residents.length ? 'Everyone is already here!' : 'Make some friends first!'}</p>
      )}
      <div className="mhs-dialog__row">
        <PillBtn tone="white" icon="back" onClick={onClose}>
          Back
        </PillBtn>
        <PillBtn tone="pink" icon="person-plus" onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'house', houseId: house.id, room } })}>
          Make a new friend
        </PillBtn>
      </div>
    </Dialog>
  );
}
