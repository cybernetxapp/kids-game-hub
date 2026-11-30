import { circle, ellipse, roundRect, vGradient, type Ctx } from './draw';

/** What sits on a character's head (or sides): drawn behind the body so it pokes out. */
export type Topper = 'leaf' | 'bunny' | 'cat' | 'frills' | 'monkey' | 'antenna';

/**
 * A playable character: colours plus a few drawn extras. They all share Pip's body, face and
 * animation, so they jump exactly the same; only the look changes. See README "Adding a character".
 */
export interface Skin {
  id: string;
  name: string;
  /** Shown under the name, e.g. "the bunny". */
  species: string;
  /** Level id that unlocks this character when completed. Omit for a starter character. */
  unlockLevel?: string;
  light: string;
  base: string;
  dark: string;
  ink: string;
  cheek: string;
  /** Leaf, ear lining, frills or antenna tips; also used for sparkles. */
  accent: string;
  topper: Topper;
  /** Lighter face patch (monkey). */
  patch?: string;
  /** Little dots on the body (sprinkles, alien spots). */
  spots?: string[];
  whiskers?: boolean;
}

/** In unlock order: the starter first, then one per level. */
export const CHARACTERS: readonly Skin[] = [
  {
    id: 'pip',
    name: 'Pip',
    species: 'the sprout',
    light: '#FFE45C',
    base: '#FFC23D',
    dark: '#FF9318',
    ink: '#2B1E5C',
    cheek: '#FF7A9C',
    accent: '#4CD964',
    topper: 'leaf',
  },
  {
    id: 'clover',
    name: 'Clover',
    species: 'the bunny',
    unlockLevel: 'sunny-start',
    light: '#FFFFFF',
    base: '#F3EEFF',
    dark: '#C9BEF0',
    ink: '#2B1E5C',
    cheek: '#FF8FB1',
    accent: '#FFB3CB',
    topper: 'bunny',
  },
  {
    id: 'sprinkles',
    name: 'Sprinkles',
    species: 'the candy kitty',
    unlockLevel: 'candy-bounce',
    light: '#FFD9EE',
    base: '#FFA3D3',
    dark: '#EE68AC',
    ink: '#4A1840',
    cheek: '#FF4F8B',
    accent: '#FFE45C',
    topper: 'cat',
    spots: ['#FFFFFF', '#7FE3FF', '#FFE45C', '#8CF59B'],
    whiskers: true,
  },
  {
    id: 'bubbles',
    name: 'Bubbles',
    species: 'the axolotl',
    unlockLevel: 'underwater-rush',
    light: '#DDF6FF',
    base: '#92DAFF',
    dark: '#4FAEEE',
    ink: '#16305C',
    cheek: '#FF7AAE',
    accent: '#FF8FC0',
    topper: 'frills',
  },
  {
    id: 'coco',
    name: 'Coco',
    species: 'the monkey',
    unlockLevel: 'jungle-jump',
    light: '#DDA66C',
    base: '#BB7B45',
    dark: '#8A5530',
    ink: '#3A1E0E',
    cheek: '#FF8F8F',
    accent: '#FFD23D',
    topper: 'monkey',
    patch: '#FFE4C2',
  },
  {
    id: 'zip',
    name: 'Zip',
    species: 'the space buddy',
    unlockLevel: 'neon-galaxy',
    light: '#D2FFA8',
    base: '#8FEF6C',
    dark: '#45C24A',
    ink: '#1C2A5C',
    cheek: '#FF7AD9',
    accent: '#FF5CF0',
    topper: 'antenna',
    spots: ['#C8FF9A', '#6FD95A'],
  },
];

export const DEFAULT_CHARACTER = CHARACTERS[0];

export function characterById(id: string | undefined): Skin {
  return CHARACTERS.find((c) => c.id === id) ?? DEFAULT_CHARACTER;
}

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

  drawTopper(ctx, s, bodyW, bodyH, a, skin);

  // Body shape
  const r = s * 0.32;
  roundRect(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r);
  ctx.fillStyle = vGradient(ctx, -bodyH / 2, bodyH / 2, [
    [0, skin.light],
    [0.55, skin.base],
    [1, skin.dark],
  ]);
  ctx.fill();
  if (skin.spots) {
    ctx.save();
    ctx.clip();
    drawSpots(ctx, s, bodyW, bodyH, skin.spots);
    ctx.restore();
    roundRect(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r);
  }
  ctx.lineWidth = s * 0.07;
  ctx.strokeStyle = skin.ink;
  ctx.stroke();

  // Glossy highlight
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ellipse(ctx, -bodyW * 0.18, -bodyH * 0.3, bodyW * 0.2, bodyH * 0.09, -0.3);
  ctx.fill();

  // Face
  const eyeY = -bodyH * 0.06;
  if (skin.patch) {
    ctx.fillStyle = skin.patch;
    ellipse(ctx, s * 0.05 - s * 0.13, eyeY - s * 0.01, s * 0.2, s * 0.19);
    ctx.fill();
    ellipse(ctx, s * 0.05 + s * 0.13, eyeY - s * 0.01, s * 0.2, s * 0.19);
    ctx.fill();
    ellipse(ctx, s * 0.05, eyeY + s * 0.17, s * 0.27, s * 0.16);
    ctx.fill();
  }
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

  if (skin.whiskers) {
    ctx.strokeStyle = skin.ink;
    ctx.lineWidth = s * 0.025;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const wx = side * bodyW * 0.36 + s * 0.04;
      for (const tilt of [-0.06, 0.05]) {
        ctx.beginPath();
        ctx.moveTo(wx, eyeY + s * 0.15 + tilt * s);
        ctx.lineTo(wx + side * s * 0.2, eyeY + s * 0.13 + tilt * s * 2.4);
        ctx.stroke();
      }
    }
  }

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

