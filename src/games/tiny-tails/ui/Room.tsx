import { useEffect, useRef } from 'react';
import { FOODS, foodById, isFavourite } from '../data/foods';
import { itemById } from '../data/items';
import { PERSONALITY_INFO, speciesById } from '../data/species';
import { ageText, type PlayKind } from '../engine/actions';
import { formatClock, HOUR } from '../engine/clock';
import { bondLevel, isBedtime } from '../engine/sim';
import { stageStarts } from '../engine/tuning';
import type { CallKind, PetState, TinySave } from '../engine/types';
import { PetScene, newSceneMemory, type SceneCallbacks, type SceneInput, type SceneMemory } from '../render/Scene';
import type { Reaction } from '../engine/actions';
import { Icon, type IconName } from './icons';
import { Btn, Coins, FoodPic, Meter, Sheet, ToyPic } from './kit';
import { GAMES, type GameId } from './minigames/games';

export type SceneReaction = { id: number; r: Parameters<PetScene['react']>[0]; data?: { food?: string; toy?: string } };
export type RoomSheet = 'food' | 'play' | 'status' | 'sleep' | 'menu' | null;
export type MenuTarget = 'shop' | 'wardrobe' | 'decorate' | 'book' | 'memories' | 'awards' | 'settings' | 'retire' | 'garden';

export interface RoomProps {
  save: TinySave;
  pet: PetState;
  now: number;
  hour: number;
  calm: boolean;
  paused: boolean;
  reaction: SceneReaction | null;
  /** Carries the pet's place in the room across visits to other screens. */
  sceneMemory: SceneMemory;
  toast: { id: number; text: string } | null;
  sheet: RoomSheet;
  setSheet: (s: RoomSheet) => void;
  sceneCallbacks: Omit<SceneCallbacks, 'onThing'>;
  onFeed: (food: string) => void;
  onPlay: (kind: PlayKind, toy?: string) => void;
  onGame: (id: GameId) => void;
  onClean: () => void;
  onMedicine: () => void;
  onBed: () => void;
  onLights: () => void;
  onTeach: () => void;
  onMenu: (t: MenuTarget) => void;
  onSfx: (s: 'open' | 'close' | 'tap') => void;
}

export function moodOf(p: PetState): { text: string; icon: IconName } {
  const n = p.needs;
  if (p.passed) return { text: 'Resting', icon: 'star' };
  if (p.stage === 'egg') return { text: 'Warm and cosy', icon: 'egg' };
  if (p.weak) return { text: 'Very tired, resting', icon: 'tired' };
  if (p.asleep) return { text: 'Sleeping', icon: 'moon' };
  if (p.sick === 2) return { text: 'Very poorly', icon: 'medicine' };
  if (p.sick) return { text: 'Poorly', icon: 'medicine' };
  if (n.fullness < 15) return { text: 'Very hungry', icon: 'food' };
  if (n.fullness < 25) return { text: 'Hungry', icon: 'food' };
  if (n.energy < 20) return { text: 'Sleepy', icon: 'tired' };
  if (n.happy < 25) return { text: 'Lonely', icon: 'sad' };
  if (p.mischief) return { text: 'Cheeky!', icon: 'sparkle' };
  if (p.poops > 0) return { text: 'Wants a clean-up', icon: 'poop' };
  if (p.alerts.attention) return { text: 'Wants to play', icon: 'ball' };
  if (n.happy > 80 && n.fullness > 50) return { text: 'Super happy', icon: 'heart' };
  return { text: 'Content', icon: 'heart' };
}

/** The most important call right now, for the speech bubble. */
export function primaryCall(p: PetState): CallKind | null {
  const order: CallKind[] = ['sick', 'hungry', 'lights', 'poop', 'sad', 'tired', 'cheeky', 'attention'];
  for (const k of order) if (p.alerts[k]) return k;
  return null;
}

function fitnessText(w: number) {
  if (w >= 72) return 'Roly-poly and cuddly';
  if (w >= 58) return 'Nice and squishy';
  if (w <= 30) return 'Super sporty';
  if (w <= 42) return 'Bouncy and fit';
  return 'Just right';
}

