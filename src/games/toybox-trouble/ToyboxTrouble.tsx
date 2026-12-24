import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps, GameSettings as HubSettings } from '@game-sdk';
import { Sound } from './audio/Sound';
import { MatchController } from './engine/controller';
import { createMatch, type MatchState, type PlayerSetup, type Difficulty, type MatchMode } from './engine/match';
import { generateMap } from './engine/mapgen';
import { fairRandom } from './engine/rng';
import {
  buy,
  collectToys,
  equip,
  finishMatch,
  normalizeSave,
  pickNewToy,
  seen,
  startMatch,
  type AwardResult,
  type BoardChoice,
  type GameSettings,
  type LastSetup,
  type MatchReward,
  type Motion,
  type ToySave,
} from './progress/save';
import { Awards } from './ui/Awards';
import { Collection } from './ui/Collection';
import { GameScreen } from './ui/GameScreen';
import { Menu } from './ui/Menu';
import { Results } from './ui/Results';
import { Settings } from './ui/Settings';
import { OrderReveal, Setup, type SetupChoice } from './ui/Setup';
import { Shop } from './ui/Shop';

/**
 * Toybox Trouble: a toy-world race board game for 2-4 players, against the computer or
 * pass-and-play. This component wires the pure game engine to the hub: it loads and saves this
 * child's progress through `sdk.progress`, follows the hub's sound and motion settings, pauses
 * with the hub, and switches between the menu, setup, match, results, shop, collection, awards
 * and settings screens.
 */

type ScreenId = 'menu' | 'setup' | 'reveal' | 'play' | 'results' | 'shop' | 'collection' | 'awards' | 'settings';

