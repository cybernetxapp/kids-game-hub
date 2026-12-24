# Lost Dragon Island

A dragon discovery, hatching, collecting and island restoration adventure for the Kids Game Hub.

The child arrives on an abandoned island where one small egg is still glowing. They hatch it, then
restore the island bit by bit: clearing rubble and vines, rebuilding the hatchery, farm, workshop,
castle and harbour, building habitats, growing food, raising dragons from babies to adults, and
decorating. A rebuilt harbour opens **Emberfall Island** (volcanic) and later **Frostmoon Island**
(frozen), and a sky boat flies up to **Skyhaven** (floating islands joined by rainbow bridges), each
with new dragons, resources, buildings and a legendary monument.

No real-world waiting, no hunger or neglect penalties, no purchases, no ads, no online features.
Dragons can never be lost. Everything is drawn in code (canvas), so it works fully offline.

## How it plays

| Thing | How it works |
| --- | --- |
| Hatching | Eggs sit in nests. Three gentle steps: hold it to keep it warm, rock it to turn it, then sing three notes (taps work for every step too). Cracks appear, it bursts and the baby is revealed, then named with a letters-only keyboard. Progress is saved all the way. |
| Eggs | From the starter nest, restored nests, caves, quests and the Hatchery's **Find an egg** (choose an element; new eggs always prefer species the child doesn't have yet). Hatchery level 3 also finds Rare/Epic cave species. |
| Growing | Baby → Young → Adult from feeding (favourite foods count double), care actions and Sanctuary Play Time. Nothing ever decreases. |
| Helpers | Big jobs (obstacles, caves, some buildings) need a Young or Adult dragon, so raising a baby comes first. Petting is always free, so nobody can get stuck. |
| Wishes | Every few minutes a dragon on this island thinks of something it would love: a snack, a splash, a friend, a song or a cuddle. It waits as long as it takes and can be ignored. Granting it gives growth and a little gold. Only things that can be done right now are ever asked for (`possibleWishes`). |
| Evenings | After about six minutes of play the sun sets for three: lanterns, fireflies, sleepy dragons, and night dragons waking up. Only for looks; Settings can turn it off. |
| Habitats | Built on plots, one per element family (Mystic holds Light, Shadow and Ancient). Capacity 2/3/4 by level. Homeless dragons relax in the meadow and move in automatically when a matching habitat is built. |
| Collecting | Tap a bubble. From Storehouse level 2, **Collect all** gathers the whole island at once when three or more places are ready. |
| Production | Dragons in habitats (and the windmill, forge and mine) fill up over a few minutes, capped, so being away never wastes or punishes anything. Tap the bubble to collect. |
| Restoring | Buildings start as ruins (level 0). Each level costs resources, sometimes needs another building's level or a dragon of a certain element, and visibly changes the building. Restoration plays a helper-dragon animation and the land around it turns greener. |
| Land | Each island has regions hidden in fog. Obstacles (rubble, vines, broken bridge, boulder, lava river, ice wall, snowdrift) open the next region; most need a dragon of a particular element. |
| Farming | Fields grow food in 15–40 seconds; tapping a growing field speeds it up. |
| Decorating | After the castle is restored: place, drag, flip, recolour and remove decorations (full refund), with Undo. Landmarks can never be removed. |
| Quests | Three at a time, in a gentle order that introduces each system. No daily tasks or streaks. |

## Files