export function Room(props: RoomProps) {
  const { save, pet, hour, calm, sheet, setSheet } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PetScene | null>(null);
  const memory = props.sceneMemory;
  const petId = pet.id;
  const callbacks: SceneCallbacks = {
    ...props.sceneCallbacks,
    onThing: (thing) => {
      if (thing === 'poop') props.onClean();
      else if (thing === 'lamp') props.onLights();
      else {
        props.onSfx('open');
        setSheet(thing === 'bed' ? 'sleep' : 'food');
      }
    },
  };
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // A new pet starts fresh in the middle of the room.
    if (memory.petId !== petId) Object.assign(memory, newSceneMemory(), { petId, reactionId: memory.reactionId });
    let scene: PetScene;
    try {
      scene = new PetScene(canvas, {
        onPetTap: (k) => cbRef.current.onPetTap(k),
        onToyTap: (id) => cbRef.current.onToyTap(id),
        onEggTap: () => cbRef.current.onEggTap(),
        onCall: (k) => cbRef.current.onCall(k),
        onSfx: (s) => cbRef.current.onSfx(s),
        onThing: (t) => cbRef.current.onThing(t),
      }, memory);
    } catch {
      return;
    }
    sceneRef.current = scene;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => scene.resize()) : null;
    ro?.observe(canvas);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__tinyScene = scene;
    return () => {
      ro?.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [memory, petId]);

  const n = pet.needs;
  const egg = pet.stage === 'egg';
  const hatchIn = Math.max(0, (stageStarts(save.pace).baby - pet.ageMs) / 1000);
  const call = primaryCall(pet);
  const sceneInput: SceneInput = {
    pet: { species: pet.species, stage: pet.stage, form: pet.form, look: pet.look, wear: pet.wear },
    egg,
    hatchIn,
    passed: !!pet.passed,
    asleep: pet.asleep,
    lightsOn: pet.lightsOn,
    weak: pet.weak,
    sick: pet.sick,
    poops: pet.poops,
    needs: n,
    call,
    cheeky: !!pet.mischief,
    messy: pet.mischief?.kind === 'mess',
    personality: speciesById(pet.species).personality,
    bondLevel: bondLevel(pet.bond),
    hour,
    room: save.room,
    calm,
    paused: props.paused,
  };
  useEffect(() => {
    sceneRef.current?.setInput(sceneInput);
  });
  useEffect(() => {
    // Each reaction plays once, even if the room is closed and opened again.
    if (!props.reaction || props.reaction.id <= memory.reactionId) return;
    memory.reactionId = props.reaction.id;
    sceneRef.current?.react(props.reaction.r, props.reaction.data);
  }, [props.reaction, memory]);

  const mood = moodOf(pet);
  const open = (s: RoomSheet) => {
    props.onSfx('open');
    setSheet(s);
  };
  const close = () => {
    props.onSfx('close');
    setSheet(null);
  };
  const disabled = egg || !!pet.passed;
  const night = isBedtime(pet, hour);
  const sp = speciesById(pet.species);

  return (
    <div className={`tt-room${pet.lightsOn ? '' : ' is-dark'}`}>
      <header className="tt-top">
        <div className="tt-top__who">
          <b className="tt-top__name">{pet.name}</b>
          <small>
            {egg ? 'Egg' : stageLabel(pet)} · {ageText(pet.ageMs)}
          </small>
        </div>
        <button type="button" className="tt-top__mood" onClick={() => open('status')} aria-label={`Mood: ${mood.text}. Open status`}>
          <Icon name={mood.icon} size={18} />
          <span>{mood.text}</span>
        </button>
        <span className="tt-top__clock" aria-label={`Time ${formatClock(hour)}`}>
          <Icon name={hour >= 6.5 && hour < 19.5 ? 'sun' : 'moon'} size={16} />
          {formatClock(hour)}
        </span>
        <Coins n={save.coins} />
        <button type="button" className="tt-iconbtn tt-iconbtn--big" onClick={() => open('menu')} aria-label="Menu">
          <Icon name="menu" size={24} />
        </button>
      </header>

      {!egg && !pet.passed && (
        <button type="button" className="tt-meters" onClick={() => open('status')} aria-label="Needs. Open status">
          <Meter label="Tummy" value={n.fullness} icon="food" tone="#FF9F45" />
          <Meter label="Happiness" value={n.happy} icon="heart" tone="#FF6F91" />
          <Meter label="Energy" value={n.energy} icon="sun" tone="#FFC83D" />
          <Meter label="Cleanliness" value={n.hygiene} icon="clean" tone="#4FC3F7" />
          <Meter label="Health" value={n.health} icon="medicine" tone="#5CCB7A" />
        </button>
      )}

      <div className="tt-stage">
        <canvas ref={canvasRef} className="tt-canvas" aria-label={`${pet.name}'s room. Tap ${pet.name} to say hello, tap three times to tickle, or stroke to pet. Messes, the food bowl, lamp and bed can be tapped too.`} role="img" />
        {props.toast && (
          <div key={props.toast.id} className="tt-toast" role="status" aria-live="polite">
            {props.toast.text}
          </div>
        )}
        <button type="button" className="tt-door" onClick={() => props.onMenu('garden')} aria-label="Go to the garden">
          <Icon name="grow" size={22} /> Garden
        </button>
        {egg && (
          <div className="tt-egghint">
            {hatchIn > 1 ? `Your egg is warming up… hatching in ${Math.ceil(hatchIn)}s. Tap it to say hello!` : 'Something is happening…'}
          </div>
        )}
        {pet.weak && <div className="tt-egghint">{pet.name} is very tired and resting. Feeding, cleaning and medicine will help it feel stronger.</div>}
      </div>

      <nav className="tt-care" aria-label="Care">
        <CareBtn icon="food" label="Feed" onClick={() => open('food')} disabled={disabled} alert={!!pet.alerts.hungry} />
        <CareBtn icon="play" label="Play" onClick={() => open('play')} disabled={disabled} alert={!!pet.alerts.sad || !!pet.alerts.attention} />
        <CareBtn icon="clean" label="Clean" onClick={props.onClean} disabled={disabled} alert={pet.poops > 0} />
        <CareBtn icon="medicine" label="Medicine" onClick={props.onMedicine} disabled={disabled} alert={pet.sick > 0} />
        <CareBtn icon={pet.lightsOn ? 'moon' : 'bulb'} label={pet.asleep ? 'Lights' : 'Sleep'} onClick={() => open('sleep')} disabled={disabled} alert={!!pet.alerts.lights || !!pet.alerts.tired} />
        <CareBtn icon="teach" label="Teach" onClick={props.onTeach} disabled={disabled} alert={!!pet.mischief} />
      </nav>

      {sheet === 'food' && (
        <Sheet title="Feed" onClose={close} wide>
          {pet.asleep && !pet.weak && <p className="tt-hint">Shh… {pet.name} is sleeping. Food can wait until it wakes up.</p>}
          {(['meal', 'snack'] as const).map((kind) => (
            <section key={kind}>
              <h3 className="tt-sub">{kind === 'meal' ? 'Meals' : 'Snacks'}</h3>
              <div className="tt-foodgrid">
                {FOODS.filter((f) => f.kind === kind).map((f) => {
                  const fav = isFavourite(f, sp.favourite);
                  const left = f.grown ? (save.garden.basket[f.id] ?? 0) : null;
                  const afford = left === null ? f.price <= save.coins : left > 0;
                  return (
                    <button key={f.id} type="button" className={`tt-food${fav ? ' is-fav' : ''}`} disabled={(pet.asleep && !pet.weak) || !afford} onClick={() => props.onFeed(f.id)} aria-label={`${f.name}${fav ? ', favourite' : ''}${left !== null ? (left ? `, ${left} in the basket` : ', grow it in the garden') : f.price ? `, ${f.price} coins` : ', free'}`}>
                      <FoodPic id={f.id} size={54} />
                      <span>{f.name}</span>
                      <small>{left !== null ? (left ? `${left} in basket` : 'Grow it!') : f.price ? <><Icon name="coin" size={13} /> {f.price}</> : 'Free'}</small>
                      {fav && <Icon name="heart" size={16} className="tt-food__fav" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <p className="tt-hint">Meals fill the tummy. Snacks add happiness, but too many at once can upset a tummy. {pet.name} loves {foodById(sp.favourite)?.name}!</p>
        </Sheet>
      )}

      {sheet === 'play' && (
        <Sheet title={`Play with ${pet.name}`} onClose={close} wide>
          {pet.asleep && <p className="tt-hint">Shh… {pet.name} is sleeping.</p>}
          <div className="tt-playgrid">
            <PlayBtn icon="hand" label="Pet" onClick={() => props.onPlay('pet')} disabled={pet.asleep} />
            <PlayBtn icon="sparkle" label="Tickle" onClick={() => props.onPlay('tickle')} disabled={pet.asleep} />
            <PlayBtn icon="ball" label="Throw ball" onClick={() => props.onPlay('ball')} disabled={pet.asleep} />
            <PlayBtn icon="music" label="Dance" onClick={() => props.onPlay('dance')} disabled={pet.asleep} />
            {[save.room.toy1, save.room.toy2].filter((id) => id && id !== 'toy-ball').map((id) => (
              <button key={id} type="button" className="tt-playbtn" disabled={pet.asleep} onClick={() => props.onPlay('toy', id)}>
                <ToyPic id={id} size={40} />
                <span>{itemById(id)?.name}</span>
              </button>
            ))}
          </div>
          <h3 className="tt-sub">Mini-games</h3>
          <div className="tt-gamegrid">
            {GAMES.map((g) => (
              <button key={g.id} type="button" className="tt-game" disabled={pet.asleep} onClick={() => props.onGame(g.id)} style={{ ['--g' as string]: g.color }}>
                <Icon name={g.icon} size={28} />
                <b>{g.name}</b>
                <small>{g.blurb}</small>
              </button>
            ))}
          </div>
          <p className="tt-hint">Tip: you can also tap {pet.name} in the room, tap three times to tickle, or stroke it to pet. Tap a toy to play with it.</p>
        </Sheet>
      )}

      {sheet === 'sleep' && (
        <Sheet title="Bedtime" onClose={close}>
          <p className="tt-hint">
            {sp.name}s go to bed at about {formatClock(sp.sleep.bed)} and wake up at {formatClock(sp.sleep.wake)}.
            {pet.stage === 'baby' ? ' Babies just nap whenever they are tired.' : ` From 6 in the evening you can tuck ${pet.name} in for the whole night.`}
          </p>
          <p className="tt-big">{pet.asleep ? (pet.lightsOn ? `${pet.name} is asleep, but the light is on!` : `${pet.name} is fast asleep. Shh!`) : night ? `It's bedtime for ${pet.name}.` : `${pet.name} is awake.`}</p>
          <div className="tt-row">
            <Btn kind={pet.lightsOn ? 'soft' : 'plain'} icon={pet.lightsOn ? 'moon' : 'bulb'} onClick={props.onLights}>
              {pet.lightsOn ? 'Lights off' : 'Lights on'}
            </Btn>
            <Btn kind="go" icon={pet.asleep ? 'sun' : 'moon'} onClick={props.onBed}>
              {pet.asleep ? 'Wake up' : 'Go to bed'}
            </Btn>
          </div>
          <p className="tt-small">Turn the light off when {pet.name} sleeps so it rests well. Leaving it on all night makes for a grumpy, tired pet.</p>
        </Sheet>
      )}

      {sheet === 'status' && <StatusSheet pet={pet} save={save} hour={hour} onClose={close} />}

      {sheet === 'menu' && (
        <Sheet title="Menu" onClose={close}>
          <div className="tt-menugrid">
            <MenuBtn icon="grow" label="Garden" onClick={() => props.onMenu('garden')} />
            <MenuBtn icon="shop" label="Shop" onClick={() => props.onMenu('shop')} />
            <MenuBtn icon="hat" label="Dress up" onClick={() => props.onMenu('wardrobe')} />
            <MenuBtn icon="room" label="Decorate" onClick={() => props.onMenu('decorate')} />
            <MenuBtn icon="book" label="Pet Book" onClick={() => props.onMenu('book')} />
            <MenuBtn icon="album" label="Memories" onClick={() => props.onMenu('memories')} />
            <MenuBtn icon="award" label="Awards" onClick={() => props.onMenu('awards')} />
            <MenuBtn icon="gear" label="Settings" onClick={() => props.onMenu('settings')} />
            {pet.stage === 'senior' && !pet.passed && <MenuBtn icon="sun" label="Sunny Meadow" onClick={() => props.onMenu('retire')} />}
          </div>
        </Sheet>
      )}
    </div>
  );
}

function CareBtn({ icon, label, onClick, disabled, alert }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; alert?: boolean }) {
  return (
    <button type="button" className={`tt-carebtn${alert ? ' is-alert' : ''}`} onClick={onClick} disabled={disabled} aria-label={alert ? `${label} (needed)` : label}>
      <span className="tt-carebtn__icon">
        <Icon name={icon} size={28} />
      </span>
      <span className="tt-carebtn__label">{label}</span>
      {alert && <span className="tt-badge" aria-hidden="true">!</span>}
    </button>
  );
}

function PlayBtn({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="tt-playbtn" onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={30} />
      <span>{label}</span>
    </button>
  );
}

function MenuBtn({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button type="button" className="tt-menubtn" onClick={onClick}>
      <Icon name={icon} size={30} />
      <span>{label}</span>
    </button>
  );
}

export function stageLabel(p: Pick<PetState, 'stage' | 'form' | 'species'>): string {
  if (p.stage === 'adult' || p.stage === 'senior') {
    const form = p.form ? speciesById(p.species).forms[p.form].name : speciesById(p.species).name;
    return p.stage === 'senior' ? `Senior ${form}` : form;
  }
  return { egg: 'Egg', baby: 'Baby', child: 'Child', teen: 'Teen' }[p.stage];
}

function StatusSheet({ pet, save, hour, onClose }: { pet: PetState; save: TinySave; hour: number; onClose: () => void }) {
  const n = pet.needs;
  const sp = speciesById(pet.species);
  const starts = stageStarts(save.pace);
  const order = ['baby', 'child', 'teen', 'adult', 'senior'] as const;
  // Only stages still ahead: the grown-ups can slow the life pace down part-way through.
  const nextStage = order.slice(order.indexOf(pet.stage as (typeof order)[number]) + 1).find((s) => starts[s] > pet.ageMs);
  const nextIn = nextStage ? (starts[nextStage] - pet.ageMs) / HOUR : 0;
  const lvl = bondLevel(pet.bond);
  const rows: { label: string; value: number; icon: IconName; tone: string; text: string }[] = [
    { label: 'Tummy', value: n.fullness, icon: 'food', tone: '#FF9F45', text: n.fullness < 25 ? 'Hungry!' : n.fullness > 85 ? 'Full' : 'OK' },
    { label: 'Happiness', value: n.happy, icon: 'heart', tone: '#FF6F91', text: n.happy < 25 ? 'Lonely' : n.happy > 75 ? 'Very happy' : 'OK' },
    { label: 'Energy', value: n.energy, icon: 'sun', tone: '#FFC83D', text: n.energy < 25 ? 'Sleepy' : 'Lively' },
    { label: 'Cleanliness', value: n.hygiene, icon: 'clean', tone: '#4FC3F7', text: pet.poops ? `${pet.poops} mess${pet.poops > 1 ? 'es' : ''} to clean` : 'Clean' },
    { label: 'Health', value: n.health, icon: 'medicine', tone: '#5CCB7A', text: pet.sick === 2 ? 'Very poorly' : pet.sick ? 'Poorly: needs medicine' : n.health > 80 ? 'Healthy' : 'Getting better' },
  ];
  return (
    <Sheet title={`${pet.name}'s status`} onClose={onClose} wide>
      <div className="tt-status">
        <div className="tt-status__meters">
          {rows.map((r) => (
            <div key={r.label} className="tt-status__row">
              <span className="tt-status__label">
                <Icon name={r.icon} size={18} /> {r.label}
              </span>
              <Meter label={r.label} value={r.value} icon={r.icon} tone={r.tone} />
              <small>{r.text}</small>
            </div>
          ))}
        </div>
        <dl className="tt-status__facts">
          <dt>Mood</dt>
          <dd>{moodOf(pet).text}</dd>
          <dt>Age</dt>
          <dd>
            {ageText(pet.ageMs)} ({stageLabel(pet)})
          </dd>
          {nextStage && pet.stage !== 'egg' && (
            <>
              <dt>Grows up</dt>
              <dd>{nextIn < 1 ? 'very soon!' : nextIn < 48 ? `in about ${Math.ceil(nextIn)} hour${Math.ceil(nextIn) === 1 ? '' : 's'}` : `in about ${Math.round(nextIn / 24)} days`}</dd>
            </>
          )}
          <dt>Personality</dt>
          <dd>{PERSONALITY_INFO[sp.personality].label}</dd>
          <dt>Bounce</dt>
          <dd>{fitnessText(n.weight)}</dd>
          <dt>Manners</dt>
          <dd aria-label={`${Math.round(n.discipline / 20)} of 5 stars`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="star" size={16} className={i < Math.round(n.discipline / 20) ? 'tt-on' : 'tt-off'} />
            ))}
          </dd>
          <dt>Friendship</dt>
          <dd aria-label={`Bond level ${lvl} of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="heart" size={16} className={i < lvl ? 'tt-heart-on' : 'tt-off'} />
            ))}
          </dd>
          <dt>Sleep</dt>
          <dd>
            {pet.asleep ? 'Asleep' : 'Awake'} · light {pet.lightsOn ? 'on' : 'off'} · it's {formatClock(hour)}
          </dd>
          <dt>Care mode</dt>
          <dd>{save.mode === 'classic' ? 'Classic' : 'Gentle'}</dd>
        </dl>
      </div>
    </Sheet>
  );
}

export type { Reaction };
