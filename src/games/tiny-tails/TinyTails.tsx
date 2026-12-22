import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { Sound, type Sfx } from './audio/Sound';
import { bed, clean, medicine, teach, toggleLights, type ActionResult, type PlayKind, type Reaction } from './engine/actions';
import { createOffsetClock, systemClock, type Clock } from './engine/clock';
import { applyAction, applyRoomSet, buyItem, envFor, feedPet, finishGame, newsBetween, pickPlot, plantCrop, playWith, rememberPet, retirePet, sanitize, setMode, setPace, setRoom, setWear, startPet, syncPet, putToUse, waterPlot, type AwayReport, type News } from './engine/save';
import { CROPS, isSouthern, seasonOf } from './engine/garden';
import type { SimEvent } from './engine/sim';
import type { CallKind, Look, PetState, RoomSetup, Stage, TinySave, WearSlot } from './engine/types';
import { speciesById } from './data/species';
import { itemById } from './data/items';
import { NewsBanner } from './ui/kit';
import { foodById } from './data/foods';
import { GardenScreen } from './ui/Garden';
import { MiniGame } from './ui/minigames/MiniGame';
import type { GameId } from './ui/minigames/games';
import { Room, type MenuTarget, type RoomSheet, type SceneReaction } from './ui/Room';
import { AwardsScreen, AwayCard, BookScreen, Farewell, GrowCard, GrownUpGate, GrownUpsPanel, MemorialCard, MemoriesScreen, RetireCard, SettingsScreen } from './ui/Screens';
import { DecorateScreen, ShopScreen, WardrobeScreen } from './ui/Shop';
import { ChooseScreen, CustomiseScreen, IntroScreen } from './ui/Start';
import { newSceneMemory, type SceneSfx } from './render/Scene';
import { pausePortraits } from './render/ticker';

/**
 * Tiny Tails: Virtual Pet Life.
 *
 * Real-time life: when the game opens, the pet is advanced ONCE from its saved timestamp to now
 * (engine/sim.ts) and saved straight away; while open, it advances every second; when the hub
 * pauses or the app is hidden, the pet keeps living and catches up on resume. Nothing ever relies
 * on timers running in the background.
 */

type ScreenId = 'intro' | 'choose' | 'custom' | 'room' | 'shop' | 'wardrobe' | 'decorate' | 'book' | 'memories' | 'awards' | 'settings' | 'game' | 'garden' | 'memorial';

interface GrowNote {
  stage: Stage;
  why?: string;
}

