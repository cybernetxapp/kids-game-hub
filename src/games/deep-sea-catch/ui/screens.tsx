import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { CATEGORIES, isCosmetic, isGearSlot, itemById, itemPlace, itemsFor, maxLevel, type Category, type ItemDef } from '../data/equipment';
import { FISH, type FishDef } from '../data/fish';
import { RARITY, type Rarity } from '../data/rarity';
import { ALL_ZONES, PLACES, placeById, placeOfZone } from '../data/places';
import { aOr, describeWish } from '../data/wishes';
import { formatDepth, inZone, type PlaceId, type ZoneDef } from '../data/zones';
import type { PromptState } from '../engine/GameEngine';
import type { Loadout } from '../engine/loadout';
import { discoveredCount, gearOf, nextPrice, ownedLevel, zoneComplete, type DeepSeaSave, type Reward } from '../progress/save';
import { fishPicture } from '../render/fishArt';
import {
  ArrowIcon,
  BackIcon,
  BookIcon,
  CheckIcon,
  CloseIcon,
  CoinIcon,
  DepthIcon,
  FishIcon,
  GearIcon,
  HomeIcon,
  HookIcon,
  ListIcon,
  LockIcon,
  MapIcon,
  PlayIcon,
  ReelIcon,
  ShopIcon,
  SonarIcon,
  StarIcon,
  TackleIcon,
  TankIcon,
} from './icons';
import { ItemArt } from './ItemArt';
import { PROPS, PropPicture } from './voyage';

const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');

export function Coins({ value, big }: { value: number; big?: boolean }) {
  return (
    <span className={`dsc-coins${big ? ' dsc-coins--big' : ''}`} aria-label={`${fmt(value)} Shell Coins`}>
      <CoinIcon size={big ? 28 : 22} />
      <b>{fmt(value)}</b>
    </span>
  );
}

export function RarityBadge({ rarity, small }: { rarity: Rarity; small?: boolean }) {
  const r = RARITY[rarity];
  return (
    <span className={`dsc-rarity dsc-rarity--${rarity}${small ? ' dsc-rarity--small' : ''}`} style={{ '--rc': r.color, '--rd': r.dark } as CSSProperties}>
      <span className="dsc-rarity__stars" aria-hidden="true">
        {Array.from({ length: r.stars }, (_, i) => (
          <StarIcon key={i} size={small ? 9 : 11} />
        ))}
      </span>
      {r.label}
    </span>
  );
}

function Logo() {
  return (
    <h1 className="dsc-logo">
      <span className="dsc-logo__deep">Deep Sea</span>
      <span className="dsc-logo__catch">
        Catch
        <svg viewBox="0 0 40 40" width="0.9em" height="0.9em" aria-hidden="true">
          <path d="M24 3v19a8 8 0 11-16 0v-4l5 4" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </h1>
  );
}

// ---------------------------------------------------------------------------------------
// Main menu
// ---------------------------------------------------------------------------------------

