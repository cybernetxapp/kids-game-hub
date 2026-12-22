import { randomOutfit, sanitizeOutfit, wear } from '../character/catalog';
import { garment } from '../character/catalog';
import { BROWS, EYE_SHAPES, FACE_ART, FACE_SHAPES, MOUTHS, NOSES } from '../character/face';
import { HAIRSTYLES } from '../character/hair';
import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from '../character/palette';
import { DEFAULT_LOOK, PERSONALITIES } from '../character/random';
import type { Appearance, Outfit, Personality } from '../character/types';
import { furn } from '../home/furniture';
import { TREAT_BITES } from '../home/playroom';
import { FLOORS, GROUNDS, SKIES, WALLPAPERS } from '../home/surfaces';
import { DECOS, DOORS, FENCES, FLOWERS, HOUSE_STYLES, MAILBOXES, ROOF_COLORS, TREES, WALL_COLORS, WINDOWS } from '../world/exterior';
import { COLLARS, PETS, petDef, type Pet, type PetKind } from '../world/pets';
import { SEASONS } from '../world/scenery';
import { STAGE, STREET_MIN, STREET_W, plotX } from './geometry';
import {
  MAX_FAVORITES,
  MAX_ITEMS_PER_ROOM,
  NAME_MAX,
  PLOTS,
  ROOM_IDS,
  type Exterior,
  type House,
  type PlacedItem,
  type Place,
  type Resident,
  type Room,
  type RoomId,
  type World,
} from './types';

export { SHOP_X, STAGE, STREET, STREET_MIN, STREET_W, plotX } from './geometry';

