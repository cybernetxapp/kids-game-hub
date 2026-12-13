import '@fontsource-variable/fredoka/wght.css';
import { registry } from '../../src/game-system/gameRegistry';
import { COVERS } from './covers';
import { canvas, H, W } from './kit';

/** Shows every cover. Click one to download it as that game's thumbnail.webp. */
const host = document.getElementById('covers')!;
await document.fonts.load('700 100px "Fredoka Variable"', 'Aa');
for (const [id, draw] of Object.entries(COVERS)) {
  const [c, ctx] = canvas(W, H);
  c.id = id;
  c.style.width = '100%';
  host.append(c);
  c.onclick = () => {
    const a = document.createElement('a');
    a.href = c.toDataURL('image/webp', 0.9);
    a.download = `${id}-thumbnail.webp`;
    a.click();
  };
  const accent = registry.all.find((g) => g.id === id)?.theme?.accent ?? '#FF7A4A';
  await draw(ctx, accent);
}
document.title = 'Cover art ready';
