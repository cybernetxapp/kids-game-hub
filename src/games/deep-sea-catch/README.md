# Deep Sea Catch

An underwater fishing adventure for Kids Game Hub. Captain Pip the otter drops a line from a little
boat; the child steers the hook down through seven ocean zones, from the Sunny Shallows to the Deep
Trench at 10,000 m, and chooses which fish to hook. Deeper fish are rarer and worth more Shell Coins,
which buy longer lines (to reach new zones), stronger rods, sinkers, hooks, bait, gadgets and
cosmetics. Map pieces open two more places, Frozen Bay and the Sunken City, each with seven zones
of its own fish and its own shop. A fish book collects all 143 species.

Everything is original and generated in code: the fish, boat, scenery and item art are drawn with
Canvas 2D or SVG, and the music and sound effects come from a Web Audio synthesizer. There are no
image or audio files to download, so the game works fully offline.

## How it plays

1. **Drop Line** at the boat. The hook sinks by itself.
2. **Steer** with the big arrow buttons, by dragging anywhere on the water, or with ←/→ (A/D).
3. When a fish is close it gets a dashed ring and a **HOOK!** bubble. Tap the HOOK button, tap the
   water, or press Space. Fish too big for your rod say **Too big!** instead.
4. The catch is reeled up and shown on the result card with its coins, any new-fish discovery,
   milestones and new zones. With no fish, **Reel in** (↑/W/R) pays a small exploration reward.

A dive in progress is saved whenever the hub pauses (menu, locked phone, closed tab) and after each
fish, treasure or new zone. These checkpoints share the dive's id with its real landing, so nothing
is paid twice.

Nothing is ever lost: bumping into rocks only nudges the hook and slows it for a moment, and coins,
records and discoveries are never taken away. Easy Mode (in Settings) slows the hook, widens the
catch range, makes fish more curious and removes about half of the obstacles.

## Places, treasure, wishes and the aquarium

- **Places** (`data/places.ts`): the Open Ocean, Frozen Bay and the Sunken City. Each is a `World`
  of seven zones down to 10,000 m (its own scenery, music and fish: 57 in the ocean, 42 in Frozen
  Bay, 44 in the Sunken City). Every 4 map pieces open the next one. Pieces get
  likelier with each dive that doesn't have one, and drift towards a nearby hook.
- **Gear for each place** (`data/equipment.ts`): each place has its own themed rods, lines, sinkers,
  hooks and bait (icy gear in Frozen Bay, old-city gear in the Sunken City), with the same stats as
  the ocean's but prices ×1.25 and ×1.5. The save keeps the ocean's gear in `equipped` and the others
  in `placeGear`; `gearOf(save, place)` gives what's in use. Gadgets and cosmetics are shared. Saves
  from before 1.2 get, in each place, the line that reaches the zones they had already visited. Special looks are flags on the item (`look`, `glow`, `trail`,
  `sparkle`), so new gear never needs a change in the renderer.
