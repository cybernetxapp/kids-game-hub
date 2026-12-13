import { useEffect, useState } from 'react';
import type { GameDefinition } from '../game-system/types';
import type { GameRegistry } from '../game-system/registry';
import { useProfiles } from '../profiles/profileStore';
import { settingsStore, useReducedMotion } from '../settings/settingsStore';
import { ParentGate } from '../settings/ParentGate';
import { ParentArea } from '../settings/ParentArea';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Button } from '../components/Button';
import { goHome, navigate, openFromHome, useRoute } from './router';
import { HomeScreen } from './HomeScreen';
import { PlayScreen } from './PlayScreen';
import { WatchScreen } from '../videos/WatchScreen';
import { Welcome } from './Welcome';
import { uiSounds } from './uiSounds';

function requestGameFullscreen() {
  // Also when installed: on Android this hides the status bar and the back/home buttons too.
  if (!settingsStore.get().fullScreenGames || document.fullscreenElement) return;
  const el = document.documentElement as HTMLElement & { requestFullscreen?: HTMLElement['requestFullscreen'] };
  void el.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {
    /* not allowed or unsupported (e.g. iPhone) — play in the normal window */
  });
}

export function App({ registry }: { registry: GameRegistry }) {
  const route = useRoute();
  const { profiles, active } = useProfiles();
  const reducedMotion = useReducedMotion();
  const [parentUnlocked, setParentUnlocked] = useState(false);

  // One switch for all animations, driven by the setting and the phone's preference.
  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full';
  }, [reducedMotion]);

  // Re-lock the grown-ups area whenever it is left.
  useEffect(() => {
    if (route.name !== 'parent') setParentUnlocked(false);
  }, [route.name]);

  const launch = (game: GameDefinition) => {
    uiSounds.open();
    requestGameFullscreen();
    openFromHome({ name: 'play', gameId: game.id });
  };

  const watch = (videoId: string) => {
    uiSounds.open();
    requestGameFullscreen();
    openFromHome({ name: 'watch', videoId });
  };

  let screen;
  if (route.name === 'parent') {
    screen = parentUnlocked ? (
      <ParentArea registry={registry} onDone={goHome} />
    ) : (
      <ParentGate onPass={() => setParentUnlocked(true)} onCancel={goHome} />
    );
  } else if (!active) {
    // First run (or every player was deleted): a grown-up adds a player.
    screen = <Welcome />;
  } else if (route.name === 'play') {
    screen = <PlayScreen registry={registry} gameId={route.gameId} player={active} onExit={goHome} />;
  } else if (route.name === 'watch') {
    screen = <WatchScreen key={route.videoId} videoId={route.videoId} onExit={goHome} />;
  } else {
    screen = (
      <HomeScreen
        registry={registry}
        player={active}
        playerCount={profiles.length}
        onPlay={launch}
        onWatch={(video) => watch(video.id)}
        onOpenParent={() => openFromHome({ name: 'parent' })}
        section={route.name === 'library' ? route.section : undefined}
        onSection={(section, fromChoice) =>
          // From the choice screen, push so the phone's Back returns to it; between tabs, just swap.
          navigate({ name: 'library', section }, { replace: !fromChoice })
        }
      />
    );
  }

  return (
    <ErrorBoundary
      fallback={(reset) => (
        <div className="not-found" role="alert">
          <div className="not-found__emoji" aria-hidden="true">
            🙈
          </div>
          <h1>Oops! Something went wrong.</h1>
          <Button
            variant="primary"
            size="lg"
            icon="home"
            onClick={() => {
              goHome();
              reset();
            }}
          >
            Back to games
          </Button>
        </div>
      )}
    >
      <div className="screen" key={route.name}>
        {screen}
      </div>
    </ErrorBoundary>
  );
}
