import { useEffect, useState } from 'react';
import type { GameProps } from '@game-sdk';

/** The shape of this game's saved progress. Keep it small and JSON-friendly. */
interface Progress {
  stars: number;
}

/**
 * STARTER TEMPLATE — replace this screen with your game.
 * It demonstrates every part of the SDK a game normally needs.
 */
export function Game({ sdk }: GameProps) {
  // 1. Load saved progress for the current player (null on first play).
  const [progress, setProgress] = useState<Progress>(() => sdk.progress.load<Progress>() ?? { stars: 0 });

  // 2. Follow global settings chosen by a grown-up.
  const [settings, setSettings] = useState(sdk.settings.get);
  useEffect(() => sdk.settings.subscribe(setSettings), [sdk]);

  // 3. Pause timers/animations when the hub pauses the game.
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  useEffect(() => {
    const offPause = sdk.lifecycle.onPause(() => setPaused(true));
    const offResume = sdk.lifecycle.onResume(() => setPaused(false));
    return () => {
      offPause();
      offResume();
    };
  }, [sdk]);

  // 4. React to orientation changes if your layout needs to.
  const [orientation, setOrientation] = useState(sdk.screen.getOrientation());
  useEffect(() => sdk.screen.subscribe(setOrientation), [sdk]);

  const addStar = () => {
    const next = { stars: progress.stars + 1 };
    setProgress(next);
    sdk.progress.save(next); // saved immediately, per player
  };

  const reset = () => {
    sdk.progress.clear();
    setProgress({ stars: 0 });
  };

  return (
    <div className="tpl-game" data-orientation={orientation}>
      <div className="tpl-game__card">
        <p className="tpl-game__hello">
          Hi {sdk.player.nickname}! <span aria-hidden="true">{sdk.player.avatar.emoji}</span>
        </p>
        <h1 className="tpl-game__title">Game Template</h1>
        <p className="tpl-game__note">This is the starter template. Replace this screen with your game.</p>

        <div className="tpl-game__stars" aria-live="polite">
          <span aria-hidden="true">⭐</span> {progress.stars} saved star{progress.stars === 1 ? '' : 's'}
        </div>
        <div className="tpl-game__row">
          <button type="button" className="tpl-game__btn" onClick={addStar}>
            Add a star (tests saving)
          </button>
          <button type="button" className="tpl-game__btn tpl-game__btn--light" onClick={reset}>
            Reset
          </button>
        </div>

        <ul className="tpl-game__facts">
          <li>Sound: {settings.soundEnabled ? 'on' : 'off'}</li>
          <li>Music: {settings.musicEnabled ? 'on' : 'off'}</li>
          <li>Calm animations: {settings.reducedMotion ? 'on' : 'off'}</li>
          <li>Screen: {orientation}</li>
          <li>{paused ? 'Paused' : 'Running'}</li>
        </ul>

        <button type="button" className="tpl-game__btn tpl-game__btn--light" onClick={() => sdk.exitToLauncher()}>
          Back to games
        </button>
      </div>
    </div>
  );
}
