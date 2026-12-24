import type { ShopId } from './types';

export interface Shop {
  id: ShopId;
  name: string;
  /** Card and tray colours. */
  color: string;
  soft: string;
}
export const SHOPS: readonly Shop[] = [
  { id: 'burger', name: 'Burger Shop', color: '#F9C96A', soft: '#FFF0CC' },
  { id: 'bakery', name: 'Bakery', color: '#F3B892', soft: '#FFE9D8' },
  { id: 'candy', name: 'Candy Shop', color: '#FFA9BE', soft: '#FFE3EA' },
  { id: 'fashion', name: 'Fashion Boutique', color: '#C9B0EA', soft: '#EFE5FB' },
];
export const SHOP_IDS = SHOPS.map((s) => s.id);
export const shopById = (id: ShopId): Shop => SHOPS.find((s) => s.id === id)!;