- **Treasure** is picked up by steering into it on the way down: chests (coins), clams (a pearl, while
  open), bottles (a clue: that fish then turns up more often until it's caught) and map pieces. It has
  its own random stream, so it never changes which fish appear.
- **Pip's wish list** (`data/wishes.ts`): three goals at a time, always possible with the current gear,
  with no timers. A wish is saved as a short key such as `colour:blue:3`.
- **Whole zones**: finding the last fish of a zone pays a bonus and puts a star on it in the fish book.
- **Records**: each place has its own depth record (`placeBest`); `bestDepth` is the deepest anywhere.
- **My Aquarium** (`data/aquarium.ts`, `ui/Aquarium.tsx`): up to 8 caught fish, and decorations bought
  with coins or pearls. Tapping a fish makes it do a loop.

## Folder map

```
deep-sea-catch/
  game.config.ts        hub registration (landscape, order 3)
  index.ts              entry point (defineReactGame)
  DeepSeaCatch.tsx      React root: screens, saving, hub pause and settings → engine
  game.css              all styles, scoped under .deep-sea-catch
  thumbnail.webp        library card artwork
  data/
    zones.ts            the ocean's 7 zones, and the World class (depth conversions per place)
    places.ts           Frozen Bay and Sunken City zones, map pieces needed, who lives where
    wishes.ts           Pip's wish list
    aquarium.ts         aquarium decorations
    fish.ts             all 143 species: rarity, depth range, value, size, behaviour, artwork recipe
    rarity.ts           the 6 rarities: spawn weight, colours, glow, sparkles, first-find bonus
    equipment.ts        every shop item, its price and what it changes
  engine/
    Dive.ts             the dive simulation (pure, fixed step): hook, fish, obstacles, catching
    spawn.ts            which species appear at a depth (rarity × bait)
    loadout.ts          equipped gear + Easy Mode → numbers the dive uses
    GameEngine.ts       loop, camera, input, events → sound/effects, render
    bot.ts, sim.ts      autopilot and headless play-throughs (tests, balancing, dev helper)
  render/
    Renderer.ts         water, sky, parallax, light rays, decor, obstacles, darkness, glow, HUD
    fishArt.ts          generic fish kit and most special forms
    fishKit.ts          shared palettes, shading, eyes and tubes
    showpieces.ts       dragon, serpent, oarfish, gulper, vampire squid, rays, lionfish fan
    seaLife.ts          one-off creatures (`form: 'custom'`): narwhal, penguin, hammerhead...
    props.ts            treasure, coral and rocks
    placeArt.ts         skies and scenery for the other places
    boat.ts             the boat, Captain Pip and cosmetics
    particles.ts        bubbles, sparkles, splashes, sonar rings
  audio/Sound.ts        ambience, zone music, all sound effects
  progress/save.ts      save format, rewards, purchases (pure functions)
  ui/                   menus, dive controls, result card, shop, fish book, settings
```

## Adding things

- **A fish:** add an entry to `FISH` in `data/fish.ts`. Give it a depth range inside (or just
  overlapping) its zone. Its `art` picks a `form`. Generic fish (`form: 'fish'`) mix a `body`, `tail`,
  `dorsal`, `pattern`, `eye` and `extras`. Special forms (seahorse, ray, eel, jelly, squid, octopus,
  turtle, puffer, seadragon, mola, whale, kraken) have their own drawing in `render/fishArt.ts`. The
  data tests check ranges and values, and keep a common fish at every depth.
- **A zone:** append to `ZONES` in `data/zones.ts`. Add a matching line to `data/equipment.ts`;
  the tests expect one line per zone. Add fish for it.
- **Shop items:** add them to `ITEMS`. Gameplay effects are read in `engine/loadout.ts`. Cosmetics
  only need artwork in `ui/ItemArt.tsx` and `render/boat.ts`.

## Rewards and balance

Coins for a catch = species value + 4% of the depth in metres, + the rod's bonus. On top of that are
first-find bonuses (per species and per rarity), first visits to a zone, and depth milestones. Each
dive result has an id, so it can only be rewarded once. Purchases check the price and owned level
before taking coins. Spending never changes lifetime coins, best depth or the fish book.

`engine/balance.test.ts` plays whole campaigns with an autopilot. Today it buys the Strong Line within
3 dives and the deepest line after about 40–50 dives. Frozen Bay opens after about 15 and the Sunken
City after about 40, with most of the fish book
still left to fill. Easy Mode gets there too. Starting a place from scratch, its own deepest line
takes about 50–60 dives.

## Developer helpers (dev server only)

In the browser console: `__deepSea.bot(true)` lets the autopilot steer and hook, and
`__deepSea.engine.debugDive` is the live dive, and `__deepSea.give({ coins: 50000, mapPieces: 8 })` changes the save.
