# Kids Game Hub

A safe, offline game launcher for young children. It's an installable Progressive Web App (PWA)
for Android and iPhone, with player profiles, a parent area and a plug-in system for adding games.

- No accounts, servers, ads, purchases, tracking or external links in the hub or its games.
  The one exception is the **Videos** tab, which plays our own YouTube channel through YouTube's player.
- Everything (players, settings, progress) is stored only on the phone.
- Works offline once installed, including every game. Only videos need the internet.

> **Games:** [Hop Dash](src/games/hop-dash/README.md) (rhythm platformer),
> [My Happy Street](src/games/my-happy-street/README.md) (character creator, dress-up, dollhouse and
> neighbourhood), [Deep Sea Catch](src/games/deep-sea-catch/README.md) (deep-sea fishing, upgrades
> and a fish book) and [Lost Dragon Island](src/games/lost-dragon-island/README.md) (hatch and raise
> dragons, restore an island, sail to new ones), [Toybox Trouble](src/games/toybox-trouble/README.md)
> (a ramps-and-slides family board game for 2–4 players or against the computer), and
> [Sticker Shop Studio](src/games/sticker-shop-studio/README.md) (decorate four little shops with stickers). To add more, see **[docs/ADDING-A-GAME.md](docs/ADDING-A-GAME.md)**.

## Quick start (computer)

Requires Node.js 22.12 or newer (developed with Node 26).

```powershell
npm install
```

```powershell
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload (also lists the starter template, marked **DEV**) |
| `npm test` | Runs the test suite |
| `npm run build` | Type-checks and builds the production app into `dist/` |
| `npm run preview` | Serves `dist/` locally to try the real offline build |
| `npm run icons` | Regenerates app icons and iOS splash screens from `src/launcher/assets/logo.svg` |

## Putting it on your phone

The app only needs to be downloaded once; after that it runs offline. To install a PWA, browsers
require it to be served over **HTTPS**, so host the `dist/` folder on any static HTTPS host.
The files are just HTML/JS/images: there is no backend, and no data is ever sent back to the host.

1. Build it:
   ```powershell
   npm run build
   ```
2. Upload the **contents of `dist/`** to a static host. Free options include GitHub Pages,
   Cloudflare Pages and Netlify. The app uses relative paths, so it works at the root of a domain
   or in a sub-folder (e.g. `https://you.github.io/kids-game-hub/`).
3. Open that address on the phone and install it:
   - **Android (Chrome):** tap **Install app** when offered, or menu **⋮ → Install app / Add to Home screen**.
     The Grown-ups area also shows an **Install on this phone** button when the browser allows it.
   - **iPhone/iPad (Safari):** tap **Share → Add to Home Screen**.
4. Launch it from the home-screen icon once while online. **Grown-ups → About this app** shows
   **Works offline: Yes** when everything is cached. From then on it works in airplane mode.

**Updating:** rebuild and upload `dist/` again. Next time the app is opened online it downloads the
update in the background. To avoid interrupting a game, it never reloads itself. Instead, **Update now**
appears in **Grown-ups → About this app**. (Closing and reopening the app also picks it up.)

**Keeping data safe:** progress lives in the phone's browser storage for the installed app.
Uninstalling the app or clearing the browser's site data deletes it. On iPhone, the home-screen
app keeps its own storage, separate from Safari tabs.

Trying it over Wi-Fi without hosting: `npm run dev` prints a **Network** address you can open on a
phone on the same Wi-Fi. That's fine for a look, but plain `http://` can't install or work offline.

## Using the app

- **First launch:** a grown-up adds the first player (nickname + avatar).
- **Home:** a "What shall we do?" choice between **Fun & Games**, **Learning** and **Videos**, then the library
  with a tab for each (games pick their tab with `section` in `game.config.ts`). Tap a card to play. The player chip (top right) switches players.
