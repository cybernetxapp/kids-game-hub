import { forwardRef, useImperativeHandle, useRef } from 'react';
import { islandById } from '../data/islands';
import { type ResourceId } from '../data/resources';
import * as L from '../engine/logic';
import type { LdiSave } from '../engine/state';
import { ResIcon } from './art';
import { Icon, type IconName } from './icons';
import { Bar } from './kit';
import { wishText } from './WishPanel';

export interface HudHandle {
  anchors(): Partial<Record<ResourceId, { x: number; y: number }>>;
}

const fmt = (n: number) => (n >= 100000 ? `${Math.floor(n / 1000)}k` : n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(Math.floor(n)));

export const Hud = forwardRef<
  HudHandle,
  {
    save: LdiSave;
    onButton: (b: 'book' | 'hatchery' | 'decor' | 'map' | 'quests' | 'settings') => void;
    onZoom: (dir: 1 | -1) => void;
    onWish: () => void;
    /** How many places have something to collect (0 hides the button). */
    ready: number;
    onCollectAll: () => void;
  }
>(function Hud({ save, onButton, onZoom, onWish, ready, onCollectAll }, ref) {
  const refs = useRef<Partial<Record<ResourceId, HTMLSpanElement | null>>>({});
  useImperativeHandle(ref, () => ({
    anchors() {
      const out: Partial<Record<ResourceId, { x: number; y: number }>> = {};
      for (const [k, el] of Object.entries(refs.current) as [ResourceId, HTMLSpanElement | null][]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const root = el.closest('.lost-dragon-island')?.getBoundingClientRect();
        out[k] = { x: r.left - (root?.left ?? 0) + 14, y: r.top - (root?.top ?? 0) + r.height / 2 };
      }
      return out;
    },
  }));
  const island = islandById(save.island);
  const cap = L.storageCap(save);
  const food = L.foodTotal(save);
  const chips: { id: ResourceId; value: number; capped: boolean }[] = [
    { id: 'gold', value: save.res.gold, capped: false },
    { id: 'wood', value: save.res.wood, capped: save.res.wood >= cap },
    { id: 'stone', value: save.res.stone, capped: save.res.stone >= cap },
    { id: 'dragonberry', value: food, capped: food >= cap },
  ];
  if (save.res.crystals > 0 || L.buildingLevel(save, 'workshop') > 0) chips.push({ id: 'crystals', value: save.res.crystals, capped: save.res.crystals >= cap });
  // Each island's special resource shows while you're there.
  if (island.resource) chips.push({ id: island.resource, value: save.res[island.resource], capped: save.res[island.resource] >= cap });

  const quests = L.activeQuests(save);
  const q = quests[0];
  const claimable = quests.some((x) => x.done);
  const hatchedAny = save.dragons.length > 0;
  const eggs = save.eggs.length + save.nests.filter(Boolean).length;
  const buttons: { id: 'book' | 'hatchery' | 'decor' | 'map' | 'quests' | 'settings'; label: string; icon: IconName; show: boolean; badge?: number }[] = [
    { id: 'hatchery', label: 'Eggs', icon: 'egg', show: hatchedAny || eggs > 0 || L.buildingLevel(save, 'hatchery') > 0, badge: eggs },
    { id: 'book', label: 'Dragons', icon: 'book', show: hatchedAny },
    { id: 'decor', label: 'Decorate', icon: 'brush', show: L.canDecorate(save) },
    { id: 'map', label: 'Map', icon: 'map', show: L.buildingLevel(save, 'harbour') > 0 },
    { id: 'settings', label: 'Settings', icon: 'gear', show: true },
  ];

  return (
    <>
      <div className="ldi-hud-top">
        <div className="ldi-res" aria-label="Your resources">
          {chips.map((c) => (
            <span key={c.id} className={`ldi-res__chip${c.capped ? ' is-full' : ''}`} ref={(el) => void (refs.current[c.id] = el)} aria-label={`${fmt(c.value)} ${c.id === 'dragonberry' ? 'food' : c.id}${c.capped ? ', storage full' : ''}`}>
              <ResIcon id={c.id} size={22} />
              <b>{fmt(c.value)}</b>
            </span>
          ))}
        </div>
        <span className="ldi-isle">{island.name}</span>
      </div>

      {q && (
        <button type="button" className={`ldi-qcard${claimable ? ' is-done' : ''}`} onClick={() => onButton('quests')} aria-label={`Quests. ${q.quest.title}${claimable ? '. A reward is ready!' : ''}`}>
          <span className="ldi-qcard__icon">
            <Icon name={claimable ? 'star' : 'scroll'} size={20} />
          </span>
          <span className="ldi-qcard__body">
            <b>{claimable ? 'Reward ready!' : q.quest.title}</b>
            {!claimable && <Bar value={q.current} max={q.target} color="#FFB300" />}
          </span>
        </button>
      )}
      {save.wish && (
        <button type="button" className={`ldi-wishcard${q ? '' : ' is-top'}`} onClick={onWish} aria-label={`${wishText(save)}. Tap to help.`}>
          <Icon name="heart" size={18} /> <b>{wishText(save)}</b>
        </button>
      )}

      <div className="ldi-zoom">
        <button type="button" className="ldi-round ldi-round--small" onClick={() => onZoom(1)} aria-label="Zoom in">
          <Icon name="plus" size={20} />
        </button>
        <button type="button" className="ldi-round ldi-round--small" onClick={() => onZoom(-1)} aria-label="Zoom out">
          <Icon name="minus" size={20} />
        </button>
      </div>

      {ready >= 3 && (
        <button type="button" className="ldi-gather" onClick={onCollectAll} aria-label={`Collect everything. ${ready} places are ready.`}>
          <Icon name="sparkle" size={20} /> Collect all <i className="ldi-badge">{ready}</i>
        </button>
      )}

      <nav className="ldi-dock" aria-label="Game menu">
        {buttons
          .filter((b) => b.show)
          .map((b) => (
            <button key={b.id} type="button" className={`ldi-dock__btn ldi-dock__btn--${b.id}`} onClick={() => onButton(b.id)} aria-label={b.label}>
              <Icon name={b.icon} size={28} />
              <span>{b.label}</span>
              {!!b.badge && <i className="ldi-badge">{b.badge}</i>}
            </button>
          ))}
      </nav>
    </>
  );
});
