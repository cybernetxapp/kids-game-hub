import { addRoundRect, circle, drawGlow, ellipse, roundRect, type Ctx } from './draw';
import type { BobberStyle } from './themes';

const TAU = Math.PI * 2;

/** Moving creatures, each with an ink outline, light side and proper face. */
export function drawCreature(c: Ctx, kind: BobberStyle, r: number, t: number, beat: number) {
  const ink = kind === 'comet' ? '#5A1030' : '#2B1E5C',
    lw = r * 0.13;
  c.lineWidth = lw;
  c.strokeStyle = ink;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const FS = () => {
    c.fill();
    c.stroke();
  };
  const face = (x: number, y: number, s = 1, mouth = true) => {
    for (const d of [-1, 1]) {
      c.fillStyle = '#FFFFFF';
      ellipse(c, x + d * r * 0.27 * s, y, r * 0.19 * s, r * 0.23 * s);
      c.fill();
      c.fillStyle = ink;
      ellipse(c, x + d * r * 0.27 * s - r * 0.04, y + r * 0.03, r * 0.12 * s, r * 0.16 * s);
      c.fill();
      c.fillStyle = '#FFFFFF';
      circle(c, x + d * r * 0.27 * s, y - r * 0.04, r * 0.05 * s);
      c.fill();
      c.fillStyle = 'rgba(255,90,130,.5)';
      ellipse(c, x + d * r * 0.52 * s, y + r * 0.22 * s, r * 0.12, r * 0.08);
      c.fill();
    }
    if (mouth) {
      c.strokeStyle = ink;
      c.lineWidth = r * 0.08;
      c.beginPath();
      c.arc(x, y + r * 0.18 * s, r * 0.12 * s, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  };
  const ball = (a: string, b: string, d: string) => {
    const g = c.createRadialGradient(r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, a);
    g.addColorStop(0.55, b);
    g.addColorStop(1, d);
    return g;
  };
  if (kind === 'bee') {
    const f = Math.sin(t * 40) * 0.35;
    for (const [d, q] of [
      [-1, 0.7],
      [1, 1],
    ]) {
      c.save();
      c.translate(d * r * 0.16 + r * 0.1, -r * 0.7);
      c.rotate(d * 0.5 + f * d);
      c.fillStyle = `rgba(235,250,255,${0.65 + q * 0.2})`;
      ellipse(c, 0, -r * 0.5, r * 0.34, r * 0.58);
      c.fill();
      c.lineWidth = lw * 0.6;
      c.stroke();
      c.restore();
    }
    c.lineWidth = lw;
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(r * 0.9, -r * 0.14);
    c.lineTo(r * 1.36, 0);
    c.lineTo(r * 0.9, r * 0.16);
    c.fill();
    ellipse(c, 0, 0, r * 1.06, r * 0.86);
    c.fillStyle = ball('#FFF6B0', '#FFD23F', '#F59A1B');
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#4A2A3E';
    for (const X of [0.18, 0.62]) {
      ellipse(c, X * r, 0, r * 0.13, r);
      c.fill();
    }
    c.restore();
    ellipse(c, 0, 0, r * 1.06, r * 0.86);
    c.stroke();
    for (const d of [-0.62, -0.3]) {
      c.beginPath();
      c.moveTo(d * r, -r * 0.66);
      c.quadraticCurveTo(d * r - r * 0.1, -r, d * r - r * 0.24, -r * 1.04);
      c.lineWidth = lw * 0.7;
      c.stroke();
      c.fillStyle = ink;
      circle(c, d * r - r * 0.25, -r * 1.06, r * 0.1);
      c.fill();
    }
    face(-r * 0.46, -r * 0.08, 0.9);
  } else if (kind === 'jelly') {
    drawGlow(c, '#FFB3DA', 0, 0, r * 2.3, 0.55);
    for (let i = -2; i <= 2; i++) {
      const p = () => {
        c.beginPath();
        c.moveTo(i * r * 0.32, r * 0.2);
        for (let k = 1; k <= 8; k++)
          c.lineTo(i * r * 0.32 + Math.sin(t * 5 + k * 0.8 + i) * r * 0.035 * k, r * 0.2 + k * r * (0.15 - Math.abs(i) * 0.015));
        c.stroke();
      };
      c.strokeStyle = ink;
      c.lineWidth = r * 0.3;
      p();
      c.strokeStyle = i % 2 ? '#FFD0E8' : '#FF8FC4';
      c.lineWidth = r * 0.15;
      p();
    }
    const p = () => {
      c.beginPath();
      c.moveTo(-r, r * 0.22);
      c.bezierCurveTo(-r, -r * 1.2, r, -r * 1.2, r, r * 0.22);
      for (let k = 0; k < 4; k++) c.quadraticCurveTo(r * (0.75 - k * 0.5), r * 0.52, r * (0.5 - k * 0.5), r * 0.24);
      c.closePath();
    };
    p();
    c.fillStyle = ball('#FFF0F8', '#FFA3CF', '#F0559F');
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.65)';
    for (const [X, Y, q] of [
      [0.46, -0.42, 0.12],
      [0.2, -0.62, 0.08],
      [0.66, -0.14, 0.07],
    ]) {
      circle(c, X * r, Y * r, q * r);
      c.fill();
    }
    face(-r * 0.08, -r * 0.14);
  } else if (kind === 'comet') {
    for (const [L, q] of [
      [2.7, '#FF5F7E'],
      [2.1, '#FF9E4A'],
      [1.5, '#FFE14F'],
    ] as Array<[number, string]>) {
      c.fillStyle = q;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.moveTo(0, -r * 0.92 * (0.6 + L * 0.14));
      c.quadraticCurveTo(r * L * 0.6, -r * 0.8, r * (L + Math.sin(t * 12) * 0.12), -r * 0.62);
      c.quadraticCurveTo(r * L * 0.8, -r * 0.2, r * (L * 0.86), r * 0.08);
      c.quadraticCurveTo(r * L * 0.5, r * 0.4, 0, r * 0.9);
      c.fill();
    }
    c.globalAlpha = 1;
    drawGlow(c, '#FFE14F', 0, 0, r * 2, 0.5);
    circle(c, 0, 0, r);
    c.fillStyle = ball('#FFF3C0', '#FFB347', '#F0552A');
    FS();
    c.fillStyle = 'rgba(190,50,20,.35)';
    for (const [X, Y, q] of [
      [0.5, 0.4, 0.17],
      [0.62, -0.1, 0.1],
      [0.14, 0.7, 0.12],
    ]) {
      circle(c, X * r, Y * r, q * r);
      c.fill();
    }
    face(-r * 0.2, -r * 0.06);
  } else if (kind === 'sweet') {
    const i = Math.floor(beat / 2) % 3,
      [a, b, d] = [
        ['#FFD0E4', '#FF5FA2', '#D12A78'],
        ['#D0FFF2', '#45CDB2', '#1C9480'],
        ['#E9DCFF', '#A685FF', '#6C45D6'],
      ][(i + 3) % 3];
    c.rotate(Math.sin(t * 2) * 0.16);
    for (const s of [-1, 1]) {
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(s * r * 0.8, 0);
      c.lineTo(s * r * 1.62, -r * 0.6);
      c.quadraticCurveTo(s * r * 1.4, 0, s * r * 1.62, r * 0.6);
      c.closePath();
      FS();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      c.moveTo(s * r, 0);
      c.lineTo(s * r * 1.4, -r * 0.2);
      c.moveTo(s * r, 0);
      c.lineTo(s * r * 1.4, r * 0.2);
      c.stroke();
      c.lineWidth = lw;
    }
    circle(c, 0, 0, r * 0.98);
    c.fillStyle = ball(a, b, d);
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = r * 0.2;
    for (const k of [-1, 1]) {
      c.beginPath();
      c.arc(k * r * 1.5, -r * 0.3, r * 1.1, 0, TAU);
      c.stroke();
    }
    c.restore();
    circle(c, 0, 0, r * 0.98);
    c.lineWidth = lw;
    c.strokeStyle = ink;
    c.stroke();
    face(0, -r * 0.04);
  } else if (kind === 'bird') {
    const f = Math.sin(t * 14);
    c.fillStyle = '#2FA8E8';
    c.beginPath();
    c.moveTo(r * 0.6, r * 0.1);
    c.lineTo(r * 1.7, -r * 0.12);
    c.lineTo(r * 1.5, r * 0.16);
    c.lineTo(r * 1.66, r * 0.44);
    c.lineTo(r * 0.6, r * 0.5);
    c.closePath();
    FS();
    circle(c, 0, 0, r);
    c.fillStyle = ball('#FFC0A0', '#FF5A4D', '#C9263F');
    FS();
    c.fillStyle = '#FFE9D0';
    ellipse(c, -r * 0.3, -r * 0.08, r * 0.6, r * 0.44);
    c.fill();
    c.save();
    c.translate(r * 0.3, r * 0.05);
    c.rotate(-0.4 + f * 0.6);
    c.fillStyle = '#FFD23F';
    ellipse(c, r * 0.34, 0, r * 0.56, r * 0.32);
    FS();
    c.fillStyle = '#39B5EE';
    ellipse(c, r * 0.52, 0, r * 0.3, r * 0.2);
    c.fill();
    c.restore();
    c.fillStyle = '#FF5A4D';
    for (const [X, A] of [
      [-0.1, -0.3],
      [0.1, 0.1],
    ]) {
      c.save();
      c.translate(X * r, -r * 0.92);
      c.rotate(A);
      ellipse(c, 0, -r * 0.2, r * 0.12, r * 0.28);
      FS();
      c.restore();
    }
    face(-r * 0.3, -r * 0.16, 0.95, false);
    c.fillStyle = '#FFB02E';
    c.lineWidth = lw * 0.8;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(-r * 0.46, -r * 0.02);
    c.quadraticCurveTo(-r * 0.9, r * 0.02, -r * 0.72, r * 0.4);
    c.quadraticCurveTo(-r * 0.4, r * 0.36, -r * 0.18, r * 0.08);
    c.closePath();
    FS();
  } else if (kind === 'snowball') {
    c.fillStyle = ball('#FFFFFF', '#F2F8FF', '#A9CCF2');
    circle(c, 0, 0, r);
    FS();
    face(0, -r * 0.1);
    c.fillStyle = '#FF5A7E';
    c.lineWidth = lw * 0.8;
    c.strokeStyle = ink;
    roundRect(c, -r * 0.94, r * 0.42, r * 1.88, r * 0.3, r * 0.15);
    FS();
    roundRect(c, r * 0.3, r * 0.5, r * 0.32, r * 0.72, r * 0.1);
    FS();
    c.fillStyle = '#4C7BE0';
    c.beginPath();
    c.moveTo(-r * 0.74, -r * 0.6);
    c.quadraticCurveTo(0, -r * 1.9, r * 0.74, -r * 0.6);
    c.closePath();
    FS();
    c.fillStyle = '#FFFFFF';
    roundRect(c, -r * 0.84, -r * 0.76, r * 1.68, r * 0.3, r * 0.15);
    FS();
    circle(c, 0, -r * 1.32, r * 0.2);
    FS();
  } else if (kind === 'ptero') {
    const f = Math.sin(t * 9);
    for (const d of [1, -1]) {
      c.save();
      c.scale(d, 1);
      c.fillStyle = d > 0 ? '#B98AF0' : '#9A67DB';
      c.beginPath();
      c.moveTo(r * 0.4, -r * 0.2);
      c.lineTo(r * 1.5, -r * (0.5 + f * 0.6));
      c.lineTo(r * 1.95, -r * (0.1 + f * 0.7));
      c.quadraticCurveTo(r * 1.4, r * 0.1, r * 1.2, r * 0.32);
      c.quadraticCurveTo(r * 0.9, r * 0.2, r * 0.4, r * 0.42);
      c.closePath();
      FS();
      c.restore();
    }
    c.fillStyle = '#FFB13D';
    c.beginPath();
    c.moveTo(r * 0.06, -r * 0.7);
    c.lineTo(r * 0.92, -r * 1.26);
    c.lineTo(r * 0.62, -r * 0.4);
    c.closePath();
    FS();
    ellipse(c, 0, 0, r * 0.86, r * 0.9);
    c.fillStyle = ball('#E9D2FF', '#B98AF0', '#7B48C9');
    FS();
    c.fillStyle = '#F6EAFF';
    ellipse(c, -r * 0.06, r * 0.5, r * 0.42, r * 0.3);
    c.fill();
    face(-r * 0.14, -r * 0.18, 0.95, false);
    c.fillStyle = '#FFB13D';
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    c.moveTo(-r * 0.32, r * 0.04);
    c.lineTo(-r * 1.14, r * 0.24);
    c.lineTo(-r * 0.22, r * 0.32);
    c.closePath();
    FS();
  } else {
    // rain cloud
    for (let k = 0; k < 4; k++) {
      const y = r * 0.7 + ((t * 1.4 + k * 0.27) % 1) * r * 0.9;
      c.fillStyle = '#4FA8F0';
      ellipse(c, (k - 1.5) * r * 0.42, y, r * 0.07, r * 0.14);
      c.fill();
    }
    const P = [
        [-0.75, 0.16, 0.44],
        [-0.28, -0.34, 0.58],
        [0.38, -0.28, 0.56],
        [0.82, 0.18, 0.42],
      ],
      puff = (g: number) => {
        c.beginPath();
        for (const [X, Y, q] of P) {
          c.moveTo(X * r + q * r + g, Y * r);
          c.arc(X * r, Y * r, q * r + g, 0, TAU);
        }
        addRoundRect(c, -r * 1.16 - g, r * 0.06 - g, r * 2.36 + g * 2, r * 0.55 + g * 2, r * 0.28);
        c.fill();
      };
    c.fillStyle = ink;
    puff(lw);
    c.fillStyle = '#7C86CF';
    puff(0);
    c.save();
    c.beginPath();
    for (const [X, Y, q] of P) {
      c.moveTo(X * r + q * r, Y * r);
      c.arc(X * r, Y * r, q * r, 0, TAU);
    }
    c.clip();
    c.fillStyle = '#A9B3EE';
    for (const [X, Y, q] of P) {
      circle(c, (X + 0.08) * r, (Y - 0.16) * r, q * r);
      c.fill();
    }
    c.restore();
    face(-r * 0.06, -r * 0.02);
  }
}