export function ToyboxTrouble({ sdk }: GameProps) {
  const [save, setSave] = useState<ToySave>(() => normalizeSave(sdk.progress.load()));
  const saveRef = useRef(save);
  const commit = useCallback(
    (next: ToySave) => {
      saveRef.current = next;
      setSave(next);
      if (!sdk.progress.save(next)) console.warn('Toybox Trouble: could not save progress');
    },
    [sdk],
  );
  const update = useCallback((fn: (s: ToySave) => ToySave) => commit(fn(saveRef.current)), [commit]);

  const [hub, setHub] = useState<HubSettings>(() => sdk.settings.get());
  const [hubPaused, setHubPaused] = useState(() => sdk.lifecycle.isPaused());
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [controller, setController] = useState<MatchController | null>(null);
  const [result, setResult] = useState<{ match: MatchState; reward: MatchReward | null } | null>(null);
  const rewardRef = useRef<MatchReward | null>(null);

  const sound = useMemo(() => new Sound(), []);
  useEffect(() => {
    sound.open();
    return () => sound.close();
  }, [sound]);

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => {
    const a = sdk.lifecycle.onPause(() => setHubPaused(true));
    const b = sdk.lifecycle.onResume(() => setHubPaused(false));
    return () => {
      a();
      b();
    };
  }, [sdk]);

  useEffect(() => sound.setHub(hub.soundEnabled, hub.musicEnabled), [sound, hub]);
  useEffect(() => sound.setLevels(save.settings.music, save.settings.sfx, save.settings.muted), [sound, save.settings]);
  useEffect(() => sound.setPaused(hubPaused), [sound, hubPaused]);
  useEffect(() => sound.setMusic(screen === 'play' ? 'play' : 'menu'), [sound, screen]);

  // A grown-up's "calm animations" always wins over the game's Lively setting.
  const motion: Motion = save.settings.motion === 'lively' && hub.reducedMotion ? 'calm' : save.settings.motion;

  // Clean up the controller (and its computer-player timer) when it's replaced or the game closes.
  useEffect(() => () => controller?.dispose(), [controller]);

  const makeController = useCallback(
    (match: MatchState) =>
      new MatchController({
        state: match,
        rand: fairRandom,
        // Computer players wait until the match screen is up (not during the turn-order reveal).
        startPaused: true,
        pace: motion === 'off' ? 0.6 : 1,
        pickToy: (who, st) => (st.players[who].home ? pickNewToy(saveRef.current, st.players[who].toys, fairRandom) : null),
        onCommit: (st, steps) => {
          let s = saveRef.current;
          // Toys found by the child are theirs straight away.
          const toys = steps.flatMap((step) => (step.t === 'event' && step.toy && st.players[step.player].home ? [step.toy] : []));
          if (toys.length) s = collectToys(s, toys);
          if (st.winner !== null) {
            // Pay out the moment the winning roll is made, so a refresh can't lose (or repeat) it.
            const done = finishMatch({ ...s, match: st }, st);
            rewardRef.current = done.reward;
            commit(done.save);
          } else commit({ ...s, match: st });
        },
      }),
    [commit, motion],
  );

  const begin = useCallback(
    (mode: MatchMode, difficulty: Difficulty, board: BoardChoice, players: PlayerSetup[], remember?: LastSetup) => {
      const map = board === 'surprise' ? generateMap(fairRandom) : undefined;
      const match = createMatch({ mode, difficulty, players, rand: fairRandom, map });
      rewardRef.current = null;
      update((s) => startMatch(s, match, remember));
      setController(makeController(match));
      setResult(null);
      setScreen('reveal');
    },
    [makeController, update],
  );

  const onSetup = useCallback((c: SetupChoice, remember: LastSetup) => begin(c.mode, c.difficulty, c.board, c.players, remember), [begin]);

  /** Same players and characters again (Play again / Restart). */
  const again = useCallback(
    (from: MatchState) => {
      const players: PlayerSetup[] = from.players.map((p) => ({ name: p.name, character: p.character, kind: p.kind, home: p.home }));
      begin(from.mode, from.difficulty, from.map ? 'surprise' : 'classic', players);
    },
    [begin],
  );

  const onContinue = useCallback(() => {
    const m = saveRef.current.match;
    if (!m) return;
    rewardRef.current = null;
    setController(makeController(m));
    setScreen('play');
  }, [makeController]);

  const onFinished = useCallback((st: MatchState) => {
    setResult({ match: st, reward: rewardRef.current });
    setScreen('results');
  }, []);

  const unlock = useCallback(() => sound.unlock(), [sound]);

  // Every button gives a soft tap (the sound's minimum gap stops it doubling up with others).
  const onClick = useCallback(
    (e: React.MouseEvent) => {
      sound.unlock();
      if ((e.target as Element).closest('button:not(.tt-sq)')) sound.play('tap');
    },
    [sound],
  );

  const onBuy = useCallback(
    (id: string): AwardResult[] | null => {
      const r = buy(saveRef.current, id);
      if (r.ok) {
        commit(r.save);
        sound.play('buy');
        if (r.awarded.length) setTimeout(() => sound.play('award'), 500);
      } else sound.play('nope');
      return r.ok ? r.awarded : null;
    },
    [commit, sound],
  );

  const onEquip = useCallback(
    (id: string, slot: 'character' | 'dice' | 'hat' | 'effect') => {
      sound.play('tap');
      update((s) => equip(s, id === '' ? null : id, slot));
    },
    [sound, update],
  );

  const onSeen = useCallback((ids: string[]) => update((s) => seen(s, ids)), [update]);
  const onSettings = useCallback((p: Partial<GameSettings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } })), [update]);

  const go = (s: ScreenId) => () => {
    sound.play('tap');
    setScreen(s);
  };

  let body: React.ReactNode = null;
  switch (screen) {
    case 'menu':
      body = (
        <Menu
          save={save}
          nickname={sdk.player.nickname}
          onContinue={onContinue}
          onNew={go('setup')}
          onShop={go('shop')}
          onCollection={go('collection')}
          onAwards={go('awards')}
          onSettings={go('settings')}
        />
      );
      break;
    case 'setup':
      body = <Setup save={save} nickname={sdk.player.nickname} onStart={onSetup} onBack={go('menu')} />;
      break;
    case 'reveal':
      body = controller ? <OrderReveal match={controller.state} quick={motion !== 'lively'} onDone={() => setScreen('play')} /> : null;
      break;
    case 'play':
      body = controller ? (
        <GameScreen
          key={controller.state.id}
          controller={controller}
          motion={motion}
          sound={sound}
          dice={save.equipped.dice}
          hat={save.equipped.hat}
          hubPaused={hubPaused}
          onFinished={onFinished}
          onRestart={() => again(controller.state)}
          onLeave={() => {
            setController(null);
            setScreen('menu');
          }}
        />
      ) : null;
      break;
    case 'results':
      body = result ? (
        <Results
          match={result.match}
          reward={result.reward}
          effect={save.equipped.effect}
          hat={save.equipped.hat}
          motion={motion}
          sound={sound}
          onPlayAgain={() => again(result.match)}
          onMenu={go('menu')}
          onCollection={go('collection')}
        />
      ) : null;
      break;
    case 'shop':
      body = <Shop save={save} onBuy={onBuy} onEquip={onEquip} onSeen={onSeen} onBack={go('menu')} motion={motion} />;
      break;
    case 'collection':
      body = <Collection save={save} onBack={go('menu')} onSeen={onSeen} onPlayAs={(id) => onEquip(id, 'character')} />;
      break;
    case 'awards':
      body = <Awards save={save} onBack={go('menu')} />;
      break;
    case 'settings':
      body = <Settings settings={save.settings} hub={hub} onChange={onSettings} onBack={go('menu')} />;
      break;
  }

  return (
    <div className={`toybox-trouble tt-motion-${motion}`} onPointerDown={unlock} onPointerUp={unlock} onKeyDown={unlock} onClick={onClick}>
      <div className="tt-wallpaper" aria-hidden />
      {body}
    </div>
  );
}
