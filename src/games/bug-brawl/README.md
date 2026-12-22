# Bug Brawl: Backyard Champions

A real-time insect battle RPG. Children collect real insect species, level them up to 30,
choose skills, dress them up and battle through a nine-tier championship to the legendary
Ancient Rhinoceros Beetle. Battles are cartoony: losers get dizzy and wander off, nothing is
ever lost.

## Folder map

| Path | What it is |
| --- | --- |
| `data/classes.ts` | The 6 combat classes: base stats, movement, basic/heavy attack, dodge, skill tree |
| `data/species.ts` | Every insect (25 playable, 35 opponents, 8 champions): art params, facts, abilities, unlock rule |
| `data/abilities.ts` | All abilities as data (`kind` + numbers) |
| `data/opponents.ts` | AI opponents: personality, abilities, champion phases |
| `data/arenas.ts`, `data/campaign.ts` | 8 arenas with props, 9 tiers / 52 battles |
| `data/cosmetics.ts`, `data/achievements.ts` | 80+ cosmetics in 12 slots, 22 awards |
| `engine/battle.ts` | Fixed-step (60 Hz) combat simulation, no drawing |
| `engine/ai.ts` | Opponent brains (also plays the player in sims) |
| `engine/rules.ts` | XP curve, stats per level, ability unlocks, skill-tree patches |
| `engine/sim.ts` | Headless battles for tests |
| `progress/save.ts` | Per-child save, rewards, unlocks, shop, wardrobe, skills (pure functions) |
| `render/` | Procedural insect art (`insectArt.ts`), cosmetics, arenas, renderer, battle runner |
| `audio/Sound.ts` | Synthesised music and effects (no audio files) |
| `ui/` | React screens (`ui/Stage.tsx` is the shared "your bug against theirs" layout used before every fight) |

## Adding content

- **Insect:** add a `SPECIES` entry with `playable` (class, `special1`/`defense`/`special2`,
  `unlock`, `fxColor`). Art comes from `art` (pick a `plan` and colours/horn/pattern).
- **Ability:** add to `ABILITIES`. Existing kinds: charge, leap, slam, flurry, projectile,
  cloud, buff, shield, heal, summon, trap, counter, dash. A new kind needs a case in
  `Battle.beginActive` / `activeAbility` and `ai.ts#goodIdea`.
- **Class:** add to `ClassId` and `CLASSES` (stats, movement, basic, heavy, dodge, 3 skill rows).
  New skill flags are read in `battle.ts`.
- **Opponent / champion:** add to `OPPONENTS` (champions get `phases`), then use it in `BATTLES`.
- **Arena:** add to `ARENAS`, and a backdrop case in `render/arenaArt.ts#paintBackdrop`.
- **Cosmetic:** add to `COSMETICS`; head/neck/back art lives in `render/cosmeticArt.ts`.

Cosmetics are purely visual; a test plays the same seeded battle with and without cosmetics
and checks the result is identical.

## Testing

```powershell
npx vitest run src/games/bug-brawl
```

`engine/balance.test.ts` plays every campaign battle with one bug of each class at the
suggested level, checks Easy Mode lets a beginner beat the final champion, compares class
power, and plays the whole championship from a fresh save.

In the browser (dev only): `__bugBrawl.give(500)` adds tokens, `__bugBrawl.set({...})` patches
the save, and during a battle `__bugBattle.battle.setAutoplay(true)` lets the AI play.
Test saves live in localStorage under `kgh.progress.<profile>.bug-brawl`.

## Ways to play

Beside the championship there are four more games (`ui/Modes.tsx`, set up by `engine/modes.ts`):

- **Bug Buddies**: `BattleSetup.buddy`. Two bugs, swapped with a button or when one is knocked out.
- **Two Players**: `BattleSetup.rival`. Both at level 20 with strengths pulled together; `VERSUS_EDGE` in `engine/rules.ts` evens out the rest.
- **Beanstalk Climb**: `BattleSetup.endless`. One wave per leaf, for ever. Best height in `save.climbBest`. Leaving part-way keeps every leaf climbed.
- **Dung Ball Derby**: its own small engine, `engine/derby.ts`, drawn by `render/DerbyRunner.ts`.

## Saving and drawing

- Rewards are saved when a battle or race is **decided** (`onDecided`), not after the victory pose (`onEnd`), so closing the game in between loses nothing. `settled` in `BugBrawl.tsx` makes sure each one is paid once.
- The engine runs in fixed 1/60 s steps. `render/smooth.ts` draws things part-way between steps, for screens that refresh at other speeds; the engine never sees those positions.
- A battle that throws errors for 30 frames in a row stops and tells the hub, which offers to try again.

The newest bugs are drawn in `render/newInsects.ts` with shared brushes from `render/artKit.ts`.
