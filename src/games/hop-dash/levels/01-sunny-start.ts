import { LevelBuilder } from './builder';

/**
 * Level 1 — Sunny Start. A gentle introduction: tiny spikes first, then normal ones,
 * a low block to hop onto and two small gaps. One obstacle at a time, lots of space.
 */
const b = new LevelBuilder(105, 7);

b.sign(1.5, '👆 Tap to jump!');
b.spikes(6, 1, 0, 0.5);
b.spikes(10, 1, 0, 0.5);
b.spikes(14);
b.spikes(18).starOver(18); // ⭐ 1: just jump the spike
b.spikes(22);
b.bubble(24); // one free bump, to keep first runs going
b.spikes(26);
b.checkpoint(28.5);

b.sign(28.5, '⬆️ Hop up!');
b.step(31, 10); // a long low block
b.spikes(36);
b.spikes(39);

b.step(43, 12);
b.starAt(b.x(43) + 9.5, 3.6); // ⭐ 2: jump while on the block
b.sign(47.5, '🕳️ Jump the gaps!');
b.checkpoint(48);
b.gap(50, 2);
b.gap(54, 2);
b.spikes(58);
b.checkpoint(60);
b.gap(62, 2.5).starOver(62, 0, 0.25); // ⭐ 3: over the last gap
b.spikes(66);

export default b.build(
  {
    id: 'sunny-start',
    name: 'Sunny Start',
    tagline: 'Learn to hop!',
    difficulty: 1,
    theme: 'sunny',
    song: 'sunny',
  },
  71,
);
