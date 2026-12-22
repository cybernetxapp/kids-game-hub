import type { Appearance, Outfit, Personality } from '../character/types';
import type { Season } from '../world/exterior';
import type { Pet } from '../world/pets';

/** Everything saved for one child. Stored with sdk.progress (one save per profile). */
export interface World {
  version: 1;
  residents: Resident[];
  houses: House[];
  prefs: { music: boolean; sound: boolean };
  /** how the street looks: sunny, autumn, snowy or night time */
  season: Season;
  /** first visit tips shown */
  seenTips: string[];
  createdAt: number;
}

export type RoomId = 'living' | 'bedroom' | 'kitchen' | 'bathroom' | 'playroom' | 'garden';
export const ROOM_IDS: RoomId[] = ['living', 'bedroom', 'kitchen', 'bathroom', 'playroom', 'garden'];

export type Place =
  | { place: 'street'; x: number }
  /** `on` = uid of furniture they are using (sofa, bed, bath…), `seat` = which seat */
  | { place: 'house'; houseId: string; room: RoomId; x: number; y: number; on?: string; seat?: number };

export interface SavedOutfit {
  id: string;
  outfit: Outfit;
}

export interface Resident {
  id: string;
  name: string;
  look: Appearance;
  outfit: Outfit;
  personality: Personality;
  favorites: SavedOutfit[];
  houseId: string;
  /** goes wherever its owner goes */
  pet?: Pet;
  at: Place;
  createdAt: number;
}

export interface PlacedItem {
  uid: string;
  id: string;
  x: number;
  y: number;
  flip: boolean;
  /** colour variant */
  v: number;
  /** on/off, open/closed… */
  on?: boolean;
  /** bakery treats: bites taken so far */
  n?: number;
}

export interface Room {
  wallpaper: string;
  floor: string;
  items: PlacedItem[];
}

export interface Exterior {
  style: string;
  wall: string;
  roof: string;
  door: string;
  doorColor: string;
  window: string;
  fence: string;
  fenceColor: string;
  flowers: string;
  deco: string;
  deco2: string;
  mailbox: string;
  tree: string;
}

export interface House {
  id: string;
  /** street position 0..PLOTS-1 */
  plot: number;
  name: string;
  ext: Exterior;
  rooms: Record<RoomId, Room>;
}

export const PLOTS = 10;
export const MAX_RESIDENTS = 10;
export const MAX_FAVORITES = 8;
export const MAX_ITEMS_PER_ROOM = 40;
export const NAME_MAX = 12;
