import { LevelBuilder } from './builder';

/**
 * Level 4 — Jungle Jump. Bouncy mushrooms launch Pip up high, then everything learned so far
 * is mixed into combinations: stairs, spikes on ledges, buzzing bees and gaps.
 */
const b = new LevelBuilder(128, 128 / 15);

b.sign(2.5, '🍄 Mushrooms bounce you!');
// Mushroom up onto a tall tree stump
b.padAt(b.x(7));
b.blockAt(b.x(7) + 2.6, 0, 9, 3);
b.spikes(13);
// Mushroom over a wide gap
b.padAt(b.x(16));
b.gapAt(b.x(16) + 1.5, 5);
b.spikes(20, 2);
// Mushroom over a row of thorns, with a star at the top of the bounce
b.padAt(b.x(24));
for (let i = 0; i < 4; i++) b.spikeAt(b.x(24) + 1.6 + i);
b.starAt(b.x(24) + 3.2, 4.3); // ⭐ 1
b.checkpoint(27.5);

// Buzzing bees
b.mover(b.apex(29), 2.3, 0.9, 2, 'high');
b.mover(b.apex(31), 0.9, 0.35, 2, 'low');
b.spikes(33, 2);

// Staircase of stumps
b.step(36, 4, 1);
b.blockAt(b.x(36) + 0.6 + b.jumpLength * 0.35 + 4, 0, 4, 2);
b.blockAt(b.x(36) + 0.6 + b.jumpLength * 0.35 + 8, 0, 6, 3);
b.starAt(b.x(36) + 0.6 + b.jumpLength * 0.35 + 11, 5.6); // ⭐ 2: jump at the very top
b.gap(42.5, 3);
b.bubble(44.6);
b.checkpoint(45);
b.spikes(47);
b.spikes(49, 2);

// Ledge with thorns on it
b.step(52, 14);
b.spikes(54.5, 1, 1);
b.spikes(57.5, 2, 1);
b.checkpoint(61.5);
b.gap(63, 3);
b.spikes(65);
b.gap(67, 3);
b.spikes(69, 2);

// Mushroom, bee and a high ledge
b.padAt(b.x(73));
b.blockAt(b.x(73) + 2.6, 0, 10, 3);
b.mover(b.x(73) + 8, 5.6, 0.6, 2, 'high');
b.spikes(76.5, 1, 3);
b.checkpoint(80.5);
b.spikes(82, 2);
b.gap(85, 4).starOver(85, 0, 0.4); // ⭐ 3: a long leap
b.spikes(88);
b.mover(b.apex(90), 0.9, 0.35, 2, 'low');
b.spikes(92, 2);
b.checkpoint(94.5);

b.padAt(b.x(96));
b.gapAt(b.x(96) + 1.5, 5);
b.step(100, 8);
b.spikes(102, 1, 1);
b.gap(105.5, 3);
b.spikes(108, 2);
b.spikes(111);

export default b.build(
  {
    id: 'jungle-jump',
    name: 'Jungle Jump',
    tagline: 'Bounce on mushrooms!',
    difficulty: 4,
    theme: 'jungle',
    song: 'jungle',
  },
  116,
);