/** Head decorations. Drawn in body space (origin = body centre) before the body itself. */
function drawTopper(ctx: Ctx, s: number, bodyW: number, bodyH: number, a: PipAnimator, skin: Skin): void {
  const top = -bodyH / 2;
  ctx.strokeStyle = skin.ink;
  ctx.lineWidth = s * 0.05;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (skin.topper) {
    case 'leaf': {
      ctx.save();
      ctx.translate(0, top + s * 0.02);
      ctx.rotate(a.leafAngle * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.02, -s * 0.12, s * 0.04, -s * 0.2);
      ctx.stroke();
      ctx.fillStyle = skin.accent;
      ctx.translate(s * 0.04, -s * 0.2);
      ctx.rotate(-0.6 + a.leafAngle);
      ellipse(ctx, s * 0.1, 0, s * 0.13, s * 0.07);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'bunny': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * bodyW * 0.2 + s * 0.03, top + s * 0.1);
        // Ears flop backwards with the same spring as Pip's leaf.
        ctx.rotate(side * 0.2 - Math.abs(a.leafAngle) * 0.25 - 0.08);
        ctx.fillStyle = skin.light;
        ellipse(ctx, 0, -s * 0.27, s * 0.11, s * 0.3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skin.accent;
        ellipse(ctx, 0, -s * 0.27, s * 0.05, s * 0.2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'cat': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * bodyW * 0.27 + s * 0.03, top + s * 0.12);
        ctx.rotate(side * 0.28 + a.leafAngle * 0.08);
        ctx.fillStyle = skin.base;
        ctx.beginPath();
        ctx.moveTo(-s * 0.15, 0);
        ctx.lineTo(0, -s * 0.3);
        ctx.lineTo(s * 0.15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skin.cheek;
        ctx.beginPath();
        ctx.moveTo(-s * 0.07, -s * 0.03);
        ctx.lineTo(0, -s * 0.19);
        ctx.lineTo(s * 0.07, -s * 0.03);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'frills': {
      const sway = Math.sin(a.runPhase * 0.5) * 0.08 + a.leafAngle * 0.15;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(side * bodyW * 0.42, -bodyH * 0.2 + i * s * 0.1);
          ctx.rotate(side * (0.5 + i * 0.45 + sway));
          ctx.fillStyle = skin.accent;
          ellipse(ctx, 0, -s * 0.15, s * 0.06, s * 0.15);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }
    case 'monkey': {
      for (const side of [-1, 1]) {
        const ex = side * bodyW * 0.49;
        const ey = -bodyH * 0.1;
        ctx.fillStyle = skin.base;
        circle(ctx, ex, ey, s * 0.15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skin.patch ?? skin.light;
        circle(ctx, ex, ey, s * 0.08);
        ctx.fill();
      }
      // A little curl of hair on top.
      ctx.save();
      ctx.translate(0, top + s * 0.03);
      ctx.rotate(a.leafAngle * 0.4);
      ctx.beginPath();
      ctx.moveTo(-s * 0.02, 0);
      ctx.quadraticCurveTo(-s * 0.06, -s * 0.16, s * 0.06, -s * 0.15);
      ctx.quadraticCurveTo(s * 0.12, -s * 0.08, s * 0.04, -s * 0.06);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'antenna': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * bodyW * 0.18 + s * 0.03, top + s * 0.04);
        ctx.rotate(side * 0.3 + a.leafAngle * 0.45);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s * 0.24);
        ctx.stroke();
        ctx.fillStyle = skin.accent;
        ctx.shadowColor = skin.accent;
        ctx.shadowBlur = s * 0.25;
        circle(ctx, 0, -s * 0.28, s * 0.08);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        circle(ctx, -s * 0.025, -s * 0.3, s * 0.025);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
  }
}

/** Fixed dot pattern (same every frame) for sprinkles and spots; the caller clips to the body. */
const SPOTS: Array<[number, number, number, number]> = [
  [-0.36, -0.4, 0.5, 0], [-0.1, -0.44, -0.4, 1], [0.2, -0.38, 0.9, 2], [0.4, -0.3, -0.2, 3],
  [-0.42, 0.3, 0.3, 1], [0.38, 0.32, -0.7, 0], [-0.25, 0.42, 1.2, 2], [0.15, 0.44, 0.1, 3],
];

function drawSpots(ctx: Ctx, s: number, bodyW: number, bodyH: number, colors: string[]): void {
  const sprinkles = colors.length > 2;
  for (const [fx, fy, rot, ci] of SPOTS) {
    ctx.fillStyle = colors[ci % colors.length];
    ctx.save();
    ctx.translate(fx * bodyW, fy * bodyH);
    ctx.rotate(rot);
    if (sprinkles) {
      roundRect(ctx, -s * 0.06, -s * 0.02, s * 0.12, s * 0.04, s * 0.02);
    } else {
      circle(ctx, 0, 0, s * (0.05 + (ci % 2) * 0.03));
    }
    ctx.fill();
    ctx.restore();
  }
}

/**
 * A standing portrait of a character as an image URL, for menus. Returns null where canvas
 * isn't available.
 */
export function characterPortrait(skin: Skin, cssSize: number): string | null {
  try {
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.round(cssSize * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const a = new PipAnimator();
    a.running = false;
    a.lookX = 0.1;
    const px = canvas.width;
    drawPip(ctx, px / 2, px * 0.93, px * 0.54, a, skin, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
