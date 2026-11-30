import { circle, ellipse, roundRect, vGradient, type Ctx } from './draw';

/** A colour scheme for Pip. Add more skins here later (see README). */
export interface Skin {
  id: string;
  name: string;
  light: string;
  base: string;
  dark: string;
  ink: string;
  cheek: string;
  leaf: string;
}

export const SKINS: Record<string, Skin> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny Pip',
    light: '#FFE45C',
    base: '#FFC23D',
    dark: '#FF9318',
    ink: '#2B1E5C',
    cheek: '#FF7A9C',
    leaf: '#4CD964',
  },
};

export type Mood = 'happy' | 'jump' | 'wow' | 'sleepy';

/**
 * Pip's animation state: squash & stretch springs, tilt, blinking, eye direction,
 * running feet and a springy leaf on top. Driven by game events, updated in real time.
 */
export class PipAnimator {
  scaleX = 1;
  scaleY = 1;
  private vScale = 0;
  rotation = 0;
  private vRot = 0;
  targetRotation = 0;
  /** Extra full spin (pads), in radians, eased out. */
  spin = 0;
  runPhase = 0;
  blink = 0;
  private nextBlink = 2;
  lookX = 0.35;
  lookY = 0;
  leafAngle = 0;
  private leafVel = 0;
  mood: Mood = 'happy';
  private moodTimer = 0;
  /** 0 = hidden (popped), 1 = fully visible. */
  appear = 1;
  visible = true;
  grounded = true;
  running = true;

  reset(): void {
    this.scaleX = this.scaleY = 1;
    this.vScale = 0;
    this.rotation = this.vRot = this.targetRotation = this.spin = 0;
    this.leafAngle = this.leafVel = 0;
    this.mood = 'happy';
    this.visible = true;
    this.appear = 0;
  }

  jump(): void {
    this.squash(-0.28);
    this.setMood('jump', 0.45);
    this.leafVel += 6;
  }

  land(impact: number): void {
    const k = Math.min(1, impact / 24);
    this.squash(0.18 + 0.22 * k);
    this.leafVel -= 8 * k;
    if (this.mood === 'jump') this.mood = 'happy';
  }

  bounce(): void {
    this.squash(-0.38);
    this.spin = Math.PI * 2;
    this.setMood('wow', 0.8);
    this.leafVel += 10;
  }

  cheer(): void {
    this.setMood('wow', 1.2);
    this.squash(-0.2);
  }

  /** Positive = squash (wide and flat), negative = stretch (tall and thin). */
  private squash(amount: number) {
    this.vScale -= amount * 14;
  }

  setMood(mood: Mood, seconds: number): void {
    this.mood = mood;
    this.moodTimer = seconds;
  }

  update(dt: number, vy: number, speed: number, reduced: boolean): void {
    // Squash/stretch spring around scaleY = 1 (scaleX keeps the area roughly constant).
    const k = 180;
    const damp = 14;
    this.vScale += (-(this.scaleY - 1) * k - this.vScale * damp) * dt;
    this.scaleY += this.vScale * dt;
    this.scaleY = Math.max(0.55, Math.min(1.45, this.scaleY));
    this.scaleX = 1 / Math.sqrt(this.scaleY);

    // Gentle tilt while in the air, springy return on landing.
    this.targetRotation = this.grounded ? 0 : Math.max(-0.3, Math.min(0.3, -vy * 0.016));
    this.vRot += ((this.targetRotation - this.rotation) * 120 - this.vRot * 16) * dt;
    this.rotation += this.vRot * dt;
    if (this.spin > 0) this.spin = Math.max(0, this.spin - dt * 9.5);
    if (reduced) this.spin = 0;

    if (this.running && this.grounded) this.runPhase += dt * speed * 2.2;

    // Leaf on top lags behind movement.
    this.leafVel += (-this.leafAngle * 90 - this.leafVel * 6) * dt + vy * dt * 0.08;
    this.leafAngle += this.leafVel * dt;

    // Blinking
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 1;
      this.nextBlink = 1.8 + Math.random() * 2.6;
    }
    this.blink = Math.max(0, this.blink - dt * 7);

    // Eyes look ahead, or up when rising.
    const targetLookY = this.grounded ? 0 : Math.max(-0.5, Math.min(0.5, -vy * 0.03));
    this.lookY += (targetLookY - this.lookY) * Math.min(1, dt * 10);

    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) this.mood = 'happy';
    }
    if (this.appear < 1) this.appear = Math.min(1, this.appear + dt * 5);
  }
}

