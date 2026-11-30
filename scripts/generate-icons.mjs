// Generates the PWA icons and iOS splash screens from the logo SVG.
// Run with `npm run icons` after changing src/launcher/assets/logo.svg.
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';

const logo = readFileSync(new URL('../src/launcher/assets/logo.svg', import.meta.url));
const out = (p) => new URL(`../public/${p}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(out('icons'), { recursive: true });
mkdirSync(out('splash'), { recursive: true });

const BG = '#FFF6E9';
const logoPng = (size, svg = logo) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();
// Artwork without the rounded background tile, for icons that supply their own full-bleed background.
const artwork = Buffer.from(
  logo.toString().replace(/<rect width="512"[^>]*\/>/, '').replace(/<circle[^>]*opacity[^>]*\/>/g, ''),
);

async function icon(size, file) {
  await sharp(await logoPng(size)).png().toFile(out(file));
}

// Maskable / Apple icons are full-bleed: solid gradient background with the artwork scaled into the safe zone.
async function fullBleed(size, file, scale) {
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7B5CFF"/><stop offset="1" stop-color="#FF5FA2"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const inner = Math.round(size * scale);
  await sharp(bg)
    .composite([{ input: await logoPng(inner, artwork), gravity: 'center' }])
    .flatten({ background: '#7B5CFF' })
    .png()
    .toFile(out(file));
}

// Portrait iPhone sizes: [cssWidth, cssHeight, devicePixelRatio]
const splashSizes = [
  [440, 956, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
];

async function splash([w, h, dpr]) {
  const W = w * dpr, H = h * dpr;
  const logoSize = Math.round(W * 0.38);
  const file = `splash/apple-splash-${W}x${H}.png`;
  await sharp({ create: { width: W, height: H, channels: 3, background: BG } })
    .composite([{ input: await logoPng(logoSize), gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(out(file));
  return `<link rel="apple-touch-startup-image" href="${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" />`;
}

await icon(192, 'icons/icon-192.png');
await icon(512, 'icons/icon-512.png');
await fullBleed(512, 'icons/icon-maskable-512.png', 0.82);
await fullBleed(180, 'apple-touch-icon.png', 1.0);
const links = [];
for (const s of splashSizes) links.push(await splash(s));
console.log('Icons generated. Splash <link> tags for index.html:\n' + links.join('\n'));