let counter = 0;
export function newId(prefix: string): string {
  counter = (counter + 1) % 1e6;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

// ---- Starter content -------------------------------------------------------------------------

const item = (id: string, x: number, y: number, v = 0, flip = false): PlacedItem => ({ uid: newId('i'), id, x, y, flip, v });

export function starterRooms(theme = 0): Record<RoomId, Room> {
  const wp = ['pink-stripes', 'lilac-check', 'mint-dots', 'sunny'][theme % 4];
  return {
    living: {
      wallpaper: wp,
      floor: 'wood',
      items: [
        item('window', 300, 330, theme % 6),
        item('round-rug', 640, 640, theme % 6),
        item('sofa', 640, 560, theme % 8),
        item('coffee-table', 650, 660, 0),
        item('floor-lamp', 890, 560, theme % 5),
        item('picture', 650, 290, theme % 5),
        item('plant', 180, 640, theme % 5),
        item('tv', 1050, 600, 0, true),
      ],
    },
    bedroom: {
      wallpaper: ['hearts', 'clouds', 'stars', 'flowers'][theme % 4],
      floor: ['carpet-pink', 'carpet-lilac', 'wood', 'carpet-pink'][theme % 4],
      items: [
        item('window', 900, 330, (theme + 2) % 6),
        item('bed', 520, 600, theme % 6),
        item('bedside', 260, 600, 0),
        item('table-lamp', 260, 510, theme % 5),
        item('wardrobe', 1020, 610, theme % 5),
        item('heart-rug', 560, 670, theme % 4),
        item('teddy', 760, 660, theme % 4),
        item('star-garland', 520, 200, theme % 4),
      ],
    },
    kitchen: {
      wallpaper: ['tiles-pink', 'tiles-blue', 'sunny', 'mint-dots'][theme % 4],
      floor: ['checker', 'blue-tile', 'mint-tile', 'checker'][theme % 4],
      items: [
        item('fridge', 160, 580, theme % 6),
        item('counter', 330, 580, theme % 6),
        item('kitchen-sink', 520, 580, theme % 5),
        item('oven', 710, 580, 0),
        item('dining-table', 960, 650, 0),
        item('chair', 860, 660, 0),
        item('chair', 1060, 660, 0, true),
        item('fruit-bowl', 960, 540, 0),
        item('clock', 520, 230, theme % 5),
        item('kettle', 330, 456, theme % 4),
      ],
    },
    bathroom: {
      wallpaper: ['tiles-blue', 'bubbles', 'tiles-pink', 'tiles-blue'][theme % 4],
      floor: ['blue-tile', 'mint-tile', 'checker', 'stone'][theme % 4],
      items: [
        item('bathtub', 420, 620, theme % 5),
        item('bath-sink', 820, 600, 0),
        item('mirror-cabinet', 820, 330, 0),
        item('towel-rack', 1060, 360, theme % 5),
        item('bath-mat', 420, 680, theme % 4),
        item('duck', 300, 510, 0),
        item('plant', 1060, 640, (theme + 1) % 5),
      ],
    },
    garden: {
      wallpaper: 'sky-day',
      floor: 'grass',
      items: [
        item('garden-tree', 180, 600, 0),
        item('swing', 520, 620, theme % 5),
        item('flower-bed', 880, 640, 0),
        item('picnic-table', 900, 560, 0),
        item('ball', 720, 670, theme % 4),
      ],
    },
    playroom: {
      wallpaper: ['rainbow-stripes', 'clouds', 'stars', 'bubbles'][theme % 4],
      floor: ['carpet-lilac', 'rainbow-carpet', 'carpet-pink', 'carpet-lilac'][theme % 4],
      items: [
        item('bunting', 520, 232, theme % 3),
        item('play-tent', 170, 560, theme % 4),
        item('easel', 410, 540, 0),
        item('puppet-theatre', 800, 520, theme % 4),
        item('dress-up-rail', 1080, 560, theme % 3),
        item('ball-pit', 570, 665, theme % 4),
        item('train-set', 1000, 686, theme % 3),
      ],
    },
  };
}

const STARTER_EXT: Exterior[] = [
  { style: 'cottage', wall: '#FFB8D6', roof: '#E5576F', door: 'arch', doorColor: '#7C5CFF', window: 'flowerbox', fence: 'picket', fenceColor: '#FFFFFF', flowers: 'tulips', deco: 'gnome', deco2: 'none', mailbox: 'heart', tree: 'blossom' },
  { style: 'townhouse', wall: '#C9B6FF', roof: '#5A4E78', door: 'panel', doorColor: '#FFD54F', window: 'shutters', fence: 'rail', fenceColor: '#FFFFFF', flowers: 'lavender', deco: 'lamp', deco2: 'none', mailbox: 'classic', tree: 'round' },
  { style: 'bungalow', wall: '#9FD8FF', roof: '#3F7FD8', door: 'glass', doorColor: '#FFFFFF', window: 'four', fence: 'hedge', fenceColor: '#FFFFFF', flowers: 'daisies', deco: 'pond', deco2: 'none', mailbox: 'birdhouse', tree: 'apple' },
  { style: 'mushroom', wall: '#FFE08A', roof: '#E5484D', door: 'round', doorColor: '#58B86A', window: 'round', fence: 'scallop', fenceColor: '#FFB8D6', flowers: 'sunflowers', deco: 'mushrooms', deco2: 'none', mailbox: 'cat', tree: 'pine' },
];

export const STARTER_NAMES = ['Pink House', 'Lilac House', 'Blue House', 'Sunny House'];

/** Colours that suit the storybook houses when they're first built. */
const STORY_COLORS: Record<string, Partial<Exterior>> = {
  cupcake: { wall: '#8FD3D0', roof: '#FF7FB0', doorColor: '#FF7FB0' },
  treehouse: { wall: '#F4E1C6', roof: '#E5576F', doorColor: '#3F7FD8' },
  rocket: { wall: '#FFFFFF', roof: '#7C5CFF', doorColor: '#FF7FB0' },
};

export function newHouse(plot: number, theme = plot): House {
  const ext: Exterior = theme < STARTER_EXT.length
    ? { ...STARTER_EXT[theme] }
    : {
        style: HOUSE_STYLES[theme % HOUSE_STYLES.length].id,
        wall: WALL_COLORS[(theme * 3) % WALL_COLORS.length],
        roof: ROOF_COLORS[(theme * 5) % ROOF_COLORS.length],
        door: DOORS[theme % DOORS.length].id,
        doorColor: ['#7C5CFF', '#FF7FB0', '#3F7FD8', '#58B86A', '#FFD54F'][theme % 5],
        window: WINDOWS[theme % WINDOWS.length].id,
        fence: FENCES[theme % 4].id,
        fenceColor: '#FFFFFF',
        flowers: FLOWERS[theme % 5].id,
        deco: DECOS[theme % 9].id,
        deco2: 'none',
        mailbox: MAILBOXES[theme % 4].id,
        tree: TREES[theme % 5].id,
        ...STORY_COLORS[HOUSE_STYLES[theme % HOUSE_STYLES.length].id],
      };
  return { id: newId('h'), plot, name: '', ext, rooms: starterRooms(theme) };
}

export function newWorld(): World {
  return {
    version: 1,
    residents: [],
    houses: [0, 1, 2, 3].map((p) => newHouse(p, p)),
    prefs: { music: true, sound: true },
    season: 'summer',
    seenTips: [],
    createdAt: Date.now(),
  };
}

export function defaultOutfit(): Outfit {
  let o: Outfit = { acc: {} };
  for (const [id, v] of [
    ['heart-tee', 0],
    ['jeans', 0],
    ['sneakers', 0],
  ] as const) {
    const g = garment(id);
    if (g) o = wear(o, g, v);
  }
  return o;
}

export function newResident(name: string, look: Appearance, outfit: Outfit, personality: Personality, house: House): Resident {
  return {
    id: newId('r'),
    name,
    look,
    outfit,
    personality,
    favorites: [],
    houseId: house.id,
    at: { place: 'street', x: plotX(house.plot) + 150 },
    createdAt: Date.now(),
  };
}

// ---- Queries & updates ---------------------------------------------------------------------

export const houseOf = (w: World, r: Resident) => w.houses.find((h) => h.id === r.houseId);
export const residentOf = (w: World, h: House) => w.residents.find((r) => r.houseId === h.id);
export const freePlots = (w: World) => Array.from({ length: PLOTS }, (_, i) => i).filter((p) => !w.houses.some((h) => h.plot === p));
export const emptyHouses = (w: World) => w.houses.filter((h) => !residentOf(w, h)).sort((a, b) => a.plot - b.plot);

export function houseLabel(w: World, h: House): string {
  if (h.name) return h.name;
  const r = residentOf(w, h);
  return r ? `${r.name}'s House` : 'Empty House';
}

export function updateResident(w: World, id: string, fn: (r: Resident) => Resident): World {
  return { ...w, residents: w.residents.map((r) => (r.id === id ? fn(r) : r)) };
}

export function updateHouse(w: World, id: string, fn: (h: House) => House): World {
  return { ...w, houses: w.houses.map((h) => (h.id === id ? fn(h) : h)) };
}

export function updateRoom(w: World, houseId: string, room: RoomId, fn: (r: Room) => Room): World {
  return updateHouse(w, houseId, (h) => ({ ...h, rooms: { ...h.rooms, [room]: fn(h.rooms[room]) } }));
}

export function moveResident(w: World, id: string, at: Place): World {
  return updateResident(w, id, (r) => ({ ...r, at }));
}

export function setPet(w: World, id: string, pet: Pet | undefined): World {
  return updateResident(w, id, ({ pet: _old, ...r }) => (pet ? { ...r, pet } : r));
}

/** Puts a bakery treat on the kitchen table (or counter). Returns null if the kitchen is full. */
export function deliverTreat(w: World, houseId: string, treat: string): World | null {
  const kitchen = w.houses.find((h) => h.id === houseId)?.rooms.kitchen;
  if (!kitchen || kitchen.items.length >= MAX_ITEMS_PER_ROOM) return null;
  const find = (...ids: string[]) => kitchen.items.find((i) => ids.includes(i.id));
  const table = find('dining-table', 'round-table');
  const top = table ?? find('counter', 'kitchen-sink');
  const already = kitchen.items.filter((i) => i.id.startsWith('treat-')).length;
  const x = top ? top.x + [-85, 85, -40, 45][already % 4] * (table?.id === 'round-table' ? 0.5 : 1) : 420 + (already % 5) * 90;
  const y = top ? top.y - (table ? (table.id === 'round-table' ? 100 : 108) : 122) : 600;
  return updateRoom(w, houseId, 'kitchen', (r) => ({ ...r, items: [...r.items, item(treat, x, y)] }));
}

/** Removes a resident. Their house stays (with its furniture) for a new friend. */
export function removeResident(w: World, id: string): World {
  return { ...w, residents: w.residents.filter((r) => r.id !== id) };
}

/** Removes an empty house and frees its plot. */
export function removeHouse(w: World, id: string): World {
  const h = w.houses.find((x) => x.id === id);
  if (!h || residentOf(w, h)) return w;
  return {
    ...w,
    houses: w.houses.filter((x) => x.id !== id),
    residents: w.residents.map((r) => (r.at.place === 'house' && r.at.houseId === id ? { ...r, at: { place: 'street', x: plotX(h.plot) } } : r)),
  };
}

export function addFavorite(r: Resident): Resident {
  const fav = { id: newId('f'), outfit: r.outfit };
  return { ...r, favorites: [fav, ...r.favorites].slice(0, MAX_FAVORITES) };
}

// ---- Loading saves safely -------------------------------------------------------------------

const ids = <T extends { id: string }>(list: T[]) => new Set(list.map((x) => x.id));
const SKIN = ids(SKIN_TONES);
const EYEC = ids(EYE_COLORS);
const HAIRC = ids(HAIR_COLORS);
const HAIRS = ids(HAIRSTYLES);

function pickId<T extends string>(v: unknown, allowed: Set<string> | readonly { id: T }[], fallback: T): T {
  const set = allowed instanceof Set ? allowed : new Set(allowed.map((a) => a.id));
  return typeof v === 'string' && set.has(v) ? (v as T) : fallback;
}

export function sanitizeLook(raw: unknown): Appearance {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_LOOK;
  return {
    skin: pickId(a.skin, SKIN, d.skin),
    faceShape: pickId(a.faceShape, FACE_SHAPES, d.faceShape),
    eyes: pickId(a.eyes, EYE_SHAPES, d.eyes),
    eyeColor: pickId(a.eyeColor, EYEC, d.eyeColor),
    brows: pickId(a.brows, BROWS, d.brows),
    lashes: typeof a.lashes === 'boolean' ? a.lashes : d.lashes,
    nose: pickId(a.nose, NOSES, d.nose),
    mouth: pickId(a.mouth, MOUTHS, d.mouth),
    blush: a.blush === 0 || a.blush === 1 || a.blush === 2 ? a.blush : d.blush,
    freckles: typeof a.freckles === 'boolean' ? a.freckles : d.freckles,
    beautyMark: a.beautyMark === 'cheek' || a.beautyMark === 'chin' || a.beautyMark === 'eye' ? a.beautyMark : 'none',
    faceArt: pickId(a.faceArt, FACE_ART, 'none'),
    hair: pickId(a.hair, HAIRS, d.hair),
    hairColor: pickId(a.hairColor, HAIRC, d.hairColor),
    hairTips: typeof a.hairTips === 'string' && HAIRC.has(a.hairTips) ? a.hairTips : '',
  };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

function sanitizeRoom(raw: unknown, room: RoomId, fallback: Room): Room {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Record<string, unknown>;
  const walls = room === 'garden' ? SKIES : WALLPAPERS;
  const floors = room === 'garden' ? GROUNDS : FLOORS;
  const items: PlacedItem[] = [];
  if (Array.isArray(r.items)) {
    for (const it of r.items.slice(0, MAX_ITEMS_PER_ROOM)) {
      if (!it || typeof it !== 'object') continue;
      const i = it as Record<string, unknown>;
      const def = typeof i.id === 'string' ? furn(i.id) : undefined;
      if (!def) continue;
      items.push({
        uid: typeof i.uid === 'string' ? i.uid : newId('i'),
        id: def.id,
        x: num(i.x, 0, STAGE.w, STAGE.w / 2),
        y: num(i.y, 0, STAGE.h, STAGE.floorMax),
        flip: i.flip === true,
        v: Math.floor(num(i.v, 0, def.colors.length - 1, 0)),
        ...(i.on === true ? { on: true } : {}),
        ...(def.act === 'eat' && typeof i.n === 'number' && i.n >= 1 ? { n: Math.floor(num(i.n, 1, TREAT_BITES - 1, 1)) } : {}),
      });
    }
  }
  return {
    wallpaper: pickId(r.wallpaper, walls, fallback.wallpaper),
    floor: pickId(r.floor, floors, fallback.floor),
    items,
  };
}

function sanitizeExterior(raw: unknown, fallback: Exterior): Exterior {
  const e = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const color = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
  return {
    style: pickId(e.style, HOUSE_STYLES, fallback.style),
    wall: color(e.wall, fallback.wall),
    roof: color(e.roof, fallback.roof),
    door: pickId(e.door, DOORS, fallback.door),
    doorColor: color(e.doorColor, fallback.doorColor),
    window: pickId(e.window, WINDOWS, fallback.window),
    fence: pickId(e.fence, FENCES, fallback.fence),
    fenceColor: color(e.fenceColor, fallback.fenceColor),
    flowers: pickId(e.flowers, FLOWERS, fallback.flowers),
    deco: pickId(e.deco, DECOS, fallback.deco),
    deco2: pickId(e.deco2, DECOS, fallback.deco2),
    mailbox: pickId(e.mailbox, MAILBOXES, fallback.mailbox),
    tree: pickId(e.tree, TREES, fallback.tree),
  };
}

export function sanitizePet(raw: unknown): Pet | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Record<string, unknown>;
  if (!PETS.some((k) => k.id === p.kind)) return undefined;
  const kind = p.kind as PetKind;
  return { kind, v: Math.floor(num(p.v, 0, petDef(kind).colors.length - 1, 0)), collar: Math.floor(num(p.collar, 0, COLLARS.length - 1, 0)) };
}

/** Turns whatever is in storage into a valid World. Never throws. */
export function loadWorld(raw: unknown): World {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return newWorld();
  const w = raw as Record<string, unknown>;
  const houses: House[] = [];
  const usedPlots = new Set<number>();
  if (Array.isArray(w.houses)) {
    for (const h of w.houses) {
      if (!h || typeof h !== 'object') continue;
      const hh = h as Record<string, unknown>;
      const plot = typeof hh.plot === 'number' ? Math.floor(hh.plot) : -1;
      if (plot < 0 || plot >= PLOTS || usedPlots.has(plot) || typeof hh.id !== 'string') continue;
      usedPlots.add(plot);
      const base = newHouse(plot, plot);
      const rooms = {} as Record<RoomId, Room>;
      const rawRooms = (hh.rooms && typeof hh.rooms === 'object' ? hh.rooms : {}) as Record<string, unknown>;
      for (const id of ROOM_IDS) rooms[id] = sanitizeRoom(rawRooms[id], id, base.rooms[id]);
      houses.push({
        id: hh.id,
        plot,
        name: typeof hh.name === 'string' ? hh.name.slice(0, NAME_MAX + 8) : '',
        ext: sanitizeExterior(hh.ext, base.ext),
        rooms,
      });
    }
  }
  const houseIds = new Set(houses.map((h) => h.id));
  const takenHouses = new Set<string>();
  const residents: Resident[] = [];
  if (Array.isArray(w.residents)) {
    for (const r of w.residents) {
      if (!r || typeof r !== 'object') continue;
      const rr = r as Record<string, unknown>;
      if (typeof rr.id !== 'string' || typeof rr.houseId !== 'string' || !houseIds.has(rr.houseId) || takenHouses.has(rr.houseId)) continue;
      takenHouses.add(rr.houseId);
      const house = houses.find((h) => h.id === rr.houseId)!;
      let at: Place = { place: 'street', x: plotX(house.plot) + 150 };
      const a = rr.at as Record<string, unknown> | undefined;
      if (a && a.place === 'house' && typeof a.houseId === 'string' && houseIds.has(a.houseId) && ROOM_IDS.includes(a.room as RoomId)) {
        at = { place: 'house', houseId: a.houseId, room: a.room as RoomId, x: num(a.x, 0, STAGE.w, 600), y: num(a.y, STAGE.floorMin, STAGE.floorMax, 640) };
        if (typeof a.on === 'string') {
          const h = houses.find((x) => x.id === a.houseId)!;
          if (h.rooms[a.room as RoomId].items.some((i) => i.uid === a.on)) {
            at.on = a.on;
            at.seat = Math.floor(num(a.seat, 0, 3, 0));
          }
        }
      } else if (a && a.place === 'street') {
        at = { place: 'street', x: num(a.x, STREET_MIN, STREET_W, at.x) };
      }
      const pers = PERSONALITIES.some((p) => p.id === rr.personality) ? (rr.personality as Personality) : 'cheerful';
      const pet = sanitizePet(rr.pet);
      residents.push({
        id: rr.id,
        name: typeof rr.name === 'string' && rr.name.trim() ? rr.name.slice(0, NAME_MAX) : 'Friend',
        look: sanitizeLook(rr.look),
        outfit: sanitizeOutfit(rr.outfit),
        personality: pers,
        favorites: Array.isArray(rr.favorites)
          ? rr.favorites
              .slice(0, MAX_FAVORITES)
              .filter((f): f is { id: string; outfit: unknown } => !!f && typeof f === 'object' && typeof (f as { id?: unknown }).id === 'string')
              .map((f) => ({ id: f.id, outfit: sanitizeOutfit(f.outfit) }))
          : [],
        houseId: rr.houseId,
        ...(pet ? { pet } : {}),
        at,
        createdAt: typeof rr.createdAt === 'number' ? rr.createdAt : Date.now(),
      });
    }
  }
  const prefs = (w.prefs && typeof w.prefs === 'object' ? w.prefs : {}) as Record<string, unknown>;
  return {
    version: 1,
    residents,
    houses: houses.length ? houses : newWorld().houses,
    prefs: { music: prefs.music !== false, sound: prefs.sound !== false },
    season: pickId(w.season, SEASONS, 'summer'),
    seenTips: Array.isArray(w.seenTips) ? w.seenTips.filter((t): t is string => typeof t === 'string').slice(0, 50) : [],
    createdAt: typeof w.createdAt === 'number' ? w.createdAt : Date.now(),
  };
}

export { randomOutfit };
