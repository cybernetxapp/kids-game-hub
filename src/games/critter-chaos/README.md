# Critter Chaos

A child-friendly survival game. Pick a critter, run around, and your powers fight for you. Grab
stars, level up, choose one of three cards, open chests and watch powers evolve. Critters go
"pop"; nobody gets hurt.

## How it fits together

| Path | What it is |
| --- | --- |
| `data/` | All content and numbers: 16 abilities with evolutions, 18 helper items, 6 boss perks, 4 critters, 39 creatures, 9 bosses, 4 worlds, difficulty, 16 hats and outfits |
| `engine/sim.ts` | The run: a fixed-step (60 Hz), seeded simulation with no drawing and no React |
| `engine/weapons.ts`, `foes.ts`, `director.ts` | What powers do, how creatures and bosses behave, who arrives when |
| `engine/tricks.ts` | The creatures with one special trick each (leaping, hiding, hatching...). Every trick shows itself first |
| `engine/build.ts` | Cards, stats, evolutions and chests (pure functions) |
| `engine/pool.ts`, `grid.ts` | Object pools and the spatial grid that keep big crowds fast |
| `engine/bot.ts` | Practice players (`kid`, `good`, `still`) for balance tests |
| `render/Runner.ts` | Game loop (evenly paced, about 60 pictures a second at most), input, sounds and sparkles for one run; lowers the detail if the device is slow |
| `render/Renderer.ts` and `*Art.ts` | Canvas drawing. All art is drawn in code once, then reused as sprites; the hero and the boss are repainted 30 times a second |
| `render/ink.ts`, `kit.ts` | Drawing kits: `ink.ts` (layered shading, faces) for creatures, heroes and scenery, `kit.ts` for powers and icons |
| `audio/Sound.ts` | Music and effects made with Web Audio (no files) |
| `progress/` | The per-child save, unlocks and awards (pure functions) |
| `ui/` | React menus and panels. During play React is idle: the HUD is written directly |

## Adding content

- **Ability:** add it to `ABILITIES` (6 levels and `evo`, with its own helper item), give it a case
  in `engine/weapons.ts`, drawing in `render/Renderer.ts`, and an icon in `render/propArt.ts`.
- **Helper item:** `PASSIVES` + `PASSIVE_VALUES`, used in `engine/build.ts#computeStats`.
- **Boss perk:** `PERKS` + `PERK_VALUES` in `data/perks.ts`; check `sim.perks.includes(id)` where it matters
  in the engine, and draw it in `render/propArt.ts#perkIcon`.
- **Creature:** `ENEMIES` (pick an existing `ai`), art in `render/creatureArt.ts`, then add it to a wave.
- **Creature with a trick:** as above with `trick: true`, its own `ai` case in `engine/tricks.ts`, and its drawing and
  poses in `render/trickArt.ts`. Show where it will happen in `Renderer.drawMarks`.
- **World:** `WORLDS` (waves, bosses, feature), ground and scenery in `render/worldArt.ts`.

**Too quick, too slow, too hectic?** Levelling speed, crowd sizes, chests and the gap between
evolutions are all in `data/pace.ts`. `data/difficulty.ts` adjusts them for each difficulty.

The tests play whole runs, so they will tell you if a change makes a world impossible.

## Trying things quickly

In development, `window.__critter` is the current run. Useful in the console:

```js
__critter.autoplay('good')        // watch it play itself (null to stop)
__critter.sim.god = true          // can't be hurt
__critter.sim.gainXp(500)         // level up
```