/** Overshooting ease for the pop-in. */
function backOut(t: number): number {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

/**
 * Draws Pip. (x, y) is the screen position of Pip's bottom centre, `size` is one tile in px.
 */
export function drawPip(ctx: Ctx, x: number, y: number, size: number, a: PipAnimator, skin: Skin, idleTime = 0): void {
  if (!a.visible) return;
  const pop = backOut(a.appear);
  const s = size * 0.98 * pop;
  if (s <= 0) return;
  const bodyW = s * a.scaleX;
  const bodyH = s * a.scaleY;
  const bob = a.grounded && a.running ? Math.abs(Math.sin(a.runPhase)) * s * 0.05 : 0;
  const breathe = a.running ? 0 : Math.sin(idleTime * 2.4) * 0.025;

  ctx.save();
  ctx.translate(x, y - bob);

  // Soft shadow on the ground
  if (a.grounded) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ellipse(ctx, 0, bob, s * 0.45, s * 0.09);
    ctx.fill();
  }

  // Feet
  const step = Math.sin(a.runPhase);
  const footY = a.grounded ? 0 : -s * 0.04;
  const footLift = a.grounded && a.running ? s * 0.1 : 0;
  ctx.fillStyle = skin.dark;
  ctx.strokeStyle = skin.ink;
  ctx.lineWidth = s * 0.05;
  for (const side of [-1, 1]) {
    const lift = Math.max(0, side * step) * footLift;
    const fx = side * s * 0.2 + (a.grounded ? side * step * s * 0.05 : 0);
    ellipse(ctx, fx, footY - lift - s * 0.04, s * 0.14, s * 0.08);
    ctx.fill();
    ctx.stroke();
  }

  // Body (rotates around its centre)
  ctx.translate(0, -bodyH / 2 - s * 0.05);
  ctx.rotate(a.rotation - a.spin);
  ctx.scale(1 + breathe, 1 - breathe);

  // Leaf sprout
  ctx.save();
  ctx.translate(0, -bodyH / 2 + s * 0.02);
  ctx.rotate(a.leafAngle * 0.5);
  ctx.strokeStyle = skin.ink;
  ctx.lineWidth = s * 0.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.02, -s * 0.12, s * 0.04, -s * 0.2);
  ctx.stroke();
  ctx.fillStyle = skin.leaf;
  ctx.save();
  ctx.translate(s * 0.04, -s * 0.2);
  ctx.rotate(-0.6 + a.leafAngle);
  ellipse(ctx, s * 0.1, 0, s * 0.13, s * 0.07);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Body shape
  const r = s * 0.32;
  roundRect(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r);
  ctx.fillStyle = vGradient(ctx, -bodyH / 2, bodyH / 2, [
    [0, skin.light],
    [0.55, skin.base],
    [1, skin.dark],
  ]);
  ctx.fill();
  ctx.lineWidth = s * 0.07;
  ctx.strokeStyle = skin.ink;
  ctx.stroke();

  // Glossy highlight
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ellipse(ctx, -bodyW * 0.18, -bodyH * 0.3, bodyW * 0.2, bodyH * 0.09, -0.3);
  ctx.fill();

  // Face
  const eyeY = -bodyH * 0.06;
  const eyeDX = bodyW * 0.19;
  const eyeR = s * 0.15;
  const lookX = a.lookX * eyeR * 0.45;
  const lookY = a.lookY * eyeR * 0.5;
  const wide = a.mood === 'wow' ? 1.15 : 1;
  for (const side of [-1, 1]) {
    const ex = side * eyeDX + s * 0.05;
    ctx.fillStyle = '#FFFFFF';
    ellipse(ctx, ex, eyeY, eyeR * 0.85 * wide, eyeR * wide * (1 - a.blink * 0.9));
    ctx.fill();
    ctx.lineWidth = s * 0.035;
    ctx.stroke();
    if (a.blink < 0.6) {
      ctx.fillStyle = skin.ink;
      circle(ctx, ex + lookX, eyeY + lookY, eyeR * 0.52);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, ex + lookX - eyeR * 0.18, eyeY + lookY - eyeR * 0.2, eyeR * 0.18);
      ctx.fill();
    }
  }

  // Cheeks
  ctx.fillStyle = skin.cheek;
  ctx.globalAlpha = 0.55;
  for (const side of [-1, 1]) {
    ellipse(ctx, side * bodyW * 0.33 + s * 0.04, eyeY + s * 0.17, s * 0.08, s * 0.05);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Mouth
  ctx.strokeStyle = skin.ink;
  ctx.fillStyle = '#B8325A';
  ctx.lineWidth = s * 0.045;
  const my = eyeY + s * 0.2;
  const mx = s * 0.05;
  if (a.mood === 'jump' || a.mood === 'wow') {
    ellipse(ctx, mx, my + s * 0.02, s * 0.07, s * (a.mood === 'wow' ? 0.08 : 0.06));
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(mx, my - s * 0.03, s * 0.08, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  ctx.restore();
}
