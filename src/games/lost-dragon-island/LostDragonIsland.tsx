import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { Sound, type Sfx } from './audio/Sound';
import { SPECIES_BY_ID, STAGE_NAMES } from './data/dragons';
import { HABITAT_BY_TYPE, elementOf, type ElementId, type HabitatType } from './data/elements';
import { islandById, type IslandId } from './data/islands';
import { QUEST_BY_ID } from './data/quests';
import { STORIES } from './data/stories';
import { bagEntries, isFood, resourceName, type Bag, type FoodId, type ResourceId } from './data/resources';
import * as L from './engine/logic';
import { loadSave, normalizeSave, writeSave, type DecorState, type DragonState, type LdiSave } from './engine/state';
import { World, type Hit } from './render/World';
import { ArtPaused, CostList } from './ui/art';
import { DragonPanel, type DragonActions } from './ui/DragonPanel';
import { HatchScene, HatcheryPanel, NameKeyboard } from './ui/Hatchery';
import { Hud, type HudHandle } from './ui/Hud';
import { Icon } from './ui/icons';
import { Btn, article } from './ui/kit';
import { BookPanel, DecorTray, MapPanel, QuestPanel, SettingsPanel, StoryCard } from './ui/screens';
import { SitePanel, UpgradeBox, type SiteActions } from './ui/SitePanel';
import { WishPanel } from './ui/WishPanel';

type Panel =
  | null
  | { type: 'site'; id: string }
  | { type: 'dragon'; id: string }
  | { type: 'hatchery' }
  | { type: 'wish' }
  | { type: 'book'; focus?: string | null }
  | { type: 'quests' }
  | { type: 'map' }
  | { type: 'settings' };

interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'good' | 'warn';
  bag?: Bag;
}

type Undo = { op: 'place'; id: string } | { op: 'move'; id: string; x: number; y: number } | { op: 'remove'; decor: DecorState } | { op: 'color'; id: string; color: number } | { op: 'flip'; id: string; flip: boolean };

const TIP_FOR: Partial<Record<string, string>> = {
  hatchery: 'tip-hatchery',
  farm: 'tip-farm',
  workshop: 'tip-workshop',
  storage: 'tip-storage',
  library: 'tip-library',
  sanctuary: 'tip-sanctuary',
};

const KIND_LABEL: Record<string, string> = { castle: 'Castle', hatchery: 'Hatchery', farm: 'Farm', workshop: 'Workshop', storage: 'Storehouse', library: 'Library', sanctuary: 'Sanctuary', harbour: 'Harbour', skytemple: 'Sky Temple' };

function failText(f: L.Fail, save: LdiSave): { text: string; bag?: Bag } {
  switch (f.reason) {
    case 'cost':
      return { text: 'You need a bit more:', bag: f.missing };
    case 'needs':
      return { text: f.level <= 1 ? `First restore the ${KIND_LABEL[f.kind] ?? f.kind}.` : `First upgrade the ${KIND_LABEL[f.kind] ?? f.kind} to level ${f.level}.` };
    case 'helper':
      return { text: f.element === 'any' ? 'You need a dragon to help. Hatch your egg first!' : `You need ${article(elementOf(f.element).name)} ${elementOf(f.element).name} dragon to help here!` };
    case 'young': {
      const d = L.dragonById(save, f.dragon);
      return { text: `${d?.name ?? 'Your dragon'} is still a baby. Feed and pet ${d?.name ?? 'your dragon'} to grow big enough to help!` };
    }
    case 'full':
      return { text: 'That habitat is full! Upgrade it or choose another one.' };
    case 'storage':
      return { text: `Your Storehouse is full (${L.storageCap(save)} each). Upgrade it to keep more!` };
    case 'crowded':
      return { text: 'Your islands are full of dragons! Try an element with a dragon you haven’t met yet.' };
    case 'eggs':
      return { text: 'So many eggs are waiting! Hatch some first.' };
    case 'space':
      return { text: 'There’s no room there. Try an open spot on the grass.' };
    case 'locked':
      return { text: 'That isn’t ready yet. Keep restoring the island!' };
    case 'notReady':
      return { text: 'Not ready yet. Try again soon!' };
    case 'busy':
      return { text: 'Busy right now. Try again in a moment!' };
    default:
      return { text: 'That can’t be done right now.' };
  }
}

function readSafeArea(probe: HTMLElement | null) {
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}

