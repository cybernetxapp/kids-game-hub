import { LevelBuilder } from './builder';

/**
 * Level 7: Dino Valley. Introduces the parasol: hold while falling to drift over wide lava pools.
 */
const b = new LevelBuilder(124, 124 / 15);

b.spikes(5);
b.spikes(8, 2);
b.sign(10.8, '☂️ Hold to float!');
b.parasol(12.5, 22);
// First glide: plenty of room to land
b.gapAt(b.x(15) + 2, 7);
b.starAt(b.x(15) + 8, 2.1); // ⭐ 1: float into it
b.spikes(20);
// Toadstool, then a long drift
b.padAt(b.x(24));
b.gapAt(b.x(24) + 1.5, 13);
for (let i = 0; i < 5; i++) b.sparkAt(b.x(24) + 6 + i * 2, 4.2 - i * 0.5);
b.checkpoint(30.5);

// Flying dinos and fossils
b.mover(b.apex(32), 0.9, 0.35, 2, 'low');
b.spikes(35, 2);
b.mover(b.apex(37.5), 2.4, 0.8, 2, 'high');
b.step(40, 13);
b.spikes(42.6, 1, 1);
b.spikes(45, 1, 1);
b.gap(49, 3).sparkArc(49);
b.bubble(51.5);
b.spikes(53, 2);
b.checkpoint(55.5);

// Glide between rock towers
b.parasol(57, 16);
b.step(59, 5, 2, -1);
b.gapAt(b.x(59) + 7, 11);
b.starAt(b.x(59) + 12, 3.1); // ⭐ 2: jump off the rock, then float
b.spikes(66.5);
b.gapAt(b.x(69) + 2, 7);
b.checkpoint(73.5);

b.spikes(75, 2);
b.gap(77, 3);
b.mover(b.apex(79.5), 0.9, 0.35, 2, 'low');
b.spikes(82, 2);
b.checkpoint(84.5);

// The big volcano crossing
b.parasol(86, 12);
b.padAt(b.x(88));
b.gapAt(b.x(88) + 1.5, 15);
b.starAt(b.x(88) + 11, 2.9); // ⭐ 3
for (let i = 0; i < 4; i++) b.sparkAt(b.x(88) + 4 + i * 1.6, 4.6 - i * 0.2);
b.checkpoint(95);
b.spikes(97);
b.gap(99, 3);
b.spikes(101, 2);
b.spikes(104);

export default b.build(
  {
    id: 'dino-valley',
    name: 'Dino Valley',
    tagline: 'Float over the lava!',
    difficulty: 4,
    theme: 'dino',
    song: 'dino',
  },
  108,
);
