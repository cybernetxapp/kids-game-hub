# My Happy Street

A creative sandbox for Kids Game Hub (ages ~4–9). Children make their own characters, dress them
from a big wardrobe, move each one into their own house on a shared street, decorate every room
like a dollhouse, and play with everyone together. No enemies, timers, scores or losing.

Everything is original vector art drawn in code (React + SVG) and every sound is synthesized with
Web Audio, so there are no image or audio files to download and the game works fully offline.

## What's in it

| Area | Content |
| --- | --- |
| Character creator | 12 skin tones, 5 face shapes, 8 eye styles × 10 eye colours, 6 brows, lashes on/off, 4 noses, 8 mouths, blush (3 levels), freckles, beauty marks, 7 face paints, **25 hairstyles** × 19 hair colours (incl. rainbow) + ombré tips, name (on-screen letters only) and 8 personalities |
| Wardrobe | 16 tops, 14 bottoms, 15 dresses, 13 pairs of shoes, 9 coats/jackets, 36 accessories in 7 slots (hats & hair, glasses, earrings, necklaces & scarves, bracelets, bags, belts), 20 costumes (pet doctor, firefighter, bumble bee, butterfly queen, jungle explorer, fairy, bunny, kitty, bear, dino, unicorn, pyjamas, football, super hero, wizard, space explorer, snow suit, elf, pumpkin, chef). Most items have 3–7 colour variants. Mix and match, random outfit, undo, up to 8 saved outfits per character |
| Street | 10 plots, 4 starter houses, build more, up to 10 residents (each with their own house). Drag to look around, tap/drag residents (carry one to the edge of the screen and the street slides along), tap a spot to walk there, street party and group photo |
| Pets | Puppy, kitten, bunny and baby dragon, 4 coats × 6 collars. One per resident; it follows them, naps when they sleep, and can be stroked, fed, put to bed or asked for a trick |
| Shops | Ice cream van (8 flavours, given to friends who then gather to eat) and bakery (6 treats delivered to a friend's kitchen). The shop button glides the camera there |
| Seasons | One button cycles sunny → autumn → snowy → night time (lit windows, moon and lamps). Saved; never tied to the real date |
| Houses | 10 house shapes (incl. Cupcake Cottage, Treehouse and Rocket House), 14 wall + 12 roof colours, 6 doors, 6 windows, 5 fences, 6 flower beds, 6 trees, 10 garden decorations (two spots), 5 mailboxes, a house name |
| Rooms | Living room, bedroom, kitchen, bathroom, playroom, garden. 92 furniture and decoration items in 12 categories, 15 wallpapers, 10 floors, 4 skies and 4 garden grounds |
| Interaction | With a friend chosen, tap the floor to send them there. Bakery treats are eaten in three bites. Quiet scenes stay alive: every few seconds someone hums or greets a neighbour. Characters wave, dance, jump, laugh, twirl, clap, smile, walk, sit, sleep in beds, bathe, swing, slide and bounce. Friends greet each other when they meet. Party, group photo, meal/picnic and birthday (blow out the candles). Objects: lamps, TV, radio, fireplace, fridge, oven, toaster, tea pot, sinks, shower, wardrobe, drawers, toy box, dollhouse, curtains, plants to water, pets to stroke, piano / xylophone / music box, rocking horse, ball, apple tree, fountain, BBQ… |

## Folder map

```
my-happy-street/
  game.config.ts          hub registration (orientation 'landscape', like Hop Dash)
  index.ts                entry (defineReactGame) + styles
  MyHappyStreet.tsx       root: World state, saving, pause, audio, screen routing
  game.css                character animation (joint rotations) and pause/calm rules
  ui.css                  all screen styles, portrait + small-screen layouts
  thumbnail.webp          library card (rendered from the game's own art)
  character/              THE MODULAR CHARACTER SYSTEM
    types.ts              Appearance, Outfit, Garment, Paint …
    anatomy.tsx           body anchors + shared shapes (shirt/skirt outlines, patterns)
    Character.tsx         the renderer (layer order, joints, sleeves/legs per limb)
    face.tsx              face shapes, eyes, brows, noses, mouths, expressions
    hair.tsx              hairstyles (back / top / front pieces)
    palette.ts            skin, eye, hair and clothing colours
    catalog.ts            all garments, wear()/takeOff() rules, sanitizeOutfit, randomOutfit
    random.ts             default/random looks, personalities, name ideas
    hairMore.tsx          extra hairstyles (locs, braid crown, bouncy waves)
    clothes/              storybook (newest costumes), tops, bottoms, dresses, shoes, outer, accessories, special (+ kit helpers)
  world/exterior.tsx      house art + all exterior options (also trees, decorations, mailboxes)
  world/landmarks.tsx     houses that aren't wall + roof (cupcake, treehouse, rocket)
  world/scenery.tsx       sky, hills, lawn, pavement and weather for each season
  world/shops.tsx         bakery, ice cream van, cones
  world/pets.tsx          pet art, colours, food, tricks (also the Pet save type)
  home/art.tsx            furniture drawing helpers: puff, wood, and the shaded Rect/Circle/Ellipse/Path
  home/playroom.tsx       playroom furniture and bakery treats
  home/furniture.tsx      furniture art, categories, interactions and seats
  home/surfaces.tsx       wallpapers, floors, skies, garden grounds
  state/types.ts          the save format (World, Resident, House, Room, PlacedItem)
  state/geometry.ts       stage and street measurements (shops sit at negative x, left of plot 1)
  state/world.ts          starter content, geometry, helpers, loadWorld() (safe loading)
  state/context.ts        Screen type + game context (world, update, sfx, go)
  audio/Sound.ts          Web Audio synth: effects, melodies and the background tune
  ui/                     pets.tsx (usePets, PetSprite, PetBar, PetPicker), shops.tsx (dialogs) and screens: Menu, Studio (creator+wardrobe), Street, Room, ExteriorEditor,
                          shared kit (buttons, dialogs, hold-to-delete, keyboard), icons, hooks
  MyHappyStreet.test.tsx  catalogue, renderer, saving, flows, pause, profiles, offline
```

## How it plugs into the hub

| Hub feature | How My Happy Street uses it |
| --- | --- |
| Profiles / saving | One `World` per child through `sdk.progress`. Saved 0.4 s after any change, immediately on pause, on `pagehide`/`visibilitychange` and on close. `loadWorld()` repairs anything unexpected instead of crashing. |
| Pause / back to games | Uses the hub's pause button and return home. On pause the `.mhs-paused` class freezes every CSS animation and the audio context is suspended. The top-left 88 px are kept clear for the pause button. |
| Sound & music | Plays only if the hub setting **and** the in-game toggle (menu → settings) are on. Silent while paused; the AudioContext is closed when the game closes. Unlocked on the first tap. |
| Battery | After a minute without a touch the game rests (`.mhs-paused`), so a phone left lying around stops animating. The next touch wakes it. |
| Calm motion | `settings.reducedMotion` adds `.mhs-calm`: no idle bobbing, confetti, drifting clouds or screen transitions, and the creator skips its little twirl after each change. |
| Orientation | `orientation: 'landscape'`: the hub locks the screen or shows its "turn your phone" prompt and pauses. Layouts still adapt to any size (and keep a portrait fallback for browsers that can't lock), following `ResizeObserver`. |
| Offline | No network requests, no remote images or fonts. The JS/CSS chunk and thumbnail are precached by the hub's service worker. |

## The character system (most important part)

All art for a character is drawn in one **body space**: x = 0 is the centre line, y = 0 is the
ground, a standing character is ~300 units tall. Every part is drawn against the anchors in
`anatomy.tsx`:

```
head pivot (neck)   (0, -172)   head space: face centre (0,-56), head top ≈ -106
shoulders           (±29, -163) arm space: arm hangs down +y, wrist ≈ 58, hand at 67
hips                (±12, -100) leg space: ankle at 88, sole at 100
foot space (shoes)  origin at the ankle, sole at y = 12, +x = outward
waist               y ≈ -114
```

Head, arms and legs are each wrapped in a `translate` to their joint and the inner `<g>` is rotated
by CSS (`game.css`). Because sleeves, bracelets, carried bags and shoes are drawn **inside** the
limb they belong to, they always move with it, whatever animation is playing.

### Layer order (back → front) — `Character.tsx`

1. hair `back`, garment `headBack` (hood backs, hat brims, bunny ears)
2. garment `back` (wings, capes, backpacks, coat hoods)
3. legs: skin → `leg` wear (trousers/leggings/onesies from a spec) → shoes (`foot`)
4. torso skin → bottoms `hip` → top / dress / costume `torso` → `over` details (dungaree bib,
   backpack straps) → belt → outerwear `torso`
5. arms: skin → base sleeve → outerwear sleeve → bracelet (`wrist`) → hand → carried item (`hand`)
6. `neck` items (scarves, necklaces, cape collars)
7. head: ears → earrings → hair `top` (buns; hidden under hats) → face → face features →
   hair `front` → glasses (`face`) → costume hood / hat (`head`)

Rules that keep every combination valid (`catalog.ts → wear()`):

- A **dress** removes top + bottom; a **costume** removes top, bottom and dress; a top or bottom
  removes a dress/costume. Shoes, outerwear and accessories always stay.
- Putting on a **costume that has its own hat** takes off the current hat; a hat put on afterwards goes on top. A dress's hat (Strawberry Dress) only shows when no other hat is worn.
- **One accessory per slot** (`head`, `face`, `ears`, `neck`, `wrist`, `bag`, `waist`).
- Hats/hoods can hide hair parts with `hides: ['hairTop' | 'hairBack' | 'hairFront']`.
- A character is never shown undressed: a plain vest/shorts is drawn if nothing covers the body.

## Adding content

### A garment

Add an object to the right list in `character/clothes/*.tsx`:

```tsx
{
  id: 'rainbow-hoodie',          // unique, never change it once released (saves store it)
  name: 'Rainbow Hoodie',
  cat: 'top',                    // top | bottom | dress | shoes | outer | acc | special
  sleeve: 'long',                // none | cap | short | elbow | long  (drawn on the arms for you)
  sleeveStyle: 'cuff',           // plain | puff | cuff | ruffle | stripe | bell
  variants: v('pink', 'mint'),   // [main, accent] colour pairs; first is the default
  torso: (p) => <Shirt p={p} k="rh" kind="rainbow" bottom={-90} />,
},
```

- Use the helpers in `clothes/kit.tsx` (`Shirt`, `Skirt`, `Fill`, `Tulle`, `Bow`, `Pocket`, …) and
  the outlines in `anatomy.tsx` so the piece fits the body. `p.c`/`p.a` are the chosen colours.
- Trousers: give `leg: { len: 0..1, flare?, style? }` plus a `hip` drawing; the legs are drawn per
  leg automatically. Shoes: draw `foot` in foot space. Accessories: set `slot` and draw in that
  slot's layer (`head`/`face`/`ear`/`neck`/`wrist`/`hand`/`back`/`over`).
- Run `npm test`: the renderer test draws **every garment in every colour** and 200 random outfits.

### A hairstyle

Add to `HAIRSTYLES` in `character/hair.tsx` with `front` (required), `back` and/or `top`. Start from
the shared `CAP` outline + a fringe (`F_SIDE`, `F_BANGS`, `F_MIDDLE`, `F_SWOOP`, `F_SHORT`) so it fits
every face shape. Use `h.fill` (it may be a gradient for ombré/rainbow), `h.line`, `h.dark`, `h.light`.

### Furniture

Add to `FURNITURE` in `home/furniture.tsx`. Draw with the origin at the **bottom centre**:

```tsx
{
  id: 'rocket-bed', name: 'Rocket Bed', rooms: ['bedroom'], cat: 'beds',
  place: 'floor',            // floor | wall | rug | free (small things that can go anywhere)
  w: 300, h: 220,            // hit area / thumbnail size
  colors: ['#FF7FB0', '#7EC8FF'],
  act: 'lie',                // optional: sit | lie | bathe | swing | slide | jump | toggle | open |
                             //   music | water | pet | bounce | shake | cook |
                             //   paint (easel) | dress (opens costumes) | eat (treats)
  seats: [{ x: -10, y: -82 }], // where a character's feet (or hips, for lie) go
  sfx: 'pop',
  draw: (c, on) => …,        // `on` = switched on / opened / watered
  front: (c, on) => …,       // optional: drawn over a character using it (blankets, bath water)
}
```

Use `Rect`, `Circle`, `Ellipse` and `Path` from `home/art.tsx` for solid parts (they add the shared light-from-above
shading) and plain lowercase SVG for flat details. The floor shadow is added by the room.

### A pet

Add to `PETS` (coats, food, sound, trick) and a case in `parts()` in `world/pets.tsx`: only the ears, tail, markings and
face are new; the body, collar and every mood are shared. Trick animations are in `ui.css` (`.mhs-pet--trick`).

### Wallpapers, floors, house parts

`home/surfaces.tsx` (a `<pattern>` per surface) and the option lists at the top of
`world/exterior.tsx` (house styles define size, roof type and window positions).

### Phrases and personalities

`ui/hooks.ts → PHRASES` and `character/random.ts → PERSONALITIES`. Keep phrases short, kind and
predefined: there is no free text chat anywhere, and names can only be typed with the letter keyboard.

## Timers, drags and walks (`ui/hooks.ts`)

- `useTimers().after(ms, fn, name)`: always name a timer that finishes something (an event, a glow, a ride). Starting
  the same name again replaces the old one, so an earlier action can't end a newer one.
- `useDrag()`: the only way to follow a finger. It ignores other fingers, tells taps from drags, puts things back when
  the phone interrupts (`onCancel`), and cleans up if the game closes mid-drag. Don't add `pointermove` listeners by hand.
- `useWalks()`: strolls. `halt(id)` calls one off; do that before moving someone any other way.
- In rooms, change the drawing order (`depth`) *before* starting a stroll: re-ordering SVG cancels CSS transitions.

`play.test.tsx` covers interrupted touches, second fingers and changes of mind; `src/test/myHappyStreet.hub.test.tsx`
runs the game inside the real hub.

## Saved data

```ts
World {
  version: 1,
  season: 'summer' | 'autumn' | 'winter' | 'night',
  residents: [{ id, name, pet?: { kind, v, collar }, look: Appearance, outfit: Outfit, personality, favorites: [{ id, outfit }],
                houseId, at: { place: 'street', x } | { place: 'house', houseId, room, x, y, on?, seat? } }],
  houses: [{ id, plot, name, ext: Exterior,
             rooms: { living|bedroom|kitchen|bathroom|playroom|garden: { wallpaper, floor,
                      items: [{ uid, id, x, y, flip, v, on?, n? /* bites */ }] } } }],
  prefs: { music, sound }, seenTips, createdAt
}
```

Saves from before 2.0 (no playroom, pets or season) load as they are and gain a starter playroom.

`loadWorld()` validates everything: unknown ids fall back to defaults, items that no longer exist are
dropped, plots and houses can't be shared, and a resident always has their own house. If you change
the shape, keep old saves loading and bump `version` in `game.config.ts`. Never rename an item id.

Deleting a character needs a confirmation that explains the house (and its furniture) stays, plus a
**press-and-hold** button. Removing an empty house works the same way from the house editor.
