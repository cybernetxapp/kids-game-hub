import { LevelBuilder } from './builder';

/**
 * Level 3 — Underwater Rush. Introduces things that move with the music:
 * jellyfish that bob up and down, and bubble platforms that float across gaps.
 */
const b = new LevelBuilder(120, 8);

b.sign(3, '🪼 Jellies bob to the beat!');
b.mover(b.apex(8), 2.3, 0.9, 2, 'high'); // high as you pass: just keep running
b.spikes(11);
b.mover(b.apex(14), 0.9, 0.35, 2, 'low'); // low: jump over it
b.spikes(17);
b.mover(b.apex(19), 2.3, 0.9, 2, 'high');
b.spikes(21, 2).starOver(21, 0, 0.2); // ⭐ 1
b.checkpoint(23.5);

// Bubble platform over a gap
b.sign(24, '🫧 Ride the bubble!');
b.gapAt(b.x(26) + 2, 12);
b.lift(b.x(26) + 6, 0.8, 4, 0.5, 4, 'rising');
b.spikes(31);
b.mover(b.apex(34), 0.9, 0.35, 2, 'low');
b.mover(b.apex(36.5), 2.3, 0.9, 2, 'high');
b.spikes(39, 2);
b.bubble(41);
b.checkpoint(41.5);

// Coral block with a jelly above it
b.step(43, 12);
b.mover(b.x(45.5), 3.6, 0.6, 2, 'high');
b.spikes(46.5, 1, 1);
b.spikes(50);
b.checkpoint(52.5);

// Two bubbles in a row, with a star above the second
b.gapAt(b.x(54) + 2, 20);
b.lift(b.x(54) + 6, 0.8, 4, 0.5, 4, 'rising');
b.lift(b.x(54) + 14, 1.4, 4, 0.5, 4, 'falling');
b.starAt(b.x(54) + 16.5, 4.4); // ⭐ 2: jump from the second bubble
b.spikes(62);
b.checkpoint(64);
b.mover(b.apex(66), 0.9, 0.35, 2, 'low');
b.mover(b.apex(68), 0.9, 0.35, 2, 'low');
b.spikes(71, 2);
b.gap(74, 3);
b.mover(b.apex(76.5), 2.3, 0.9, 2, 'high');
b.spikes(77);
b.checkpoint(80);

b.gapAt(b.x(82) + 2, 13);
b.lift(b.x(82) + 6, 1.0, 4, 0.7, 4, 'rising');
b.starAt(b.x(82) + 10, 3.9); // ⭐ 3: jump off the bubble at the right moment
b.spikes(89, 2);
b.spikes(92);
b.mover(b.apex(95), 0.9, 0.35, 2, 'low');
b.spikes(98, 2);

export default b.build(
  {
    id: 'underwater-rush',
    name: 'Underwater Rush',
    tagline: 'Dodge the bobbing jellies!',
    difficulty: 3,
    theme: 'ocean',
    song: 'ocean',
  },
  103,
);
