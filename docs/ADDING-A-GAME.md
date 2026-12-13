# Adding a new game

Every game is a self-contained folder in `src/games/`. The launcher finds it automatically, so
you never edit launcher code to add a game.

```
src/games/
  shape-sorter/            ← folder name = game id (kebab-case)
    game.config.ts         ← metadata (bundled with the launcher, tiny)
    index.ts               ← entry point (lazy-loaded when the game opens)
    Game.tsx               ← your game
    game.css               ← styles, scoped under one class
    thumbnail.svg          ← card artwork
    Game.test.tsx          ← tests that run without the launcher
    sounds/, images/ ...   ← any other assets
```

## 1. Create the folder

Copy the starter template and give the copy your game's id: lowercase words joined by hyphens.

```powershell
Copy-Item -Recurse src/game-template src/games/shape-sorter
```

## 2. Register the metadata

Edit `src/games/shape-sorter/game.config.ts`:

```ts
import { defineGame } from '@game-sdk';
import thumbnail from './thumbnail.svg';

export default defineGame({
  id: 'shape-sorter',              // must match the folder name
  title: 'Shape Sorter',
  description: 'Drag each shape into its matching hole!',
  thumbnail,
  category: 'puzzle',             // puzzle | learning | creative | action | music | memory | adventure | other
  section: 'fun',                 // library tab: 'fun' (Fun & Games) | 'learning' (Learning) — see below
  ageRange: { min: 3, max: 5 },   // optional; shown as "Ages 3–5"
  version: '1.0.0',
  status: 'hidden',               // 'hidden' while you build it, then 'available'
  orientation: 'landscape',       // 'any' | 'portrait' | 'landscape' (optional, default 'any')
  theme: { background: '#4DA3FF', accent: '#FFC83D' }, // card + loading screen colours (optional)
  order: 10,                      // optional; lower numbers appear first
  load: () => import('./index'),  // keep this exactly: it makes the game load lazily
});
```

What `status` does:

| Status        | In the library        | Can be opened                          |
| ------------- | --------------------- | -------------------------------------- |
| `available`   | Yes                   | Yes                                    |
| `coming-soon` | Yes, with a badge     | No (the card wiggles)                  |
| `hidden`      | No                    | Only by direct link `#/play/<id>`      |

What `section` does: the library has two tabs, **Fun & Games** and **Learning**, and the hub opens
on a "What shall we do?" screen that picks one. `section` decides which tab a game appears in. Leave it
out and the game goes in **Learning** when `category` is `'learning'`, otherwise in **Fun & Games**. For
a learning app, set `section: 'learning'` (and usually `category: 'learning'`).

If something in the config is wrong (missing field, id not matching the folder, duplicate id) the game
is skipped, the launcher keeps working, and the problem is listed under **Grown-ups → Installed games**
and in the browser console.

## 3. Add artwork

Replace `thumbnail.svg` with your own artwork (SVG, PNG or WebP). Use a **4:3** image, around
800×600 px, under ~200 KB. If you change the file name or type, update the `import` in `game.config.ts`.

The cards share one look: the game's name in big two-line lettering, one large character, smaller friends
around it and sun rays behind. The second line of the name uses the game's `theme.accent`, which is also the
play button's colour. To make a card in this style, add a cover to `tools/cover-art/covers.tsx`, run
`npm run dev`, open `/tools/cover-art/index.html` and click the picture to download it as a WebP.

Always `import` images, sounds and other files from the game folder rather than linking to them by
path or URL. Imported files are fingerprinted and added to the offline cache automatically.

```ts
import popSound from './sounds/pop.mp3';
sdk.audio.playEffect(popSound);
```

## 4. Implement the game

`index.ts` default-exports a `GameModule`. For a React game, wrap your component:

```ts
import { defineReactGame } from '@game-sdk';
import { Game } from './Game';
import './game.css';

export default defineReactGame(Game);
```

```tsx
import type { GameProps } from '@game-sdk';

export function Game({ sdk }: GameProps) {
  return <div className="shape-sorter">Hello {sdk.player.nickname}!</div>;
}
```

A game that doesn't use React (canvas, a game engine, plain DOM) implements `mount` itself:

```ts
import type { GameModule } from '@game-sdk';

const game: GameModule = {
  mount(container, sdk) {
    const canvas = document.createElement('canvas');
    container.append(canvas);
    // ...start your loop...
    return () => {
      // ...stop your loop, save progress...
      canvas.remove();
    };
  },
};
export default game;
```

