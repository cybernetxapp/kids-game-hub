import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { TANK_ITEMS, TANK_SIZE, type TankItem } from '../data/aquarium';
import { FISH, fishById, type FishDef } from '../data/fish';
import type { DeepSeaSave } from '../progress/save';
import { drawFish, fishPicture, isUpright } from '../render/fishArt';
import { TAU, vgrad } from '../render/drawKit';
import type { Ctx } from '../render/fishKit';
import { mulberry32 } from '../engine/rng';
import { shade } from '../render/color';
import { chest, clam, coralGarden, rock } from '../render/props';
import { ruin } from '../render/placeArt';
import { CheckIcon, CloseIcon, CoinIcon, PearlIcon } from './icons';

/**
 * My Aquarium: fish the child has caught, swimming in a tank on the boat. Tapping a fish
 * makes it do a loop. The tray below chooses who lives here and what decorates the tank.
 */

const TRICK = 1.1;
/** These like to sit on the sand. */
const FLOOR = new Set(['yeti-crab', 'teapot-crab', 'walrus', 'snow-flounder', 'cobble-ray', 'marble-goby', 'whiskered-rockfish']);

interface Spot {
  x: number;
  y: number;
  size: number;
  dir: 1 | -1;
}

/** Where a fish is at time t, in tank pixels. Smooth, never-ending paths, so nothing to simulate. */
function spotFor(def: FishDef, i: number, n: number, t: number, w: number, h: number, u: number): Spot {
  const size = u * Math.min(2.5, 0.75 + def.length * 0.42);
  const ph = i * 2.399 + 0.7;
  const sp = (0.13 + def.speed * 0.07) * (i % 2 ? 1 : 0.85);
  const a = t * sp + ph;
  const swing = Math.max(0.1, 0.5 - size / w / 2 - 0.02);
  const x = w * (0.5 + Math.sin(a) * swing);
  const lane = FLOOR.has(def.id) ? 0.85 : 0.17 + ((i * 0.618) % 1) * 0.52 + (n > 5 ? 0.02 : 0);
  return { x, y: h * lane + (FLOOR.has(def.id) ? 0 : Math.sin(t * 1.1 + ph) * u * 0.16), size, dir: Math.cos(a) >= 0 ? 1 : -1 };
}

function drawItem(c: Ctx, item: TankItem, w: number, floor: number, u: number, t: number) {
  const x = w * item.x;
  const at = (dx: number, dy: number, s: number, f: (c: Ctx) => void) => {
    c.save();
    c.translate(x + dx * u, floor + dy * u);
    c.scale(s * u, s * u);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    f(c);
    c.restore();
  };
  switch (item.id) {
    case 'tank-weed':
      for (const [dx, cc] of [[0, '#3CB371'], [11.2, '#4FC46A']] as const) {
        for (let i = 0; i < 4; i++) {
          const bx = Math.min(w * 0.98, x + (dx + i * 0.18) * u);
          const hh = u * (1.1 + ((i * 3) % 4) * 0.32);
          c.strokeStyle = shade(cc, (i % 2) * 0.15);
          c.lineWidth = u * 0.12;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(bx, floor + 8);
          for (let k = 1; k <= 8; k++) c.lineTo(bx + Math.sin(t * 1.3 + k * 0.5 + i) * k * u * 0.025, floor + 8 - (k / 8) * hh);
          c.stroke();
        }
      }
      break;
    case 'tank-coral':
      return at(0, -0.32, 1.7, (q) => coralGarden(q, t));
    case 'tank-rock':
      return at(0, -0.32, 1.6, (q) => rock(q, t, { hi: '#A9BCCB', lo: '#5B7187', mossy: true }));
    case 'tank-chest':
      return at(0, -0.3, 1.45, (q) => chest(q, t));
    case 'tank-clam':
      return at(0, -0.05, 1.5, (q) => clam(q, t));
    case 'tank-arch':
      at(-0.5, 0.08, 1.5, (q) => ruin(q, t));
      return at(0.45, 0.14, 1.15, (q) => ruin(q, t));
    case 'tank-castle': {
      const wall = (dx: number, k: number, hh: number) => {
        const X = x + dx * u;
        c.fillStyle = vgrad(c, floor - hh * u, floor, '#FFD9E8', '#E58CB4');
        c.fillRect(X - (k * u) / 2, floor - hh * u, k * u, hh * u + 8);
        for (let i = 0; i < 3; i++) c.fillRect(X - (k * u) / 2 + (i * k * u) / 2.6, floor - hh * u - k * u * 0.16, (k * u) / 4.4, k * u * 0.18);
      };
      wall(0, 1.5, 1.05);
      wall(-0.75, 0.62, 1.65);
      wall(0.75, 0.62, 1.45);
      c.fillStyle = '#8C3F6E';
      c.beginPath();
      c.arc(x, floor - u * 0.35, u * 0.28, Math.PI, 0);
      c.rect(x - u * 0.28, floor - u * 0.35, u * 0.56, u * 0.43);
      c.fill();
      for (const [dx, hh] of [[-0.75, 1.75], [0.75, 1.55]]) {
        c.fillStyle = '#7C5CFF';
        c.beginPath();
        c.moveTo(x + (dx - 0.4) * u, floor - hh * u);
        c.lineTo(x + dx * u, floor - (hh + 0.75) * u);
        c.lineTo(x + (dx + 0.4) * u, floor - hh * u);
        c.fill();
        c.fillStyle = '#FFF6C2';
        c.beginPath();
        c.arc(x + dx * u, floor - (hh - 0.65) * u, u * 0.11, 0, TAU);
        c.fill();
      }
    }
  }
}

