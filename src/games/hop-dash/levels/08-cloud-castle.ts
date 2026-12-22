import { LevelBuilder } from './builder';

/**
 * Level 8: Cloud Castle. The new finale. Introduces the cloud ride (hold to rise, let go to
 * sink) and brings back the bubble and the parasol.
 */
const b = new LevelBuilder(120, 8);
const wave = (n: number, low = 0.15, high = 0.85) => (t: number) => low + (high - low) * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 * n));

b.spikes(5);
b.gap(8, 3).sparkArc(8);
b.sign(10.8, '☁️ Hold to fly up!');
// First ride: nothing in the way, just follow the sparkles
b.ride(13, 12, wave(1.5));
b.starAt(b.x(17), b.rideY(wave(1.5)(4 / 12))); // ⭐ 1
b.checkpoint(27);

b.spikes(29, 2);
b.gap(31, 3);
b.mover(b.apex(33.5), 0.9, 0.35, 2, 'low');
b.step(36, 12);
b.spikes(38.6, 1, 1);
b.bubble(42.5);
b.spikes(44, 2);
b.gap(46, 3);
b.gap(48, 3).sparkArc(48);
b.checkpoint(50.5);

// Float down from a toadstool
b.parasol(52, 9);
b.padAt(b.x(54));
b.gapAt(b.x(54) + 1.5, 13);
b.starAt(b.x(54) + 10, 3); // ⭐ 2
b.spikes(61);
b.checkpoint(63.5);

// Second ride: rain clouds to fly around
b.ride(66, 16, wave(2, 0.1, 0.9));
b.bobberAt(b.x(70), b.rideY(0.05), 0.2, 4);
b.bobberAt(b.x(74), b.rideY(0.95), 0.2, 4);
b.bobberAt(b.x(78), b.rideY(0), 0.2, 4);
b.checkpoint(84);

b.bubble(86);
b.spikes(88, 2);
b.gap(90, 3);
b.spikes(92);
b.mover(b.apex(94.5), 2.4, 0.8, 2, 'high');
b.step(97, 9);
b.spikes(99.4, 1, 1);
b.gap(103, 4).starOver(103, 0, 0.3); // ⭐ 3
b.spikes(106, 2);
b.gap(109, 3);

export default b.build(
  {
    id: 'cloud-castle',
    name: 'Cloud Castle',
    tagline: 'Ride a cloud to the castle!',
    difficulty: 5,
    theme: 'cloud',
    song: 'cloud',
  },
  114,
);