export function MainMenu(props: {
  save: DeepSeaSave;
  nickname: string;
  emoji: string;
  onPlay(): void;
  onShop(): void;
  onBook(): void;
  onGear(): void;
  onTank(): void;
  onSettings(): void;
}) {
  const { save } = props;
  return (
    <div className="dsc-screen dsc-menu">
      <div className="dsc-menu__top">
        <Logo />
        <p className="dsc-menu__hi">
          <span aria-hidden="true">{props.emoji}</span> Ahoy, {props.nickname}!
        </p>
      </div>
      <div className="dsc-menu__stats">
        <Coins value={save.coins} big />
        <span className="dsc-chip">
          <DepthIcon size={18} /> Best {formatDepth(save.bestDepth)}
        </span>
        <span className="dsc-chip">
          <FishIcon size={18} /> {discoveredCount(save)} / {FISH.length} fish
        </span>
      </div>
      <div className="dsc-menu__bottom">
        <button type="button" className="dsc-btn dsc-btn--play" onClick={props.onPlay}>
          <PlayIcon size={34} /> Play
        </button>
        <div className="dsc-menu__row">
          <button type="button" className="dsc-btn dsc-btn--light" onClick={props.onShop}>
            <ShopIcon /> Shop
          </button>
          <button type="button" className="dsc-btn dsc-btn--light" onClick={props.onBook}>
            <BookIcon /> Fish Book
          </button>
          <button type="button" className="dsc-btn dsc-btn--light" onClick={props.onTank}>
            <TankIcon /> Aquarium
          </button>
          <button type="button" className="dsc-btn dsc-btn--light" onClick={props.onGear}>
            <TackleIcon /> Gear
          </button>
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon" onClick={props.onSettings} aria-label="Settings">
            <GearIcon />
          </button>
        </div>
        {save.easyMode && <p className="dsc-menu__easy">🐢 Easy Mode is on</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// At the boat, ready to drop the line
// ---------------------------------------------------------------------------------------

export function BoatScreen(props: {
  save: DeepSeaSave;
  loadout: Loadout;
  onDrop(): void;
  onMenu(): void;
  onShop(): void;
  onBook(): void;
  onGear(): void;
  onMap(): void;
  onWishes(): void;
  onTank(): void;
  onClue(id: string): void;
}) {
  const { save, loadout } = props;
  const place = placeById(save.place);
  const zones = place.world.zones.filter((z) => z.top < loadout.maxDepthM);
  const lineDepth = itemById(gearOf(save).line)?.depth ?? 100;
  const nextLine = itemsFor('line', save.place).find((i) => (i.depth ?? 0) > lineDepth);
  const clue = save.clue ? FISH.find((f) => f.id === save.clue) : undefined;
  const placesOpen = PLACES.filter((p) => save.mapPieces >= p.pieces).length;
  const canAffordNext = nextLine && save.coins >= nextLine.price && !save.owned[nextLine.id];
  return (
    <div className="dsc-screen dsc-boat">
      <div className="dsc-boat__top">
        <Coins value={save.coins} big />
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--small" onClick={props.onMenu} aria-label="Main menu">
          <HomeIcon /> Menu
        </button>
      </div>
      <div className="dsc-boat__info" aria-live="polite">
        <span className="dsc-chip">
          <DepthIcon size={18} /> {place.name}, down to {formatDepth(loadout.maxDepthM)}
        </span>
        <span className="dsc-boat__zones" aria-label={`Zones you can reach: ${zones.map((z) => z.name).join(', ')}`}>
          {place.world.zones.map((z) => (
            <i key={z.id} className={z.top < loadout.maxDepthM ? 'on' : ''} style={{ '--zc': z.accent } as CSSProperties} title={z.name} />
          ))}
        </span>
        {canAffordNext && (
          <button type="button" className="dsc-hint" onClick={props.onShop}>
            ✨ You can buy the {nextLine!.name}!
          </button>
        )}
      </div>
      <div className="dsc-boat__left">
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--small" onClick={props.onWishes} aria-label="Captain Pip's wish list">
          <ListIcon /> Wishes
          <span className="dsc-minidots" aria-hidden="true">
            {save.wishes.map((w, i) => (
              <i key={i} style={{ '--p': w.have / (describeWish(w.key)?.goal ?? 1) } as CSSProperties} />
            ))}
          </span>
        </button>
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--small" onClick={props.onMap} aria-label="Map of places to sail">
          <MapIcon /> Map
          <small>
            {placesOpen}/{PLACES.length}
          </small>
        </button>
        {clue && (
          <button type="button" className="dsc-clue" onClick={() => props.onClue(clue.id)} aria-label={`Clue: a mystery fish around ${formatDepth(clue.min)} to ${formatDepth(clue.max)}`}>
            <img src={fishPicture(clue, 110, true)} alt="" draggable={false} />
            <span>
              Clue!
              {placeOfZone(clue.zone).id !== save.place && <small>{placeOfZone(clue.zone).name}</small>}
              <small>
                {formatDepth(clue.min)}–{formatDepth(clue.max)}
              </small>
            </span>
          </button>
        )}
      </div>
      <div className="dsc-boat__bottom">
        <div className="dsc-boat__side">
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--side" onClick={props.onShop}>
            <ShopIcon /> Shop
          </button>
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon" onClick={props.onTank} aria-label="My Aquarium">
            <TankIcon />
          </button>
        </div>
        <button type="button" className="dsc-btn dsc-btn--drop" onClick={props.onDrop}>
          <HookIcon size={34} /> Drop Line
        </button>
        <div className="dsc-boat__side">
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon" onClick={props.onBook} aria-label="Fish Book">
            <BookIcon />
          </button>
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon" onClick={props.onGear} aria-label="My gear">
            <TackleIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Dive controls
// ---------------------------------------------------------------------------------------

export function DiveControls(props: {
  prompt: PromptState;
  hasSonar: boolean;
  onSteer(dir: -1 | 1, down: boolean): void;
  onHook(): void;
  onReel(): void;
  onSonar(): void;
}) {
  const { prompt } = props;
  const diving = prompt.phase === 'falling' || prompt.phase === 'bottom';
  const target = diving ? prompt.target : null;
  const hold = (dir: -1 | 1) => ({
    onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => {
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        /* ignore */
      }
      props.onSteer(dir, true);
    },
    onPointerUp: () => props.onSteer(dir, false),
    onPointerCancel: () => props.onSteer(dir, false),
    onLostPointerCapture: () => props.onSteer(dir, false),
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
  });
  return (
    <div className="dsc-controls">
      {diving && (
        <>
          <button type="button" className="dsc-steer dsc-steer--left" aria-label="Steer left" {...hold(-1)}>
            <ArrowIcon dir="left" size={44} />
          </button>
          <button type="button" className="dsc-steer dsc-steer--right" aria-label="Steer right" {...hold(1)}>
            <ArrowIcon dir="right" size={44} />
          </button>
        </>
      )}
      <div className="dsc-controls__mid">
        {target && !target.tooBig && (
          <button
            type="button"
            className="dsc-btn dsc-btn--hook"
            style={{ '--rc': RARITY[target.rarity].color } as CSSProperties}
            onPointerDown={(e) => {
              e.preventDefault();
              props.onHook();
            }}
            onClick={(e) => {
              // keyboard activation
              if (e.detail === 0) props.onHook();
            }}
          >
            <HookIcon size={36} />
            <span>
              HOOK!
              <small>
                {target.name} · {RARITY[target.rarity].label}
              </small>
            </span>
          </button>
        )}
        {target && target.tooBig && (
          <div className="dsc-toobig" role="status">
            Too big for your rod! <small>A stronger rod from the shop can land it.</small>
          </div>
        )}
        {prompt.phase === 'reeling' && <div className="dsc-reeling">Reeling in…</div>}
      </div>
      {/* Reel In has its own corner, never where HOOK appears, so a late tap can't end the dive by mistake. */}
      {diving && (
        <button type="button" className={`dsc-btn dsc-btn--reel${prompt.atBottom ? ' dsc-btn--pulse' : ''}`} onClick={props.onReel} aria-label="Reel in the line">
          <ReelIcon size={26} /> <span>Reel in</span>
        </button>
      )}
      {diving && props.hasSonar && (
        <button type="button" className="dsc-btn dsc-btn--sonar" onClick={props.onSonar} disabled={prompt.sonarLeft <= 0} aria-label={`Sonar, ${prompt.sonarLeft} left`}>
          <SonarIcon size={28} />
          <span className="dsc-badge">{prompt.sonarLeft}</span>
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Catch result
// ---------------------------------------------------------------------------------------

export function ResultOverlay(props: { reward: Reward; /** Shown before: skip the count-up and fanfare. */ seen?: boolean; coins: number; reducedMotion: boolean; onContinue(): void; onBook(): void; onMap(): void; onCoins(): void; onDiscover(): void }) {
  const { reward } = props;
  const fish = reward.fish;
  const r = fish ? RARITY[fish.rarity] : null;
  const pic = useMemo(() => (fish ? fishPicture(fish, 360) : ''), [fish]);
  const [seen] = useState(!!props.seen);
  const [shown, setShown] = useState(props.reducedMotion || seen ? reward.total : 0);
  // Ready for a keyboard, without scrolling a long card past the fish.
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => next.current?.focus({ preventScroll: true }), []);
  const cb = useRef(props);
  cb.current = props;
  useEffect(() => {
    if (seen) return;
    if (reward.isNewSpecies) cb.current.onDiscover();
    if (props.reducedMotion) return;
    let raf = 0;
    const start = performance.now() + 600;
    const dur = Math.min(1600, 500 + reward.total * 2);
    let played = false;
    const tick = (now: number) => {
      const u = Math.max(0, Math.min(1, (now - start) / dur));
      if (u > 0 && !played) {
        played = true;
        cb.current.onCoins();
      }
      setShown(Math.round(reward.total * (1 - Math.pow(1 - u, 3))));
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reward, props.reducedMotion, seen]);

  const tier = fish ? fish.rarity : 'none';
  return (
    <div className={`dsc-overlay dsc-result dsc-result--${tier}`} role="dialog" aria-modal="true" aria-labelledby="dsc-result-title">
      <div className="dsc-result__card">
        {fish && <div className="dsc-result__rays" aria-hidden="true" />}
        <div className="dsc-result__hero">
        {fish ? (
          <>
            <div className="dsc-result__pic" style={{ '--rc': r!.color } as CSSProperties}>
              {pic ? <img src={pic} alt="" draggable={false} /> : <FishIcon size={120} />}
              {reward.isNewSpecies && (
                <div className="dsc-result__ribbon" aria-hidden="true">
                  NEW FISH!
                </div>
              )}
              {r!.stars >= 4 && (
                <div className="dsc-result__sparkles" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} style={{ '--i': i } as CSSProperties} />
                  ))}
                </div>
              )}
            </div>
            <h2 id="dsc-result-title" className="dsc-result__name">
              {reward.isNewSpecies ? 'You discovered' : 'You caught'} {aOr(fish.name).split(' ')[0]}{' '}
              <b>{fish.name}</b>!
            </h2>
            <div className="dsc-result__meta">
              <RarityBadge rarity={fish.rarity} />
              <span className="dsc-chip dsc-chip--dark">
                <DepthIcon size={16} /> Caught at {formatDepth(reward.depth)}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="dsc-result__pic dsc-result__pic--empty">
              <ReelIcon size={90} />
            </div>
            <h2 id="dsc-result-title" className="dsc-result__name">
              No fish this time, but you explored to <b>{formatDepth(reward.depth)}</b>!
            </h2>
          </>
        )}
        </div>
        <div className="dsc-result__info">
        <ul className="dsc-result__lines">
          {reward.lines.map((l, i) => (
            <li key={i} className={`dsc-line dsc-line--${l.kind}`} style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
              <span>{l.label}</span>
              <b>+{fmt(l.coins)}</b>
            </li>
          ))}
        </ul>
        {reward.newRecord && <p className="dsc-result__record">★ New depth record: {formatDepth(reward.maxDepth)}!</p>}
        {(reward.pearls > 0 || reward.maps > 0 || reward.clue) && (
          <div className="dsc-finds">
            {reward.pearls > 0 && (
              <span>
                <PropPicture draw={PROPS.clam} size={46} /> {reward.pearls === 1 ? 'A pearl!' : `${reward.pearls} pearls!`}
              </span>
            )}
            {reward.maps > 0 && (
              <span>
                <PropPicture draw={PROPS.mapPiece} size={46} /> A map piece!
              </span>
            )}
            {reward.clue && (
              <span>
                <img src={fishPicture(reward.clue, 110, true)} alt="" draggable={false} />
                Clue: look around {formatDepth(reward.clue.min)}–{formatDepth(reward.clue.max)} in {inZone(ALL_ZONES.find((z) => z.id === reward.clue!.zone)!)}
              </span>
            )}
          </div>
        )}
        {reward.newPlace && (
          <button type="button" className="dsc-hint" onClick={props.onMap}>
            The map is finished! Sail to {reward.newPlace.name}
          </button>
        )}
        {reward.newZones.length > 0 && (
          <p className="dsc-result__zone">
            🌊 New zone: {reward.newZones.map((z: ZoneDef) => z.name).join(', ')}
          </p>
        )}
        <div className="dsc-result__total">
          <span>
            +{fmt(shown)} <CoinIcon size={26} />
          </span>
          <small>
            You have <b>{fmt(props.coins)}</b> Shell Coins
          </small>
        </div>
        <div className="dsc-result__actions">
          <button ref={next} type="button" className="dsc-btn dsc-btn--play" onClick={props.onContinue}>
            <HookIcon size={30} /> Continue Fishing
          </button>
          {fish && (
            <button type="button" className="dsc-btn dsc-btn--light dsc-btn--small" onClick={props.onBook}>
              <BookIcon /> Fish Book
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Shop & gear
// ---------------------------------------------------------------------------------------

function PanelHeader(props: { title: string; coins: number; onClose(): void; children?: React.ReactNode }) {
  return (
    <header className="dsc-panel__head">
      <h2 className="dsc-panel__title">{props.title}</h2>
      {props.children}
      <Coins value={props.coins} />
      <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon dsc-btn--small" onClick={props.onClose} aria-label="Close">
        <CloseIcon />
      </button>
    </header>
  );
}

function LevelPips({ level, max }: { level: number; max: number }) {
  if (max <= 1) return null;
  return (
    <span className="dsc-pips" aria-label={`Level ${level} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < level ? 'on' : ''} />
      ))}
    </span>
  );
}

export function ShopPanel(props: {
  save: DeepSeaSave;
  mode: 'shop' | 'gear';
  loadout: Loadout;
  onBuy(id: string): void;
  onEquip(id: string): void;
  onClose(): void;
  flashId: string | null;
}) {
  const { save, mode } = props;
  const [cat, setCat] = useState<Category>('line');
  const list = itemsFor(cat, save.place).filter((i) => mode === 'shop' || ownedLevel(save, i.id) > 0);
  const place = placeById(save.place);
  const catInfo = CATEGORIES.find((c) => c.id === cat)!;
  const L = props.loadout;
  return (
    <div className="dsc-overlay dsc-panel dsc-shop" role="dialog" aria-modal="true" aria-label={mode === 'shop' ? 'Tackle Shop' : 'My Gear'}>
      <PanelHeader title={mode === 'shop' ? (place.id === 'ocean' ? 'Tackle Shop' : `${place.name} Shop`) : 'My Gear'} coins={save.coins} onClose={props.onClose} />
      {mode === 'gear' && (
        <div className="dsc-stats">
          <span>
            <DepthIcon size={16} /> Dives to <b>{formatDepth(L.maxDepthM)}</b>
          </span>
          <span>
            Lands <b>{['', 'small', 'medium', 'large', 'huge'][L.maxFishSize]}</b> fish
          </span>
          <span>
            Catch range <b>{L.catchRadius.toFixed(1)}</b>
          </span>
          <span>
            Coin bonus <b>+{Math.round(L.coinBonus * 100)}%</b>
          </span>
          {L.shieldHits > 0 && <span>Shields <b>{L.shieldHits}</b></span>}
          {L.sonarUses > 0 && <span>Sonar <b>×{L.sonarUses}</b></span>}
        </div>
      )}
      <nav className="dsc-tabs" aria-label="Categories">
        <span className="dsc-tabs__label">Upgrades</span>
        {CATEGORIES.filter((c) => !c.cosmetic).map((c) => (
          <button key={c.id} type="button" className={`dsc-tab${c.id === cat ? ' is-on' : ''}`} aria-pressed={c.id === cat} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
        <span className="dsc-tabs__label dsc-tabs__label--fun">Just for fun</span>
        {CATEGORIES.filter((c) => c.cosmetic).map((c) => (
          <button key={c.id} type="button" className={`dsc-tab dsc-tab--fun${c.id === cat ? ' is-on' : ''}`} aria-pressed={c.id === cat} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </nav>
      <p className="dsc-shop__blurb">
        {catInfo.cosmetic ? <span className="dsc-tag dsc-tag--fun">Cosmetic</span> : <span className="dsc-tag">Upgrade</span>} {catInfo.blurb}
        {isGearSlot(cat) && place.id !== 'ocean' && ` This gear is only used in ${place.name}.`}
        {isGearSlot(cat) && place.id === 'ocean' && PLACES.some((p) => p.id !== 'ocean' && save.mapPieces >= p.pieces) && ' This gear is used in the Open Ocean.'}
      </p>
      <div className="dsc-grid">
        {list.map((item) => (
          <ItemCard key={item.id} item={item} save={save} mode={mode} flash={props.flashId === item.id} onBuy={props.onBuy} onEquip={props.onEquip} />
        ))}
        {list.length === 0 && <p className="dsc-empty">Nothing here yet. Visit the shop!</p>}
      </div>
    </div>
  );
}

function ItemCard(props: { item: ItemDef; save: DeepSeaSave; mode: 'shop' | 'gear'; flash: boolean; onBuy(id: string): void; onEquip(id: string): void }) {
  const { item, save } = props;
  const level = ownedLevel(save, item.id);
  const max = maxLevel(item);
  const price = nextPrice(save, item.id);
  const equipped = item.category !== 'gadget' && gearOf(save, itemPlace(item))[item.category as Exclude<Category, 'gadget'>] === item.id;
  const owned = level > 0;
  const canAfford = price !== null && save.coins >= price;
  const effect = item.levelEffects ? item.levelEffects[Math.max(0, Math.min(max - 1, level > 0 ? level - 1 : 0))] : item.effect;
  const nextEffect = item.levelEffects && level > 0 && level < max ? item.levelEffects[level] : null;
  return (
    <article className={`dsc-item${equipped ? ' is-equipped' : ''}${props.flash ? ' is-flash' : ''}${isCosmetic(item) ? ' is-fun' : ''}`}>
      <div className="dsc-item__art">
        <ItemArt item={item} size={68} />
        {equipped && (
          <span className="dsc-item__eq">
            <CheckIcon size={14} /> Equipped
          </span>
        )}
      </div>
      <h3 className="dsc-item__name">
        {item.name}
        <LevelPips level={level} max={max} />
      </h3>
      <p className="dsc-item__desc">{item.description}</p>
      <p className="dsc-item__effect">{item.category === 'gadget' && level === 0 ? item.levelEffects?.[0] : effect}</p>
      {nextEffect && <p className="dsc-item__next">Next: {nextEffect}</p>}
      <div className="dsc-item__act">
        {owned && item.category !== 'gadget' && !equipped && (
          <button type="button" className="dsc-btn dsc-btn--go dsc-btn--small" onClick={() => props.onEquip(item.id)}>
            Equip
          </button>
        )}
        {equipped && <span className="dsc-item__using">Using now</span>}
        {props.mode === 'shop' && price !== null && (
          <button
            type="button"
            className={`dsc-btn dsc-btn--buy dsc-btn--small${canAfford ? '' : ' is-poor'}`}
            onClick={() => props.onBuy(item.id)}
            aria-disabled={!canAfford}
            aria-label={`${owned ? 'Upgrade' : 'Buy'} ${item.name} for ${price} Shell Coins${canAfford ? '' : `. You need ${price - save.coins} more`}`}
          >
            {owned ? 'Upgrade' : 'Buy'} <CoinIcon size={18} /> {fmt(price)}
          </button>
        )}
        {props.mode === 'shop' && price !== null && !canAfford && <span className="dsc-item__need">Need {fmt(price - save.coins)} more</span>}
        {price === null && item.category === 'gadget' && <span className="dsc-item__using">Max level!</span>}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------------------
// Fish book
// ---------------------------------------------------------------------------------------

/** The fish book has a part for each place, and a page for each zone in it. */
export function BookPanel(props: { save: DeepSeaSave; onClose(): void; focus?: string | null }) {
  const { save } = props;
  const focus = FISH.find((f) => f.id === props.focus);
  const [placeId, setPlace] = useState<PlaceId>(() => (focus ? placeOfZone(focus.zone).id : save.place));
  const [zone, setZone] = useState<string>(() => focus?.zone ?? 'all');
  const [open, setOpen] = useState<FishDef | null>(focus ?? null);
  const place = placeById(placeId);
  const inPlace = FISH.filter((f) => place.world.zones.some((z) => z.id === f.zone));
  const list = inPlace.filter((f) => zone === 'all' || f.zone === zone);
  const found = discoveredCount(save);
  return (
    <div className="dsc-overlay dsc-panel dsc-book" role="dialog" aria-modal="true" aria-label="Fish Book">
      <PanelHeader title="Fish Book" coins={save.coins} onClose={props.onClose}>
        <span className="dsc-book__count">
          <b>{found}</b> / {FISH.length} discovered
          <span className="dsc-bar" aria-hidden="true">
            <i style={{ width: `${(found / FISH.length) * 100}%` }} />
          </span>
        </span>
      </PanelHeader>
      <nav className="dsc-tabs dsc-tabs--places" aria-label="Places">
        {PLACES.map((p) => {
          const n = FISH.filter((f) => p.world.zones.some((z) => z.id === f.zone));
          return (
            <button
              key={p.id}
              type="button"
              className={`dsc-tab${placeId === p.id ? ' is-on' : ''}`}
              aria-pressed={placeId === p.id}
              onClick={() => {
                setPlace(p.id);
                setZone('all');
              }}
            >
              {save.mapPieces < p.pieces && <LockIcon size={14} />} {p.name} <small>{n.filter((f) => save.fish[f.id]).length}/{n.length}</small>
            </button>
          );
        })}
      </nav>
      <nav className="dsc-tabs" aria-label="Zones">
        <button type="button" className={`dsc-tab${zone === 'all' ? ' is-on' : ''}`} aria-pressed={zone === 'all'} onClick={() => setZone('all')}>
          All
        </button>
        {place.world.zones.map((z) => {
          const n = inPlace.filter((f) => f.zone === z.id);
          const got = n.filter((f) => save.fish[f.id]).length;
          return (
            <button
              key={z.id}
              type="button"
              className={`dsc-tab${zone === z.id ? ' is-on' : ''}`}
              aria-pressed={zone === z.id}
              style={{ '--zc': z.accent } as CSSProperties}
              onClick={() => setZone(z.id)}
            >
              {!save.zones.includes(z.id) && <LockIcon size={14} />}
              {zoneComplete(save, z) && <span className="dsc-tab__star" role="img" aria-label="All found"><StarIcon size={15} /></span>} {z.name} <small>{got}/{n.length}</small>
            </button>
          );
        })}
      </nav>
      <div className="dsc-grid dsc-grid--fish">
        {list.map((f) => (
          <FishCard key={f.id} fish={f} save={save} onOpen={() => setOpen(f)} />
        ))}
      </div>
      {open && <FishDetail fish={open} save={save} onClose={() => setOpen(null)} />}
    </div>
  );
}

function FishCard({ fish, save, onOpen }: { fish: FishDef; save: DeepSeaSave; onOpen(): void }) {
  const rec = save.fish[fish.id];
  const pic = useMemo(() => fishPicture(fish, 150, !rec), [fish, rec]);
  return (
    <button type="button" className={`dsc-fish${rec ? '' : ' is-unknown'} dsc-fish--${fish.rarity}`} onClick={onOpen} style={{ '--rc': RARITY[fish.rarity].color } as CSSProperties}>
      <span className="dsc-fish__pic">{pic ? <img src={pic} alt="" draggable={false} /> : <FishIcon size={60} />}</span>
      <span className="dsc-fish__name">{rec ? fish.name : '???'}</span>
      <RarityBadge rarity={fish.rarity} small />
      <span className="dsc-fish__depth">
        {formatDepth(fish.min)}–{formatDepth(fish.max)}
      </span>
      {rec && (
        <span className="dsc-fish__rec">
          ×{rec.count} · best <CoinIcon size={13} /> {fmt(rec.bestValue)}
        </span>
      )}
    </button>
  );
}

function FishDetail({ fish, save, onClose }: { fish: FishDef; save: DeepSeaSave; onClose(): void }) {
  const rec = save.fish[fish.id];
  const pic = useMemo(() => fishPicture(fish, 320, !rec), [fish, rec]);
  const zone = ALL_ZONES.find((z) => z.id === fish.zone)!;
  const sizeLabel = ['', 'Small', 'Medium', 'Large', 'Huge'][fish.size];
  return (
    <div className="dsc-overlay dsc-detail" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dsc-detail__card" role="dialog" aria-modal="true" aria-label={rec ? fish.name : 'Undiscovered fish'} style={{ '--rc': RARITY[fish.rarity].color } as CSSProperties}>
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon dsc-btn--small dsc-detail__close" onClick={onClose} aria-label="Close">
          <BackIcon />
        </button>
        <div className="dsc-detail__pic">{pic ? <img src={pic} alt="" draggable={false} /> : null}</div>
        <h3>{rec ? fish.name : '???'}</h3>
        <RarityBadge rarity={fish.rarity} />
        {rec ? (
          <>
            <p className="dsc-detail__fact">{fish.fact}</p>
            <dl className="dsc-detail__stats">
              <div>
                <dt>Caught</dt>
                <dd>×{rec.count}</dd>
              </div>
              <div>
                <dt>Best catch</dt>
                <dd>
                  <CoinIcon size={16} /> {fmt(rec.bestValue)}
                </dd>
              </div>
              <div>
                <dt>Deepest</dt>
                <dd>{formatDepth(rec.bestDepth)}</dd>
              </div>
              <div>
                <dt>Lives</dt>
                <dd>
                  {formatDepth(fish.min)}–{formatDepth(fish.max)}
                </dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{sizeLabel}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="dsc-detail__fact">
            Not found yet! Look for it around <b>{formatDepth(fish.min)}–{formatDepth(fish.max)}</b> in <b>{inZone(zone)}</b>
            {placeOfZone(zone.id).id !== 'ocean' && `, ${placeOfZone(zone.id).name}`}.
            {fish.size >= 3 && ` It's ${sizeLabel.toLowerCase()}, so you'll need a strong rod.`}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Settings & tips
// ---------------------------------------------------------------------------------------

function Switch(props: { label: string; hint: string; checked: boolean; disabled?: boolean; onChange(v: boolean): void }) {
  return (
    <label className={`dsc-switch${props.disabled ? ' is-disabled' : ''}`}>
      <span>
        <b>{props.label}</b>
        <small>{props.hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={props.checked} disabled={props.disabled} onChange={(e) => props.onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

export function SettingsPanel(props: {
  save: DeepSeaSave;
  hubMusic: boolean;
  hubSound: boolean;
  onEasy(v: boolean): void;
  onMusic(v: boolean): void;
  onSound(v: boolean): void;
  onTips(): void;
  onClose(): void;
}) {
  const { save } = props;
  return (
    <div className="dsc-overlay dsc-dim" onPointerDown={(e) => e.target === e.currentTarget && props.onClose()}>
      <div className="dsc-sheet" role="dialog" aria-modal="true" aria-labelledby="dsc-settings-title">
        <h2 id="dsc-settings-title" className="dsc-panel__title">
          Settings
        </h2>
        <Switch label="🐢 Easy Mode" hint="Slower hook, bigger catch range, fewer bumps" checked={save.easyMode} onChange={props.onEasy} />
        <Switch
          label="🎵 Music"
          hint={props.hubMusic ? 'Gentle ocean tunes' : 'Turned off by a grown-up'}
          checked={props.hubMusic && save.musicOn}
          disabled={!props.hubMusic}
          onChange={props.onMusic}
        />
        <Switch
          label="🔊 Sounds"
          hint={props.hubSound ? 'Splashes, bubbles and catches' : 'Turned off by a grown-up'}
          checked={props.hubSound && save.soundOn}
          disabled={!props.hubSound}
          onChange={props.onSound}
        />
        <div className="dsc-sheet__row">
          <button type="button" className="dsc-btn dsc-btn--light dsc-btn--small" onClick={props.onTips}>
            How to play
          </button>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" className="dsc-btn dsc-btn--go" autoFocus onClick={props.onClose}>
            <CheckIcon /> Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function TipsCard({ onClose }: { onClose(): void }) {
  return (
    <div className="dsc-overlay dsc-dim">
      <div className="dsc-sheet dsc-tips" role="dialog" aria-modal="true" aria-labelledby="dsc-tips-title">
        <h2 id="dsc-tips-title" className="dsc-panel__title">
          How to fish
        </h2>
        <ol>
          <li>
            <span className="dsc-tips__icon">
              <HookIcon size={26} />
            </span>
            <span>Tap <b>Drop Line</b> and your hook sinks into the sea.</span>
          </li>
          <li>
            <span className="dsc-tips__icon">
              <ArrowIcon dir="left" size={20} />
              <ArrowIcon dir="right" size={20} />
            </span>
            <span>Steer with the <b>arrows</b>, or <b>drag</b> your finger left and right.</span>
          </li>
          <li>
            <span className="dsc-tips__icon dsc-tips__icon--gold">!</span>
            <span>When a fish you like is close, tap <b>HOOK!</b></span>
          </li>
          <li>
            <span className="dsc-tips__icon">
              <DepthIcon size={24} />
            </span>
            <span>
              Fish near the top are common. <b>Go deeper</b> for rare fish worth lots of Shell Coins!
            </span>
          </li>
          <li>
            <span className="dsc-tips__icon">
              <MapIcon size={24} />
            </span>
            <span>
              Steer into <b>treasure</b> on the way down. Map pieces open new places!
            </span>
          </li>
          <li>
            <span className="dsc-tips__icon">
              <ShopIcon size={24} />
            </span>
            <span>Buy a <b>longer line</b> in the shop to reach new zones.</span>
          </li>
        </ol>
        {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
        <button type="button" className="dsc-btn dsc-btn--play" autoFocus onClick={onClose}>
          Let&apos;s fish!
        </button>
      </div>
    </div>
  );
}

