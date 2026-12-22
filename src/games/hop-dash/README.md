# Hop Dash

A rhythm platformer for Kids Game Hub. Pip runs on its own; the child taps (or presses Space / Up,
or clicks) to hop over spikes, gaps and bobbing creatures in time with the music. It has eight levels,
three stars per level, nine friends to play as, hats to earn, Endless Hop, an Easy Mode, and
per-child progress.

Everything is original and generated in code: graphics (Canvas 2D), music and sound effects (Web
Audio synthesizer). There are no image or audio files to download, so the game works fully offline.

## Folder map

```
hop-dash/
  game.config.ts        hub registration (id, title, orientation: 'landscape', ...)
  index.ts              entry point (defineReactGame)
  HopDash.tsx           React root: screens, saving, hub pause → engine
  game.css              all styles, scoped under .hop-dash
  thumbnail.webp        library card artwork
  engine/
    types.ts            level data types (the "level format")
    constants.ts        physics tuning + Normal / Easy / Strict rules
    world.ts            the simulation: pure, deterministic, fixed 120 Hz step
    collision.ts        geometry helpers
    inputs.ts           recorded taps and holds, for replaying a solved run
    solver.ts           finds a winning run (used by tests and dev autoplay)
    GameEngine.ts       game loop, input, camera, effects, music sync
  levels/
    builder.ts          helpers for writing levels on the beat grid
    01-…08-*.ts         the eight levels
    index.ts            level order
    endless.ts          Endless Hop: the pieces and how a run is stitched together
    levels.test.ts      proves every level is beatable, with every star
    endless.test.ts     the same for every Endless Hop piece and several whole runs
  render/
    Renderer.ts         draws a frame (backgrounds, objects, Pip, HUD)
    themes.ts           what a world is made of, and the list of worlds
    worlds/*.ts         the eight worlds: colours, parallax layers, decorations
    scenery.ts          shared scenery: hills, clouds, trees, leaves
    creatures.ts        moving hazards (bee, jellyfish, parrot, rain cloud...)
    extras.ts           bubble, parasol, ride cloud, sparkles
    character.ts        Pip and friends: drawing, animation, the character and hat lists
    art.test.ts         draws everything on a strict canvas that rejects bad numbers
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
| Player profiles / saving | `sdk.progress` (one save per child). See `progress/progress.ts`. Saved the moment a run ends (before its animation), on every settings change, and how far an unfinished run got is saved on pause and on leaving. |
| Pause / back to games | The hub's pause button only. `sdk.lifecycle.onPause` freezes the loop, physics, animation and audio; `onResume` counts 3, 2, 1 and continues on the same frame. |
| Sound & music settings | `sdk.settings`. Music plays only if the hub's Music is on **and** the in-game Music toggle is on; same for Sounds. The in-game toggles can only turn things off. |
| Calm animations | `settings.reducedMotion` → no screen shake or flashes, fewer particles, still menus. |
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
those windows, and adds checkpoint flags. A restart from a flag always begins at the flag itself, after a
short "Ready?". Easy Mode is offered on the "Oops!" panel after three crashes in a row.

## Slow devices

Scenery and repeated sprites are painted once and copied. If a run averages under about 26 frames per
second, the picture is drawn a little less sharply from the next run on (`checkSpeed`, down to 70 %).
Level cards and portraits are only painted when their screen first opens. Avoid creating gradients in
loops in `backdrop()` and `ambient()`: paint a strip once and stretch it, as `worlds/frost.ts` does. Use
`addRoundRect` from `draw.ts`, not `ctx.roundRect`, which iOS 15 lacks.

## Moves beyond the hop

| Object | What it does |
| --- | --- |
| `bubble` | Caught on touch. The next bump (spike, creature, block or gap) pops it instead of ending the run, and Pip is safe for about a second. Every level has at least one. |
| `parasol` | Works from where it is picked up until its `until` position. Holding while falling drifts down slowly. |
| `ride` | From `x` to `until` Pip sits on a cloud: hold to rise, let go to sink. It can't fall or crash, only bump into creatures. |
| `spark` | A sparkle that shows a good path. Just for fun: not saved, counted or needed. |

A hand by Pip shows when to tap (first level, until it is finished) or hold (until the child has done it),
for children who can't read the signs. See `coach()` in `GameEngine.ts`.

After a glide or a ride, a finger that is still down does not hop again until it is lifted.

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
   b.padOver(34);                   // bounce pad over a gap it always clears, even with no tap
   b.padAt(b.x(36));                // bounce pad on its own
   b.gapAt(b.x(38) + 1.5, 8);       // raw tile positions for anything custom…
   b.orbAt(b.x(38) + 5, 1.7);       // …like a ring over a wide gap
   b.lift(b.x(44) + 6, 0.9, 4, 0.5, 4, 'rising'); // moving platform
   b.bubble(50);                    // bubble shield to run into on beat 50
   b.parasol(52, 10);               // parasol that works for the next 10 beats
   b.ride(64, 12, (t) => t);        // 12-beat cloud ride; the path (0 to 1 high) gets sparkles
   b.sparkArc(80);                  // sparkles along a jump on beat 80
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
6. Add a friend that the level unlocks (see Characters), and raise the last hat to the new star total.
7. Run `npm test`. `levels.test.ts` runs the **solver** on the new level, without its bubbles, and fails if it can't be
   completed with all three stars on a 25 ms timing grid, in Easy Mode, and with extra-strict
   hitboxes. When a check fails, the test prints `reached`: how far (0–1) the best attempt got.
   That points to the obstacle that needs moving.
8. Watch it play itself: run `npm run dev`, start the level, then in the browser console type
   `__hopDash.autoplay(true)`. (This dev tool is not included in production builds.)

### Design rules the levels follow

- Introduce one new idea at a time, with a sign and lots of space, before combining it with others.
- Keep at least one beat between obstacles in early levels, and two before anything new.
- Max 2 spikes in a row (the finale has a single triple). Gaps up to 3 tiles early, 4–5 later.
- Bobbers marked `'high'` should be safe to run under; `'low'` ones are jumped like a spike.

## Endless Hop

`levels/endless.ts` holds a list of small hand-made `PIECES`. `buildEndless(seed)` strings them
together into a run of over ten minutes that changes world (and song) every 56 beats. Each piece
must start and end with Pip on flat ground, so they fit together in any order. To add one, append it
to `PIECES` with its length in beats and the `level` (0 to 3) at which it joins in. The tests solve
every piece alone and several whole runs. The next world's scenery is painted a layer at a time while
Pip runs towards it (`Renderer.prepare`), so the change doesn't stutter.

Endless Hop opens from the level screen once any level is finished. The best distance is saved per child.

## Adding a world (theme)

Add a file to `render/worlds/`, list it in `THEMES` in `render/themes.ts` and add its id to `ThemeId`
in `engine/types.ts`. A theme is colours plus a few painting functions:

- `sky`: gradient stops.
- `ground`, `block`, `spike`, `platform`, `pad`: colours, plus a style for each: `ground.edge` (grass,
  frosting, snow...), `ground.bury` (what is in the soil), `block.kind` and `spike.kind`.
- `pit`: what fills the gaps (`water`, `syrup`, `lava`, `deep`, `glow`, `stars`, `sky`).
- `layers`: parallax layers (far → near). `paint()` runs **once** per screen size into an
  off-screen canvas. Draw with the `wrap()` helper so the layer tiles seamlessly.
- `backdrop()` / `ambient()`: live animated parts (sun, light rays, bubbles, fireflies). Keep these
  cheap, because they run every frame. Use `env.pulse` (1 on the beat, fading after) for beat effects,
  and skip extras when `env.reduced` is true.
- `deco()`: small ground decorations, called per tile with a stable random number.
- `bobber`: which moving hazard to draw. Add new ones in `render/creatures.ts`.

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
(Jungle Jump), Zip the space buddy (Neon Galaxy), Pebble the penguin (Frosty Slide), Rumble the baby
dino (Dino Valley) and Nimbus the unicorn (Cloud Castle). Children pick who to play as from **Friends**
on the main menu, or straight from the "New friend!" box on the level-complete screen. All friends
share Pip's body, hitbox and animation, so they play exactly the same. Only the look changes.

Unlocks aren't stored separately: a friend is unlocked when its `unlockLevel` is completed in the
save, so old saves get their friends automatically. The choice is saved as `character`.

### Adding a character

Add an entry to `CHARACTERS` in `render/character.ts`:

```ts
{ id: 'maple', name: 'Maple', species: 'the fox', unlockLevel: 'my-level',
  light: '#…', base: '#…', dark: '#…', ink: '#…', cheek: '#…', accent: '#…',
  belly: '#…', iris: '#…', topper: 'cat', tail: 'cat', soft: 0.5 }
```

`light/base/dark` colour the body, `accent` colours the head extra (leaf, ear lining, frills,
antenna tips) and the sparkles. `soft` goes from 0 (boxy) to 1 (round). `topper` picks the head extra; add a new one as a `case` in
`drawTopper()` (tails are in `drawTail()`). A test checks there is one new character per level, so add a character when you
add a level.

## Hats

Hats are earned with stars, counted over all levels, so children who already had stars get theirs
straight away. The list is `HATS` in `render/character.ts`, and each is drawn in `drawHat()`. The last
one should need every star in the game (a test checks this). Children choose one on the **Hats** tab
of the Friends screen, or from the "New hat!" box on the level-complete screen. The choice is saved
as `hat`.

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
  hat /* id from HATS, or '' */, endlessBest /* metres */,
  levels: { [levelId]: { completed, stars /* bit mask */, bestRunStars, bestPercent, attempts, completions } } }
```

If you change this shape, keep `normalizeSave()` able to read old saves (missing fields get defaults).
Bump `version` in `game.config.ts` when you release changes.
