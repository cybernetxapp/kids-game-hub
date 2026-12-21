import { Component, StrictMode, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameModule, GameSDK } from '../types';

export interface GameProps {
  sdk: GameSDK;
}

class GameErrorBoundary extends Component<{ sdk: GameSDK; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[game] crashed', error, info.componentStack);
    this.props.sdk.reportError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Turns a React component into a GameModule.
 * The game gets its own React root, so a crash inside it cannot take down the launcher.
 */
export function defineReactGame(Game: ComponentType<GameProps>): GameModule {
  return {
    mount(container, sdk) {
      const root = createRoot(container, {
        onUncaughtError: (error) => sdk.reportError(error),
      });
      root.render(
        <StrictMode>
          <GameErrorBoundary sdk={sdk}>
            <Game sdk={sdk} />
          </GameErrorBoundary>
        </StrictMode>,
      );
      // The launcher closes games from inside its own React commit; unmounting another
      // root synchronously there is not allowed, so defer it by a microtask.
      // GameHost keeps `sdk.progress.save` open until then, so effect cleanups can still save.
      return () => queueMicrotask(() => root.unmount());
    },
  };
}