function drawTank(c: Ctx, w: number, h: number, t: number, fish: readonly FishDef[], shown: readonly string[], tricks: ReadonlyMap<string, number>) {
  const u = Math.min(w / 12, h / 4.6);
  c.fillStyle = vgrad(c, 0, h, '#8DE8F7', '#3DB7E0', '#1E86C2');
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.14)';
  for (let i = 0; i < 5; i++) {
    const x = w * (0.05 + i * 0.21) + Math.sin(t * 0.5 + i) * 8;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + u * 0.6, 0);
    c.lineTo(x + u * 1.8, h);
    c.lineTo(x + u * 0.7, h);
    c.fill();
  }
  const floor = h - u * 0.5;
  c.fillStyle = vgrad(c, floor, h, '#FFE7A8', '#E9B95E');
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 10; x += 10) c.lineTo(x, floor + Math.sin(x * 0.02) * 5);
  c.lineTo(w, h);
  c.fill();
  const r = mulberry32(3);
  for (let i = 0; i < 40; i++) {
    c.fillStyle = ['#FF8FB8', '#7FD8F2', '#FFFFFF', '#FFC83A'][i % 4];
    c.beginPath();
    c.ellipse(r() * w, floor + u * (0.14 + r() * 0.32), 4, 2.6, 0, 0, TAU);
    c.fill();
  }
  for (const item of TANK_ITEMS) if (shown.includes(item.id)) drawItem(c, item, w, floor, u, t);
  // bubbles
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.16 + i / 9) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k)})`;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(w * (i % 3 === 0 ? 0.19 : i % 3 === 1 ? 0.57 : 0.88) + Math.sin(k * 12 + i) * 6, floor - k * h * 0.85, 2.5 + (i % 3) * 1.8, 0, TAU);
    c.stroke();
  }
  fish.forEach((def, i) => {
    const s = spotFor(def, i, fish.length, t, w, h, u);
    const start = tricks.get(def.id);
    const k = start === undefined ? 1 : Math.min(1, (t - start) / TRICK);
    const spin = k < 1 ? (1 - Math.pow(1 - k, 3)) * TAU : 0;
    const hop = k < 1 ? Math.sin(k * Math.PI) : 0;
    c.save();
    c.translate(s.x, s.y - hop * u * 0.5);
    c.rotate(-spin * s.dir + (isUpright(def) ? 0 : Math.sin(t * 1.3 + i) * 0.06));
    const z = s.size * (1 + hop * 0.15);
    c.scale(z * s.dir, z);
    drawFish(c, def, { t: t + i, effort: k < 1 ? 1 : 0.3, inflate: hop });
    c.restore();
    c.globalAlpha = 1;
  });
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.beginPath();
  c.moveTo(w * 0.04, 0);
  c.lineTo(w * 0.1, 0);
  c.lineTo(w * 0.03, h);
  c.lineTo(-w * 0.03, h);
  c.fill();
  return u;
}

export function AquariumPanel(props: {
  save: DeepSeaSave;
  paused: boolean;
  calm: boolean;
  onFish(id: string): void;
  onItem(id: string): void;
  onTrick(): void;
  onClose(): void;
}) {
  const { save } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState<'fish' | 'decor'>('fish');
  const caught = FISH.filter((f) => save.fish[f.id]);
  const living = save.tank.fish.map(fishById).filter((f): f is FishDef => !!f);
  const live = useRef({ living, shown: save.tank.shown });
  live.current = { living, shown: save.tank.shown };
  const tricks = useRef(new Map<string, number>());
  const clock = useRef(0);
  const { paused, calm } = props;

  useEffect(() => {
    const el = canvasRef.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || paused) return;
    let raf = 0;
    let last: number | null = null;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      clock.current += last === null ? 0 : Math.min(0.1, (now - last) / 1000) * (calm ? 0.5 : 1);
      last = now;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
        el.width = Math.round(w * d);
        el.height = Math.round(h * d);
      }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      drawTank(ctx, w, h, clock.current, live.current.living, live.current.shown, tricks.current);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [paused, calm]);

  const onTap = (e: RPointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const u = Math.min(box.width / 12, box.height / 4.6);
    let best: string | null = null;
    let bestD = Infinity;
    living.forEach((def, i) => {
      const s = spotFor(def, i, living.length, clock.current, box.width, box.height, u);
      const d = Math.hypot(s.x - (e.clientX - box.left), s.y - (e.clientY - box.top)) - s.size * 0.4;
      if (d < bestD) {
        bestD = d;
        best = def.id;
      }
    });
    if (best && bestD < 26) {
      tricks.current.set(best, clock.current);
      props.onTrick();
    }
  };

  return (
    <div className="dsc-overlay dsc-tank" role="dialog" aria-modal="true" aria-label="My Aquarium">
      <header className="dsc-tank__head">
        <h2 className="dsc-panel__title">My Aquarium</h2>
        <span className="dsc-coins" aria-label={`${save.pearls} pearls`}>
          <PearlIcon /> <b>{save.pearls}</b>
        </span>
        <span className="dsc-coins" aria-label={`${save.coins} Shell Coins`}>
          <CoinIcon size={20} /> <b>{save.coins.toLocaleString('en-GB')}</b>
        </span>
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon dsc-btn--small" onClick={props.onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </header>
      <div className="dsc-tank__glass">
        <canvas ref={canvasRef} role="img" aria-label={living.length ? `A fish tank with ${living.map((f) => f.name).join(', ')}` : 'An empty fish tank'} onPointerDown={onTap} />
        {living.length === 0 && <p className="dsc-tank__empty">{caught.length ? 'Tap a fish below to let it in!' : 'Catch a fish, then bring it here to live!'}</p>}
      </div>
      <div className="dsc-tank__tray">
        <div className="dsc-tank__tabs">
          <button type="button" className={`dsc-tab${tab === 'fish' ? ' is-on' : ''}`} aria-pressed={tab === 'fish'} onClick={() => setTab('fish')}>
            Fish <small>{living.length}/{TANK_SIZE}</small>
          </button>
          <button type="button" className={`dsc-tab${tab === 'decor' ? ' is-on' : ''}`} aria-pressed={tab === 'decor'} onClick={() => setTab('decor')}>
            Decorate
          </button>
        </div>
        <div className="dsc-tank__row">
          {tab === 'fish'
            ? caught.map((f) => {
                const on = save.tank.fish.includes(f.id);
                const full = !on && living.length >= TANK_SIZE;
                return (
                  <button key={f.id} type="button" className={`dsc-chipcard${on ? ' is-on' : ''}`} aria-pressed={on} disabled={full} onClick={() => props.onFish(f.id)} aria-label={`${f.name}${on ? ', in the tank' : ''}`}>
                    <img src={fishPicture(f, 110)} alt="" draggable={false} />
                    <span>{f.name}</span>
                    {on && <i><CheckIcon size={14} /></i>}
                  </button>
                );
              })
            : TANK_ITEMS.map((item) => {
                const owned = save.tank.owned.includes(item.id);
                const on = save.tank.shown.includes(item.id);
                const poor = !owned && (save.coins < item.price || save.pearls < (item.pearls ?? 0));
                const cost = item.pearls ? `${item.pearls} pearls` : `${item.price} Shell Coins`;
                return (
                  <button key={item.id} type="button" className={`dsc-chipcard${on ? ' is-on' : ''}${poor ? ' is-poor' : ''}`} aria-pressed={on} onClick={() => props.onItem(item.id)} aria-label={owned ? `${item.name}${on ? ', on show' : ''}` : `Buy ${item.name} for ${cost}`}>
                    <TankItemPicture item={item} />
                    <span>{item.name}</span>
                    {!owned && (
                      <b>
                        {item.pearls ? <PearlIcon size={16} /> : <CoinIcon size={16} />} {item.pearls ?? item.price}
                      </b>
                    )}
                    {on && <i><CheckIcon size={14} /></i>}
                  </button>
                );
              })}
        </div>
      </div>
    </div>
  );
}

function TankItemPicture({ item }: { item: TankItem }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 220, 150);
    const tall = item.id === 'tank-castle';
    drawItem(c, { ...item, x: item.id === 'tank-weed' ? 0.36 : 0.5 }, 220, tall ? 142 : 128, tall ? 52 : 68, 1);
  }, [item]);
  return <canvas ref={ref} width={220} height={150} aria-hidden="true" />;
}
