import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { GameProps } from '@game-sdk';
import { Sound } from './audio/Sound';
import type { CritterId } from './data/critters';
import type { DifficultyId } from './data/difficulty';
import type { WorldId } from './data/worlds';
import type { RunConfig, RunMode, Sim } from './engine/sim';
import { bankRun, buyWearable, critterLevel, loadSave, setLast, setSettings, unlockedAbilities, wear, writeSave, type CritterSave, type Ledger, type Settings } from './progress/save';
import { Book } from './ui/Book';
import { CritterSelect, DifficultySelect, WorldSelect } from './ui/Choose';
import { Achievements, HowTo, SettingsScreen, Wardrobe } from './ui/Extras';
import { GameScreen } from './ui/GameScreen';
import { MainMenu } from './ui/Menu';
import { Results, type RunOutcome } from './ui/Results';

/**
 * Critter Chaos.
 *
 * React looks after the menus and panels; a run is played by render/Runner.ts on a canvas, which
 * drives the headless simulation in engine/. Progress is saved per child through the hub every
 * few seconds, whenever the game is paused, and at the end of each run.
 */

type ScreenId = 'menu' | 'critter' | 'world' | 'difficulty' | 'run' | 'results' | 'wardrobe' | 'book' | 'achievements' | 'settings';

