import type { GameSection } from '../game-system/types';
import { useSyncExternalStore } from 'react';

/**
 * Hash-based routing: works offline, from any folder, and with the phone's back button.
 *   #/              → "What shall we do?" — pick Fun & Games, Learning or Videos
 *   #/fun           → Fun & Games library tab
 *   #/learning      → Learning library tab
 *   #/videos        → Videos tab
 *   #/watch/<id>    → one video playing
 *   #/play/<gameId> → a running game
 *   #/grown-ups     → parent area (behind the parental gate)
 */

/** The library tabs: the two kinds of game, plus the YouTube channel. */
export type LibraryTab = GameSection | 'videos';

export type Route =
  | { name: 'home' }
  | { name: 'library'; section: LibraryTab }
  | { name: 'watch'; videoId: string }
  | { name: 'play'; gameId: string }
  | { name: 'parent' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+|\/+$/g, '');
  const [first, second] = path.split('/');
  if (first === 'play' && second) return { name: 'play', gameId: decodeURIComponent(second) };
  if (first === 'watch' && second) return { name: 'watch', videoId: decodeURIComponent(second) };
  if (first === 'grown-ups') return { name: 'parent' };
  if (first === 'fun' || first === 'learning' || first === 'videos') return { name: 'library', section: first };
  return { name: 'home' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'play':
      return `#/play/${encodeURIComponent(route.gameId)}`;
    case 'watch':
      return `#/watch/${encodeURIComponent(route.videoId)}`;
    case 'parent':
      return '#/grown-ups';
    case 'library':
      return `#/${route.section}`;
    default:
      return '#/';
  }
}

export function navigate(route: Route, options: { replace?: boolean } = {}) {
  const hash = routeToHash(route);
  if (window.location.hash === hash) return;
  if (options.replace) window.history.replaceState(null, '', hash);
  else window.history.pushState(null, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Leave the current screen for home. Uses history.back when home is the previous entry so the back stack stays tidy. */
export function goHome() {
  if (window.history.state?.fromHome) window.history.back();
  else navigate({ name: 'home' }, { replace: true });
}

/** Navigate forward from home, remembering that home is behind us. */
export function openFromHome(route: Route) {
  window.history.pushState({ fromHome: true }, '', routeToHash(route));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  window.addEventListener('popstate', cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener('popstate', cb);
  };
}

const getHash = () => window.location.hash;

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash, () => '');
  return parseRoute(hash);
}
