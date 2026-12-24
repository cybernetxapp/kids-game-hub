import { AnimalArt } from '../../src/games/letter-safari/art/animals';
import { SPECIES_BY_ID as BUGS } from '../../src/games/bug-brawl/data/species';
import { drawInsect, IDLE, type Pose as BugPose } from '../../src/games/bug-brawl/render/insectArt';
import { FISH_BY_ID } from '../../src/games/deep-sea-catch/data/fish';
import { drawFish } from '../../src/games/deep-sea-catch/render/fishArt';
import { characterById, drawPip, PipAnimator } from '../../src/games/hop-dash/render/character';
import { SPECIES_BY_ID as DRAGONS } from '../../src/games/lost-dragon-island/data/dragons';
import { drawDragon, type DragonPose } from '../../src/games/lost-dragon-island/render/dragonArt';
import { drawTree } from '../../src/games/lost-dragon-island/render/decorArt';
import { drawEgg } from '../../src/games/lost-dragon-island/render/eggArt';
import { Character } from '../../src/games/my-happy-street/character/Character';
import { DEFAULT_LOOK } from '../../src/games/my-happy-street/character/random';
import type { Appearance, Expression, Outfit } from '../../src/games/my-happy-street/character/types';
import { HouseArt, HouseDefs } from '../../src/games/my-happy-street/world/exterior';
import { drawFood, drawToy } from '../../src/games/tiny-tails/render/itemArt';
import { artOf, sceneSvg } from '../../src/games/sticker-shop-studio/art';
import { dataUrl } from '../../src/games/sticker-shop-studio/art/kit';
import { starterScene } from '../../src/games/sticker-shop-studio/data/starters';
import { ToyCharacter, type Expression as ToyExpr } from '../../src/games/toybox-trouble/art/Characters';
import { DieFace, EventIcon } from '../../src/games/toybox-trouble/art/Icons';
import { basePose, type Expr } from '../../src/games/tiny-tails/render/kit';
import { drawPet } from '../../src/games/tiny-tails/render/petArt';
import { cloud, glow, H, hills, INK, put, rays, sprite, star, svgSprite, title, W, type Ctx } from './kit';

type Cover = (ctx: Ctx, accent: string) => void | Promise<void>;

// ---- Characters, drawn by the games themselves --------------------------------------------------

const hopper = (id: string, mood: 'happy' | 'wow' | 'jump' = 'happy') =>
  sprite(1, (c) => {
    const a = new PipAnimator();
    a.grounded = false;
    a.running = false;
    a.mood = mood;
    a.lookX = 0.2;
    drawPip(c, 0, 0, 500, a, characterById(id));
  });

const fish = (id: string) => sprite(600, (c) => drawFish(c, FISH_BY_ID.get(id)!, { t: 0.6, still: true }));

const dragon = (id: string, stage: 0 | 1 | 2, pose: Partial<DragonPose> = {}) =>
  sprite(5, (c) => drawDragon(c, DRAGONS.get(id)!, { t: 0.5, stage, noShadow: true, ...pose }));

const egg = (id: string) => sprite(7, (c) => drawEgg(c, id, { t: 0 }));

const bug = (id: string, pose: Partial<BugPose> = {}) => sprite(6, (c) => void drawInsect(c, BUGS.get(id)!.art, { ...IDLE, t: 0.6, ...pose }));

const pet = (species: string, expr: Expr = 'happy', wear: Record<string, string> = {}) =>
  sprite(1, (c) => {
    // Faded shadow is trimmed away: only the pet itself is wanted.
    drawPet(c, { species, stage: 'child', form: null, look: { palette: 0, pattern: 'none', eyes: 'sparkle' }, wear }, { ...basePose(0.4), expr, blush: 1 }, 0, 0, 700);
  });

const animal = (id: string) => svgSprite(<AnimalArt id={id} behaviour="still" size={200} />, '0 0 200 200', 800, 800);

const toyHero = (id: string, expression: ToyExpr = 'happy', hat: string | null = null) =>
  svgSprite(<ToyCharacter id={id} expression={expression} hat={hat} size={700} />, '0 0 700 798', 700, 798);

const toyIcon = (node: Parameters<typeof svgSprite>[0]) => svgSprite(node, '0 0 300 300', 300, 300);

