/**
 * The contract between the launcher and every game.
 *
 * Games only ever import from `@game-sdk` (src/game-system/sdk), which re-exports
 * these types. The launcher never imports anything from inside a game folder
 * except its `game.config.ts`, which is discovered automatically.
 */

export type GameStatus =
  /** Shown in the library and playable. */
  | 'available'
  /** Shown in the library with a "Coming soon" badge; cannot be launched. */
  | 'coming-soon'
  /** Registered but not shown to children (e.g. work in progress). */
  | 'hidden';

export type GameCategory =
  | 'puzzle'
  | 'learning'
  | 'creative'
  | 'action'
  | 'music'
  | 'memory'
  | 'adventure'
  | 'other';

/** Which shelf of the library a game sits on. */
export type GameSection =
  /** "Fun & Games": play for fun. */
  | 'fun'
  /** "Learning": apps that teach (letters, numbers, words...). */
  | 'learning';

export type OrientationPreference = 'any' | 'portrait' | 'landscape';
export type Orientation = 'portrait' | 'landscape';

export interface AgeRange {
  min: number;
  max?: number;
}

/** Everything the launcher needs to show and start a game. Lives in `<game>/game.config.ts`. */
export interface GameDefinition {
  /** Unique, kebab-case, and the same as the game's folder name. e.g. "shape-sorter". */
  id: string;
  title: string;
  /** One short, child-friendly sentence. */
  description: string;
  /** Artwork URL. Import an image from the game folder: `import thumbnail from './thumbnail.svg'`. */
  thumbnail: string;
  category: GameCategory;
  /**
   * Library tab the game appears in. Defaults to "learning" when `category` is "learning",
   * otherwise "fun". The registry always fills this in.
   */
  section?: GameSection;
  /** Semantic version of the game, e.g. "1.0.0". Stored alongside saved progress. */
  version: string;
  status: GameStatus;
  ageRange?: AgeRange;
  /** Defaults to "any". */
  orientation?: OrientationPreference;
  /** Card and loading-screen colours. Defaults to the hub palette. */
  theme?: {
    /** Background colour behind the artwork and on the loading screen. */
    background: string;
    /** Accent used for the Play button. */
    accent?: string;
  };
  /** Lower numbers appear first in the library. Defaults to 100. */
  order?: number;
  /**
   * Lazily loads the game's code. Must be a dynamic import so each game is a separate
   * chunk that is only downloaded (or read from the offline cache) when opened:
   * `load: () => import('./index')`
   */
  load: () => Promise<{ default: GameModule }>;
}

export type Unsubscribe = () => void;

export interface PlayerInfo {
  readonly id: string;
  readonly nickname: string;
  readonly avatar: {
    readonly id: string;
    readonly emoji: string;
    readonly color: string;
    readonly label: string;
  };
}

export interface GameSettings {
  readonly soundEnabled: boolean;
  readonly musicEnabled: boolean;
  readonly reducedMotion: boolean;
}

/** The API the launcher gives to a running game. */
export interface GameSDK {
  readonly gameId: string;
  /** The child who is playing. Read-only; games cannot change profiles. */
  readonly player: PlayerInfo;

  /** Close the game and go back to the library. */
  exitToLauncher(): void;

  /** Progress saved per player and per game, on this device only. */
  readonly progress: {
    /** Returns the saved data, or null if nothing has been saved yet. */
    load<T = unknown>(): T | null;
    /** Saves JSON-serialisable data. Returns false if it could not be stored. */
    save<T = unknown>(data: T): boolean;
    clear(): void;
  };

  /** Global settings chosen by a grown-up. Games must respect these. */
  readonly settings: {
    get(): GameSettings;
    subscribe(listener: (settings: GameSettings) => void): Unsubscribe;
  };

  /**
   * Sound helpers that automatically respect the sound/music settings and stop
   * when the game is paused or closed. Pass URLs imported from the game folder.
   */
  readonly audio: {
    playEffect(src: string, options?: { volume?: number }): void;
    playMusic(src: string, options?: { volume?: number; loop?: boolean }): void;
    stopMusic(): void;
  };

  readonly screen: {
    readonly preferredOrientation: OrientationPreference;
    getOrientation(): Orientation;
    subscribe(listener: (orientation: Orientation) => void): Unsubscribe;
  };

  /**
   * Pause fires when the pause menu opens, the app goes to the background,
   * or the phone is held the wrong way round. Stop timers/animations on pause.
   */
  readonly lifecycle: {
    onPause(listener: () => void): Unsubscribe;
    onResume(listener: () => void): Unsubscribe;
    isPaused(): boolean;
  };

  /** Report an unrecoverable error. The launcher shows a friendly error screen. */
  reportError(error: unknown): void;
}

/** Optionally returned from `mount`; called when the game is closed. Save progress here. */
export type GameCleanup = () => void;

/**
 * What a game's entry file default-exports.
 * Framework-agnostic: render into `container` with React, canvas, plain DOM, or anything else.
 * For React games use `defineReactGame(Component)`.
 */
export interface GameModule {
  mount(container: HTMLElement, sdk: GameSDK): GameCleanup | void | Promise<GameCleanup | void>;
}
