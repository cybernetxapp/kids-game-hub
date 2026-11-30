# Hop Dash

A rhythm platformer for Kids Game Hub. Pip runs on its own; the child taps (or presses Space / Up,
or clicks) to hop over spikes, gaps and bobbing creatures in time with the music. It has five levels,
three stars per level, an Easy Mode, and per-child progress.

Everything is original and generated in code: graphics (Canvas 2D), music and sound effects (Web
Audio synthesizer). There are no image or audio files to download, so the game works fully offline.

## Folder map

```
hop-dash/
  game.config.ts        hub registration (id, title, orientation: 'landscape', ...)
  index.ts              entry point (defineReactGame)
  HopDash.tsx           React root: screens, saving, hub pause → engine
  game.css              all styles, scoped under .hop-dash
  thumbnail.svg         library card artwork
  engine/
    types.ts            level data types (the "level format")
    constants.ts        physics tuning + Normal / Easy / Strict rules
    world.ts            the simulation: pure, deterministic, fixed 120 Hz step
    collision.ts        geometry helpers
    solver.ts           finds a winning tap sequence (used by tests and dev autoplay)
    GameEngine.ts       game loop, input, camera, effects, music sync
  levels/
    builder.ts          helpers for writing levels on the beat grid
    01-…05-*.ts         the five levels
    index.ts            level order
    levels.test.ts      proves every level is beatable, with every star
  render/
    Renderer.ts         draws a frame (backgrounds, objects, Pip, HUD)
    themes.ts           the five worlds: colours, parallax layers, decorations
    character.ts        Pip and friends: drawing, animation, the character list
    particles.ts        pooled particle effects
  audio/
    AudioEngine.ts      synthesizer, music scheduler, sound effects
    songs.ts            the songs, as text patterns
  progress/progress.ts  save format, unlocking, stars
  ui/                   menus, level cards, result screens, settings
```

## How it fits the hub

| Hub feature | How Hop Dash uses it |
| --- | --- |
| Player profiles / saving | `sdk.progress` (one save per child). See `progress/progress.ts`. Saved after every attempt, completion and settings change. |
| Pause / back to games | The hub's pause button only. `sdk.lifecycle.onPause` freezes the loop, physics, animation and audio; `onResume` continues on the same frame. |
| Sound & music settings | `sdk.settings`. Music plays only if the hub's Music is on **and** the in-game Music toggle is on; same for Sounds. The in-game toggles can only turn things off. |
| Calm animations | `settings.reducedMotion` → no screen shake or flashes, fewer particles. |
| Orientation | `orientation: 'landscape'` in the config; the hub locks or shows "turn your phone". |
| Offline | No network requests. The game's JS/CSS chunk is precached by the hub's service worker. |

Audio uses the Web Audio API directly, not `sdk.audio`: the SDK plays audio files through `<audio>`
elements, which can't be kept in time with the gameplay. `AudioEngine` follows the same rules as the
SDK: it checks the settings, goes silent on pause, and is closed when the game closes. Browsers
only allow sound after a tap, so the engine is unlocked on the first touch.

## Physics in one paragraph

Units are tiles (Pip = 1×1). Pip runs at the level's `speed` (7–9 tiles/s). A jump rises 2 tiles
and lasts 0.5 s, so it covers about 4 tiles. Bounce pads reach ~4 tiles high. Air rings give a
fresh jump in mid-air. The simulation runs at a fixed 120 steps per second whatever the screen's
frame rate, so it plays the same on every device. A tap is remembered for 0.13 s before landing
(*jump buffer*), a jump still works 0.08 s after running off an edge (*coyote time*), holding keeps
hopping, and hitboxes are smaller than the drawings. Easy Mode runs time at 80 %, widens all of
those windows, and adds checkpoint flags.

## Adding a level

1. Copy `levels/01-sunny-start.ts` to `levels/06-my-level.ts`.
2. Pick a tempo. Use `speed = bpm / 15` so one beat is exactly 4 tiles:
   ```ts
   const b = new LevelBuilder(124, 124 / 15);
   ```
3. Place obstacles by **the beat the child should tap on**. The builder puts the obstacle where a
   jump on that beat clears it neatly, which keeps the level in time with the music:
   ```ts
   b.sign(2, '👆 Tap to jump!');     // hint post
   b.spikes(6);                     // 1 spike, jump on beat 6
   b.spikes(9, 2);                  // 2 spikes, jump on beat 9
   b.gap(12, 3);                    // 3-tile gap
   b.step(16, 10);                  // block 10 long, 1 high, hop onto it on beat 16
   b.spikes(18.5, 1, 1);            // spike standing on that block (y = 1)
   b.starOver(22);                  // star at the top of a jump on beat 22
   b.checkpoint(24);                // Easy Mode flag (put it on flat, safe ground)
   b.mover(b.apex(28), 0.9, 0.35, 2, 'low');   // jellyfish/bee, low as Pip arrives: jump it
   b.mover(b.apex(31), 2.3, 0.9, 2, 'high');   // high as Pip arrives: run underneath
   b.padAt(b.x(34));                // bounce pad
   b.gapAt(b.x(38) + 1.5, 8);       // raw tile positions for anything custom…
   b.orbAt(b.x(38) + 5, 1.7);       // …like a ring over a wide gap
   b.lift(b.x(44) + 6, 0.9, 4, 0.5, 4, 'rising'); // moving platform
   ```
   Every level needs **exactly three stars** (early, middle, late) and about 2 seconds of empty
   running at the start.