export function CritterChaos({ sdk }: GameProps) {
  const [save, setSave] = useState<CritterSave>(() => loadSave(sdk));
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [world, setWorld] = useState<WorldId>(save.last.world);
  const [run, setRun] = useState<{ cfg: RunConfig; n: number; before: CritterSave } | null>(null);
  const [out, setOut] = useState<RunOutcome | null>(null);
  const [howTo, setHowTo] = useState<'first' | 'open' | null>(null);
  const [hub, setHub] = useState(sdk.settings.get);
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  const soundRef = useRef<Sound | null>(null);
  if (!soundRef.current) soundRef.current = new Sound();
  const sound = soundRef.current;

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => {
    const a = sdk.lifecycle.onPause(() => {
      setPaused(true);
      sound.setPaused(true);
    });
    const b = sdk.lifecycle.onResume(() => {
      setPaused(false);
      sound.setPaused(false);
    });
    if (sdk.lifecycle.isPaused()) sound.setPaused(true);
    return () => {
      a();
      b();
    };
  }, [sdk, sound]);
  useEffect(() => () => sound.dispose(), [sound]);
  const { sfx, music } = save.settings;
  useEffect(() => sound.setVolumes(hub.soundEnabled ? sfx : 0, hub.musicEnabled ? music : 0), [sound, hub.soundEnabled, hub.musicEnabled, sfx, music]);
  const hubSound = useMemo(() => ({ sfx: hub.soundEnabled, music: hub.musicEnabled }), [hub.soundEnabled, hub.musicEnabled]);

  const commit = useCallback(
    (next: CritterSave) => {
      if (next === saveRef.current) return;
      saveRef.current = next;
      setSave(next);
      writeSave(sdk, next);
    },
    [sdk],
  );

  const tap = useCallback(() => sound.play('tap'), [sound]);
  const go = useCallback(
    (s: ScreenId, back = false) => {
      sound.play(back ? 'back' : 'tap');
      setScreen(s);
    },
    [sound],
  );
  const toMenu = useCallback(() => go('menu', true), [go]);
  const openHowTo = useCallback(() => {
    tap();
    setHowTo('open');
  }, [tap]);

  // ---- Runs --------------------------------------------------------------------------------------------

  const start = useCallback(
    (critter: CritterId, w: WorldId, difficulty: DifficultyId, mode: RunMode) => {
      commit(setLast(saveRef.current, { critter, world: w, difficulty, mode }));
      const s = saveRef.current;
      sound.unlock();
      const cfg: RunConfig = { critter, critterLevel: critterLevel(s.critters[critter].xp).level, world: w, mode, difficulty, abilities: unlockedAbilities(s), seed: (Math.random() * 2 ** 31) | 0 };
      setRun((r) => ({ cfg, n: (r?.n ?? 0) + 1, before: s }));
      setOut(null);
      go('run');
      if (!s.tutorial) setHowTo('first');
    },
    [commit, go, sound],
  );

  const bank = useCallback((sim: Sim, led: Ledger) => commit(bankRun(saveRef.current, sim, led)), [commit]);

  const finish = useCallback(
    (sim: Sim, led: Ledger) => {
      if (!run) return;
      bank(sim, led);
      led.finished = true;
      setOut({ cfg: run.cfg, summary: sim.summary(), before: run.before, after: saveRef.current });
      setScreen('results');
    },
    [bank, run],
  );

  const settings = useCallback((p: Partial<Settings>) => commit(setSettings(saveRef.current, p)), [commit]);
  const calm = hub.reducedMotion;

  const view = (): ReactNode => {
    switch (screen) {
      case 'critter':
        return (
          <CritterSelect
            save={save}
            onBack={toMenu}
            onTap={() => sound.play('chirp', 0.8 + Math.random() * 0.5)}
            onPick={(critter) => {
              commit(setLast(saveRef.current, { critter }));
              go('world');
            }}
          />
        );
      case 'world':
        return (
          <WorldSelect
            save={save}
            onBack={() => go('critter', true)}
            onPick={(w) => {
              setWorld(w);
              go('difficulty');
            }}
          />
        );
      case 'difficulty':
        return <DifficultySelect save={save} world={world} onBack={() => go('world', true)} onTap={tap} onStart={(d, m) => start(saveRef.current.last.critter, world, d, m)} />;
      case 'run':
        return (
          run && (
            <GameScreen
              key={run.n}
              cfg={run.cfg}
              save={save}
              sound={sound}
              paused={paused || !!howTo}
              calm={calm}
              demo={run.before.stats.runs < 2}
              onBank={bank}
              onEnd={finish}
              onSettings={settings}
              hubSound={hubSound}
              onError={(e) => {
                sdk.reportError(e);
                setScreen('menu');
              }}
            />
          )
        );
      case 'results':
        return (
          out && (
            <Results
              out={out}
              sound={sound}
              onMenu={toMenu}
              onAgain={(d) => start(out.cfg.critter, out.cfg.world, d ?? out.cfg.difficulty, out.cfg.mode)}
              onWorld={(w) => {
                setWorld(w);
                go('difficulty');
              }}
            />
          )
        );
      case 'wardrobe':
        return (
          <Wardrobe
            save={save}
            onBack={toMenu}
            onTap={tap}
            onWear={(who, id) => {
              sound.play('wear');
              commit(wear(saveRef.current, who, id));
            }}
            onBuy={(id, who) => {
              const next = buyWearable(saveRef.current, id);
              if (next === saveRef.current) return;
              sound.play('buy');
              commit(wear(next, who, id));
            }}
          />
        );
      case 'book':
        return <Book save={save} onBack={toMenu} onTap={tap} />;
      case 'achievements':
        return <Achievements save={save} onBack={toMenu} />;
      case 'settings':
        return <SettingsScreen save={save} onBack={toMenu} onChange={settings} hubSound={hubSound} onHowTo={openHowTo} />;
      default:
        return <MainMenu save={save} nickname={sdk.player.nickname} calm={calm || paused} onGo={(g) => (g === 'howto' ? openHowTo() : go(g === 'play' ? 'critter' : g))} />;
    }
  };

  return (
    <div className={`critter-chaos${calm ? ' is-calm' : ''}`} onPointerDown={() => sound.unlock()} onKeyDown={() => sound.unlock()}>
      {view()}
      {howTo && (
        <HowTo
          first={howTo === 'first'}
          onClose={() => {
            tap();
            setHowTo(null);
            if (!saveRef.current.tutorial) commit({ ...saveRef.current, tutorial: true });
          }}
        />
      )}
    </div>
  );
}