export function TinyTails({ sdk, clock: clockProp }: GameProps & { clock?: Clock }) {
  const clock = useMemo<Clock>(() => clockProp ?? (import.meta.env.DEV ? createOffsetClock(systemClock) : systemClock), [clockProp]);

  // Load and catch up exactly once.
  const [southern] = useState(() => isSouthern());
  const [boot] = useState(() => {
    const s = sanitize(sdk.progress.load());
    const now = clock.now();
    const r = syncPet(s, now, envFor(s, clock));
    return { save: r.save, report: r.report, events: r.events, now, news: newsBetween(s, r.save) };
  });
  const [save, setSave] = useState<TinySave>(boot.save);
  const saveRef = useRef(save);
  const [now, setNow] = useState(boot.now);
  const lastWrite = useRef(0);
  const [screen, setScreen] = useState<ScreenId>(() => (!boot.save.introSeen && !boot.save.pet ? 'intro' : boot.save.pet ? 'room' : 'choose'));
  const [species, setSpecies] = useState<string>('pip');
  const [report, setReport] = useState<AwayReport | null>(boot.report);
  const [grows, setGrows] = useState<GrowNote[]>(() => growNotes(boot.events));
  const [farewell, setFarewell] = useState(!!boot.save.pet?.passed);
  const [sheet, setSheet] = useState<RoomSheet>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [reaction, setReaction] = useState<SceneReaction | null>(null);
  const [sceneMemory] = useState(newSceneMemory);
  /** Awards, new pets and gifts waiting to be celebrated, one at a time. */
  const [news, setNews] = useState<(News & { id: number })[]>(() => boot.news.map((n, i) => ({ ...n, id: -i - 1 })));
  const [game, setGame] = useState<GameId | null>(null);
  const gameFrom = useRef<'room' | 'garden'>('room');
  const [gate, setGate] = useState<'off' | 'gate' | 'panel'>('off');
  const [retire, setRetire] = useState(false);
  const [memorialId, setMemorialId] = useState<string | null>(null);
  const [hub, setHub] = useState(sdk.settings.get);
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  const soundRef = useRef<Sound | null>(null);
  if (!soundRef.current) soundRef.current = new Sound();
  const sound = soundRef.current;
  const seq = useRef(0);
  const lastPetAt = useRef(0);

  const write = useCallback(
    (s: TinySave) => {
      lastWrite.current = Date.now();
      sdk.progress.save(s);
    },
    [sdk],
  );
  const commit = useCallback(
    (next: TinySave, persist = true) => {
      const fresh = newsBetween(saveRef.current, next);
      if (fresh.length) setNews((q) => [...q, ...fresh.map((n) => ({ ...n, id: ++seq.current }))]);
      saveRef.current = next;
      setSave(next);
      if (persist) write(next);
    },
    [write],
  );

  // Persist the catch-up straight away so reopening can never simulate the same time twice.
  useEffect(() => {
    write(saveRef.current);
  }, [write]);

  const say = useCallback((text: string) => {
    if (!text) return;
    seq.current++;
    setToast({ id: seq.current, text });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  const react = useCallback((r: SceneReaction['r'], data?: SceneReaction['data']) => {
    seq.current++;
    setReaction({ id: seq.current, r, data });
  }, []);
  const sfx = useCallback((s: Sfx) => sound.play(s), [sound]);

  // ---- Hub settings, pause and audio ---------------------------------------------------------

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => () => sound.dispose(), [sound]);
  useEffect(() => {
    sound.setEnabled(hub.soundEnabled && save.settings.soundOn, hub.musicEnabled && save.settings.musicOn);
  }, [sound, hub.soundEnabled, hub.musicEnabled, save.settings.soundOn, save.settings.musicOn]);
  const pet = save.pet;
  useEffect(() => {
    if (pet) sound.setSpecies(pet.species);
    const quiet = farewell || screen === 'memorial' || screen === 'memories' || !!pet?.passed;
    sound.setMusic(quiet ? 'quiet' : pet?.asleep ? 'night' : 'day');
  }, [sound, pet?.species, pet?.asleep, pet?.passed, farewell, screen, pet]);

  // ---- Time ----------------------------------------------------------------------------------

  const handleLive = useCallback(
    (events: SimEvent[], p: PetState | null) => {
      if (!p) return;
      const n = p.name;
      for (const e of events) {
        switch (e.type) {
          case 'hatch':
            react('hatch');
            sfx('hatch');
            setGrows((g) => [...g, { stage: 'baby' }]);
            break;
          case 'grow':
            react('grow');
            sfx('evolve');
            setGrows((g) => [...g, { stage: e.stage, why: e.why }]);
            break;
          case 'poop':
            sfx('pop');
            break;
          case 'sick':
            sound.voice('sad');
            say(e.level === 2 ? `${n} feels very poorly. Medicine, please!` : `${n} doesn't feel well. Some medicine will help.`);
            break;
          case 'sleep':
            sound.voice('yawn');
            say(e.kind === 'night' ? `${n} is going to bed. Turn off the light!` : `${n} is having a little nap.`);
            break;
          case 'wake':
            sound.voice('happy');
            say(`${n} woke up!`);
            break;
          case 'lights-back-on':
            sfx('lights-on');
            say(`${n} isn't sleepy, so it switched the light back on!`);
            break;
          case 'mischief':
            say(e.kind === 'fussy' ? `${n} is being fussy… it might refuse its food!` : e.kind === 'mess' ? `${n} knocked its toys everywhere! A little gentle teaching?` : `${n} is calling… but doesn't seem to need anything. Being cheeky?`);
            break;
          case 'weak':
            say(`${n} is very tired and needs lots of care to feel strong again.`);
            break;
          case 'passed':
            sfx('farewell');
            setSheet(null);
            setFarewell(true);
            break;
        }
      }
    },
    [react, sfx, say, sound],
  );

  const tick = useCallback(
    (showReport: boolean) => {
      const t = clock.now();
      setNow(t);
      const s = saveRef.current;
      if (!s.pet) return s;
      const r = syncPet(s, t, envFor(s, clock));
      const important = r.events.some((e) => e.type !== 'call');
      const persist = important || Date.now() - lastWrite.current > 20_000 || showReport;
      commit(r.save, persist);
      // A long gap gets a summary, also when the device slept without telling us.
      if (r.report) {
        setReport(r.report);
        setGrows((g) => [...g, ...growNotes(r.events)]);
        if (r.save.pet?.passed) setFarewell(true);
      } else handleLive(r.events, r.save.pet);
      return r.save;
    },
    [clock, commit, handleLive],
  );

  useEffect(() => {
    pausePortraits(paused);
    return () => pausePortraits(false);
  }, [paused]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => tick(false), 1000);
    return () => clearInterval(t);
  }, [paused, tick]);

  useEffect(() => {
    const a = sdk.lifecycle.onPause(() => {
      setPaused(true);
      sound.setPaused(true);
      write(saveRef.current);
    });
    const b = sdk.lifecycle.onResume(() => {
      setPaused(false);
      sound.setPaused(false);
      tick(true);
    });
    if (sdk.lifecycle.isPaused()) sound.setPaused(true);
    const hide = () => write(saveRef.current);
    window.addEventListener('pagehide', hide);
    return () => {
      a();
      b();
      window.removeEventListener('pagehide', hide);
      // Closing the game: bring the pet up to date and save with the current timestamp.
      const s = saveRef.current;
      if (s.pet) sdk.progress.save(syncPet(s, clock.now(), envFor(s, clock)).save);
      else sdk.progress.save(s);
    };
  }, [sdk, sound, tick, write, clock]);

  // ---- Care actions --------------------------------------------------------------------------

  /** Bring the pet to now, apply an action, then animate and talk about it. */
  const act = useCallback(
    (fn: (s: TinySave, t: number) => ActionResult & { save?: TinySave }, opts: { food?: string; toy?: string; play?: PlayKind } = {}) => {
      const s = tick(false);
      if (!s.pet) return null;
      const t = clock.now();
      const r = fn(s, t);
      const next = r.save ?? applyAction(s, r);
      if (r.changed) commit(next);
      voiceFor(r.reaction, opts.play);
      sceneFor(r.reaction, opts);
      say(r.message);
      return r;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tick, clock, commit, say],
  );

  const voiceFor = (r: Reaction, play?: PlayKind) => {
    switch (r) {
      case 'eat':
        sfx('eat');
        setTimeout(() => sound.voice('happy'), 900);
        break;
      case 'love-food':
        sfx('eat');
        setTimeout(() => sound.voice('love'), 1500);
        break;
      case 'full':
      case 'refuse':
      case 'not-sick':
      case 'not-sleepy':
      case 'nothing-to-teach':
      case 'stay-asleep':
      case 'too-tired':
      case 'too-poorly':
      case 'already-clean':
        sfx('refuse');
        break;
      case 'tummy':
        sound.voice('sad');
        break;
      case 'clean':
        sfx('clean');
        break;
      case 'medicine':
      case 'medicine-more':
        sfx('medicine');
        break;
      case 'taught':
        sfx('learned');
        sound.voice('chirp');
        break;
      case 'to-bed':
        sfx('lights-off');
        sound.voice('yawn');
        break;
      case 'lights-off':
        sfx('lights-off');
        break;
      case 'lights-on':
        sfx('lights-on');
        break;
      case 'wake':
        sound.voice('yawn');
        break;
      case 'pet':
        sound.voice('love');
        break;
      case 'tickle':
        sound.voice('giggle');
        break;
      case 'play':
        if (play === 'ball') sfx('boing');
        sound.voice('happy');
        break;
      case 'just-wanted-play':
        sound.voice('call');
        break;
      default:
        break;
    }
  };
  const sceneFor = (r: Reaction, opts: { food?: string; toy?: string; play?: PlayKind }) => {
    if (r === 'play') {
      if (opts.play === 'ball') react('ball');
      else if (opts.play === 'toy') react('toy-play', { toy: opts.toy });
      else if (opts.play === 'dance') react('dance');
      else react('celebrate');
    } else react(r, { food: opts.food });
  };

  const onFeed = (food: string) => {
    sound.unlock();
    const r = act((s) => feedPet(s, food), { food });
    if (r?.changed) setSheet(null);
  };
  const onPlay = (kind: PlayKind, toy?: string) => {
    const r = act((s) => playWith(s, kind), { play: kind, toy });
    if (r?.changed) setSheet(null);
  };
  const onClean = () => act((s) => clean(s.pet!));
  const onMedicine = () => act((s) => medicine(s.pet!));
  const onTeach = () => act((s) => teach(s.pet!));
  const onBed = () => {
    const r = act((s, t) => bed(s.pet!, t, envFor(s, clock)));
    if (r?.changed) setSheet(null);
  };
  const onLights = () => {
    const r = act((s, t) => toggleLights(s.pet!, t));
    if (r?.changed) setSheet(null);
  };

  const sceneCallbacks = {
    onPetTap: (kind: 'tap' | 'tickle' | 'stroke') => {
      sound.unlock();
      const p = saveRef.current.pet;
      if (!p || p.passed) return;
      if (p.asleep) {
        say(`Shh… ${p.name} is sleeping.`);
        return;
      }
      const t = performance.now();
      if (kind === 'tap' && t - lastPetAt.current < 1500) {
        sound.voice('chirp');
        react('pet');
        return;
      }
      lastPetAt.current = t;
      act((s) => playWith(s, kind === 'tickle' ? 'tickle' : 'pet'), { play: kind === 'tickle' ? 'tickle' : 'pet' });
    },
    onToyTap: (id: string) => {
      sound.unlock();
      const p = saveRef.current.pet;
      if (!p || p.asleep || p.passed) return;
      act((s) => playWith(s, id === 'toy-ball' ? 'ball' : 'toy'), { play: id === 'toy-ball' ? 'ball' : 'toy', toy: id });
    },
    onEggTap: () => {
      sound.unlock();
      sfx('crack');
      sound.voice('chirp');
    },
    onCall: (kind: CallKind) => {
      if (kind === 'sad') sound.voice('sad');
      else sound.voice('call');
    },
    onSfx: (s: SceneSfx) => {
      if (s === 'yawn') sound.voice('yawn');
      else if (s === 'giggle') sound.voice('giggle');
      else if (s === 'snore') sound.voice('snore');
      else if (s === 'sneeze') sfx('sneeze');
      else if (s === 'boing') sfx('boing');
      else if (s === 'sparkle') sfx('sparkle');
      else if (s === 'hatch') sfx('hatch');
      else if (s === 'crack') sfx('crack');
    },
  };

  const go = (s: ScreenId) => {
    sfx('tap');
    setSheet(null);
    setToast(null); // otherwise an old message pops up again on coming back
    setScreen(s);
  };

  /** Starts a mini-game, unless the pet isn't up to it. It returns to wherever it was opened. */
  const openGame = (id: GameId) => {
    const p = saveRef.current.pet;
    if (p && p.needs.energy < 8) return say(`${p.name} is too tired to play. Time for a rest?`);
    if (p && p.sick === 2) return say(`${p.name} feels too poorly to play. Some medicine first?`);
    gameFrom.current = screen === 'garden' ? 'garden' : 'room';
    setGame(id);
    go('game');
  };

  /** Apply a garden change if there was one. */
  const grow = (next: TinySave, sound: Sfx, text: string) => {
    if (next === saveRef.current) return false;
    commit(next);
    sfx(sound);
    say(text);
    return true;
  };
  const gardenPlay = (kind: 'swing' | 'splash' | 'pet') => {
    sound.unlock();
    const s = tick(false);
    if (!s.pet || s.pet.asleep || s.pet.passed || s.pet.stage === 'egg') return false;
    const r = playWith(s, kind === 'pet' ? 'pet' : 'toy');
    if (r.changed) {
      commit(r.save);
      sound.voice(kind === 'pet' ? 'love' : 'giggle');
      if (kind === 'splash') sfx('clean');
    } else sfx('refuse');
    say(!r.changed ? r.message : kind === 'swing' ? `"Wheee! Higher!" says ${s.pet.name}.` : kind === 'splash' ? `Splish, splash! ${s.pet.name} loves the pond.` : r.message);
    return r.changed;
  };

  const onMenu = (t: MenuTarget) => {
    if (t === 'retire') {
      setSheet(null);
      setRetire(true);
      return;
    }
    go(t);
  };

  // Growing up and awards wait until a mini-game is over, so nothing covers it half-way.
  const playing = screen === 'game';
  const overlayGrow = !playing && !report && !farewell && grows.length > 0 && pet && !pet.passed ? grows[0] : null;
  const overlayNews = !playing && !report && !farewell && !overlayGrow && !retire && gate === 'off' && screen !== 'memorial' ? news[0] : undefined;
  const newsId = overlayNews?.id;
  useEffect(() => {
    if (newsId !== undefined) sfx('coin');
  }, [newsId, sfx]);

  // ---- Starting a new pet --------------------------------------------------------------------

  const begin = (look: Look, name: string) => {
    sound.unlock();
    const t = clock.now();
    const next = startPet(saveRef.current, { species, name, look, now: t, seed: (Math.random() * 2 ** 31) | 0 });
    commit(next);
    sfx('open');
    setScreen('room');
  };

  // Dev helpers for testing in the browser console.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__tinyTails = {
      save: () => saveRef.current,
      give: (coins: number) => commit({ ...saveRef.current, coins: saveRef.current.coins + coins }),
      set: (patch: Partial<TinySave>) => commit({ ...saveRef.current, ...patch }),
      pet: (patch: Partial<PetState>) => saveRef.current.pet && commit({ ...saveRef.current, pet: { ...saveRef.current.pet, ...patch } }),
      /** Jump the clock forward (hours) as if the game had been closed. */
      skip: (hours: number) => {
        (clock as ReturnType<typeof createOffsetClock>).skip?.(hours * 3_600_000);
        return tick(true);
      },
    };
  }, [commit, clock, tick]);

  // ---- Render --------------------------------------------------------------------------------

  const calm = hub.reducedMotion;
  const hour = clock.local(now).hour;
  const s = save;
  const petLook = pet ? { species: pet.species, stage: pet.stage === 'egg' ? ('baby' as const) : pet.stage, form: pet.form, look: pet.look, wear: pet.wear } : null;

  return (
    <div className="tiny-tails" data-screen={screen} data-calm={calm ? 'true' : undefined} onPointerDownCapture={() => sound.unlock()} onPointerUpCapture={() => sound.unlock()} onContextMenu={(e) => e.preventDefault()}>
      {screen === 'intro' && (
        <IntroScreen
          mode={s.mode}
          onContinue={() => {
            commit({ ...saveRef.current, introSeen: true });
            go('choose');
          }}
          onGrownUps={() => setGate('gate')}
        />
      )}
      {screen === 'choose' && (
        <ChooseScreen
          save={s}
          calm={calm}
          onBack={pet && !pet.passed ? () => go('room') : null}
          onOpen={go}
          onPick={(id) => {
            setSpecies(id);
            sound.setSpecies(id);
            sound.voice('happy');
            go('custom');
          }}
        />
      )}
      {screen === 'custom' && <CustomiseScreen species={species} calm={calm} onBack={() => go('choose')} onDone={begin} />}
      {screen === 'room' && pet && (
        <Room
          save={s}
          pet={pet}
          now={now}
          hour={hour}
          calm={calm}
          paused={paused || !!report || farewell || !!overlayGrow}
          reaction={reaction}
          sceneMemory={sceneMemory}
          toast={toast}
          sheet={sheet}
          setSheet={setSheet}
          sceneCallbacks={sceneCallbacks}
          onFeed={onFeed}
          onPlay={onPlay}
          onGame={openGame}
          onClean={onClean}
          onMedicine={onMedicine}
          onBed={onBed}
          onLights={onLights}
          onTeach={onTeach}
          onMenu={onMenu}
          onSfx={(x) => sfx(x)}
        />
      )}
      {screen === 'room' && !pet && <NoPet onNew={() => go('choose')} />}
      {screen === 'game' && game && petLook && pet && (
        <MiniGame
          id={game}
          pet={petLook}
          petName={pet.name}
          calm={calm}
          paused={paused || !!report || farewell}
          sfx={sfx}
          cheer={() => sound.voice('happy')}
          onFinish={(score, max) => {
            tick(false);
            const r = finishGame(saveRef.current, game, score, max);
            commit(r.save);
            if (r.coins) sfx('coin');
            return r.coins;
          }}
          onQuit={() => {
            const back = gameFrom.current;
            go(back);
            if (back === 'room') react('celebrate');
          }}
        />
      )}
      {screen === 'garden' && (
        <GardenScreen
          save={s}
          now={now}
          hour={hour}
          season={seasonOf(clock.local(now).dayKey, southern)}
          calm={calm}
          paused={paused || !!report || farewell || !!overlayGrow}
          toast={toast}
          onBack={() => go(pet ? 'room' : 'choose')}
          onPlant={(i, crop) => grow(plantCrop(saveRef.current, i, crop, clock.now()), 'pop', `${CROPS[crop].name} planted!`)}
          onWater={(i) => grow(waterPlot(saveRef.current, i, clock.now()), 'clean', 'A lovely drink!')}
          onPick={(i) => {
            const r = pickPlot(saveRef.current, i, clock.now());
            return grow(r.save, 'yum', `${foodById(r.food ?? '')?.name} for the basket! Find it under Feed.`);
          }}
          onPlay={gardenPlay}
          onGame={openGame}
          onSfx={(x) => sfx(x)}
        />
      )}
      {screen === 'shop' && (
        <ShopScreen
          save={s}
          calm={calm}
          onBack={() => go('room')}
          onSet={(id) => {
            const bought = saveRef.current.coins;
            const r = applyRoomSet(saveRef.current, id);
            if (r.ok) commit(r.save);
            sfx(!r.ok ? 'nope' : r.save.coins < bought ? 'buy' : 'sparkle');
          }}
          onBuy={(id) => {
            const r = buyItem(saveRef.current, id);
            if (r.ok) {
              // Straight into use: a new hat goes on, a new bed goes in the room.
              const item = itemById(id)!;
              const worn = !['toy', 'wall', 'floor', 'bed', 'rug', 'lamp', 'art', 'furniture', 'window'].includes(item.cat);
              commit(putToUse(r.save, id));
              setNews((q) => [...q, { id: ++seq.current, icon: 'hat', title: `${item.name}!`, text: !worn ? 'It is in your room now.' : item.cat === 'sleep' ? `${pet?.name ?? 'Your pet'} will wear it at bedtime.` : `${pet?.name ?? 'Your pet'} is wearing it now.` }]);
              sfx('buy');
            } else sfx('nope');
            return r.ok;
          }}
        />
      )}
      {screen === 'wardrobe' && <WardrobeScreen save={s} calm={calm} onBack={() => go('room')} onWear={(slot: WearSlot, id) => commit(setWear(saveRef.current, slot, id))} onShop={() => go('shop')} />}
      {screen === 'decorate' && <DecorateScreen save={s} onBack={() => go('room')} onSet={(slot: keyof RoomSetup, id) => commit(setRoom(saveRef.current, slot, id))} onShop={() => go('shop')} />}
      {screen === 'book' && <BookScreen save={s} calm={calm} onBack={() => go(pet ? 'room' : 'choose')} />}
      {screen === 'memories' && <MemoriesScreen save={s} calm={calm} onBack={() => go(pet ? 'room' : 'choose')} />}
      {screen === 'awards' && <AwardsScreen save={s} onBack={() => go('room')} />}
      {screen === 'settings' && (
        <SettingsScreen
          save={s}
          hubMusic={hub.musicEnabled}
          hubSound={hub.soundEnabled}
          calm={calm}
          onBack={() => go(pet ? 'room' : 'choose')}
          onMusic={(v) => commit({ ...saveRef.current, settings: { ...saveRef.current.settings, musicOn: v } })}
          onSound={(v) => commit({ ...saveRef.current, settings: { ...saveRef.current.settings, soundOn: v } })}
          onGrownUps={() => setGate('gate')}
        />
      )}
      {screen === 'memorial' && memorialId && (() => {
        const entry = s.memorial.find((m) => m.id === memorialId);
        return entry ? <MemorialCard entry={entry} calm={calm} onBack={() => go('choose')} onNewPet={() => go('choose')} /> : null;
      })()}

      {report && pet && (
        <AwayCard
          report={report}
          pet={pet}
          calm={calm}
          onClose={() => {
            sfx('close');
            setReport(null);
            if (!pet.passed) sound.voice('happy');
          }}
        />
      )}
      {!report && farewell && pet?.passed && (
        <Farewell
          pet={pet}
          calm={calm}
          onContinue={() => {
            const id = pet.id;
            commit(rememberPet(saveRef.current));
            setFarewell(false);
            setGrows([]);
            setMemorialId(id);
            setScreen('memorial');
          }}
        />
      )}
      {overlayGrow && pet && (
        <GrowCard
          pet={pet}
          stage={overlayGrow.stage}
          why={overlayGrow.why}
          calm={calm}
          onClose={() => {
            sfx('sparkle');
            sound.voice('happy');
            setGrows((g) => g.slice(1));
          }}
        />
      )}
      {retire && pet && (
        <RetireCard
          pet={pet}
          calm={calm}
          onNo={() => setRetire(false)}
          onYes={() => {
            const id = pet.id;
            commit(retirePet(saveRef.current, clock.now()));
            setRetire(false);
            setMemorialId(id);
            setScreen('memorial');
          }}
        />
      )}
      {overlayNews && <NewsBanner key={overlayNews.id} {...overlayNews} onClose={() => setNews((q) => q.filter((n) => n.id !== overlayNews.id))} />}
      {gate === 'gate' && <GrownUpGate onPass={() => setGate('panel')} onCancel={() => setGate('off')} />}
      {gate === 'panel' && (
        <GrownUpsPanel
          save={s}
          onClose={() => setGate('off')}
          onMode={(m) => {
            tick(false);
            commit(setMode(saveRef.current, m));
            say(m === 'classic' ? 'Classic Mode is on.' : 'Gentle Mode is on.');
          }}
          onPace={(p) => commit(setPace(saveRef.current, p))}
        />
      )}
    </div>
  );
}

function growNotes(events: SimEvent[]): GrowNote[] {
  const out: GrowNote[] = [];
  for (const e of events) {
    if (e.type === 'hatch') out.push({ stage: 'baby' });
    if (e.type === 'grow') out.push({ stage: e.stage, why: e.why });
  }
  // A long time away can include several stages: show only the latest change.
  return out.slice(-1);
}

function NoPet({ onNew }: { onNew: () => void }) {
  return (
    <div className="tt-intro">
      <div className="tt-card tt-intro__card">
        <h2>Ready for a new friend?</h2>
        <button type="button" className="tt-btn tt-btn--go" onClick={onNew}>
          Choose an egg
        </button>
      </div>
    </div>
  );
}

export { speciesById };
