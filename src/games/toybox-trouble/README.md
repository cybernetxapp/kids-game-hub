# Toybox Trouble

A family board game for ages 4–10. Toys race from square 1 to the Golden Star on square 100. Toy
ramps carry you up, slides and spills take you down, and surprise squares (Jack-in-the-Box,
Treasure Chest, Rocket Boost, Toy Train and more) shake things up. Play with 2–4 people on one
device (Pass & Play) or against 1–3 computer toys on Easy, Normal or Hard.

## Rules

- One fair six-sided die. A 6 gives **no** extra turn.
- You need the exact roll to land on 100. Too big a roll and you stay where you are.
- Each landing gives at most one surprise and one ramp or slide, so turns can't chain forever.
- A **Wind-Up Key** (from the Wind-Up Robot square) gives one extra roll; it can't be used on an extra roll.
- A **Bubble Shield** stops the next slide or backwards surprise.
- Computer players use the very same dice. Difficulty only changes how cleverly they time their
  Wind-Up Key, and how long they "think". Their turns are shown a little faster than a child's.
- **Surprise map** (the default) moves every ramp, slide and surprise each match; **Classic map** is the original board.

## How it fits together

| Path | What it is |
| --- | --- |
| `engine/board.ts` | The 10×10 board: 9 ramps, 9 slides, 15 surprise squares, and square ↔ grid maths |
| `engine/mapgen.ts` | Makes a new fair board for each Surprise match. Fairness is an exact calculation, not simulated games, so it takes a millisecond or two. A match without a `map` is on the classic board |
| `engine/events.ts` | What each surprise does, with its odds (shown in How to play) |
| `engine/match.ts` | The pure rules: `createMatch` and `takeTurn(state, roll)` return the new state and a script of steps to animate |
| `engine/controller.ts` | The turn lock (ready → animating → ready/over), computer turns and pausing. Each turn is saved the moment it is rolled |
| `engine/ai.ts` | Computer players' Wind-Up Key choices for each difficulty |
| `engine/rng.ts` | Fair dice (`crypto.getRandomValues`) and a seeded generator for tests |
| `data/` | 12 characters, 18 collectible toys, shop items (dice, hats, victory effects) and 13 awards |
| `progress/save.ts` | The per-child save (version 1, with migration), rewards, shop and awards — pure functions. Damaged matches are mended (`repairMatch`) or dropped, never crash |
| `art/` | All characters and icons are SVG drawn in code, with idle, walk, happy, surprised, sad and victory poses |
| `audio/Sound.ts` | Music and effects made with Web Audio (no files); starts after the first tap |
| `ui/` | React screens: menu, setup, turn-order reveal, board (full screen, with floating panels and a camera that follows the toys), results, shop, collection, awards, settings |

## Rewards

2 stars for finishing a match, +10 for winning, +5 for each new award, plus stars found in
Treasure Chests and Golden Tickets during the match (paid when the match ends). Rewards are paid
once per match id, so a refresh can't pay twice. Leaving a match pays nothing. Stars buy
characters, dice, hats and effects in the Toy Shop — there is no real money anywhere.

## Adding content

- **Surprise square:** add its kind to `EVENTS` (`engine/events.ts`), handle it in `takeTurn`, put it
  on a square in `EVENT_SQUARES`, and draw it in `art/Icons.tsx#EventIcon`.
- **Character:** add it to `data/characters.ts` and draw it in `art/Characters.tsx`.
- **Toy, dice, hat or effect:** `data/toys.ts` or `data/shop.ts` (with art in `art/Icons.tsx`).

`npx vitest run src/games/toybox-trouble` runs the engine, save and UI tests;
`src/test/toyboxTrouble.hub.test.tsx` runs the game inside the real hub host.
