import { abilityById, type AbilityId } from '../data/abilities';
import { alpha, starPath, TAU, type Ctx } from './kit';
import { abilityIcon, passiveIcon, RAINBOW } from './propArt';

const easeOut = (k: number) => 1 - (1 - k) ** 3;
/** Overshoots a little, then settles at 1. */
const springy = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

/**
 * The evolution show, drawn for time `t` (seconds). Up to `charge` the ability and its helper item
 * whirl together; after that the new ability bursts out in front of turning rays.
 */
export function drawEvolution(c: Ctx, w: number, h: number, id: AbilityId, t: number, charge: number, calm: boolean): void {
  const def = abilityById(id);
  const u = h / 400;
  const cx = w / 2;
  const cy = h * 0.34;
  const col = def.evo.color;
  const k = Math.min(1, t / charge);
  const after = t - charge;

  // rays
  const power = after > 0 ? 1 : k * k * 0.5;
  c.save();
  c.translate(cx, cy);
  c.rotate(calm ? 0 : t * 0.35);
  for (let i = 0; i < 18; i++) {
    c.rotate(TAU / 18);
    c.fillStyle = alpha(i % 2 ? col : '#ffffff', 0.2 * power);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, -w * 0.07);
    c.lineTo(w, w * 0.07);
    c.fill();
  }
  c.restore();
  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, (80 + 170 * power) * u);
  glow.addColorStop(0, alpha('#ffffff', 0.35 + 0.6 * power));
  glow.addColorStop(0.35, alpha(col, 0.55 * power + 0.1));
  glow.addColorStop(1, alpha(col, 0));
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);

  if (after < 0) {
    // sparks rushing in
    for (let i = 0; i < 34; i++) {
      const q = (t * 1.1 + i * 0.137) % 1;
      const a = i * 2.4 + t * 1.6;
      const r = (1 - q) * 330 * u;
      c.globalAlpha = q * k;
      c.fillStyle = RAINBOW[i % 6];
      c.beginPath();
      starPath(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.75, (3 + q * 6) * u, 0.5, 5, a);
      c.fill();
    }
    c.globalAlpha = 1;
    const spin = k * k * (calm ? 4 : 15);
    const dist = (1 - easeOut(k) * 0.96) * 130 * u;
    const size = (1.9 - k * 0.5) * u;
    const jitter = calm ? 0 : k * k * 4 * u;
    const put = (a: number, f: () => void) => {
      c.save();
      c.translate(cx + Math.cos(a) * dist + Math.sin(t * 70) * jitter, cy + Math.sin(a) * dist * 0.6 + Math.cos(t * 63) * jitter);
      c.scale(size, size);
      f();
      c.restore();
    };
    put(Math.PI + spin, () => abilityIcon(c, id, false));
    put(spin, () => passiveIcon(c, def.evo.needs));
    return;
  }

  // the burst
  for (let i = 0; i < 4; i++) {
    const q = after * 1.15 - i * 0.12;
    if (q <= 0 || q >= 1) continue;
    c.globalAlpha = (1 - q) * 0.9;
    c.strokeStyle = i % 2 ? '#ffffff' : RAINBOW[(i * 2) % 6];
    c.lineWidth = (1 - q) * 18 * u;
    c.beginPath();
    c.arc(cx, cy, easeOut(q) * 420 * u, 0, TAU);
    c.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const q = after / (1.5 + (i % 7) * 0.16);
    if (q >= 1) continue;
    const a = i * 2.39996;
    const r = easeOut(q) * (130 + ((i * 61) % 230)) * u;
    c.globalAlpha = Math.min(1, (1 - q) * 2);
    c.fillStyle = RAINBOW[i % 6];
    c.beginPath();
    starPath(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8 + q * q * 120 * u, (5 + (i % 4) * 2.5) * u * (1 - q * 0.4), 0.5, 5, a + after * 4);
    c.fill();
  }
  c.globalAlpha = 1;
  const pop = (after < 0.42 ? Math.max(0.05, springy(after / 0.42)) : 1 + (calm ? 0 : Math.sin(after * 3) * 0.035)) * 2.9 * u;
  c.save();
  c.translate(cx, cy);
  c.scale(pop, pop);
  c.rotate(after < 0.42 ? (1 - after / 0.42) * -0.8 : calm ? 0 : Math.sin(after * 2) * 0.05);
  abilityIcon(c, id, true);
  c.restore();
  if (after < 0.35 && !calm) {
    c.fillStyle = alpha('#ffffff', (1 - after / 0.35) * 0.85);
    c.fillRect(0, 0, w, h);
  }
}
