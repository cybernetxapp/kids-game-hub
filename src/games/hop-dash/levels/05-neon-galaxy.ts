import { LevelBuilder } from './builder';

/**
 * Level 5 — Neon Galaxy. The finale. Introduces glowing air rings (tap in mid-air),
 * then combines everything: spikes, gaps, comets, floating platforms and bounce pads.
 */
const b = new LevelBuilder(135, 9);

b.spikes(4);
b.spikes(6.5, 2);
b.sign(8, '💫 Tap in the ring!');
// Ring over a wide gap: jump, then tap again while touching the ring
b.gapAt(b.x(11) + 1.5, 8);
b.orbAt(b.x(11) + 5, 1.7);
b.spikes(15, 2);
b.gapAt(b.x(18) + 1.5, 8);
b.orbAt(b.x(18) + 5, 1.7);
b.starAt(b.x(18) + 8.2, 4.1); // ⭐ 1: above the second ring's jump
b.checkpoint(21.5);

// Comets
b.mover(b.apex(23), 2.3, 0.9, 2, 'high');
b.mover(b.apex(25), 0.9, 0.35, 2, 'low');
b.spikes(27, 2);
b.gap(30, 3);
b.spikes(32, 3); // the only triple spike in the game
b.checkpoint(35);

// Floating platform and pad
b.gapAt(b.x(36) + 2, 13);
b.lift(b.x(36) + 6, 0.9, 4, 0.5, 4, 'rising');
b.padAt(b.x(41) + 2);
b.blockAt(b.x(41) + 4.8, 0, 8, 3);
b.spikes(43.5, 1, 3);
b.checkpoint(46.5);
b.spikes(48, 2);

// Ring staircase in the sky
b.gapAt(b.x(51) + 1.5, 12.5);
b.orbAt(b.x(51) + 5, 1.7);
b.orbAt(b.x(51) + 10, 2.4);
b.starAt(b.x(51) + 12.5, 5.0); // ⭐ 2: chain both rings
b.spikes(57, 2);
b.bubble(59);
b.checkpoint(59.5);
b.mover(b.apex(61), 0.9, 0.35, 2, 'low');
b.mover(b.apex(63), 2.3, 0.9, 2, 'high');
b.spikes(63.5);
b.step(66, 12);
b.spikes(68.5, 2, 1);
b.checkpoint(72);
b.gap(73, 4);
b.spikes(75.5, 2);

// Pad over a gap onto a ledge with comets
b.padAt(b.x(79));
b.gapAt(b.x(79) + 1.5, 5);
b.spikes(83, 2);
b.mover(b.apex(85), 0.9, 0.35, 2, 'low');
b.checkpoint(87.5);
b.gapAt(b.x(89) + 2, 13);
b.lift(b.x(89) + 6, 1.0, 4, 0.6, 4, 'rising');
b.spikes(94, 2);
b.gap(97, 3);
b.checkpoint(99.5);

// Grand finale
b.gapAt(b.x(101) + 1.5, 8);
b.orbAt(b.x(101) + 5, 1.7);
b.starAt(b.x(101) + 5, 4.0); // ⭐ 3: reach high from the ring
b.spikes(105, 2);
b.spikes(107.5);
b.gap(110, 3);
b.spikes(112, 2);
b.mover(b.apex(114.5), 2.3, 0.9, 2, 'high');
b.spikes(116, 2);

export default b.build(
  {
    id: 'neon-galaxy',
    name: 'Neon Galaxy',
    tagline: 'The big cosmic finale!',
    difficulty: 5,
    theme: 'galaxy',
    song: 'galaxy',
  },
  121,
);
