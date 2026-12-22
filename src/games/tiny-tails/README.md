# Tiny Tails: Virtual Pet Life

The sixth Kids Game Hub game. A child hatches a little creature and looks after it through its
whole life: feeding, playing, cleaning up, medicine, bedtime and gentle teaching. **The pet keeps
living in real time while the game is closed.**

Everything is drawn with canvas paths and synthesised with Web Audio: no image or sound files,
no network, fully offline. The game only imports `@game-sdk`.

## Folder map

| Path | What it is |
| --- | --- |
| `TinyTails.tsx` | The game shell: loading, catch-up, live ticking, saving, care actions, screens and overlays |
| `engine/clock.ts` | Time providers: the real clock, a fake clock for tests, and the dev "skip time" clock |
| `engine/sim.ts` | **The real-time life simulation** (needs, sleep, waste, sickness, health, calls, mischief, growth) |
| `engine/tuning.ts` | Every rate and threshold, and the stage lengths. Balance changes go here |
| `engine/actions.ts` | Care actions as pure functions (feed, play, clean, medicine, bed, lights, teach) |
| `engine/evolution.ts` | How a teen chooses its grown-up form, with a one-sentence reason |
| `engine/save.ts` | Save format, repair, rewards, shop, memorial, and `syncPet` (the open-the-game catch-up) |
| `engine/garden.ts` | The vegetable patch: real-time growth, watering, picking, seasons |
| `engine/scenarios.ts` | Scripted carers (perfect, school-day, forgetful, never) for long-term tests |
| `engine/*.test.ts` | Time-simulation and save tests |
| `data/` | Species, foods, items (room, toys, cosmetics) and awards |
| `render/petArt.ts` | The 15 creatures, their forms, eggs and every accessory |
| `render/roomArt.ts` | The room: wallpaper, floor, day/night window, bed, bowls, rug, lamp, decor, messes |
| `render/backdrop.ts`, `render/ticker.ts` | Performance: cached scenery, and one shared clock for pet portraits |
| `render/scenery.ts` | Helpers shared by the room and garden: outlined shapes, light, the sky |
| `render/gardenArt.ts`, `render/GardenScene.ts` | The garden picture and its animated scene |
| `render/Scene.ts` | The living room scene: idle behaviours, reactions, taps, calls, particles |
| `ui/` | React screens: start flow, room, sheets, shop, Pet Book, memories, settings, mini-games |
| `audio/Sound.ts` | Species voices, care sounds, day tune and night lullaby |

## How real time works

The pet stores `lastUpdatedAt`, an absolute timestamp. That is the only clock the simulation
trusts.

1. **Opening the game:** `syncPet(save, now)` advances the pet from `lastUpdatedAt` to `now` and
   the result is saved straight away. Reopening at the same moment does nothing, so time is never
   simulated twice and rewards are never paid twice (`paid` records every milestone reward).
2. **While open:** the same function runs every second.
3. **Pause / app hidden / phone locked:** no timers are needed. The pet is saved, and on resume
   the elapsed time is caught up in one go, with a "While you were away" card for gaps of 10
   minutes or more.
4. **Closing the game:** the pet is brought up to date and saved with the current timestamp.

`advance()` walks the gap in small fixed steps (1 minute, or 5 minutes for gaps over 6 hours),
using only arithmetic, so weeks away take a few milliseconds. Randomness (attention calls,
mischief) comes from a seed stored in the pet, so the same inputs always give the same result.

**Two kinds of time:** needs, age and illness use the difference between absolute timestamps.
Only the question "is it night?" uses local time (`clock.local(ms).hour`). Daylight saving, time
zone travel, midnight and phone restarts therefore never add or remove real time, and bedtime
always follows the wall clock where the child is.

**Odd clocks:** a clock that goes backwards a little is ignored until real time catches up (never
re-simulating). A jump back of more than 6 hours is treated as a device clock reset and counting
restarts from the new time. The latest time the pet had really lived to is kept in `clockPeak`, so when a
wrong clock (a flat battery can start a phone in 1970) is corrected, only the true gap is simulated. Gaps over 120 days are simulated for 120 days (the state has long
settled) and then only age advances. Broken timestamps (`NaN`) are repaired.

## The care loop (rates in `engine/tuning.ts`)

| Need | What changes it |
| --- | --- |
| Tummy | Drops ~6/hour awake, ~2/hour asleep. Meals fill it; snacks a little. A full pet refuses more. |
| Happiness | Drops slowly, faster when hungry, messy or poorly. Play, petting, favourite food raise it. |
| Energy | Drops awake, recovers asleep (slower with the light on). At zero the pet naps by itself. |
| Cleanliness | Drops slowly, faster for each mess on the floor. Clean resets it. |
| Health | Only falls when something is wrong (starving, untreated illness, very sad or very dirty). Recovers when all is well. |
| Discipline | Rises only by teaching a pet that is actually being cheeky. |
| Bounce (weight) | Snacks raise it, play lowers it. Shown positively ("Just right", "Super sporty"). |

