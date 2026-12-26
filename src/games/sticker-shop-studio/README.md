# Sticker Shop Studio

A digital sticker book and little shop designer for ages 4–9. Four isometric shops (burger shop,
bakery, candy shop, fashion boutique) open furnished, and every piece in them is a sticker that can be
picked up, moved, resized, turned, mirrored, copied, layered or binned. There is nothing to lose and
no way to do it wrong.

## How it plays

- **Tray:** 12 kinds of sticker. Tap one to add it, or pull it out to where it should go. The shop's own
  stickers and the shared ones come first, then everything from the other shops.
- **Shop:** tap to pick, drag to move, corner handle to resize and turn. Two fingers resize and turn the
  picked sticker, or look closer at the shop when nothing is picked.
- **Snap helper (magnet button):** little things land on counters, tables and shelves, animals on seats,
  dresses on the clothes rail. Furniture goes flat against the walls and lines up with its neighbours;
  signs turn to face along their wall. Pulling a little further always lets go, and the button switches
  it off altogether.
- **Camera:** keeps a copy in My Creations (up to 24). A copy can go back in its shop later; whatever is
  in the shop then is put in My Creations first.
- **Decorating ideas:** 12 optional challenges worth 24 stars. Stars open five extra collections. All
  ordinary stickers and tools are open from the start.

## How it fits together

| Path | What it is |
| --- | --- |
| `art/kit.ts` | The one pen everything is drawn with: brown ink, pastel palette, isometric helpers, and `dieCut`, which adds the white edge and works out the sticker's outline |
| `art/bits.ts`, `animals.ts`, `iso.ts` | Reusable food, plants and clothes; the animals; isometric furniture |
| `art/stickers/` | The sticker sheets, one file per shop plus shared and star collections |
| `art/rooms.ts` | The four empty rooms |
| `data/` | Categories, shops, ready-made layouts, collections and challenges |
| `engine/scene.ts` | A shop is a list of stickers, bottom layer first. Pure functions |
| `engine/gesture.ts` | Drag, pinch, handle, zoom and "which sticker is under the finger", in scene units |
| `engine/snap.ts` | The snap helper: where a held sticker would settle, and the guides to show |
| `data/shapes.ts` | How each sticker stands or hangs, and which surfaces it offers, in its own drawing units |
| `engine/history.ts` | Undo and redo (100 steps, kept while the game is open) |
| `progress/save.ts` | The per-child save, mended on load |
| `ui/Stage.tsx` | The shop and all its touches. Only the moving sticker's style changes during a gesture; the scene and the save update when the finger lifts |
| `audio/Sound.ts` | Music box and effects made with Web Audio |

All artwork and sound is made in code, so there is nothing to download and it works offline.

## Adding a sticker

Add an entry to a sheet in `art/stickers/` with an id, name, category, colours, tags and a `draw`
function. If it has a square base, hangs, or has a top to put things on, describe
it in `data/shapes.ts`; anything else is taken to stand on its (0, 0). Never rename an id: saved shops refer to it. Stickers a save no longer recognises are skipped.