### The SDK (`sdk`)

| API | Purpose |
| --- | --- |
| `sdk.player` | `{ id, nickname, avatar: { emoji, color, label } }` for the child who is playing (read-only) |
| `sdk.progress.load<T>()` | This player's saved data for this game, or `null` |
| `sdk.progress.save(data)` | Save JSON-friendly data for this player. Returns `false` if storage failed |
| `sdk.progress.clear()` | Delete this player's data for this game |
| `sdk.settings.get()` / `.subscribe(fn)` | `{ soundEnabled, musicEnabled, reducedMotion }` set by a grown-up |
| `sdk.audio.playEffect(src)` | Plays a sound effect, but only if sound is on and the game isn't paused |
| `sdk.audio.playMusic(src)` / `.stopMusic()` | Looping music that follows the Music setting and pauses with the game |
| `sdk.lifecycle.onPause(fn)` / `.onResume(fn)` / `.isPaused()` | Fired by the pause menu, app switching, or holding the phone the wrong way round |
| `sdk.screen.getOrientation()` / `.subscribe(fn)` | `'portrait'` or `'landscape'` |
| `sdk.exitToLauncher()` | Go back to the library (for example from a "finished" screen) |
| `sdk.reportError(err)` | Show the friendly "this game got stuck" screen |

Every subscribe/onX call returns an unsubscribe function. Listeners are cleaned up automatically
when the game closes.

### Rules of the road

- **Import only from `@game-sdk` and your own folder.** Never import launcher files or another game.
- **Scope your CSS** under one root class (e.g. `.shape-sorter`) so it can't affect anything else.
- **Fill the container.** Your root element should be `position: absolute; inset: 0`.
- **Keep the top-left corner clear** (about 80×80 px). The hub's pause button is always there.
- **Respect safe areas** with `env(safe-area-inset-*)` padding (see `game-template/game.css`).
- **On drag/swipe play areas, set `touch-action: none`** on that element so gestures reach the game.
- **Save little and often**, for example after each level or star, not only on exit.
- **Stop timers and animations on pause**, and use `sdk.settings.get().reducedMotion` to calm effects.
- **No network requests, external links, ads or purchases.** Everything must work offline.
- Orientation: if you set `orientation`, the hub tries to lock the screen. Where locking isn't allowed
  (iPhones, browser tabs), it shows a friendly "turn your phone" prompt and pauses the game.
- If the game crashes, only the game closes. The child sees **Try again / Back to games**.

## 5. See it in the launcher

```powershell
npm run dev
```

Open the address it prints. A game with `status: 'available'` appears in the library straight away.
While it's `hidden`, open it directly at `http://localhost:5173/#/play/shape-sorter`.
The starter template is also listed in dev mode (with a **DEV** badge) for reference. It is never
included in production builds.

To try it on your phone over Wi-Fi, open the **Network** address printed by `npm run dev`. It's
not installable/offline in this mode; see the main README for installing.

## 6. Test it on its own

`Game.test.tsx` renders the game with `createMockSdk()`, a real SDK backed by in-memory storage,
so tests don't need the launcher:

```tsx
const mock = createMockSdk({ player: { nickname: 'Robin' } });
render(<Game sdk={mock.sdk} />);
// ...interact...
expect(mock.sdk.progress.load()).toEqual({ stars: 2 });
mock.pause();                 // simulate the pause menu
mock.setSettings({ soundEnabled: false });
expect(mock.exitCalls).toBe(1);
```

The template test also checks that `game.config.ts` is valid and that the id matches the folder.

```powershell
npm test
```

## 7. Ship it

Set `status: 'available'`, bump `version` when you change the game later, then:

```powershell
npm test
```

```powershell
npm run build
```

Upload the new `dist/` folder to where the app is hosted (see README). On the phone, open the app
once while online. When **Grown-ups → About this app** shows **Update now**, tap it. The new game is
then cached and works offline.

### Changing saved data later

Saved progress is stored with the game's `version`. If you change the shape of your saved data,
handle old data when loading, for example:

```ts
const saved = sdk.progress.load<{ stars?: number; level?: number }>();
const progress = { stars: saved?.stars ?? 0, level: saved?.level ?? 1 };
```