export function LostDragonIsland({ sdk }: GameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HudHandle>(null);
  const worldRef = useRef<World | null>(null);
  const soundRef = useRef<Sound | null>(null);
  const [save, setSave] = useState<LdiSave>(() => loadSave(sdk));
  const saveRef = useRef(save);
  const [panel, setPanel] = useState<Panel>(null);
  const [hatch, setHatch] = useState<{ nest: number; hatched: DragonState | null; isNew: boolean } | null>(null);
  const [naming, setNaming] = useState<{ id: string; title: string } | null>(null);
  const [stories, setStories] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [mode, setMode] = useState<'normal' | 'decor' | 'move'>('normal');
  const [moveFrom, setMoveFrom] = useState<string | null>(null);
  const [decorSel, setDecorSel] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo[]>([]);
  const [sailing, setSailing] = useState<IslandId | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [hub, setHub] = useState(sdk.settings.get);
  const calm = hub.reducedMotion;
  const toastId = useRef(1);
  const [paused, setPaused] = useState(() => sdk.lifecycle.isPaused());
  const [ready, setReady] = useState(0);
  const saveTimer = useRef(0);
  const warnedFull = useRef(false);

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);

  // ---- saving ------------------------------------------------------------------------------
  const flush = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = 0;
    const world = worldRef.current;
    if (world) saveRef.current = { ...saveRef.current, dayTime: Math.round(world.clock) };
    return writeSave(sdk, saveRef.current);
  }, [sdk]);

  /** Keeps a change. `soon` waits a moment before saving (for things that happen many times a second). */
  const commit = useCallback(
    (next: LdiSave, soon = false) => {
      saveRef.current = next;
      setSave(next);
      worldRef.current?.setSave(next);
      if (soon) {
        if (!saveTimer.current) saveTimer.current = window.setTimeout(flush, 500);
      } else if (!flush() && !warnedFull.current) {
        warnedFull.current = true;
        const id = toastId.current++;
        setToasts((t) => [...t.slice(-2), { id, text: 'This device is full, so the game can’t be saved. Please ask a grown-up!', kind: 'warn' }]);
        window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 9000);
      }
    },
    [flush],
  );

  const sfx = useCallback((name: Sfx) => soundRef.current?.play(name), []);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info', bag?: Bag) => {
    const id = toastId.current++;
    setToasts((t) => [...t.slice(-2), { id, text, kind, bag }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'warn' ? 3600 : 3000);
  }, []);

  const queueStory = useCallback((id: string) => {
    if (!STORIES[id] || saveRef.current.stories.includes(id)) return;
    setStories((s) => (s.includes(id) ? s : [...s, id]));
  }, []);

  const explain = useCallback(
    (f: L.Fail) => {
      const m = failText(f, saveRef.current);
      sfx('nope');
      toast(m.text, 'warn', m.bag);
    },
    [sfx, toast],
  );

  /** Shows feedback for everything that happened as a result of an action. */
  const handleEvents = useCallback(
    (events: L.GameEvent[], s: LdiSave) => {
      let next = s;
      for (const e of events) {
        switch (e.type) {
          case 'egg': {
            const el = elementOf(SPECIES_BY_ID.get(e.egg.species)!.element).name;
            sfx('egg');
            const placed = L.placeEgg(next, e.egg.id);
            if (placed.ok) next = placed.save;
            toast(placed.ok ? `You found ${article(el)} ${el} egg! It's waiting in the Hatchery.` : `You found ${article(el)} ${el} egg!`, 'good');
            break;
          }
          case 'region':
            sfx('unlock');
            toast(`New land: ${islandById(e.island).regions[e.region].name}!`, 'good');
            if (islandById(e.island).sites.some((x) => x.region === e.region && x.kind === 'cave')) queueStory('tip-cave');
            break;
          case 'grew': {
            const d = L.dragonById(next, e.dragonId);
            sfx('grow');
            worldRef.current?.dragonReact(e.dragonId, 'grow');
            if (d) toast(`${d.name} grew into a ${STAGE_NAMES[e.stage].toLowerCase()} dragon!`, 'good');
            break;
          }
          case 'decor':
            toast('New decoration unlocked!', 'good');
            break;
          case 'story':
            // let the restoration animation play first
            window.setTimeout(() => queueStory(e.id), calm ? 150 : 2400);
            break;
          case 'full':
            toast(`Your Storehouse is full! Upgrade it to store more ${e.resources.map((r) => (isFood(r) ? 'food' : resourceName(r).toLowerCase())).join(' and ')}.`, 'warn');
            break;
          case 'island':
            toast(`You can sail to ${islandById(e.island).name}! Tap the Map.`, 'good');
            break;
          default:
            break;
        }
      }
      if (next !== s) commit(next);
    },
    [commit, queueStory, sfx, toast, calm],
  );

  /** Runs a rule; on success saves and gives feedback; on failure explains why. */
  const run = useCallback(
    <T extends object>(result: L.Result<T>, onOk?: (r: { ok: true; save: LdiSave; events: L.GameEvent[] } & T) => void) => {
      if (!result.ok) {
        explain(result);
        return false;
      }
      commit(result.save);
      onOk?.(result);
      handleEvents(result.events, result.save);
      return true;
    },
    [commit, explain, handleEvents],
  );

  // ---- world --------------------------------------------------------------------------------
  const tapRef = useRef<(h: Hit) => void>(() => {});
  const dropRef = useRef<(id: string, x: number, y: number) => void>(() => {});
  const eveningRef = useRef(() => {});
  eveningRef.current = () => queueStory('tip-evening');

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let world: World;
    try {
      world = new World(canvas, { onTap: (h) => tapRef.current(h), onDecorDrop: (id, x, y) => dropRef.current(id, x, y), onEvening: () => eveningRef.current() });
    } catch (error) {
      sdk.reportError(error);
      return;
    }
    worldRef.current = world;
    const sound = new Sound();
    soundRef.current = sound;
    const hubNow = sdk.settings.get();
    sound.setEnabled(hubNow.soundEnabled && saveRef.current.soundOn, hubNow.musicEnabled && saveRef.current.musicOn);
    sound.setIsland(saveRef.current.island);
    const fit = () => {
      const rect = root.getBoundingClientRect();
      world.resize(rect.width, rect.height, window.devicePixelRatio || 1);
      void readSafeArea(probeRef.current);
      const a = hudRef.current?.anchors();
      if (a) world.setHudAnchors(a);
    };
    fit();
    world.setReducedMotion(sdk.settings.get().reducedMotion);
    world.setEvenings(saveRef.current.evenings);
    world.setClock(saveRef.current.dayTime);
    world.setSave(saveRef.current);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(root);
    window.addEventListener('resize', fit);
    window.addEventListener('pagehide', flush);
    if (sdk.lifecycle.isPaused()) {
      world.setPaused(true);
      sound.setPaused(true);
    }
    const offPause = sdk.lifecycle.onPause(() => {
      setPaused(true);
      flush();
      world.setPaused(true);
      sound.setPaused(true);
    });
    const offResume = sdk.lifecycle.onResume(() => {
      setPaused(false);
      world.setPaused(false);
      sound.setPaused(false);
    });
    if (!saveRef.current.stories.includes('intro')) setStories((s) => (s.includes('intro') ? s : ['intro', ...s]));
    return () => {
      flush();
      offPause();
      offResume();
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('pagehide', flush);
      world.destroy();
      sound.dispose();
      soundRef.current = null;
      worldRef.current = null;
    };
  }, [sdk, flush]);

  useEffect(() => {
    soundRef.current?.setEnabled(hub.soundEnabled && save.soundOn, hub.musicEnabled && save.musicOn);
  }, [hub.soundEnabled, hub.musicEnabled, save.soundOn, save.musicOn]);
  useEffect(() => worldRef.current?.setReducedMotion(calm), [calm]);
  useEffect(() => worldRef.current?.setEvenings(save.evenings), [save.evenings]);
  useEffect(() => soundRef.current?.setIsland(save.island), [save.island]);

  // HUD anchors follow layout changes
  useEffect(() => {
    const a = hudRef.current?.anchors();
    if (a) worldRef.current?.setHudAnchors(a);
  });

  // A gentle clock: production bubbles, crops, foraging finds and wishes.
  const quiet = !!hatch || !!naming || !!sailing || mode !== 'normal' || stories.length > 0;
  const quietRef = useRef(quiet);
  quietRef.current = quiet;
  const watching = panel?.type === 'site';
  useEffect(() => {
    let before = Date.now();
    const tick = () => {
      if (sdk.lifecycle.isPaused()) return;
      const t = Date.now();
      let s = saveRef.current;
      // the phone's clock was turned back: times in the "future" would stop everything until then
      if (t < before - 5000) s = normalizeSave(s, t);
      before = t;
      // only panels that count something need to redraw every second
      if (watching) setNow(t);
      setReady(L.buildingLevel(s, 'storage') >= L.COLLECT_ALL_LEVEL ? L.readySites(s, s.island, t).length : 0);
      let next = L.refreshForage(s, s.island, t);
      // a wish never interrupts hatching, stories or decorating
      if (!quietRef.current) next = L.refreshWish(next, t);
      if (next === saveRef.current) return;
      const fresh = !!next.wish && !s.wish;
      commit(next);
      if (fresh) {
        soundRef.current?.chirp(1.3, true);
        queueStory('tip-wish');
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sdk, commit, queueStory, watching]);

  // Nothing to draw behind the full-screen hatching scene
  useEffect(() => worldRef.current?.setCovered(!!hatch), [hatch]);

  // Quest arrow on the island
  useEffect(() => {
    const q = L.activeQuests(save).find((x) => !x.done && x.quest.focus && (x.quest.island ?? 'lost') === save.island);
    worldRef.current?.setQuestFocus(q?.quest.focus ?? null);
  }, [save]);

  // World selection & mode
  useEffect(() => {
    worldRef.current?.setSelection({ site: panel?.type === 'site' ? panel.id : null, dragon: panel?.type === 'dragon' ? panel.id : null, decor: decorSel });
  }, [panel, decorSel]);
  useEffect(() => worldRef.current?.setMode(mode, moveFrom), [mode, moveFrom]);

  const unlockAudio = () => soundRef.current?.unlock();

  // ---- helpers --------------------------------------------------------------------------------
  const island = save.island;
  const siteWorld = (siteId: string) => worldRef.current?.siteXY(siteId) ?? { x: 800, y: 550 };
  const resSound = (bag: Bag) => {
    const main = bagEntries(bag).sort((a, b) => b[1] - a[1])[0]?.[0];
    sfx(main === 'gold' ? 'coins' : main === 'wood' ? 'wood' : main === 'stone' ? 'stone' : main && isFood(main) ? 'food' : 'crystal');
  };

  const doCollect = (siteId: string) => {
    const r = L.collect(saveRef.current, island, siteId, Date.now());
    if (!r.ok) {
      if (r.reason !== 'notReady') explain(r);
      return false;
    }
    commit(r.save);
    const p = siteWorld(siteId);
    worldRef.current?.collectFx(p.x, p.y, r.added);
    resSound(r.added);
    handleEvents(r.events, r.save);
    return true;
  };

  const collectEverything = () => {
    run(L.collectAll(saveRef.current, island, Date.now()), (r) => {
      for (const x of r.from) {
        const p = siteWorld(x.site);
        worldRef.current?.collectFx(p.x, p.y, x.added);
      }
      setReady(0);
      sfx('coins');
      toast('Collected everything!', 'good', r.added);
    });
  };

  const harvestAll = (siteId: string) => {
    const t = Date.now();
    let s = saveRef.current;
    const got: Bag = {};
    const crops = s.islands[island].sites[siteId].crops ?? [];
    let full = false;
    crops.forEach((c, i) => {
      if (!c || !L.cropReady(c, t)) return;
      const r = L.harvest(s, island, siteId, i, t);
      if (r.ok) {
        s = r.save;
        got[r.food] = (got[r.food] ?? 0) + r.amount;
        if (r.events.some((e) => e.type === 'full')) full = true;
      } else if (r.reason === 'storage') full = true;
    });
    if (s !== saveRef.current) {
      commit(s);
      const p = siteWorld(siteId);
      worldRef.current?.collectFx(p.x, p.y, got);
      sfx('food');
    }
    if (full) toast('Your Storehouse is full of food! Feed your dragons or upgrade the Storehouse.', 'warn');
  };

  /** Width the side panel covers (landscape), so the camera can keep things beside it. */
  const panelInset = (wide: boolean) => {
    const r = rootRef.current?.getBoundingClientRect();
    if (!r || r.width / r.height < 0.8) return 0;
    return wide ? Math.min(820, r.width - 100) : Math.min(430, r.width * 0.5);
  };

  // ---- taps on the island -----------------------------------------------------------------------
  tapRef.current = (h: Hit) => {
    unlockAudio();
    const s = saveRef.current;
    if (mode === 'move') {
      if (h.type === 'site' && moveFrom) {
        const def = L.siteDef(island, h.id);
        if (def?.kind === 'plot' && !s.islands[island].sites[h.id].habitat) {
          run(L.moveHabitat(s, island, moveFrom, h.id), () => {
            sfx('place');
            toast('Moved!', 'good');
            worldRef.current?.playRestore(h.id, 1, null);
          });
          setMode('normal');
          setMoveFrom(null);
          return;
        }
      }
      sfx('nope');
      toast('Tap an empty plot (with a + sign) to move the habitat there.', 'info');
      return;
    }
    if (mode === 'decor') {
      if (h.type === 'decor') {
        setDecorSel(h.id);
        sfx('tap');
      } else setDecorSel(null);
      return;
    }
    switch (h.type) {
      case 'forage': {
        const f = s.islands[island].forage[h.index];
        const r = L.pickForage(s, island, h.index);
        if (!r.ok) {
          explain(r);
          return;
        }
        commit(r.save);
        if (f) worldRef.current?.collectFx(f.x, f.y, r.added);
        resSound(r.added);
        return;
      }
      case 'wish':
        openWish();
        return;
      case 'dragon': {
        const d = L.dragonById(s, h.id);
        if (d) soundRef.current?.chirp(1.4 - d.stage * 0.25, true);
        worldRef.current?.dragonReact(h.id, 'happy');
        setPanel({ type: 'dragon', id: h.id });
        const dp = worldRef.current?.dragonXY(h.id);
        if (dp) worldRef.current?.keepVisible(dp, panelInset(true));
        sfx('open');
        return;
      }
      case 'site': {
        const def = L.siteDef(island, h.id);
        const st = s.islands[island].sites[h.id];
        if (!def || !st) return;
        const open = s.islands[island].regions.includes(def.region);
        if (open && def.kind === 'building' && def.id === 'oldnest' && L.buildingLevel(s, 'hatchery') === 0 && s.nests[0]) {
          openHatch(0);
          return;
        }
        if (open && def.kind === 'building' && def.building === 'hatchery' && st.level > 0) {
          setPanel({ type: 'hatchery' });
          sfx('open');
          return;
        }
        if (open && ((def.kind === 'plot' && st.habitat) || (def.kind === 'building' && st.since !== undefined && st.level > 0))) {
          if (L.pendingFraction(s, island, h.id, Date.now()) > 0.12 && doCollect(h.id)) return;
        }
        if (open && def.kind === 'building' && def.building === 'farm' && st.level > 0) harvestAll(h.id);
        setPanel({ type: 'site', id: h.id });
        worldRef.current?.keepVisible(h.id, panelInset(def.kind === 'plot' && !st.habitat));
        sfx('open');
        return;
      }
      default:
        if (panel) sfx('close');
        setPanel(null);
    }
  };

  // ---- site actions -------------------------------------------------------------------------------
  const afterRestore = (title: string, unlock?: string) => {
    window.setTimeout(
      () => {
        sfx('restore');
        toast(unlock ? `${title}! ${unlock}` : `${title}!`, 'good');
      },
      calm ? 200 : 1800,
    );
  };

  const siteActions: SiteActions = {
    upgrade(siteId, helperId) {
      const s = saveRef.current;
      const prev = s.islands[island].sites[siteId]?.level ?? 0;
      const info = L.upgradeInfo(s, island, siteId);
      run(L.upgradeSite(s, island, siteId, Date.now(), helperId), (r) => {
        setPanel(null);
        sfx('build');
        worldRef.current?.playRestore(siteId, prev, r.helper);
        worldRef.current?.focus(siteId);
        const name = L.siteName(island, siteId, r.save);
        afterRestore(prev === 0 ? `${name} restored` : `${name} is now level ${r.level}`, info.next?.unlock);
        const def = L.siteDef(island, siteId);
        if (def?.kind === 'building' && prev === 0 && TIP_FOR[def.building]) window.setTimeout(() => queueStory(TIP_FOR[def.building]!), calm ? 300 : 2600);
        if (r.helper) soundRef.current?.chirp(1, true);
      });
    },
    clear(siteId, helperId) {
      run(L.clearObstacle(saveRef.current, island, siteId, helperId), (r) => {
        setPanel(null);
        sfx('clear');
        worldRef.current?.playRestore(siteId, 0, r.helper, 'clear');
        worldRef.current?.focus(siteId);
        const d = L.dragonById(r.save, r.helper);
        afterRestore(`${d?.name ?? 'Your dragon'} cleared the way`);
      });
    },
    explore(siteId, helperId) {
      run(L.exploreCave(saveRef.current, island, siteId, helperId), (r) => {
        setPanel(null);
        sfx('magic');
        worldRef.current?.playRestore(siteId, 0, r.helper, 'explore');
        worldRef.current?.focus(siteId);
        const d = L.dragonById(r.save, r.helper);
        afterRestore(`${d?.name ?? 'Your dragon'} explored the cave`);
      });
    },
    build(siteId, type: HabitatType) {
      const before = saveRef.current.dragons.filter((d) => !d.home).map((d) => d.id);
      run(L.buildHabitat(saveRef.current, island, siteId, type, Date.now()), (r) => {
        setPanel(null);
        sfx('build');
        worldRef.current?.playRestore(siteId, 0, null);
        worldRef.current?.focus(siteId);
        const moved = r.save.dragons.filter((d) => before.includes(d.id) && d.home?.site === siteId);
        afterRestore(`${HABITAT_BY_TYPE.get(type)!.name} built`, moved.length ? `${moved.map((d) => d.name).join(' and ')} moved in!` : 'Add a dragon to live here.');
      });
    },
    collect(siteId) {
      doCollect(siteId);
    },
    plant(siteId, field, food) {
      run(L.plant(saveRef.current, island, siteId, field, food, Date.now()), () => sfx('plant'));
    },
    tend(siteId, field) {
      run(L.tendCrop(saveRef.current, island, siteId, field, Date.now()), () => {
        sfx('magic');
        const p = siteWorld(siteId);
        worldRef.current?.burst(p.x - 30 + field * 40, p.y + 10, 'sparkle', 6, '#B8FF8F');
      });
    },
    harvest(siteId, field) {
      const r = L.harvest(saveRef.current, island, siteId, field, Date.now());
      if (!r.ok) {
        explain(r);
        return;
      }
      commit(r.save);
      const p = siteWorld(siteId);
      worldRef.current?.collectFx(p.x, p.y, { [r.food]: r.amount });
      sfx('food');
      handleEvents(r.events, r.save);
    },
    craft(recipeId) {
      run(L.craft(saveRef.current, recipeId), (r) => {
        resSound(r.output);
        toast('Made it!', 'good', r.output);
      });
    },
    assign(dragonId, siteId) {
      run(L.assignDragon(saveRef.current, dragonId, siteId ? island : null, siteId, Date.now()), (r) => {
        sfx('place');
        const d = L.dragonById(r.save, dragonId);
        if (d) toast(siteId ? `${d.name} moved in!` : `${d.name} is relaxing in the meadow.`, 'good');
        soundRef.current?.chirp(1.2, true);
      });
    },
    openDragon(id) {
      setPanel({ type: 'dragon', id });
    },
    startMove(siteId) {
      setPanel(null);
      setMode('move');
      setMoveFrom(siteId);
      toast('Tap an empty plot (with a + sign) to move the habitat there.', 'info');
    },
    flip(siteId) {
      run(L.flipSite(saveRef.current, island, siteId), () => sfx('place'));
    },
    openHatchery() {
      setPanel({ type: 'hatchery' });
    },
    openBook() {
      setPanel({ type: 'book' });
    },
    openMap() {
      setPanel({ type: 'map' });
    },
    groupPlay() {
      run(L.groupPlay(saveRef.current, Date.now()), (r) => {
        sfx('happy');
        for (const d of r.save.dragons) worldRef.current?.dragonReact(d.id, Math.random() < 0.5 ? 'dance' : 'play');
        toast(`Play Time! Every dragon grew a little (+${r.xp}).`, 'good');
        setPanel(null);
      });
    },
  };

  // ---- dragon actions -----------------------------------------------------------------------------
  const dragonActions: DragonActions = {
    wish: () => openWish(),
    care(id, action) {
      const r = L.careFor(saveRef.current, id, action, Date.now());
      if (!r.ok) return;
      commit(r.save);
      worldRef.current?.dragonReact(id, action);
      const d = L.dragonById(r.save, id);
      soundRef.current?.chirp(d ? 1.4 - d.stage * 0.25 : 1, action !== 'sleep');
      if (action === 'dance' || action === 'play') sfx('happy');
      handleEvents(r.events, r.save);
    },
    feed(id, food: FoodId) {
      run(L.feedDragon(saveRef.current, id, food, Date.now()), (r) => {
        sfx('eat');
        worldRef.current?.dragonReact(id, 'feed');
        if (r.wish) {
          setPanel((p) => (p?.type === 'wish' ? null : p));
          wishGranted(id);
          return;
        }
        if (r.favourite) toast('Yum! That’s a favourite food! Double growth!', 'good');
      });
    },
    rename(id) {
      const d = L.dragonById(saveRef.current, id);
      if (d) setNaming({ id, title: `A new name for ${d.name}` });
    },
    favourite(id) {
      run(L.toggleFavourite(saveRef.current, id), () => sfx('happy'));
    },
    move(id, isl, siteId) {
      run(L.assignDragon(saveRef.current, id, isl, siteId, Date.now()), (r) => {
        sfx('place');
        const d = L.dragonById(r.save, id);
        if (d) toast(siteId ? `${d.name} moved to a new home!` : `${d.name} is relaxing in the meadow.`, 'good');
      });
    },
    visit(id) {
      const d = L.dragonById(saveRef.current, id);
      if (!d) return;
      const target = d.home?.island ?? 'lost';
      setPanel(null);
      const go = () => {
        const p = worldRef.current?.dragonScreen(id);
        if (d.home) worldRef.current?.focus(d.home.site);
        else worldRef.current?.focus(islandById('lost').home);
        void p;
      };
      if (target !== saveRef.current.island) sail(target, go);
      else go();
    },
    photo(id, dataUrl) {
      commit(L.savePhoto(saveRef.current, dataUrl));
      sfx('photo');
      const d = L.dragonById(saveRef.current, id);
      toast(`Snap! A photo of ${d?.name ?? 'your dragon'} is in your album.`, 'good');
    },
  };

  // ---- eggs & hatching ------------------------------------------------------------------------------
  function openHatch(nest: number) {
    setPanel(null);
    setHatch({ nest, hatched: null, isNew: false });
    sfx('open');
  }

  const tendEgg = (nest: number, points: number) => {
    unlockAudio();
    const s = saveRef.current;
    const before = s.nests[nest]?.warmth ?? 0;
    const r = L.tendEgg(s, nest, points);
    if (!r.ok) return;
    commit(r.save, r.step === L.hatchStep(before).step && r.warmth < 100);
    if (L.hatchStep(before).step !== r.step || r.warmth >= 100) sfx('crack');
    else if (Math.floor(before / 5) !== Math.floor(r.warmth / 5)) sfx('eggTap');
  };

  const doHatch = (nest: number) => {
    const r = L.hatch(saveRef.current, nest, Date.now());
    if (!r.ok) {
      explain(r);
      setHatch(null);
      return;
    }
    commit(r.save);
    const sp = SPECIES_BY_ID.get(r.dragon.species)!;
    sfx(sp.rarity === 'legendary' || sp.rarity === 'epic' ? 'legendary' : 'hatch');
    soundRef.current?.chirp(1.5, true);
    setHatch({ nest, hatched: r.dragon, isNew: r.isNew });
    // stories wait until the dragon has its name
    const evs = r.events.filter((e) => e.type !== 'story');
    handleEvents(evs, r.save);
    for (const e of r.events) if (e.type === 'story') window.setTimeout(() => queueStory(e.id), 50);
  };

  const finishNaming = (name: string) => {
    if (!naming) return;
    const r = L.renameDragon(saveRef.current, naming.id, name);
    if (r.ok) commit(r.save);
    const d = L.dragonById(saveRef.current, naming.id);
    setNaming(null);
    if (hatch) {
      setHatch(null);
      if (d) {
        toast(d.home ? `${d.name} moved into a habitat!` : `Hello, ${d.name}! Build a ${HABITAT_BY_TYPE.get(elementOf(SPECIES_BY_ID.get(d.species)!.element).habitat)!.name} so ${d.name} has a home.`, 'good');
        window.setTimeout(() => worldRef.current?.dragonReact(d.id, 'jump'), 300);
        if (d.home) worldRef.current?.focus(d.home.site);
        else worldRef.current?.focus(islandById('lost').home);
      }
    }
    sfx('happy');
  };

  // ---- wishes ---------------------------------------------------------------------------------------
  function openWish() {
    const w = saveRef.current.wish;
    if (!w) return;
    setPanel({ type: 'wish' });
    const p = worldRef.current?.dragonXY(w.dragon);
    if (p) {
      worldRef.current?.focus(p);
      window.setTimeout(() => worldRef.current?.keepVisible(p, panelInset(false)), calm ? 0 : 500);
    }
    sfx('open');
  }

  function wishGranted(id: string, friend?: string, splash = false) {
    sfx('magic');
    const d = L.dragonById(saveRef.current, id);
    worldRef.current?.wishFx(id);
    if (friend) {
      worldRef.current?.dragonReact(id, 'happy');
      worldRef.current?.visitFriend(friend, id);
    } else if (!splash) worldRef.current?.dragonReact(id, 'dance');
    soundRef.current?.chirp(1.3, true);
    toast(`${d?.name ?? 'Your dragon'}’s wish came true!`, 'good', { gold: L.WISH_GOLD });
  }

  // ---- decorating -----------------------------------------------------------------------------------
  const enterDecor = () => {
    if (!L.canDecorate(saveRef.current)) {
      toast('Restore the castle to start decorating!', 'info');
      return;
    }
    setPanel(null);
    setMode('decor');
    setUndo([]);
    setDecorSel(null);
    queueStory('tip-decor');
  };

  const findSpot = (x: number, y: number, id = '') => {
    const s = saveRef.current;
    for (let r = 0; r < 260; r += 18) {
      for (let a = 0; a < Math.PI * 2; a += r ? 12 / r : 7) {
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r * 0.7;
        if (L.isOpenLand(s, island, px, py, 12, id)) return { x: px, y: py };
      }
    }
    return null;
  };

  const decorActions = {
    pick(type: string) {
      const c = worldRef.current?.centre() ?? { x: 800, y: 600 };
      const spot = findSpot(c.x, c.y);
      if (!spot) {
        explain({ ok: false, reason: 'space' });
        return;
      }
      run(L.placeDecor(saveRef.current, island, type, spot.x, spot.y), (r) => {
        sfx('place');
        setDecorSel(r.decor.id);
        setUndo((u) => [...u.slice(-29), { op: 'place', id: r.decor.id }]);
        worldRef.current?.burst(spot.x, spot.y - 20, 'sparkle', 8, '#FFF6C2');
      });
    },
    drop(id: string, x: number, y: number) {
      const d = saveRef.current.islands[island].decor.find((o) => o.id === id);
      if (!d) return;
      run(L.moveDecor(saveRef.current, island, id, x, y), () => {
        sfx('place');
        setUndo((u) => [...u.slice(-29), { op: 'move', id, x: d.x, y: d.y }]);
      });
    },
    color() {
      const d = saveRef.current.islands[island].decor.find((o) => o.id === decorSel);
      if (!d) return;
      run(L.editDecor(saveRef.current, island, d.id, { color: d.color + 1 }), () => {
        sfx('tap');
        setUndo((u) => [...u.slice(-29), { op: 'color', id: d.id, color: d.color }]);
      });
    },
    flip() {
      const d = saveRef.current.islands[island].decor.find((o) => o.id === decorSel);
      if (!d) return;
      run(L.editDecor(saveRef.current, island, d.id, { flip: !d.flip }), () => {
        sfx('tap');
        setUndo((u) => [...u.slice(-29), { op: 'flip', id: d.id, flip: d.flip }]);
      });
    },
    remove() {
      if (!decorSel) return;
      run(L.removeDecor(saveRef.current, island, decorSel), (r) => {
        sfx('remove');
        setUndo((u) => [...u.slice(-29), { op: 'remove', decor: r.removed }]);
        setDecorSel(null);
        toast(`Removed. You got everything back. Tap Undo to bring it back.`, 'info');
      });
    },
    undo() {
      const last = undo[undo.length - 1];
      if (!last) return;
      setUndo((u) => u.slice(0, -1));
      const s = saveRef.current;
      let r: L.Result | null = null;
      if (last.op === 'place') {
        r = L.removeDecor(s, island, last.id);
        setDecorSel(null);
      } else if (last.op === 'move') r = L.moveDecor(s, island, last.id, last.x, last.y);
      else if (last.op === 'remove') {
        r = L.restoreDecor(s, island, last.decor);
        setDecorSel(last.decor.id);
      } else if (last.op === 'color') r = L.editDecor(s, island, last.id, { color: last.color });
      else if (last.op === 'flip') r = L.editDecor(s, island, last.id, { flip: last.flip });
      if (r) run(r, () => sfx('remove'));
    },
    done() {
      setMode('normal');
      setDecorSel(null);
      setUndo([]);
      sfx('close');
    },
  };
  dropRef.current = decorActions.drop;

  // ---- travel -------------------------------------------------------------------------------------
  function sail(target: IslandId, after?: () => void) {
    if (!L.islandUnlocked(saveRef.current, target)) {
      toast('The Harbour isn’t ready for that trip yet.', 'info');
      return;
    }
    setPanel(null);
    setSailing(target);
    sfx('sail');
    window.setTimeout(
      () => {
        run(L.travel(saveRef.current, target), () => undefined);
        setSailing(null);
        after?.();
      },
      calm ? 250 : 1400,
    );
  }

  // ---- quests --------------------------------------------------------------------------------------
  const claim = (id: string) => {
    run(L.claimQuest(saveRef.current, id), (r) => {
      sfx('quest');
      if (r.quest.reward.bag) {
        const c = worldRef.current?.centre();
        if (c) worldRef.current?.collectFx(c.x, c.y, r.quest.reward.bag);
      }
      toast(`Quest complete: ${r.quest.title}!`, 'good', r.quest.reward.bag);
    });
  };

  const goQuest = (id: string) => {
    const q = QUEST_BY_ID.get(id);
    if (!q) return;
    setPanel(null);
    const target = q.island ?? 'lost';
    const go = () => q.focus && worldRef.current?.focus(q.focus);
    if (target !== saveRef.current.island) sail(target, go);
    else go();
  };

  // ---- HUD buttons -----------------------------------------------------------------------------------
  const onButton = (b: 'book' | 'hatchery' | 'decor' | 'map' | 'quests' | 'settings') => {
    unlockAudio();
    sfx('open');
    if (b === 'decor') return enterDecor();
    if (b === 'hatchery') {
      const s = saveRef.current;
      if (L.buildingLevel(s, 'hatchery') === 0) {
        if (s.nests[0]) return openHatch(0);
        setPanel({ type: 'hatchery' });
        return;
      }
      setPanel({ type: 'hatchery' });
      return;
    }
    if (b === 'book') return setPanel({ type: 'book' });
    if (b === 'map') return setPanel({ type: 'map' });
    if (b === 'quests') return setPanel({ type: 'quests' });
    setPanel({ type: 'settings' });
  };

  const closePanel = () => {
    sfx('close');
    setPanel(null);
  };

  const story = stories[0];
  const closeStory = () => {
    const id = stories[0];
    setStories((s) => s.slice(1));
    if (id) commit(L.markStory(saveRef.current, id));
    sfx('tap');
    unlockAudio();
  };

  // dev helpers
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__ldi = {
      get save() {
        return saveRef.current;
      },
      give(bag: Bag) {
        const s = saveRef.current;
        const res = { ...s.res };
        for (const [k, v] of Object.entries(bag) as [ResourceId, number][]) res[k] = (res[k] ?? 0) + v;
        commit({ ...s, res });
      },
      world: () => worldRef.current?.debugInfo(),
      dragon: (id: string) => worldRef.current?.dragonState(id),
      /** Apply any rule from engine/logic, e.g. __ldi.act((s, L, now) => L.upgradeSite(s, 'lost', 'castle', now)) */
      act(fn: (s: LdiSave, l: typeof L, now: number) => L.Result) {
        const r = fn(saveRef.current, L, Date.now());
        if (r.ok) {
          commit(r.save);
          handleEvents(r.events, r.save);
        }
        return r.ok ? 'ok' : r;
      },
      focus: (id: string) => worldRef.current?.focus(id),
      /** Jump the island's clock to the start of evening (true) or morning (false). */
      evening: (on = true) => worldRef.current?.jumpToEvening(on),
      /** Make a dragon wish for something now. */
      wish: () => commit(L.refreshWish({ ...saveRef.current, wish: null, wishAt: 1, quests: [...new Set([...saveRef.current.quests, 'feed1'])] }, Date.now())),
      perf() {
        const w = worldRef.current;
        if (!w) return null;
        const t0 = performance.now();
        for (let i = 0; i < 20; i++) w.render();
        return (performance.now() - t0) / 20;
      },
    };
  }, [commit, handleEvents]);

  const selectedDecor = decorSel ? (save.islands[island].decor.find((d) => d.id === decorSel) ?? null) : null;
  const overlay = !!hatch || !!naming || !!story || !!sailing;
  const namingDragon = naming ? L.dragonById(save, naming.id) : null;
  // The Hatchery panel doubles as the Hatchery building's panel, so it carries the upgrade box too
  // (when the Hatchery is on the island being shown and its land is open).
  const hatcherySite = islandById(island).sites.find((x) => x.kind === 'building' && x.building === 'hatchery' && save.islands[island].regions.includes(x.region));

  return (
    <div ref={rootRef} className="lost-dragon-island" data-mode={mode} data-calm={calm ? 'true' : undefined} onPointerDownCapture={unlockAudio} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="ldi-canvas" role="application" aria-label={`${islandById(island).name}. Drag to look around, pinch to zoom, tap places and dragons.`} />
      <div ref={probeRef} className="ldi-safe-probe" aria-hidden="true" />

      {mode === 'normal' && <Hud ref={hudRef} save={save} onButton={onButton} onWish={openWish} ready={ready} onCollectAll={collectEverything} onZoom={(d) => worldRef.current?.zoomBy(d > 0 ? 1.25 : 0.8)} />}

      {mode === 'decor' && (
        <DecorTray
          save={save}
          island={island}
          selected={selectedDecor}
          canUndo={undo.length > 0}
          onPick={decorActions.pick}
          onUndo={decorActions.undo}
          onDone={decorActions.done}
          onColor={decorActions.color}
          onFlip={decorActions.flip}
          onRemove={decorActions.remove}
        />
      )}
      {mode === 'move' && (
        <div className="ldi-banner">
          <Icon name="move" size={22} /> Tap an empty plot to move the habitat
          <Btn
            small
            kind="soft"
            onClick={() => {
              setMode('normal');
              setMoveFrom(null);
            }}
          >
            Cancel
          </Btn>
        </div>
      )}

      <ArtPaused.Provider value={paused}>
      {panel?.type === 'site' && <SitePanel save={save} island={island} siteId={panel.id} now={now} actions={siteActions} onClose={closePanel} />}
      {panel?.type === 'dragon' && <DragonPanel save={save} id={panel.id} actions={dragonActions} onClose={closePanel} calm={calm} />}
      {panel?.type === 'hatchery' && (
        <HatcheryPanel
          save={save}
          onClose={closePanel}
          onPlace={(eggId) => run(L.placeEgg(saveRef.current, eggId), () => sfx('egg'))}
          onWarm={(n) => openHatch(n)}
          onFind={(el: ElementId) =>
            run(L.findEgg(saveRef.current, el), () => {
              sfx('magic');
            })
          }
          upgrade={hatcherySite && <UpgradeBox save={save} island={island} site={hatcherySite} onUpgrade={(h) => siteActions.upgrade(hatcherySite.id, h)} />}
        />
      )}
      {panel?.type === 'wish' && save.wish && (
        <WishPanel
          key={`${save.wish.dragon}${save.wish.kind}`}
          save={save}
          calm={calm}
          onClose={closePanel}
          onFeed={(id, food) => dragonActions.feed(id, food)}
          onGrant={(friend) => {
            const splash = saveRef.current.wish?.kind === 'splash';
            run(L.grantWish(saveRef.current, Date.now()), (r) => {
              setPanel(null);
              wishGranted(r.dragon, friend, splash);
            });
          }}
          onLater={() => {
            commit(L.skipWish(saveRef.current, Date.now()));
            closePanel();
          }}
          onNote={(i) => soundRef.current?.sing(i)}
          onTap={(kind) => {
            sfx(kind === 'splash' ? 'food' : 'happy');
            const who = saveRef.current.wish?.dragon;
            if (!who) return;
            if (kind === 'cuddle') {
              worldRef.current?.dragonReact(who, 'pet');
              return;
            }
            // the first splash sends the dragon off to the pool, and we watch it go
            const pool = worldRef.current?.visitPool(who);
            if (pool) worldRef.current?.keepVisible(pool, panelInset(false));
          }}
        />
      )}
      {panel?.type === 'book' && <BookPanel save={save} onClose={closePanel} focus={panel.focus} onOpenDragon={(id) => setPanel({ type: 'dragon', id })} />}
      {panel?.type === 'quests' && <QuestPanel save={save} onClose={closePanel} onClaim={claim} onGo={goQuest} />}
      {panel?.type === 'map' && <MapPanel save={save} onClose={closePanel} onSail={(id) => sail(id)} />}
      {panel?.type === 'settings' && (
        <SettingsPanel
          save={save}
          hubMusic={hub.musicEnabled}
          hubSound={hub.soundEnabled}
          calm={calm}
          onClose={closePanel}
          onMusic={(v) => commit({ ...saveRef.current, musicOn: v })}
          onSound={(v) => commit({ ...saveRef.current, soundOn: v })}
          onEvenings={(v) => commit({ ...saveRef.current, evenings: v })}
          onStory={() => {
            setPanel(null);
            setStories((s) => ['intro', ...s.filter((x) => x !== 'intro')]);
            commit({ ...saveRef.current, stories: saveRef.current.stories.filter((x) => x !== 'intro') });
          }}
        />
      )}

      {hatch && !naming && (
        <HatchScene
          save={save}
          nest={hatch.nest}
          calm={calm}
          hatched={hatch.hatched}
          isNew={hatch.isNew}
          onTend={(p) => tendEgg(hatch.nest, p)}
          onRest={flush}
          onNote={(i) => soundRef.current?.sing(i)}
          onHatch={() => doHatch(hatch.nest)}
          onDone={() => hatch.hatched && setNaming({ id: hatch.hatched.id, title: 'Name your dragon' })}
          onClose={() => {
            sfx('close');
            setHatch(null);
          }}
        />
      )}
      {naming && namingDragon && <NameKeyboard title={naming.title} initial={namingDragon.name} ideas={SPECIES_BY_ID.get(namingDragon.species)!.names} onDone={finishNaming} />}

      </ArtPaused.Provider>
      {sailing && (
        <div className="ldi-sail" aria-live="polite">
          <div className="ldi-sail__boat">
            <Icon name="boat" size={90} />
          </div>
          <p>
            {islandById(sailing).theme.floating ? 'Flying' : 'Sailing'} to {islandById(sailing).name}...
          </p>
        </div>
      )}

      {story && !hatch && !naming && !sailing && <StoryCard id={story} onClose={closeStory} calm={calm} />}

      {!overlay && (
        <div className="ldi-toasts" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`ldi-toast ldi-toast--${t.kind}`}>
              <span>{t.text}</span>
              {t.bag && <CostList cost={t.bag} small />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
