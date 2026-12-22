import { circle, drawGlow, ellipse, mix, roundRect, starPath, withAlpha, type Ctx } from './draw';

/** What sits on a character's head (or sides). */
export type Topper = 'leaf' | 'bunny' | 'cat' | 'frills' | 'monkey' | 'antenna' | 'penguin' | 'dino' | 'unicorn';
export type Tail = 'sprout' | 'puff' | 'cat' | 'fin' | 'curl' | 'dino' | 'rainbow' | 'none';

/**
 * A playable character: colours, a body shape and a few drawn extras. They all share Pip's face
 * and animation, so they jump exactly the same; only the look changes. See README "Characters".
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
  belly: string;
  iris: string;
  topper: Topper;
  tail: Tail;
  /** Body shape, 0 (boxy) to 1 (round). */
  soft: number;
  /** Foot colour, when it differs from `dark`. */
  feet?: string;
  /** Lighter face patch (monkey, penguin). */
  patch?: string;
  /** Little dots on the body: 3+ colours draw as sprinkles, fewer as round spots. */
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
    belly: '#FFF0A0',
    iris: '#8A4B12',
    tail: 'sprout',
    soft: 0.35,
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
    belly: '#FFFFFF',
    iris: '#7A5BD0',
    tail: 'puff',
    soft: 0.7,
    feet: '#FFD3E1',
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
    belly: '#FFE9F5',
    iris: '#1E8F8A',
    tail: 'cat',
    soft: 0.5,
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
    belly: '#E9FBFF',
    iris: '#2C5FC9',
    tail: 'fin',
    soft: 0.85,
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
    belly: '#FFE4C2',
    iris: '#6A3A14',
    tail: 'curl',
    soft: 0.6,
    feet: '#E9B98A',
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
    belly: '#E6FFC9',
    iris: '#7A2BB0',
    tail: 'none',
    soft: 1,
    topper: 'antenna',
    spots: ['#C8FF9A', '#6FD95A'],
  },
  {
    id: 'pebble',
    unlockLevel: 'frosty-slide',
    name: 'Pebble',
    species: 'the penguin',
    light: '#7C9BEF',
    base: '#4767C9',
    dark: '#2A3F93',
    ink: '#17224F',
    cheek: '#FF8FA8',
    accent: '#FF5F7E',
    topper: 'penguin',
    belly: '#FFFFFF',
    patch: '#FFFFFF',
    iris: '#1F6FC0',
    tail: 'none',
    feet: '#FFA531',
    soft: 0.75,
  },
  {
    id: 'rumble',
    unlockLevel: 'dino-valley',
    name: 'Rumble',
    species: 'the baby dino',
    light: '#A9F0B4',
    base: '#4FCB8B',
    dark: '#1F9468',
    ink: '#123F3A',
    cheek: '#FF9A8A',
    accent: '#FFB13D',
    topper: 'dino',
    belly: '#FFF3C2',
    iris: '#C2571A',
    tail: 'dino',
    soft: 0.55,
  },
  {
    id: 'nimbus',
    unlockLevel: 'cloud-castle',
    name: 'Nimbus',
    species: 'the unicorn',
    light: '#FFFFFF',
    base: '#F6E9FF',
    dark: '#CDB2F0',
    ink: '#4B3A86',
    cheek: '#FF9CC6',
    accent: '#FFC93D',
    topper: 'unicorn',
    belly: '#FFFFFF',
    iris: '#E0559F',
    tail: 'rainbow',
    soft: 0.65,
    feet: '#FFC7DE',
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
    // The springs below go wild if stepped too far at once, so long frames are split up.
    const parts = Math.max(1, Math.ceil(dt * 60 - 0.01));
    for (let i = 0; i < parts; i++) this.advance(dt / parts, vy, speed, reduced);
  }

  private advance(dt: number, vy: number, speed: number, reduced: boolean): void {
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

export interface Hat {
  id: string;
  name: string;
  /** Total stars needed to unlock it. */
  stars: number;
}

/** Earned with stars, cheapest first. Every friend can wear every hat. */
export const HATS: readonly Hat[] = [
  { id: 'bow', name: 'Big bow', stars: 4 },
  { id: 'party', name: 'Party hat', stars: 8 },
  { id: 'shades', name: 'Star shades', stars: 12 },
  { id: 'flowers', name: 'Flower crown', stars: 16 },
  { id: 'wizard', name: 'Wizard hat', stars: 20 },
  { id: 'crown', name: 'Golden crown', stars: 24 },
];

const RAINBOW = ['#FF7FA8', '#FFB45E', '#FFE06B', '#7FDDA5', '#79BFFF', '#B08CFF'];

/** Overshooting ease for the pop-in. */
function backOut(t: number): number {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

function bodyPath(c: Ctx, w: number, h: number, soft: number) {
  const t = w * 0.47,
    b = w * 0.52,
    y0 = -h / 2,
    y1 = h / 2,
    k = 0.5 + soft * 0.16,
    m = h * 0.08; // pear: a little wider at the bottom
  c.beginPath();
  c.moveTo(0, y0);
  c.bezierCurveTo(t * (0.62 + (1 - soft) * 0.22), y0, t, y0 + h * (0.5 - k * 0.42) * 0.5, t + (b - t) * 0.4, m - h * 0.12);
  c.bezierCurveTo(b * 1.02, m + h * 0.14, b, y1 - h * 0.02, b * (0.6 - soft * 0.06), y1);
  c.lineTo(-b * (0.6 - soft * 0.06), y1);
  c.bezierCurveTo(-b, y1 - h * 0.02, -b * 1.02, m + h * 0.14, -(t + (b - t) * 0.4), m - h * 0.12);
  c.bezierCurveTo(-t, y0 + h * (0.5 - k * 0.42) * 0.5, -t * (0.62 + (1 - soft) * 0.22), y0, 0, y0);
  c.closePath();
}
function fillStroke(c: Ctx) {
  c.fill();
  c.stroke();
}

/**
 * Draws a character. (x, y) is the screen position of its bottom centre, `size` is one tile in px.
 */
export function drawPip(c: Ctx, x: number, y: number, size: number, a: PipAnimator, k: Skin, idle = 0, hat = ''): void {
  if (!a.visible) return;
  const s = size * 0.98 * backOut(a.appear);
  if (s <= 0) return;
  const W = s * a.scaleX,
    H = s * a.scaleY,
    bob = a.grounded && a.running ? Math.abs(Math.sin(a.runPhase)) * s * 0.05 : 0,
    br = a.running ? 0 : Math.sin(idle * 2.4) * 0.022,
    sw = Math.sin(a.runPhase),
    lw = s * 0.06;
  c.save();
  c.translate(x, y - bob);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (a.grounded) {
    c.fillStyle = 'rgba(30,10,50,.2)';
    ellipse(c, 0, bob, s * 0.5, s * 0.085);
    c.fill();
  }
  // tail, behind everything
  c.save();
  c.translate(0, -H / 2 - s * 0.05);
  c.rotate(a.rotation - a.spin);
  c.strokeStyle = k.ink;
  c.lineWidth = lw * 0.85;
  drawTail(c, s, W, H, a, k, idle);
  c.restore();
  // feet
  for (const d of [-1, 1]) {
    const lift = Math.max(0, d * sw) * (a.grounded && a.running ? s * 0.12 : 0),
      fx = d * s * 0.2 + (a.grounded ? d * sw * s * 0.06 : 0),
      fy = (a.grounded ? 0 : -s * 0.02) - lift - s * 0.05;
    c.strokeStyle = k.ink;
    c.lineWidth = lw * 0.8;
    c.fillStyle = k.feet ?? k.dark;
    ellipse(c, fx + s * 0.02, fy, s * 0.155, s * 0.09, a.grounded ? 0 : 0.25);
    fillStroke(c);
    c.fillStyle = 'rgba(255,255,255,.35)';
    ellipse(c, fx + s * 0.06, fy - s * 0.03, s * 0.07, s * 0.03);
    c.fill();
  }
  c.translate(0, -H / 2 - s * 0.05);
  c.rotate(a.rotation - a.spin);
  c.scale(1 + br, 1 - br);
  const coversTop = hat && hat !== 'shades' && hat !== 'bow';
  c.strokeStyle = k.ink;
  c.lineWidth = lw * 0.85;
  drawTopper(c, s, W, H, a, k, !!coversTop && (k.topper === 'leaf' || k.topper === 'monkey'));
  // body
  bodyPath(c, W, H, k.soft);
  const g = c.createRadialGradient(W * 0.18, -H * 0.34, s * 0.05, 0, 0, s * 0.78);
  g.addColorStop(0, mix(k.light, '#FFFFFF', 0.25));
  g.addColorStop(0.42, mix(k.light, k.base, 0.55));
  g.addColorStop(0.72, k.base);
  g.addColorStop(1, k.dark);
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  if (k.belly) {
    c.fillStyle = withAlpha(k.belly, 0.92);
    ellipse(c, W * 0.05, H * 0.46, W * 0.33, H * 0.25);
    c.fill();
  }
  if (k.spots) {
    const sp = k.spots.length > 2;
    const P = [
      [-0.34, -0.34, 0.5, 0],
      [-0.1, -0.43, -0.4, 1],
      [0.16, -0.4, 0.9, 2],
      [0.36, -0.28, -0.2, 3],
      [-0.42, 0.18, 0.3, 1],
      [0.42, 0.2, -0.7, 0],
      [-0.36, 0.4, 1.2, 2],
      [0.4, 0.4, 0.1, 3],
    ];
    for (const [fx, fy, r, q] of P) {
      c.save();
      c.translate(fx * W, fy * H);
      c.rotate(r);
      c.fillStyle = k.spots[q % k.spots.length];
      if (sp) roundRect(c, -s * 0.06, -s * 0.021, s * 0.12, s * 0.042, s * 0.021);
      else circle(c, 0, 0, s * (0.045 + (q % 2) * 0.03));
      c.fill();
      c.restore();
    }
  }
  c.fillStyle = withAlpha(mix(k.dark, k.ink, 0.3), 0.3);
  c.beginPath();
  c.rect(-s, -s, s * 2, s * 2);
  c.ellipse(W * 0.07, -H * 0.06, W * 0.53, H * 0.56, 0, 0, Math.PI * 2, true);
  c.fill(); // soft core shadow on the far edge
  c.restore();
  bodyPath(c, W, H, k.soft);
  c.lineWidth = lw;
  c.strokeStyle = k.ink;
  c.stroke();
  // gloss
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.85)';
  c.lineWidth = s * 0.055;
  c.beginPath();
  c.arc(W * 0.1, -H * 0.06, W * 0.335, -1.02, -0.5);
  c.stroke();
  c.beginPath();
  c.arc(W * 0.1, -H * 0.06, W * 0.335, -0.3, -0.24);
  c.stroke();
  c.restore();
  // face
  const ey = -H * 0.06,
    fx = s * 0.06;
  if (k.patch) {
    c.fillStyle = k.patch;
    c.beginPath();
    for (const d of [-1, 1]) {
      c.moveTo(fx + d * s * 0.14 + s * 0.2, ey);
      c.ellipse(fx + d * s * 0.14, ey - s * 0.01, s * 0.2, s * 0.2, 0, 0, 6.3);
    }
    c.moveTo(fx + s * 0.28, ey + s * 0.17);
    c.ellipse(fx, ey + s * 0.17, s * 0.28, s * 0.16, 0, 0, 6.3);
    c.fill();
  }
  const ed = W * 0.175,
    er = s * 0.158,
    lx = a.lookX * er * 0.42,
    ly = a.lookY * er * 0.5,
    wide = a.mood === 'wow' ? 1.12 : 1;
  for (const d of [-1, 1]) {
    const ex = d * ed + fx;
    if (a.blink > 0.55) {
      c.strokeStyle = k.ink;
      c.lineWidth = s * 0.05;
      c.beginPath();
      c.arc(ex, ey + er * 0.35, er * 0.7, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
      continue;
    }
    c.fillStyle = '#FFFFFF';
    ellipse(c, ex, ey, er * 0.86 * wide, er * 1.04 * wide);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = k.ink;
    ellipse(c, ex + lx, ey + ly + er * 0.04, er * 0.66, er * 0.82);
    c.fill();
    c.fillStyle = k.iris;
    ellipse(c, ex + lx, ey + ly + er * 0.36, er * 0.44, er * 0.34);
    c.fill();
    c.fillStyle = k.ink;
    ellipse(c, ex + lx, ey + ly + er * 0.06, er * 0.36, er * 0.4);
    c.fill();
    c.fillStyle = withAlpha(k.ink, 0.16);
    c.fillRect(ex - er, ey - er * 1.2, er * 2, er * 0.5);
    c.restore();
    c.fillStyle = '#FFFFFF';
    circle(c, ex + lx + er * 0.22, ey + ly - er * 0.28, er * 0.23);
    c.fill();
    circle(c, ex + lx - er * 0.24, ey + ly + er * 0.34, er * 0.11);
    c.fill();
    c.strokeStyle = k.ink;
    c.lineWidth = s * 0.026;
    ellipse(c, ex, ey, er * 0.86 * wide, er * 1.04 * wide);
    c.stroke();
    c.lineWidth = s * 0.038;
    c.beginPath();
    c.ellipse(ex, ey, er * 0.88 * wide, er * 1.06 * wide, 0, Math.PI * 1.2, Math.PI * 1.8);
    c.stroke();
  }
  for (const d of [-1, 1]) {
    const cx = fx + d * W * 0.335,
      cy = ey + s * 0.185;
    c.fillStyle = withAlpha(k.cheek, 0.62);
    ellipse(c, cx, cy, s * 0.085, s * 0.055);
    c.fill();
  }
  if (k.whiskers) {
    c.strokeStyle = k.ink;
    c.lineWidth = s * 0.024;
    for (const d of [-1, 1])
      for (const t of [-0.05, 0.05]) {
        const wx = fx + d * W * 0.36;
        c.beginPath();
        c.moveTo(wx, ey + s * (0.15 + t));
        c.quadraticCurveTo(wx + d * s * 0.12, ey + s * (0.13 + t * 1.6), wx + d * s * 0.22, ey + s * (0.15 + t * 2.6));
        c.stroke();
      }
  }
  const my = ey + s * 0.19;
  c.strokeStyle = k.ink;
  if (k.topper === 'penguin') {
    c.lineWidth = s * 0.035;
    c.fillStyle = '#FFA531';
    const o = a.mood === 'happy' ? 0 : s * 0.05;
    c.beginPath();
    c.moveTo(fx - s * 0.1, my - s * 0.02);
    c.quadraticCurveTo(fx, my - s * 0.11, fx + s * 0.1, my - s * 0.02);
    c.quadraticCurveTo(fx, my + s * 0.09 + o, fx - s * 0.1, my - s * 0.02);
    fillStroke(c);
    if (o) {
      c.fillStyle = '#B8325A';
      ellipse(c, fx, my + s * 0.03, s * 0.045, s * 0.035);
      c.fill();
    }
  } else {
    if (k.topper === 'cat' || k.topper === 'bunny') {
      c.fillStyle = k.cheek;
      c.beginPath();
      c.moveTo(fx - s * 0.035, my - s * 0.05);
      c.lineTo(fx + s * 0.035, my - s * 0.05);
      c.lineTo(fx, my - s * 0.015);
      c.fill();
    }
    if (a.mood !== 'happy') {
      const h = s * (a.mood === 'wow' ? 0.14 : 0.1);
      c.fillStyle = '#8F1F45';
      c.lineWidth = s * 0.035;
      c.beginPath();
      c.moveTo(fx - s * 0.09, my);
      c.quadraticCurveTo(fx, my - s * 0.02, fx + s * 0.09, my);
      c.quadraticCurveTo(fx + s * 0.07, my + h, fx, my + h);
      c.quadraticCurveTo(fx - s * 0.07, my + h, fx - s * 0.09, my);
      fillStroke(c);
      c.fillStyle = '#FF7F98';
      ellipse(c, fx, my + h * 0.78, s * 0.045, h * 0.22);
      c.fill();
    } else {
      c.lineWidth = s * 0.042;
      c.beginPath();
      if (k.topper === 'cat' || k.topper === 'bunny') {
        c.arc(fx - s * 0.045, my, s * 0.045, 0.1, Math.PI * 0.95);
        c.stroke();
        c.beginPath();
        c.arc(fx + s * 0.045, my, s * 0.045, Math.PI * 0.05, Math.PI * 0.9);
      } else c.arc(fx, my - s * 0.03, s * 0.085, 0.25, Math.PI - 0.25);
      c.stroke();
    }
  }
  // paws: swing while running, fly up on a jump
  const up = a.grounded ? 0 : 1;
  for (const d of [-1, 1]) {
    c.save();
    c.translate(d * W * 0.46, H * 0.17);
    c.rotate(d * (up ? -2.1 : -0.35) + (a.running && a.grounded ? sw * 0.45 : 0));
    c.fillStyle = k.topper === 'penguin' ? k.dark : k.base;
    c.strokeStyle = k.ink;
    c.lineWidth = lw * 0.75;
    ellipse(c, 0, s * 0.09, s * 0.075, s * 0.125);
    fillStroke(c);
    c.restore();
  }
  if (k.topper === 'penguin') {
    c.fillStyle = k.accent;
    c.lineWidth = lw * 0.7;
    roundRect(c, -W * 0.49, H * 0.24, W * 0.98, s * 0.12, s * 0.06);
    fillStroke(c);
    roundRect(c, -W * 0.4, H * 0.28, s * 0.14, s * 0.27, s * 0.05);
    fillStroke(c);
  }
  if (hat) drawHat(c, s, W, H, a, k, hat, fx, ey, ed, er);
  c.restore();
}

/** Drawn first, so it sits behind everything. */
function drawTail(c: Ctx, s: number, W: number, H: number, a: PipAnimator, k: Skin, idle: number) {
  const wag = Math.sin(a.runPhase + idle * 3) * 0.14 + a.leafAngle * 0.2;
  c.translate(-W * 0.46, H * 0.28);
  const tube = (pts: () => void, w: number, col: string) => {
    c.lineWidth = w + s * 0.1;
    c.strokeStyle = k.ink;
    pts();
    c.stroke();
    c.lineWidth = w;
    c.strokeStyle = col;
    pts();
    c.stroke();
  };
  c.rotate(wag);
  if (k.tail === 'puff') {
    c.fillStyle = k.light;
    circle(c, -s * 0.06, 0, s * 0.15);
    fillStroke(c);
    c.fillStyle = k.dark;
    c.globalAlpha = 0.4;
    circle(c, -s * 0.1, s * 0.05, s * 0.07);
    c.fill();
    c.globalAlpha = 1;
  } else if (k.tail === 'cat') {
    const p = () => {
      c.beginPath();
      c.moveTo(s * 0.1, 0);
      c.bezierCurveTo(-s * 0.4, s * 0.12, -s * 0.16, -s * 0.36, -s * 0.36, -s * 0.46);
    };
    tube(p, s * 0.1, k.base);
  } else if (k.tail === 'curl') {
    const p = () => {
      c.beginPath();
      c.moveTo(s * 0.1, 0.06 * s);
      c.bezierCurveTo(-s * 0.5, s * 0.16, -s * 0.5, -s * 0.46, -s * 0.22, -s * 0.36);
      c.bezierCurveTo(-s * 0.1, -s * 0.3, -s * 0.2, -s * 0.14, -s * 0.27, -s * 0.22);
    };
    tube(p, s * 0.075, k.base);
  } else if (k.tail === 'fin') {
    c.fillStyle = k.base;
    c.beginPath();
    c.moveTo(s * 0.1, -s * 0.12);
    c.quadraticCurveTo(-s * 0.3, -s * 0.34, -s * 0.42, -s * 0.14);
    c.quadraticCurveTo(-s * 0.36, s * 0.1, s * 0.1, s * 0.14);
    fillStroke(c);
    c.fillStyle = k.accent;
    c.beginPath();
    c.moveTo(-s * 0.02, -s * 0.1);
    c.quadraticCurveTo(-s * 0.28, -s * 0.24, -s * 0.36, -s * 0.13);
    c.quadraticCurveTo(-s * 0.2, -s * 0.08, -s * 0.02, -s * 0.1);
    c.fill();
  } else if (k.tail === 'sprout') {
    c.fillStyle = k.accent;
    c.rotate(-0.9);
    ellipse(c, 0, -s * 0.1, s * 0.07, s * 0.13);
    fillStroke(c);
  } else if (k.tail === 'dino') {
    c.fillStyle = k.base;
    c.beginPath();
    c.moveTo(s * 0.12, -s * 0.2);
    c.quadraticCurveTo(-s * 0.24, -s * 0.08, -s * 0.48, -s * 0.26);
    c.quadraticCurveTo(-s * 0.36, s * 0.2, s * 0.12, s * 0.2);
    fillStroke(c);
    c.fillStyle = k.accent;
    c.lineWidth = s * 0.03;
    for (const [X, Y, r] of [
      [-0.16, -0.16, 0.1],
      [-0.32, -0.2, 0.08],
    ]) {
      c.beginPath();
      c.moveTo((X - r) * s, Y * s + s * 0.05);
      c.lineTo(X * s - s * 0.03, Y * s - r * s);
      c.lineTo((X + r) * s, Y * s + s * 0.05);
      c.closePath();
      fillStroke(c);
    }
  } else if (k.tail === 'rainbow') {
    const p = (o: number) => () => {
      c.beginPath();
      c.moveTo(s * 0.1, o * s);
      c.bezierCurveTo(-s * 0.34, (o - 0.3) * s, -s * 0.2, (o + 0.3) * s, -s * 0.52, (o + 0.1) * s);
    };
    c.lineWidth = s * 0.42;
    c.strokeStyle = k.ink;
    p(-0.02)();
    c.stroke();
    [0, 2, 3, 4, 5].forEach((q, i) => {
      c.lineWidth = s * 0.085;
      c.strokeStyle = RAINBOW[q];
      p(-0.15 + i * 0.065)();
      c.stroke();
    });
  }
}

/** Ears, leaves, horns... Drawn in body space before the body itself. */
function drawTopper(c: Ctx, s: number, W: number, H: number, a: PipAnimator, k: Skin, hide: boolean) {
  const top = -H / 2,
    la = Math.max(-0.9, Math.min(0.9, a.leafAngle));
  if (k.topper === 'leaf') {
    if (hide) return;
    c.save();
    c.translate(s * 0.02, top + s * 0.03);
    c.rotate(la * 0.5);
    c.lineWidth = s * 0.075;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(0, -s * 0.1, s * 0.03, -s * 0.18);
    c.stroke();
    c.translate(s * 0.03, -s * 0.18);
    c.lineWidth = s * 0.05;
    for (const [r, L, q] of [
      [1.05 + la, 0.34, k.accent],
      [-0.85 + la, 0.25, mix(k.accent, '#FFFFFF', 0.25)],
    ] as Array<[number, number, string]>) {
      c.save();
      c.rotate(r);
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(s * 0.14, -s * L * 0.5, 0, -s * L);
      c.quadraticCurveTo(-s * 0.14, -s * L * 0.5, 0, 0);
      fillStroke(c);
      c.strokeStyle = 'rgba(20,90,40,.55)';
      c.lineWidth = s * 0.025;
      c.beginPath();
      c.moveTo(0, -s * 0.04);
      c.lineTo(0, -s * L * 0.7);
      c.stroke();
      c.restore();
      c.strokeStyle = k.ink;
    }
    c.restore();
  } else if (k.topper === 'bunny')
    for (const d of [-1, 1]) {
      c.save();
      c.translate(d * W * 0.19 + s * 0.02, top + s * 0.12);
      c.rotate(d * 0.16 - Math.abs(la) * 0.3 - 0.06);
      const bend = -s * 0.1 - la * s * 0.1;
      c.fillStyle = k.light;
      c.beginPath();
      c.moveTo(-s * 0.11, 0);
      c.bezierCurveTo(-s * 0.17, -s * 0.4, bend - s * 0.1, -s * 0.62, bend * 0.4, -s * 0.62);
      c.bezierCurveTo(s * 0.12, -s * 0.62, s * 0.15, -s * 0.3, s * 0.11, 0);
      c.closePath();
      fillStroke(c);
      c.fillStyle = k.accent;
      c.beginPath();
      c.moveTo(-s * 0.045, -s * 0.04);
      c.bezierCurveTo(-s * 0.09, -s * 0.36, bend * 0.7, -s * 0.5, bend * 0.4, -s * 0.51);
      c.bezierCurveTo(s * 0.05, -s * 0.5, s * 0.08, -s * 0.28, s * 0.045, -s * 0.04);
      c.fill();
      c.restore();
    }
  else if (k.topper === 'cat')
    for (const d of [-1, 1]) {
      c.save();
      c.translate(d * W * 0.27 + s * 0.02, top + s * 0.14);
      c.rotate(d * 0.24 + la * 0.08);
      c.fillStyle = d > 0 ? mix(k.light, k.base, 0.5) : k.base;
      c.beginPath();
      c.moveTo(-s * 0.17, s * 0.02);
      c.quadraticCurveTo(-s * 0.12, -s * 0.24, -s * 0.03, -s * 0.33);
      c.quadraticCurveTo(0, -s * 0.36, s * 0.03, -s * 0.33);
      c.quadraticCurveTo(s * 0.13, -s * 0.22, s * 0.17, s * 0.02);
      c.closePath();
      fillStroke(c);
      c.fillStyle = mix(k.cheek, '#FFFFFF', 0.2);
      c.beginPath();
      c.moveTo(-s * 0.085, -s * 0.02);
      c.quadraticCurveTo(-s * 0.05, -s * 0.18, 0, -s * 0.23);
      c.quadraticCurveTo(s * 0.06, -s * 0.17, s * 0.085, -s * 0.02);
      c.fill();
      c.restore();
    }
  else if (k.topper === 'frills') {
    const w = Math.sin(a.runPhase * 0.5) * 0.08 + la * 0.15;
    for (const d of [-1, 1])
      for (const i of [2, 1, 0]) {
        c.save();
        c.translate(d * W * 0.43, -H * 0.2 + i * s * 0.1);
        c.rotate(d * (0.55 + i * 0.45 + w));
        c.fillStyle = mix(k.accent, '#C23A86', i * 0.14);
        c.beginPath();
        c.moveTo(-s * 0.05, 0);
        c.quadraticCurveTo(-s * 0.1, -s * 0.2, 0, -s * 0.36);
        c.quadraticCurveTo(s * 0.1, -s * 0.2, s * 0.05, 0);
        fillStroke(c);
        c.strokeStyle = 'rgba(255,255,255,.65)';
        c.lineWidth = s * 0.03;
        c.beginPath();
        c.moveTo(0, -s * 0.08);
        c.lineTo(0, -s * 0.24);
        c.stroke();
        c.restore();
        c.strokeStyle = k.ink;
        c.lineWidth = s * 0.05;
      }
  } else if (k.topper === 'monkey') {
    for (const d of [-1, 1]) {
      const X = d * W * 0.5,
        Y = -H * 0.12;
      c.fillStyle = k.base;
      circle(c, X, Y, s * 0.17);
      fillStroke(c);
      c.fillStyle = k.patch ?? k.light;
      ellipse(c, X + d * s * 0.01, Y + s * 0.01, s * 0.09, s * 0.1);
      c.fill();
    }
    if (!hide) {
      c.save();
      c.translate(0, top + s * 0.05);
      c.rotate(la * 0.4);
      c.fillStyle = k.base;
      c.beginPath();
      c.moveTo(-s * 0.12, 0);
      c.quadraticCurveTo(-s * 0.14, -s * 0.14, -s * 0.02, -s * 0.12);
      c.quadraticCurveTo(0, -s * 0.24, s * 0.1, -s * 0.15);
      c.quadraticCurveTo(s * 0.16, -s * 0.06, s * 0.12, 0);
      fillStroke(c);
      c.restore();
    }
  } else if (k.topper === 'antenna')
    for (const d of [-1, 1]) {
      c.save();
      c.translate(d * W * 0.17 + s * 0.02, top + s * 0.05);
      c.rotate(d * 0.3 + la * 0.45);
      c.lineWidth = s * 0.06;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(d * s * 0.05, -s * 0.14, 0, -s * 0.26);
      c.stroke();
      drawGlow(c, k.accent, 0, -s * 0.3, s * 0.3, 0.7);
      c.fillStyle = k.accent;
      c.lineWidth = s * 0.045;
      circle(c, 0, -s * 0.3, s * 0.095);
      fillStroke(c);
      c.fillStyle = 'rgba(255,255,255,.9)';
      circle(c, s * 0.03, -s * 0.33, s * 0.028);
      c.fill();
      c.restore();
    }
  else if (k.topper === 'penguin') {
    if (!hide) {
      c.save();
      c.translate(0, top + s * 0.05);
      c.rotate(la * 0.4);
      c.fillStyle = k.base;
      c.beginPath();
      c.moveTo(-s * 0.1, 0);
      c.quadraticCurveTo(-s * 0.14, -s * 0.16, -s * 0.2, -s * 0.2);
      c.quadraticCurveTo(-s * 0.04, -s * 0.2, -s * 0.02, -s * 0.12);
      c.quadraticCurveTo(0, -s * 0.22, s * 0.08, -s * 0.24);
      c.quadraticCurveTo(s * 0.06, -s * 0.12, s * 0.1, 0);
      fillStroke(c);
      c.restore();
    }
  } else if (k.topper === 'dino') {
    c.fillStyle = k.accent;
    for (const [X, Y, r, A] of [
      [-0.36, -0.3, 0.13, -0.8],
      [-0.16, -0.46, 0.15, -0.35],
      [0.1, -0.5, 0.14, 0.05],
    ]) {
      c.save();
      c.translate(X * W, Y * H + s * 0.03);
      c.rotate(A);
      c.beginPath();
      c.moveTo(-r * s, s * 0.04);
      c.quadraticCurveTo(-r * s * 0.5, -r * s * 1.2, 0, -r * s * 1.5);
      c.quadraticCurveTo(r * s * 0.5, -r * s * 1.2, r * s, s * 0.04);
      c.closePath();
      fillStroke(c);
      c.restore();
    }
  } else if (k.topper === 'unicorn') {
    for (const d of [-1, 1]) {
      c.save();
      c.translate(d * W * 0.32, top + s * 0.14);
      c.rotate(d * 0.4);
      c.fillStyle = k.light;
      c.beginPath();
      c.moveTo(-s * 0.09, 0);
      c.quadraticCurveTo(-s * 0.06, -s * 0.2, 0, -s * 0.24);
      c.quadraticCurveTo(s * 0.08, -s * 0.16, s * 0.09, 0);
      c.closePath();
      fillStroke(c);
      c.restore();
    }
    for (const [i, [X, Y, r]] of [
      [-0.5, 0.06, 0.12],
      [-0.49, -0.1, 0.13],
      [-0.42, -0.27, 0.14],
      [-0.26, -0.43, 0.14],
      [-0.08, -0.5, 0.12],
    ].entries()) {
      c.fillStyle = RAINBOW[i];
      circle(c, X * W + la * s * 0.03, Y * H, r * s);
      fillStroke(c);
    }
    c.save();
    c.translate(s * 0.1, top + s * 0.05);
    c.rotate(0.14 + la * 0.1);
    c.fillStyle = k.accent;
    c.beginPath();
    c.moveTo(-s * 0.075, 0);
    c.lineTo(0, -s * 0.36);
    c.lineTo(s * 0.075, 0);
    c.closePath();
    fillStroke(c);
    c.strokeStyle = '#FFF3B0';
    c.lineWidth = s * 0.03;
    for (const t of [0.08, 0.17, 0.25]) {
      c.beginPath();
      c.moveTo(-s * (0.06 - t * 0.17), -s * t);
      c.lineTo(s * (0.055 - t * 0.15), -s * (t + 0.035));
      c.stroke();
    }
    c.restore();
  }
}

function drawHat(c: Ctx, s: number, W: number, H: number, a: PipAnimator, k: Skin, id: string, fx: number, ey: number, ed: number, er: number) {
  c.strokeStyle = k.ink;
  c.lineWidth = s * 0.045;
  const top = -H / 2,
    la = Math.max(-0.5, Math.min(0.5, a.leafAngle));
  c.save();
  if (id === 'shades') {
    for (const d of [-1, 1]) {
      starPath(c, fx + d * ed * 1.12, ey, er * 1.55, er * 0.86);
      const g = c.createLinearGradient(0, ey - er, 0, ey + er);
      g.addColorStop(0, '#FF5FA8');
      g.addColorStop(1, '#8A3BE0');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = '#FFD23F';
      c.lineWidth = s * 0.05;
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)';
      c.lineWidth = s * 0.035;
      c.beginPath();
      c.moveTo(fx + d * ed * 1.12 - er * 0.1, ey - er * 0.5);
      c.lineTo(fx + d * ed * 1.12 + er * 0.35, ey - er * 0.1);
      c.stroke();
    }
    c.restore();
    return;
  }
  c.translate(id === 'bow' ? W * 0.26 : s * 0.02, top + s * (id === 'bow' ? 0.1 : 0.08));
  c.rotate((id === 'bow' ? 0.35 : 0.07) + la * 0.15);
  if (id === 'bow') {
    for (const d of [-1, 1]) {
      c.fillStyle = d > 0 ? '#FF6FA5' : '#F0508C';
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(d * s * 0.12, -s * 0.22, d * s * 0.34, -s * 0.2, d * s * 0.31, 0);
      c.bezierCurveTo(d * s * 0.34, s * 0.17, d * s * 0.12, s * 0.17, 0, 0);
      fillStroke(c);
    }
    c.fillStyle = '#FFA0C4';
    circle(c, 0, 0, s * 0.085);
    fillStroke(c);
  } else if (id === 'party') {
    const p = () => {
      c.beginPath();
      c.moveTo(-s * 0.25, s * 0.04);
      c.lineTo(0, -s * 0.55);
      c.lineTo(s * 0.25, s * 0.04);
      c.quadraticCurveTo(0, s * 0.11, -s * 0.25, s * 0.04);
      c.closePath();
    };
    p();
    c.fillStyle = '#45C9F0';
    c.fill();
    c.save();
    p();
    c.clip();
    c.fillStyle = '#FFE15A';
    for (const y of [-0.04, -0.24, -0.44]) {
      c.save();
      c.translate(0, y * s);
      c.rotate(-0.35);
      c.fillRect(-s * 0.4, 0, s * 0.8, s * 0.075);
      c.restore();
    }
    c.restore();
    p();
    c.stroke();
    c.fillStyle = '#FF5F93';
    for (let i = 0; i < 6; i++) {
      circle(c, Math.cos(i * 1.05) * s * 0.06, -s * 0.56 + Math.sin(i * 1.05) * s * 0.06, s * 0.06);
      c.fill();
    }
  } else if (id === 'flowers') {
    c.strokeStyle = '#2F8F4D';
    c.lineWidth = s * 0.07;
    c.beginPath();
    c.ellipse(0, s * 0.02, W * 0.4, s * 0.1, 0, Math.PI, Math.PI * 2);
    c.stroke();
    ['#FF8FB8', '#FFFFFF', '#FFD34D', '#B79CFF', '#FF8A7A'].forEach((q, i) => {
      const X = (i - 2) * W * 0.2,
        Y = -s * 0.07 + Math.abs(i - 2) * s * 0.035,
        r = s * (i === 2 ? 0.085 : 0.07);
      c.fillStyle = k.ink;
      circle(c, X, Y, r * 1.9);
      c.fill();
      c.fillStyle = q;
      for (let j = 0; j < 5; j++) {
        circle(c, X + Math.cos(j * 1.257 - 1.57) * r * 0.85, Y + Math.sin(j * 1.257 - 1.57) * r * 0.85, r * 0.72);
        c.fill();
      }
      c.fillStyle = i === 2 ? '#FF9A3D' : '#FFC93D';
      circle(c, X, Y, r * 0.5);
      c.fill();
    });
  } else if (id === 'wizard') {
    c.fillStyle = '#5B3FC4';
    c.beginPath();
    c.moveTo(-s * 0.26, 0);
    c.quadraticCurveTo(-s * 0.12, -s * 0.36, s * 0.02, -s * 0.56);
    c.quadraticCurveTo(s * 0.16, -s * 0.66, s * 0.27, -s * 0.5);
    c.quadraticCurveTo(s * 0.16, -s * 0.5, s * 0.16, -s * 0.36);
    c.lineTo(s * 0.26, 0);
    c.closePath();
    fillStroke(c);
    c.fillStyle = '#4A30A8';
    ellipse(c, 0, s * 0.02, s * 0.44, s * 0.095);
    fillStroke(c);
    c.fillStyle = '#FFD23F';
    c.beginPath();
    c.moveTo(-s * 0.25, -s * 0.04);
    c.quadraticCurveTo(0, s * 0.03, s * 0.25, -s * 0.04);
    c.lineTo(s * 0.23, -s * 0.12);
    c.quadraticCurveTo(0, -s * 0.05, -s * 0.22, -s * 0.12);
    c.fill();
    for (const [X, Y, r] of [
      [-0.04, -0.26, 0.07],
      [0.1, -0.4, 0.045],
      [0.12, -0.2, 0.04],
    ]) {
      starPath(c, X * s, Y * s, r * s, r * s * 0.45);
      c.fill();
    }
  } else {
    const p = () => {
      c.beginPath();
      c.moveTo(-s * 0.3, s * 0.06);
      c.lineTo(-s * 0.35, -s * 0.28);
      c.lineTo(-s * 0.16, -s * 0.12);
      c.lineTo(0, -s * 0.36);
      c.lineTo(s * 0.16, -s * 0.12);
      c.lineTo(s * 0.35, -s * 0.28);
      c.lineTo(s * 0.3, s * 0.06);
      c.quadraticCurveTo(0, s * 0.13, -s * 0.3, s * 0.06);
      c.closePath();
    };
    const g = c.createLinearGradient(-s * 0.3, 0, s * 0.3, 0);
    g.addColorStop(0, '#F2A21E');
    g.addColorStop(0.65, '#FFE36B');
    g.addColorStop(1, '#FFC02E');
    c.fillStyle = g;
    p();
    fillStroke(c);
    c.lineWidth = s * 0.03;
    for (const [X, Y, q] of [
      [-0.35, -0.3, '#FF5F7E'],
      [0, -0.38, '#4FD0F0'],
      [0.35, -0.3, '#FF5F7E'],
    ] as Array<[number, number, string]>) {
      c.fillStyle = q;
      circle(c, X * s, Y * s, s * 0.05);
      fillStroke(c);
    }
    c.fillStyle = '#FF5F7E';
    ellipse(c, 0, -s * 0.02, s * 0.05, s * 0.06);
    fillStroke(c);
    for (const d of [-1, 1]) {
      c.fillStyle = '#4FD0F0';
      circle(c, d * s * 0.17, -s * 0.02, s * 0.035);
      fillStroke(c);
    }
  }
  c.restore();
}

/** A standing portrait of a character as an image URL, for menus. Null where canvas isn't available. */
export function characterPortrait(skin: Skin, cssSize: number, hat = ''): string | null {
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
    drawPip(ctx, px * 0.52, px * 0.94, px * 0.56, a, skin, 0, hat);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}
