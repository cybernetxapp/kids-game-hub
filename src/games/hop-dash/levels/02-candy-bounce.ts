import { LevelBuilder } from './builder';

/**
 * Level 2 — Candy Bounce. Double spikes, wider gaps, spikes on top of blocks and a staircase.
 */
const b = new LevelBuilder(115, 115 / 15);

b.spikes(5);
b.spikes(8);
b.sign(9.5, '🍬 Two spikes? Big jump!');
b.spikes(12, 2);
b.gap(16, 2);
b.gap(19, 3);
b.spikes(22, 2).starOver(22, 0, 0.2); // ⭐ 1
b.bubble(24);
b.checkpoint(24.5);

b.step(26, 12);
b.spikes(28.5, 1, 1);
b.spikes(32, 2);

// Candy staircase
b.step(35, 4, 1);
b.blockAt(b.x(35) + 0.6 + b.jumpLength * 0.35 + 4, 0, 8, 2);
b.starAt(b.x(35) + 0.6 + b.jumpLength * 0.35 + 7, 4.6); // ⭐ 2: jump at the top of the stairs
b.gap(41, 3);
b.checkpoint(43);
b.spikes(45);
b.spikes(47);
b.spikes(49, 2);

// Gumdrop gaps on every other beat
b.gap(53, 3);
b.gap(55, 3);
b.gap(57, 3);
b.checkpoint(59.5);
b.spikes(61, 2);
b.spikes(64);
b.spikes(66, 2).starOver(66, 0, 0.45); // ⭐ 3: a nice high jump

b.step(70, 10);
b.spikes(72.5, 1, 1);
b.checkpoint(75);
b.gap(77, 3);
b.spikes(80, 2);
b.spikes(83);

export default b.build(
  {
    id: 'candy-bounce',
    name: 'Candy Bounce',
    tagline: 'Sweet spikes and gaps!',
    difficulty: 2,
    theme: 'candy',
    song: 'candy',
  },
  88,
);