- **Videos:** the full episodes from [Byte's BIG Adventures](https://www.youtube.com/@BytesBIGAdventures)
  (not Shorts), newest first, played inside the app. See [Videos](#videos).
- **In a game:** the round **pause** button (top left) opens **Keep playing / Back to games**.
  The phone's back gesture also returns to the library.
- **Grown-ups** (lock button): protected by four numbers spelled out in words
  (e.g. "five - four - seven - six"), typed on a keypad as 5476. Inside:
  - add, edit and delete players (deleting removes their progress)
  - view and reset each player's progress per game
  - sound effects, music, calm animations, full-screen games
  - installed games with version, category, age and status, and per-game progress reset
  - reset all progress
  - app version, offline status, install and update

## How it's built

React 19 + TypeScript + Vite, with `vite-plugin-pwa` (Workbox) for the service worker. There is no
router or state library: hash-based routing (`#/`, `#/fun`, `#/learning`, `#/videos`, `#/watch/<id>`, `#/play/<id>`, `#/grown-ups`) works offline and
with the back button, and small observable stores sit on `localStorage`.

```
src/
  main.tsx                 app start: service worker, gesture blocking, render
  launcher/                children's UI: home, library, cards, empty state, welcome, router, UI sounds
  videos/                  Videos tab: list, cards, player
  profiles/                player profiles: avatars, store, form, switcher
  settings/                grown-ups area, parental gate, settings store, PWA status
  game-system/             the platform games plug into
    types.ts               GameDefinition / GameModule / GameSDK contract
    registry.ts            validation + catalogue building
    gameRegistry.ts        auto-discovers src/games/*/game.config.ts
    GameHost.tsx           lazy load, mount, pause, orientation, crash isolation
    createGameSession.ts   SDK implementation for one running game
    progress.ts            per-player, per-game progress storage
    sdk/                   the only module games import (`@game-sdk`), incl. createMockSdk
  game-template/           starter template to copy for new games (dev-only in the launcher)
  games/                   real games go here, one folder each
  components/              shared UI: Button, Sheet, ConfirmDialog, Toggle, Avatar, Icon
  storage/                 key/value storage abstraction + persistent store
  styles/                  design tokens and stylesheets
```

Key decisions:

- **Isolation:** the launcher never imports game code directly. Each game's metadata is read at build
  time; its code is a separate chunk loaded only when opened. React games get their own React root.
  A game that fails to load or crashes shows a friendly retry screen while the launcher keeps working.
- **Offline:** every built file (all games and assets included) is precached by the service
  worker, so installed games keep working with no connection.
- **Child-safe defaults:** no pinch/double-tap zoom, pull-to-refresh, text selection or long-press
  menus. Touch targets are 48–64 px, and reduced motion is honoured (phone setting or Grown-ups toggle).
- **Storage keys** are prefixed `kgh.`: `kgh.profiles.v1`, `kgh.settings.v1`, `kgh.videos.v1`,
  `kgh.progress.<playerId>.<gameId>`.

## Videos

`public/videos.json` is the list behind the Videos tab. Thumbnails and the player come from YouTube, and
nothing is requested from YouTube until the tab is opened.

- **Keeping the list current:** `npm run videos` rebuilds it from the channel's public feed (no API key).
  Every deploy runs it, and `.github/workflows/check-videos.yml` checks hourly and redeploys when the
  list has changed. Phones pick up the new list without an app update. If YouTube's feed is down, the
  last list is kept. GitHub pauses scheduled checks after 60 days with no commits; re-enable it under
  **Actions → Check for new videos**.
- **Another channel:** change `CHANNEL_ID` in `scripts/update-videos.mjs`.
- **Player:** YouTube's privacy-enhanced embed (`youtube-nocookie.com`), sandboxed so nothing in it can
  open another page. Only videos in the list can play, and when one ends the hub shows its own
  **Watch again / More videos** screen. YouTube's own terms and any ads still apply.
- **Offline:** the tab explains that videos need the internet.

## Tests

`npm test` covers the game registry and validation, the game session SDK, the game host (lazy
loading a registered test module, saving, exit, load failures, crashes, pause, orientation),
profiles (create/edit/switch/delete with progress, persistence, corrupt data), the parental gate,
routing, app navigation flows, the Videos tab, and the starter template.

## Notes

- `npm audit` reports moderate advisories in Workbox's build-time `glob` dependency. They affect the
  build tooling only, not the app that runs on the phone.
- This folder is inside OneDrive. Syncing `node_modules` can be slow; you may want to exclude it.