```
data/          what's in the game (all plain data)
  dragons.ts     38 species: element, rarity, source, personality, art recipe, name ideas
  elements.ts    10 elements + 8 habitat types, favourite foods, what each element produces
  islands.ts     4 islands: regions, sites (buildings, plots, obstacles, caves), water, paths
  buildings.ts   building levels, habitat costs/capacity, storage, workshop recipes
  resources.ts   materials and foods
  quests.ts      the quest list
  decorations.ts decorations and colour choices
  stories.ts     story moments and "new thing!" tips
engine/
  state.ts       the save format, defaults, and defensive loading
  logic.ts       every game rule as pure functions (save in -> new save + events out)
  sim.ts         an autopilot used by balance.test.ts to play the whole game
render/
  World.ts       the island view: camera, touch input, dragon behaviour, effects, indicators
  dragonArt.ts   procedural dragons (body, head, horns, ears, wings, tail, back, pattern, extras)
  eggArt.ts      element egg designs, cracks and glow
  shapes.ts      shared building blocks: stone, roofs, windows, crystals, rocks, leaves, ground
  buildingArt.ts buildings (ruined + every level), obstacles, caves, forage
  habitatArt.ts  the eight habitats and empty plots
  decorArt.ts    decorations and trees
  terrain.ts     the island ground (withered -> lush), paths, water, fog
  skyArt.ts      Skyhaven: open sky, floating rock, rainbow bridges
  evening.ts     when evening comes, its colours, lanterns and fireflies
ui/              React panels (site, dragon, hatchery + hatch scene + keyboard, book, quests, map, settings, decorate)
audio/Sound.ts   synthesized music, ambience and effects (Web Audio, no files)
```

## Adding content

**A dragon species:** add an entry to `SPECIES` in `data/dragons.ts`. Pick an element, rarity,
`source` (`wild` eggs, `cave`, or `monument`), the island whose eggs can contain it, and an `art`
recipe (mix body/head/horns/ears/wings/tail/back/pattern/extras and colours). For a `cave` or
`monument` species, reference it from that site's `reward.eggs` in `data/islands.ts`. The data test
checks every species has a different look and a way to be found.

**A building:** add a kind to `BUILDINGS` in `data/buildings.ts` (levels with cost, unlock text,
optional `needs`, `helper`, `produce`), draw it in `render/buildingArt.ts` (`drawBuilding`, level 0 =
ruin), and place it as a site in an island.

**An island:** add an `IslandDef` to `ISLANDS` (theme colours, regions as circles, sites, water,
rivers, paths, `harbourLevel` to reach it) and its `arrive-<id>` story. Add a harbour level in
`buildings.ts` if it should need a bigger boat.

**A quest:** add to `QUESTS` (goal types are listed in `data/quests.ts`); order matters.

**A decoration:** add to `DECORATIONS` and draw its `art` in `render/decorArt.ts`.

After any change, run `npm test`. `engine/balance.test.ts` replays the whole game on three seeds
and fails if anything becomes unreachable or the pacing drifts (second island under ~75 bot
minutes, everything finished under ~300). The pace is meant to be calm: slow it down with growth,
wishes and helpers rather than prices, because higher prices only add more bubble-tapping.

## Saving

Saved through `sdk.progress` (per child), straight after every change: island restoration, regions,
buildings and levels, habitat positions, decorations, dragons (names, growth, homes, favourites),
eggs and nest warmth, resources, crops, quests, unlocked islands, photos, story/tip flags and
in-game sound settings, and the time of day (so evenings carry on next time). Egg care is written
half a second later and whenever the finger lifts, the game pauses or the page closes. If the device
is full, `writeSave` gives up old photos before anything else, then tells the child. `normalizeSave` repairs anything missing or malformed instead of crashing.

## Limits worth knowing

- 80 dragons, but a kind the child hasn't met yet may always hatch, so the collection can be finished.
- 20 waiting eggs before "Find an egg" asks for some to be hatched.
- `render/World.ts` stamps places and dragons from pictures repainted 20 to 30 times a second as soon
  as a few are on screen, and stops drawing behind the hatching scene and the pause menu.

## Dev helpers

In `npm run dev`, `window.__ldi` is available in the browser console:

- `__ldi.save` (current save), `__ldi.give({ gold: 500, wood: 100 })`
- `__ldi.act((s, L, now) => L.upgradeSite(s, 'lost', 'castle', now))`: apply any rule
- `__ldi.evening(true)` jumps to sunset, `__ldi.wish()` gives a dragon a wish
- `__ldi.focus('castle')`, `__ldi.world()`, `__ldi.perf()` (ms per frame)

Test saves live in `localStorage` under `kgh.progress.<profile>.lost-dragon-island`.
