import { LevelBuilder } from './builder';

/**
 * Level 6: Frosty Slide. A breather after the finale. Introduces the bubble shield, then asks
 * for steady hopping through icicles, snowballs and icy ledges.
 */
const b = new LevelBuilder(118, 118 / 15);

b.spikes(5);
b.gap(8, 3).sparkArc(8);
b.sign(10.6, 'Bubble: one free bump!');
b.bubble(12.5);
b.spikes(15, 2);
b.spikes(18);
b.gap(20, 3).starOver(20); // ⭐ 1
b.checkpoint(22.5);

// Icy ledges with snowballs
b.step(24, 12);
b.spikes(26.6, 1, 1);
b.mover(b.apex(31), 0.9, 0.35, 2, 'low');
b.spikes(33, 2);
b.mover(b.apex(35.5), 2.4, 0.8, 2, 'high');
b.gap(38, 3).sparkArc(38);
b.checkpoint(40.5);

// Up the ice steps
b.step(42, 4, 1);
b.blockAt(b.x(42) + 0.6 + b.jumpLength * 0.35 + 4, 0, 9, 2);
b.starAt(b.x(42) + 0.6 + b.jumpLength * 0.35 + 8, 4.6); // ⭐ 2: jump on the top step
b.spikes(48, 2);
b.gap(50, 3);
b.gap(52, 3);
b.checkpoint(54.5);

// Toadstool over a frozen pond
b.padAt(b.x(57));
b.gapAt(b.x(57) + 1.5, 5);
b.spikes(61);
b.bubble(63);
b.spikes(65, 2).sparkArc(65);
b.mover(b.apex(67.5), 0.9, 0.35, 2, 'low');
b.checkpoint(70);

b.step(72, 14);
b.spikes(74.6, 1, 1);
b.spikes(77, 1, 1);
b.gap(81, 3);
b.spikes(83, 2);
b.gap(86, 4).starOver(86, 0, 0.3); // ⭐ 3
b.checkpoint(88.5);
b.spikes(90);
b.spikes(92, 2);
b.mover(b.apex(94.5), 2.4, 0.8, 2, 'high');
b.gap(97, 3).sparkArc(97);

export default b.build(
  {
    id: 'frosty-slide',
    name: 'Frosty Slide',
    tagline: 'Catch a bubble, hop the ice!',
    difficulty: 3,
    theme: 'frost',
    song: 'frost',
  },
  102,
);
