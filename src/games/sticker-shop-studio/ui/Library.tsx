import { memo, useEffect, useRef } from 'react';
import { artOf } from '../art';
import { isOpen, setById } from '../data/sets';
import { CATEGORIES, libraryPage } from '../data/stickers';
import type { Category, ShopId, StickerDef } from '../data/types';
import { CategoryPicture, Icon } from './icons';

/**
 * The sticker tray. Swiping along it scrolls; pulling a sticker out towards the shop picks it up.
 * It scrolls sideways under the shop, or up and down beside it.
 */
export interface Grab {
  def: StickerDef;
  pointerId: number;
  x: number;
  y: number;
}
interface Props {
  shop: ShopId;
  cat: Category;
  stars: number;
  /** Is the tray beside the shop (landscape) instead of under it? */
  beside: boolean;
  onCat: (c: Category) => void;
  onGrab: (g: Grab) => void;
  onAdd: (def: StickerDef) => void;
  onLocked: (def: StickerDef) => void;
}

/** Is this movement a pull out of the tray, rather than a scroll along it? */
export function isPull(dx: number, dy: number, beside: boolean, mouse: boolean): boolean {
  if (mouse) return Math.hypot(dx, dy) > 6;
  const out = Math.abs(beside ? dx : dy);
  const along = Math.abs(beside ? dy : dx);
  return out > 9 && out > along;
}

export const Library = memo(function Library({ shop, cat, stars, beside, onCat, onGrab, onAdd, onLocked }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const pulled = useRef(false);
  const letGo = useRef<() => void>(undefined);
  useEffect(() => () => letGo.current?.(), []);
  /** Watches one press. It listens on the window, since a quick mouse is off the button at once. */
  const press = (def: StickerDef, down: React.PointerEvent) => {
    letGo.current?.();
    pulled.current = false;
    if (down.button > 0) return;
    const { pointerId, clientX: x, clientY: y } = down;
    const mouse = down.pointerType === 'mouse';
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId || !isPull(e.clientX - x, e.clientY - y, beside, mouse)) return;
      letGo.current?.();
      pulled.current = true;
      onGrab({ def, pointerId, x: e.clientX, y: e.clientY });
    };
    const onEnd = (e: PointerEvent) => e.pointerId === pointerId && letGo.current?.();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    letGo.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      letGo.current = undefined;
    };
  };
  const page = libraryPage(shop, cat);

  useEffect(() => {
    if (strip.current) strip.current.scrollLeft = strip.current.scrollTop = 0;
  }, [cat, shop]);

  const item = (def: StickerDef) => {
    const open = isOpen(def, stars);
    const need = def.set ? setById(def.set).stars : 0;
    return (
      <button
        key={def.id}
        type="button"
        className={`sss-item ${open ? '' : 'is-locked'}`}
        aria-label={open ? def.name : `${def.name}, needs ${need} stars`}
        data-sticker-id={def.id}
        onPointerDown={(e) => open && press(def, e)}
        onClick={() => {
          if (pulled.current) pulled.current = false;
          else if (open) onAdd(def);
          else onLocked(def);
        }}
      >
        <img src={artOf(def.id).url} alt="" draggable={false} loading="lazy" decoding="async" />
        {!open && (
          <span className="sss-item__lock">
            <Icon name="star" size={18} />
            {need}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="sss-library">
      <div className="sss-cats" role="tablist" aria-label="Kinds of sticker">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={c.id === cat} aria-label={c.name} title={c.name} className="sss-cat" onClick={() => onCat(c.id)}>
            <CategoryPicture cat={c.id} />
          </button>
        ))}
      </div>
      <div ref={strip} className="sss-strip" role="tabpanel" aria-label={CATEGORIES.find((c) => c.id === cat)!.name}>
        {page.mine.map(item)}
        {page.others.length > 0 && page.mine.length > 0 && <span className="sss-strip__line" aria-hidden="true" />}
        {page.others.map(item)}
      </div>
    </div>
  );
});