/** A picture that is already a whole SVG file, such as the stickers of Sticker Shop Studio. */
const picture = async (url: string) => {
  const img = new Image();
  img.src = url;
  await img.decode();
  const k = 960 / Math.max(img.width, img.height);
  return sprite(k, (c) => c.drawImage(img, -img.width / 2, -img.height * 0.7));
};
const sticker = (id: string) => picture(artOf(id).url);

const person = (look: Partial<Appearance>, outfit: Outfit, expression: Expression) =>
  svgSprite(<Character look={{ ...DEFAULT_LOOK, ...look }} outfit={outfit} expression={expression} anim="none" />, '-130 -390 260 400', 780, 1200);

const house = (ext: Partial<Parameters<typeof HouseArt>[0]['ext']>) =>
  svgSprite(
    <>
      <HouseDefs />
      <HouseArt
        garden={false}
        ext={{ style: 'cottage', wall: '#FFB8D6', roof: '#E5576F', door: 'arch', doorColor: '#7C5CFF', window: 'four', fence: 'none', fenceColor: '#fff', flowers: 'none', deco: 'none', deco2: 'none', mailbox: 'none', tree: 'none', ...ext }}
      />
    </>,
    '-200 -480 400 490',
    800,
    980,
  );

function disc(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

// ---- Covers --------------------------------------------------------------------------------------

export const COVERS: Record<string, Cover> = {
  'hop-dash': (ctx, accent) => {
    rays(ctx, '#3FA4F7', '#CDEFFF');
    cloud(ctx, 90, 120, 0.9);
    cloud(ctx, 725, 110, 0.8);
    hills(ctx, '#8EDB7B', '#5CC552', 410);
    // Spikes to hop over
    for (const [x, h] of [[322, 70], [400, 92], [478, 70]]) {
      const g = ctx.createLinearGradient(0, 560 - h, 0, 560);
      g.addColorStop(0, '#D9A8FF');
      g.addColorStop(1, '#8A55E0');
      ctx.beginPath();
      ctx.moveTo(x - 38, 562);
      ctx.lineTo(x, 562 - h);
      ctx.lineTo(x + 38, 562);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.fillStyle = g;
      ctx.fill();
    }
    put(ctx, hopper('clover'), 95, 385, 165, { rot: -0.12 });
    put(ctx, hopper('sprinkles'), 705, 385, 150, { rot: 0.12 });
    put(ctx, hopper('bubbles'), 205, 545, 135, { rot: 0.08 });
    put(ctx, hopper('coco'), 70, 575, 140, { rot: -0.05 });
    put(ctx, hopper('zip'), 610, 545, 140, { rot: -0.08 });
    put(ctx, hopper('pip', 'wow'), 400, 465, 285, { rot: 0.1, line: 6 });
    star(ctx, 215, 330, 22, '#FFD93C', -0.2);
    star(ctx, 592, 325, 22, '#FFD93C', 0.2);
    star(ctx, 735, 480, 18, '#FFD93C', 0.2);
    title(ctx, 'Hop', 'Dash', accent);
  },

  'my-happy-street': async (ctx, accent) => {
    rays(ctx, '#62B8FA', '#FFE3F1');
    cloud(ctx, 85, 130, 0.8);
    cloud(ctx, 725, 120, 0.8);
    hills(ctx, '#A4E08A', '#7CCB68', 400);
    put(ctx, await house({}), 120, 470, 270);
    put(ctx, await house({ style: 'mushroom', wall: '#FFE08A', roof: '#7C5CFF', door: 'round', doorColor: '#E5576F', window: 'round' }), 680, 470, 270);
    ctx.fillStyle = '#E9DDF0';
    ctx.fillRect(0, 505, W, H);
    ctx.fillStyle = '#CDBADB';
    ctx.fillRect(0, 505, W, 8);
    const girl = await person({ skin: 's8', hair: 'cloud-puffs', hairColor: 'darkbrown', mouth: 'open', eyes: 'sparkle' }, { dress: { id: 'rainbow-dream', v: 0 }, shoes: { id: 'mary-janes', v: 0 }, acc: { head: { id: 'tiara', v: 0 } } }, 'laugh');
    const boy = await person({ skin: 's2', hair: 'spiky', hairColor: 'ginger', freckles: true, lashes: false, mouth: 'grin' }, { special: { id: 'superhero', v: 0 }, shoes: { id: 'rain-boots', v: 0 }, acc: {} }, 'happy');
    const kitty = await person({ skin: 's4', hair: 'pigtails', hairColor: 'pink', mouth: 'open', eyes: 'sparkle' }, { special: { id: 'unicorn-suit', v: 0 }, acc: {} }, 'happy');
    const dino = await person({ skin: 's6', hair: 'short-curls', hairColor: 'black', mouth: 'grin', lashes: false }, { special: { id: 'dino-suit', v: 0 }, acc: {} }, 'happy');
    const fairy = await person({ skin: 's1', hair: 'long-wavy', hairColor: 'blonde', mouth: 'open' }, { special: { id: 'fairy', v: 0 }, shoes: { id: 'ballet-flats', v: 0 }, acc: {} }, 'happy');
    put(ctx, dino, 80, 585, 240);
    put(ctx, fairy, 712, 570, 240);
    put(ctx, boy, 225, 590, 300);
    put(ctx, kitty, 575, 590, 300);
    put(ctx, girl, 400, 640, 415, { line: 6 });
    title(ctx, 'My Happy', 'Street', accent);
  },

  'deep-sea-catch': (ctx, accent) => {
    rays(ctx, '#2F9BEF', '#0B3C8C', 'rgba(255,255,255,0.13)', 60);
    glow(ctx, 400, 400, 330, 'rgba(120,230,255,0.45)');
    ctx.fillStyle = '#F2D08A';
    ctx.beginPath();
    ctx.ellipse(400, 640, 620, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    // Seaweed and coral
    ctx.lineCap = 'round';
    for (const [x, h, c] of [[35, 150, '#3CB371'], [70, 105, '#5DBB4A'], [765, 150, '#3CB371'], [728, 100, '#5DBB4A'], [260, 70, '#FF7AA8'], [545, 70, '#FF9A5C']] as const) {
      for (const [col, lw] of [[INK, 30], [c, 20]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x, 590);
        ctx.bezierCurveTo(x - 26, 590 - h * 0.35, x + 26, 590 - h * 0.7, x - 4, 590 - h);
        ctx.stroke();
      }
    }
    for (const [x, y, r] of [[250, 300, 13], [232, 268, 8], [565, 305, 12], [585, 272, 8], [190, 470, 9], [640, 480, 10], [40, 60, 10], [760, 70, 12]]) {
      disc(ctx, x, y, r);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    put(ctx, fish('blue-tang'), 110, 285, 100);
    put(ctx, fish('moon-jelly'), 712, 305, 130);
    put(ctx, fish('sea-turtle'), 120, 425, 105);
    put(ctx, fish('anglerfish'), 690, 440, 115, { flip: true });
    put(ctx, fish('dumbo-octopus'), 160, 572, 115);
    put(ctx, fish('pufferfish'), 640, 572, 105, { flip: true });
    put(ctx, fish('clownfish'), 400, 520, 235, { line: 6, rot: -0.08 });
    title(ctx, 'Deep Sea', 'Catch', accent);
  },

  'lost-dragon-island': (ctx, accent) => {
    rays(ctx, '#3DA6EE', '#CFF3FF');
    cloud(ctx, 80, 150, 0.8);
    cloud(ctx, 730, 140, 0.8);
    // Sea, sand and grass
    ctx.fillStyle = '#2E9BD8';
    ctx.fillRect(0, 430, W, 170);
    for (const [c, ry, y] of [['#F8DC9A', 150, 590], ['#7BCB5E', 135, 592]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(400, y, 450, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const palm = sprite(6, (c) => drawTree(c, 'palm', '#4FB04A', 1, 0));
    put(ctx, palm, 85, 500, 210);
    put(ctx, palm, 715, 500, 210, { flip: true });
    put(ctx, dragon('cloudhopper', 0), 165, 350, 110);
    put(ctx, dragon('bubblefin', 0), 190, 495, 125);
    put(ctx, dragon('mossback', 0), 75, 580, 125);
    put(ctx, dragon('sparkletail', 0), 640, 350, 110, { flip: true });
    put(ctx, dragon('sunwhisker', 0), 620, 495, 125, { flip: true });
    put(ctx, egg('crystalhorn'), 235, 590, 80);
    put(ctx, egg('leafwhisper'), 575, 590, 80);
    put(ctx, dragon('moonshadow', 0), 700, 580, 120, { flip: true });
    put(ctx, dragon('emberwing', 0, { look: 0.2 }), 400, 570, 320, { line: 6, shadow: true });
    title(ctx, 'Lost Dragon', 'Island', accent);
  },

  'bug-brawl': (ctx, accent) => {
    rays(ctx, '#4DB2F2', '#E9F9C8');
    hills(ctx, '#93D66A', '#62B548', 400);
    // Grass blades at the edges
    for (const [x, h, lean] of [[15, 300, 40], [55, 220, 50], [785, 300, -40], [745, 220, -50]]) {
      ctx.beginPath();
      ctx.moveTo(x - 16, 610);
      ctx.quadraticCurveTo(x - 8, 600 - h * 0.6, x + lean, 600 - h);
      ctx.quadraticCurveTo(x + 18, 600 - h * 0.5, x + 18, 610);
      ctx.fillStyle = '#3F9A3A';
      ctx.fill();
    }
    glow(ctx, 400, 400, 230, 'rgba(255,240,150,0.9)');
    put(ctx, bug('honeybee'), 110, 290, 95);
    put(ctx, bug('emperor-dragonfly'), 690, 290, 95, { flip: true });
    put(ctx, bug('meadow-grasshopper'), 100, 425, 85);
    put(ctx, bug('ladybird'), 700, 435, 80, { flip: true });
    put(ctx, bug('leafcutter-ant'), 85, 575, 72);
    put(ctx, bug('jewel-beetle'), 722, 580, 62, { flip: true });
    put(ctx, bug('orchid-mantis', { charge: 0.4 }), 570, 560, 225, { flip: true, line: 5, shadow: true });
    put(ctx, bug('hercules-beetle', { charge: 0.4 }), 285, 560, 150, { line: 5, shadow: true });
    star(ctx, 420, 395, 34, '#FFD93C', 0.2);
    star(ctx, 375, 350, 16, '#FFF3A8', -0.3);
    star(ctx, 455, 345, 14, '#FFF3A8', 0.3);
    title(ctx, 'Bug', 'Brawl', accent, '#A8EE5A');
  },

  'tiny-tails': (ctx, accent) => {
    rays(ctx, '#FF9CC8', '#FFE9F3', 'rgba(255,255,255,0.3)');
    hills(ctx, '#FFD3A0', '#F7B978', 420);
    ctx.fillStyle = '#8CCBFF';
    ctx.beginPath();
    ctx.ellipse(400, 560, 220, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BFE3FF';
    ctx.beginPath();
    ctx.ellipse(400, 556, 180, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    put(ctx, pet('luna'), 105, 320, 125);
    put(ctx, pet('spark'), 700, 320, 125);
    put(ctx, pet('bubbles'), 115, 455, 120);
    put(ctx, pet('mochi'), 690, 455, 120);
    put(ctx, pet('clover'), 90, 585, 125);
    put(ctx, pet('sprout'), 700, 585, 125);
    put(ctx, sprite(1, (c) => drawToy(c, 'toy-duck', 0, 0, 300)), 208, 580, 66);
    put(ctx, sprite(1, (c) => drawFood(c, 'cupcake', 0, 0, 300)), 598, 580, 70);
    put(ctx, pet('pip', 'happy', { neck: 'neck-heart' }), 400, 560, 330, { line: 6 });
    title(ctx, 'Tiny', 'Tails', accent);
  },

  'letter-safari': async (ctx, accent) => {
    rays(ctx, '#FF9F43', '#FFE9A8', 'rgba(255,255,255,0.25)');
    hills(ctx, '#E9BE5C', '#B9CF5A', 400);
    put(ctx, await animal('elephant'), 108, 440, 145);
    put(ctx, await animal('monkey'), 690, 445, 155);
    put(ctx, await animal('tiger'), 112, 588, 130);
    put(ctx, await animal('penguin'), 715, 590, 135);
    put(ctx, await animal('lion'), 415, 575, 300, { line: 6, shadow: true });
    for (const [x, y, letter, c, rot] of [[92, 225, 'A', '#FF6B57', -0.15], [712, 220, 'b', '#4DA3FF', 0.15], [600, 548, 'c', '#9C6BFF', 0.1]] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.roundRect(-42, -42, 84, 84, 18);
      ctx.fillStyle = c;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 66px "Fredoka Variable"';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, 0, 4);
      ctx.restore();
    }
    title(ctx, 'Letter', 'Safari', accent);
  },

  'toybox-trouble': async (ctx, accent) => {
    rays(ctx, '#FF9F5A', '#FFE3B8', 'rgba(255,255,255,0.25)');
    // Playroom floor: a corner of the race board
    const tiles = ['#FFF3C9', '#FFE1EC', '#DDF3FF', '#E3F7D6', '#EFE4FF'];
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(400, 690, 620, 230, 0, 0, Math.PI * 2);
    ctx.clip();
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 14; c++) {
        ctx.fillStyle = tiles[(r + c) % tiles.length];
        ctx.fillRect(c * 62 - 34, 455 + r * 62, 62, 62);
        ctx.strokeStyle = 'rgba(74,42,104,0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * 62 - 34, 455 + r * 62, 62, 62);
      }
    ctx.restore();
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.ellipse(400, 690, 620, 230, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // A toy ramp and a slide crossing the board
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(40, 600);
    ctx.lineTo(250, 420);
    ctx.stroke();
    ctx.strokeStyle = '#FF8A3D';
    ctx.lineWidth = 32;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      const x = 80 + i * 55;
      const y = 565 - i * 47;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 2);
      ctx.lineTo(x + 2, y - 12);
      ctx.lineTo(x + 14, y + 4);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(560, 420);
    ctx.bezierCurveTo(700, 450, 600, 540, 760, 600);
    ctx.stroke();
    ctx.strokeStyle = '#9B6CF0';
    ctx.lineWidth = 32;
    ctx.stroke();
    ctx.strokeStyle = '#D9C8FF';
    ctx.lineWidth = 8;
    ctx.stroke();
    put(ctx, await toyIcon(<EventIcon kind="treasure" size={300} />), 700, 400, 90, { rot: 0.1, line: 0 });
    put(ctx, await toyIcon(<EventIcon kind="rocket" size={300} />), 95, 395, 95, { rot: -0.25, line: 0 });
    put(ctx, await toyHero('bolt', 'happy'), 165, 560, 185, { rot: -0.08 });
    put(ctx, await toyHero('dino', 'surprised'), 640, 565, 175, { rot: 0.08 });
    put(ctx, await toyHero('bubbles', 'happy'), 520, 590, 150, { rot: 0.06 });
    put(ctx, await toyHero('duck', 'happy'), 290, 600, 130, { rot: -0.06 });
    put(ctx, await toyHero('teddy', 'victory', 'hat-crown'), 400, 520, 250, { rot: 0.03, line: 6 });
    put(ctx, await toyIcon(<DieFace value={6} size={300} />), 750, 330, 80, { rot: 0.3, line: 0 });
    put(ctx, await toyIcon(<DieFace value={5} skin="dice-candy" size={300} />), 52, 300, 70, { rot: -0.3, line: 0 });
    star(ctx, 230, 330, 22, '#FFD93C', -0.2);
    star(ctx, 580, 325, 24, '#FFD93C', 0.2);
    star(ctx, 735, 480, 18, '#FFD93C', 0.2);
    title(ctx, 'Toybox', 'Trouble', accent, '#FFFFFF');
  },
  'sticker-shop-studio': async (ctx, accent) => {
    rays(ctx, '#FFB3C7', '#FFF0D6', 'rgba(255,255,255,0.3)');
    put(ctx, await picture(dataUrl(sceneSvg('candy', starterScene('candy'), 900))), 400, 640, 480, { line: 0 });
    // Stickers have their own white edge, so they need no outline here.
    const flat = { line: 0 };
    put(ctx, await sticker('shake-rainbow'), 90, 400, 140, { ...flat, rot: -0.14 });
    put(ctx, await sticker('dress-blue'), 712, 400, 150, { ...flat, rot: 0.12 });
    put(ctx, await sticker('burger'), 92, 590, 150, { ...flat, rot: -0.1 });
    put(ctx, await sticker('cupcake-pink'), 712, 592, 160, { ...flat, rot: 0.1 });
    put(ctx, await sticker('panda-shake'), 232, 596, 240, { ...flat, rot: -0.06 });
    put(ctx, await sticker('rabbit-cupcake'), 574, 596, 262, { ...flat, rot: 0.06 });
    put(ctx, await sticker('cat-keeper'), 402, 598, 330, flat);
    star(ctx, 255, 330, 22, '#FFD93C', -0.2);
    star(ctx, 560, 330, 24, '#FFD93C', 0.2);
    title(ctx, 'Sticker', 'Shop Studio', accent);
  },
};