* **Messes** appear about every 4 hours of digestion (2.5 for babies), not when the tummy is empty.
* **Germs** build up from messes, hunger, dirt and sadness. At the threshold the pet catches a
  cold (1 dose of medicine). Left for 16 hours it becomes very poorly (2 doses).
* **Calls:** hungry, lonely, poorly, messes, tired, light left on, wanting attention, being cheeky.
  Hungry/lonely/poorly calls left unanswered for 15–60 minutes count as a care mistake, and again
  every 4 hours if still ignored. Lights left on all night count once per night.
* **Attention vs mischief:** an attention call (ball in the bubble) is answered by playing or
  petting. A cheeky call ("?!") is answered with Teach. A fussy pet refuses food until taught.
  Teach does nothing at all if the pet isn't being cheeky.
* **Sleep:** each species has its own bedtime and wake time (Mochi 7pm–8am, Luna 10pm–9am…).
  Babies just nap. The pet goes to bed by itself; the child turns the light off. Within two hours
  of its wake time a sleeping pet can be gently woken (for school mornings).
* **Personality** nudges rates and reactions (sleepy pets tire a little faster but rest faster;
  playful pets love play more; mischievous pets get cheeky more), balanced so no pet is harder.

### Balance targets (checked by tests)

* Checked morning and evening only (a school day): every species stays alive and healthy.
* A weekend away (Friday night to Sunday afternoon): hungry, messy and poorly, but alive, and it
  recovers with care.
* No care at all in **Classic Mode**: the pet can pass away after roughly 2.5 days (tests require
  between 48 and 96 hours). Ignored illness can also be fatal even if the pet is fed.
* **Never** from age alone: a cared-for pet lives on as a senior indefinitely.

## Classic and Gentle Mode

Mode and life pace are stored per child and can only be changed through the **Grown-ups** button
(Settings, or the first-launch explanation). It opens the same kind of check the hub uses (a
few spelled-out numbers to type), then asks for confirmation. The mode is always shown in
Settings and in the pet's status; it never changes silently.

* **Classic (default):** a pet whose health reaches zero passes away. The child sees a calm,
  starry farewell, then a memorial card. Wording is factual and kind; it never blames the child.
* **Gentle:** health never drops below 10. The pet becomes "very tired, resting" and recovers as it
  is fed, cleaned and given medicine.

The game's grown-ups lock (`GrownUpGate` in `ui/Screens.tsx`) asks the same kind of question as the
hub's, using `createGateQuestion` from the SDK.

## Growing up and evolution

Egg (1 minute) → Baby (2 hours) → Child (1 day) → Teen (2 days) → Adult (7 days) → Senior. The
Relaxed life pace doubles every stage after the egg.

At Teen → Adult the pet becomes one of four forms, decided by care during the child and teen
stages (`engine/evolution.ts`):

| Form | How | Example (Pip) |
| --- | --- | --- |
| Star | Kept fed, happy, clean and healthy; calls answered | Pipstar |
| Sporty | Lots of play | Zippip |
| Dreamy | Good sleep with the light off; calm/sleepy pets lean this way | Dozepip |
| Scamp | Many missed calls or low overall care | Scruffpip |

The evolution card explains the result in one sentence ("All that playing made Bean super
sporty!"). That's 60 forms across the 15 species, shown in the Pet Book (undiscovered forms are
silhouettes with a hint).

## The garden

Opened from the room's Garden button. Each of five plots stores how much it had grown at an
absolute timestamp, so plants grow while the game is closed, like the pet. Watering lasts 6 hours
and makes a plant grow at full speed; a dry plant grows at 40% speed. **Nothing ever wilts or
dies**, so there is no pressure to come back. Seeds are free and each pick puts 2 free foods in the
basket, which appear under Feed. The swing and pond count as play. The season comes from the local
date, and the hemisphere from the device's time zone (no location access).

## Friendship and news

Care earns friendship at full value from a small pool (`TUNING.bond`) that refills over the day, so a
bond takes days of care, not two minutes of tapping. Extra care still counts a little.

`newsBetween(before, after)` in `engine/save.ts` compares two saves and lists what was just earned
(awards, gifts, new pets, friendship levels). `commit` queues it and `NewsBanner` shows one card at a
time, never over a mini-game, the farewell or the memorial.

## Early nights

From 6pm a pet can be tucked in for the whole night, before its own bedtime (`isEvening`). Without this
a child who goes to bed at 7 could never turn the light off for Luna, who stays up until 10.

## Performance

* `Backdrop` keeps the scenery as a picture redrawn 12 times a second; only the pet, toys, messes and
  particles are drawn on every frame. If you add something to the room that moves quickly, draw it in
  the `things` layer.
* The scenes stop at 60 frames a second (30 with Calm Motion, 20 while the pet is tucked up asleep).
* Mini-games must use `useLater` (`ui/minigames/timers.ts`) instead of `setTimeout` for anything the
  child has to see, so it waits while the game is paused.