4. Finish with metadata and the finish line's beat:
   ```ts
   export default b.build(
     { id: 'my-level', name: 'My Level', tagline: 'One short line', difficulty: 3, theme: 'ocean', song: 'ocean' },
     96, // finish beat → 96 × 4 tiles; aim for 30–90 seconds
   );
   ```
5. Add it to the list in `levels/index.ts`. It appears in level select automatically and unlocks
   when the previous level is completed.
6. Run `npm test`. `levels.test.ts` runs the **solver** on the new level and fails if it can't be
   completed with all three stars on a 25 ms timing grid, in Easy Mode, and with extra-strict
   hitboxes. When a check fails, the test prints `reached`: how far (0–1) the best attempt got.
   That points to the obstacle that needs moving.
7. Watch it play itself: run `npm run dev`, start the level, then in the browser console type
   `__hopDash.autoplay(true)`. (This dev tool is not included in production builds.)

### Design rules the levels follow

- Introduce one new idea at a time, with a sign and lots of space, before combining it with others.
- Keep at least one beat between obstacles in early levels, and two before anything new.
- Max 2 spikes in a row (the finale has a single triple). Gaps up to 3 tiles early, 4–5 later.
- Bobbers marked `'high'` should be safe to run under; `'low'` ones are jumped like a spike.

## Adding a world (theme)

Add an entry to `THEMES` in `render/themes.ts` and its id to `ThemeId` in `engine/types.ts`. A theme
is colours plus a few painting functions:

- `sky`: gradient stops.
- `ground`, `block`, `spike`, `platform`, `pad`: colours. `ground.edge` picks the top edge style
  (`grass`, `frosting`, `sand`, `moss`, `neon`).
- `layers`: parallax layers (far → near). `paint()` runs **once** per screen size into an
  off-screen canvas. Draw with the `wrap()` helper so the layer tiles seamlessly.
- `backdrop()` / `ambient()`: live animated parts (sun, light rays, bubbles, fireflies). Keep these
  cheap, because they run every frame. Use `env.pulse` (1 on the beat, fading after) for beat effects,
  and skip extras when `env.reduced` is true.
- `deco()`: small ground decorations, called per tile with a stable random number.
- `bobber`: which moving hazard to draw (`jelly`, `bee`, `comet`, `gumball`). Add new ones in
  `Renderer.drawBobber`.

## Adding music

Songs live in `audio/songs.ts` as text patterns, one character per 16th note. Each pattern line
(lead, arp, drums, bass) fills one bar:

```ts
leadA: ['5.3.5.8.6.5.3...', ...],  // digits = scale degrees, 8 9 a b = an octave up, '-' = hold, '.' = rest
kick:  'x...x...x...x...',         // 'x' hit, 'o' soft hit
bass:  'x..x..x.x..x.o..',         // 'x' chord root, 'o' octave, '5' fifth
chords: [1, 5, 6, 4],              // one chord per bar (I–V–vi–IV)
```

Give it a new key in `SONGS` and point a level's `song` at it. The tempo comes from the level's
`bpm`, and the music is scheduled from the game clock, so it always stays in time with the level,
including Easy Mode's slower speed and checkpoint restarts.

## Characters (friends)

Pip is the starter. Finishing each level unlocks one new friend: Clover the bunny (Sunny Start),
Sprinkles the candy kitty (Candy Bounce), Bubbles the axolotl (Underwater Rush), Coco the monkey
(Jungle Jump) and Zip the space buddy (Neon Galaxy). Children pick who to play as from **Friends**
on the main menu, or straight from the "New friend!" box on the level-complete screen. All friends
share Pip's body, hitbox and animation, so they play exactly the same. Only the look changes.

Unlocks aren't stored separately: a friend is unlocked when its `unlockLevel` is completed in the
save, so old saves get their friends automatically. The choice is saved as `character`.

### Adding a character

Add an entry to `CHARACTERS` in `render/character.ts`:

```ts
{ id: 'pebble', name: 'Pebble', species: 'the penguin', unlockLevel: 'my-level',
  light: '#…', base: '#…', dark: '#…', ink: '#…', cheek: '#…', accent: '#…',
  topper: 'cat', spots: ['#fff'], whiskers: false, patch: undefined }
```

`light/base/dark` colour the body, `accent` colours the head extra (leaf, ear lining, frills,
antenna tips) and the sparkles. `topper` picks the head extra; add a new one as a `case` in
`drawTopper()`. A test checks there is one new character per level, so add a character when you
add a level.

## Future ideas (where they'd go)

- **New obstacles:** add a type in `engine/types.ts`, its collision in `World.step`, a builder
  helper in `levels/builder.ts` and its drawing in `Renderer.drawObjects`.
- **Power-ups / bonus collectibles:** follow how stars work (type → `World.step` event →
  `GameEngine.handleEvents` for effects → `progress.ts` to save).
- **Special challenges:** a level is just data, so a challenge can be a `LevelDef` with its own rules
  (e.g. `NORMAL_RULES` with a faster `timeScale`).

## Saved data

```ts
{ version: 1, easyMode, musicOn, soundOn, character /* id from CHARACTERS */,
  levels: { [levelId]: { completed, stars /* bit mask */, bestRunStars, bestPercent, attempts, completions } } }
```

If you change this shape, keep `normalizeSave()` able to read old saves (missing fields get defaults).
Bump `version` in `game.config.ts` when you release changes.
