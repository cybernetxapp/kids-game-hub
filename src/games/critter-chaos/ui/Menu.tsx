import { useEffect, useRef } from 'react';
import { CRITTER_IDS } from '../data/critters';
import { ACHIEVEMENTS } from '../progress/achievements';
import { CREATURE_IDS, type EnemyId } from '../data/creatures';
import { critterUnlocked, type CritterSave } from '../progress/save';
import { drawEnemy } from '../render/creatureArt';
import { drawCritter, IDLE } from '../render/critterArt';
import { flat, TAU, type Ctx } from '../render/kit';
import { drawDecor } from '../render/worldArt';
import { Btn, Coins, Icon } from './kit';

export type MenuGo = 'play' | 'wardrobe' | 'book' | 'achievements' | 'settings' | 'howto';

/** Main menu: your critters out in the meadow, with mischief hopping by. */
export function MainMenu({ save, nickname, calm, onGo }: { save: CritterSave; nickname: string; calm: boolean; onGo: (g: MenuGo) => void }) {
  return (
    <section className="cc-menu" aria-label="Critter Chaos">
      <MenuScene save={save} calm={calm} />
      <div className="cc-menu__top">
        <span className="cc-hello">{nickname}</span>
        <Coins n={save.coins} />
      </div>
      <h1 className="cc-logo" aria-label="Critter Chaos">
        <span>Critter</span>
        <span>Chaos</span>
      </h1>
      <button type="button" className="cc-playbtn" onClick={() => onGo('play')}>
        <Icon name="play" size={40} />
        Play
      </button>
      <nav className="cc-menu__nav" aria-label="More">
        <Btn icon="hat" kind="pink" onClick={() => onGo('wardrobe')}>
          Dress Up
        </Btn>
        <Btn icon="book" kind="blue" onClick={() => onGo('book')} label={`Critter Book, ${Object.keys(save.book).length} of ${CREATURE_IDS.length} found`}>
          Book
        </Btn>
        <Btn icon="cup" kind="gold" onClick={() => onGo('achievements')} label={`Awards, ${save.achievements.length} of ${ACHIEVEMENTS.length}`}>
          Awards
        </Btn>
        <Btn icon="help" onClick={() => onGo('howto')} label="How to play" />
        <Btn icon="gear" onClick={() => onGo('settings')} label="Settings" />
      </nav>
    </section>
  );
}

const PARADE: readonly EnemyId[] = ['slime', 'frog', 'mushling', 'sheep', 'bee', 'octo', 'gummy', 'bot', 'crab', 'ginger', 'spaceblob', 'turtle'];

function MenuScene({ save, calm }: { save: CritterSave; calm: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    let raf = 0;
    let t = 2;
    let last = 0;
    let w = 0;
    let h = 0;
    const still = document.createElement('canvas');
    const sc = still.getContext('2d');
    const fit = () => {
      const r = cv.getBoundingClientRect();
      const k = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(r.width * k));
      h = Math.max(1, Math.round(r.height * k));
      cv.width = still.width = w;
      cv.height = still.height = h;
      if (sc) backdrop(sc, w, h);
    };
    const paint = () => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(still, 0, 0);
      const u = h / 400;
      // the mischief parade, along the hill
      PARADE.forEach((id, i) => {
        const span = w / u + 160;
        const x = ((t * 26 + i * (span / PARADE.length)) % span) - 80;
        const hop = Math.abs(Math.sin(t * 5 + i * 1.7)) * 9;
        c.setTransform(u, 0, 0, u, x * u, h * 0.66 - hop * u);
        c.scale(0.95, 0.95);
        drawEnemy(c, id, (t * 1.2 + i * 0.13) % 1);
      });
      const s = saveRef.current;
      const here = CRITTER_IDS.filter((id) => critterUnlocked(s, id));
      const lead = s.last.critter;
      const order = [...here.filter((id) => id !== lead), lead];
      order.forEach((id, i) => {
        const front = id === lead;
        const others = order.length - 1;
        const x = front ? w * 0.27 : w * 0.27 + (i - (others - 1) / 2) * 92 * u + (others === 1 ? 84 * u : others % 2 === 1 && i === (others - 1) / 2 ? 0 : 0);
        const y = front ? h * 0.93 : h * 0.8;
        const k = (front ? 2.25 : 1.5) * u;
        c.setTransform(1, 0, 0, 1, x, y);
        flat(c, 'rgba(30,60,30,.25)', () => c.ellipse(0, 0, 20 * k, 6 * k, 0, 0, TAU));
        c.scale(k, k);
        drawCritter(c, id, { ...IDLE, t: t + i * 0.7, win: (t + i * 1.9) % 7 < 1.2, hat: s.critters[id].hat, outfit: s.critters[id].outfit });
      });
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 30) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      paint();
    };
    fit();
    paint();
    if (!calm) raf = requestAnimationFrame(tick);
    const onSize = () => {
      fit();
      paint();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onSize) : null;
    ro?.observe(cv);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [calm]);
  return <canvas ref={ref} className="cc-menu__scene" aria-hidden="true" />;
}

function backdrop(c: Ctx, w: number, h: number) {
  const u = h / 400;
  const sky = c.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, '#58b8ff');
  sky.addColorStop(0.6, '#a8e4ff');
  sky.addColorStop(1, '#fff2c8');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  // sunbeams
  c.save();
  c.translate(w * 0.27, h * 0.55);
  c.fillStyle = 'rgba(255,255,255,.16)';
  for (let i = 0; i < 14; i++) {
    c.rotate(TAU / 14);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, -w * 0.11);
    c.lineTo(w, w * 0.11);
    c.fill();
  }
  c.restore();
  for (const [x, y, s] of [[0.12, 0.2, 1], [0.5, 0.12, 0.8], [0.85, 0.24, 1.1]]) {
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath();
    for (const [dx, dy, r] of [[-30, 4, 16], [-10, -6, 22], [14, -2, 19], [34, 6, 13]]) {
      c.moveTo(w * x + (dx + r) * s * u, h * y + dy * s * u);
      c.arc(w * x + dx * s * u, h * y + dy * s * u, r * s * u, 0, TAU);
    }
    c.fill();
  }
  const hill = (y: number, amp: number, col: string, ph: number) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, h * y + Math.sin((x / u) * 0.008 + ph) * amp * u);
    c.lineTo(w, h);
    c.fill();
  };
  hill(0.52, 16, '#a4dd86', 0);
  hill(0.6, 10, '#8fd06a', 2);
  const at = (x: number, y: number, s: number, kind: Parameters<typeof drawDecor>[1], v: number) => {
    c.setTransform(s * u, 0, 0, s * u, w * x, h * y);
    drawDecor(c, kind, v);
  };
  at(0.05, 0.6, 0.8, 'tree', 0);
  at(0.42, 0.57, 0.6, 'pine', 1);
  at(0.5, 0.6, 0.75, 'tree', 2);
  at(0.74, 0.58, 0.65, 'tree', 1);
  at(0.96, 0.62, 0.95, 'pine', 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  hill(0.69, 8, '#7cc25a', 4.5);
  hill(0.84, 7, '#6ab24e', 1);
  at(0.05, 0.95, 1, 'flowers', 0);
  at(0.46, 0.9, 1, 'flowers', 1);
  at(0.56, 0.97, 1.1, 'shroom', 0);
  at(0.93, 0.93, 1, 'bush', 1);
  c.setTransform(1, 0, 0, 1, 0, 0);
}