## The room

Layers are drawn `back`, `bed`, `light`. A sleeping pet goes between `back` and `bed` so the quilt
covers it. The scene is rebuilt whenever the room opens, so `SceneMemory` carries the pet's place
and the last reaction played: without it a sleeping pet would walk to bed again every time.

`ROOM_SETS` in `data/items.ts` lists matching themes (Under the Sea, Space Station). A set costs 20%
less than its missing pieces. `roomEdition` in the save lets a new default room reach players who
never changed theirs, once.

## Content

* **15 species:** Pip, Bubbles, Mochi, Sprout, Fizz, Pebble, Luna, Nibbles, Wiggles, Clover, Spark,
  Marshmallow, Swirl, Ember, Flap. Each has its own body shape, features, palette set, personality, voice, sleep
  schedule, favourite food and idle flourish. 9 are open at the start; Luna, Wiggles, Spark and
  Marshmallow unlock through milestones (raising a teen, an adult, 4 forms, a senior), Ember at bond
  level 3 and Flap after picking 5 crops.
* **Customisation:** 3 colour palettes, 5 patterns, 4 eye styles per pet; hats, glasses, collars,
  outfits, sleepwear (worn automatically at bedtime) and sparkle effects.
* **Room:** wallpaper, floor, bed, rug, lamp, wall art, furniture, window and two toys. The pet
  sleeps in its bed, plays with its toys, sits on the rug or cushion and looks out of the window.
* **Food:** 11 meals and 12 snacks, three of them grown in the garden. Two meals, two snacks and medicine are always free.
* **Mini-games:** Catch the Star, Find the Treat, Follow the Beat, Ball Chase, Remember the
  Pattern, Butterfly Catch, Firefly Count. No fail states; Calm Motion slows them and removes shuffling.
* **Awards:** 25, each paying Pet Coins once. No streaks, nothing lost for taking a break.
* **Bond:** grows with care, drifts down very slowly and never below a level already reached.
  Unlocks affection and dance idles, the Heart Collar and the Pet Portrait.
* **Memories:** pets who pass away or retire to the Sunny Meadow (a happy send-off for seniors)
  are kept with their lifetime, form, friendship and happy memories.

## Child safety

No ads, purchases, accounts, chat, links, notifications or streaks. Coins are earned only by
playing and caring; nothing random is sold. Messes are cartoon blobs with googly eyes. Sick pets
look sleepy with a sweat drop. Passing away is a soft fade under stars.

## Adding things

* **Food:** add to `data/foods.ts` and draw it in `render/itemArt.ts` (`drawFood`).
* **Item:** add to `data/items.ts`; draw it in `render/petArt.ts` (accessories) or
  `render/roomArt.ts` (room).
* **Species:** add to `data/species.ts`, write a draw function in `render/petArt.ts` and register
  it in `SPECIES_ART`. Tests check every species has four forms and survives a school-day routine.
* **Balance:** edit `engine/tuning.ts` and run `npx vitest run src/games/tiny-tails`.

## Testing

```powershell
npx vitest run src/games/tiny-tails
```

* `render/art.test.ts`: draws every pet, form, outfit, food, room item and garden state on a canvas as
  strict as a real browser (negative radii, broken numbers and bad colours fail the test).
* `render/Scene.test.ts`, `engine/garden.test.ts`, `ui/minigames/GardenGames.test.tsx`: the room scene's
  memory, the garden and save upgrades, and the garden games.
* `engine/sim.test.ts`: 1 minute, 30 minutes, 2 hours, 12 hours, 24 hours, a weekend, several
  days and several weeks away; exactly-once; determinism; clocks going backwards; broken
  timestamps; sleep/wake; lights; naps; daylight saving and time zone travel; midnight; waste;
  sickness and recovery; ignored illness; Classic vs Gentle; school-day and forgetful carers;
  attention, mischief and teaching; growth timing; four different forms from four care styles.
* `engine/save.test.ts`: repair, JSON round trip, once-only catch-up and rewards, away report
  wording, memorial, retirement, free food, shop rules, cosmetics never affect care, separate
  children.
* `TinyTails.test.tsx`: the real game with a fake clock: first launch, hatching live, reopening
  after 14 hours, care buttons, passing away and the memorial, Gentle Mode, the grown-ups gate,
  pause/resume catch-up, a mini-game, every menu screen.

### In the browser (dev only)

```js
__tinyTails.skip(14)          // pretend the game was closed for 14 hours
__tinyTails.give(100)         // add Pet Coins
__tinyTails.pet({ sick: 1, medsNeeded: 1 })
__tinyGarden.step(1 / 30)     // the same for the garden
__tinyScene.step(1 / 30)      // advance the room animation by hand (if the tab is hidden)
```

The skip offset isn't saved: reloading returns to the real clock, which the game treats as a
clock reset (nothing is simulated twice). Test saves are stored in localStorage under
`kgh.progress.<profile>.tiny-tails`.
