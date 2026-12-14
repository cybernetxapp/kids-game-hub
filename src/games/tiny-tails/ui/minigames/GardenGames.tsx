import { useEffect, useRef, useState } from 'react';
import { drawButterfly } from '../../render/gardenArt';
import type { Expr } from '../../render/kit';
import { Icon } from '../icons';
import { PetPortrait } from '../kit';
import type { GameProps } from './MiniGame';

/** The two garden games. Like the others they are short, forgiving and can't be lost. */

const COLORS = ['#FFB648', '#7FC4EE', '#FF8FB4', '#A993EA', '#8BCB74'];

// ---- Butterfly Catch --------------------------------------------------------------------------

const BUTTERFLIES = 10;

interface Fly {
  id: number;
  color: string;
  /** Where it flies: across the field along a wavy line, in % of the field. */
  from: 1 | -1;
  y: number;
  wave: number;
  born: number;
  caught: number | null;
  x: number;
  py: number;
}

export function ButterflyCatch({ pet, calm, paused, sfx, cheer, onScore }: GameProps) {
  const [, redraw] = useState(0);
  const [expr, setExpr] = useState<Expr>('normal');
  const cross = calm ? 8000 : 5600; // ms to cross the garden
  const gap = calm ? 2000 : 1500;
  const g = useRef({ now: 0, made: 0, caught: [] as string[], flies: [] as Fly[], done: false });
  const finish = useRef(onScore);
  finish.current = onScore;

  useEffect(() => {
    if (paused) return;
    const TICK = 50;
    const timer = setInterval(() => {
      const s = g.current;
      if (s.done) return;
      s.now += TICK;
      if (s.made < BUTTERFLIES && s.now >= s.made * gap + 400) {
        s.flies.push({ id: s.made, color: COLORS[s.made % COLORS.length], from: Math.random() < 0.5 ? 1 : -1, y: 18 + Math.random() * 38, wave: Math.random() * 6, born: s.now, caught: null, x: -10, py: 30 });
        s.made++;
      }
      for (const f of s.flies) {
        if (f.caught !== null) continue;
        const k = (s.now - f.born) / cross;
        f.x = f.from === 1 ? -8 + k * 116 : 108 - k * 116;
        f.py = f.y + Math.sin(k * 9 + f.wave) * (calm ? 4 : 9);
      }
      s.flies = s.flies.filter((f) => (f.caught === null ? s.now - f.born < cross : s.now - f.caught < 500));
      if (s.made >= BUTTERFLIES && !s.flies.length) {
        s.done = true;
        finish.current(s.caught.length, BUTTERFLIES);
      }
      redraw((n) => n + 1);
    }, TICK);
    return () => clearInterval(timer);
  }, [paused, calm, cross, gap]);

  const tap = (f: Fly) => {
    if (f.caught !== null) return;
    f.caught = g.current.now;
    g.current.caught.push(f.color);
    sfx('pop');
    cheer();
    setExpr('happy');
    setTimeout(() => setExpr('normal'), 700);
  };
  const s = g.current;
  return (
    <div className="tt-mini__field tt-mini__field--grass">
      <div className="tt-mini__score">
        <Icon name="heart" size={18} /> {s.caught.length}
      </div>
      <p className="tt-mini__say">Tap the butterflies!</p>
      {s.flies.map((f) => (
        <button key={f.id} type="button" className={`tt-fly${f.caught !== null ? ' is-caught' : ''}`} style={{ left: `${f.x}%`, top: `${f.py}%` }} onPointerDown={() => tap(f)} onClick={() => tap(f)} aria-label="Butterfly">
          <FlyPic color={f.color} size={64} flap={!calm} />
        </button>
      ))}
      <div className="tt-mini__buddy tt-mini__buddy--mid">
        {/* caught butterflies come and sit around the pet */}
        {s.caught.map((color, i) => (
          <span key={i} className="tt-friend" style={{ left: `${50 + Math.cos(Math.PI * (1 + (i + 0.5) / BUTTERFLIES)) * 58}%`, top: `${54 + Math.sin(Math.PI * (1 + (i + 0.5) / BUTTERFLIES)) * 58}%` }}>
            <FlyPic color={color} size={26} flap={false} />
          </span>
        ))}
        <PetPortrait pet={pet} size={130} expr={expr} calm={calm} />
      </div>
    </div>
  );
}

function FlyPic({ color, size, flap }: { color: string; size: number; flap: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c || !ref.current) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ref.current.width = ref.current.height = size * dpr;
    let raf = 0;
    const draw = (now: number) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      drawButterfly(c, size / 2, size / 2, size / 36, color, flap ? now / 110 : 1.2);
      if (flap) raf = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [color, size, flap]);
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />;
}

// ---- Firefly Count ----------------------------------------------------------------------------

const ROUNDS = 5;

interface Round {
  count: number;
  options: number[];
  spots: { x: number; y: number }[];
}

/** Starts easy (2-4 fireflies) and goes up to 9. Spots sit on a loose grid so none overlap. */
export function makeRound(n: number, random: () => number = Math.random): Round {
  const count = Math.min(9, 2 + n + Math.floor(random() * 3));
  const options = new Set([count]);
  for (const d of random() < 0.5 ? [1, -1, 2] : [-1, 1, 2]) if (options.size < 3 && count + d > 0) options.add(count + d);
  const cells = Array.from({ length: 12 }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return {
    count,
    options: [...options].sort((a, b) => a - b),
    spots: cells.slice(0, count).map((c) => ({ x: 14 + (c % 4) * 24 + (random() - 0.5) * 8, y: 22 + Math.floor(c / 4) * 27 + (random() - 0.5) * 8 })),
  };
}

export function FireflyCount({ pet, calm, sfx, cheer, onScore }: GameProps) {
  const [n, setN] = useState(0);
  const [round, setRound] = useState(() => makeRound(0));
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState(false);
  /** While counting together: how many have been counted so far. */
  const [counted, setCounted] = useState<number | null>(null);
  const [right, setRight] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const answer = (v: number) => {
    if (right || counted !== null) return;
    if (v !== round.count) {
      // count them together, then have another go
      sfx('tap');
      setMissed(true);
      const step = calm ? 650 : 480;
      setCounted(0);
      for (let i = 1; i <= round.count; i++) later(() => {
        setCounted(i);
        sfx(`pad${(i - 1) % 4}` as 'pad0');
      }, i * step);
      later(() => setCounted(null), (round.count + 2) * step);
      return;
    }
    const total = score + (missed ? 0 : 1);
    setScore(total);
    setRight(true);
    sfx('correct');
    cheer();
    later(() => {
      if (n + 1 >= ROUNDS) return onScore(total, ROUNDS);
      setN(n + 1);
      setRound(makeRound(n + 1));
      setMissed(false);
      setRight(false);
    }, 1300);
  };

  return (
    <div className="tt-mini__field tt-mini__field--night">
      <div className="tt-mini__score">
        Round {n + 1} of {ROUNDS} · <Icon name="star" size={18} /> {score}
      </div>
      <p className="tt-mini__say" aria-live="polite">
        {right ? `Yes, ${round.count}!` : counted !== null ? (counted ? `${counted}…` : "Let's count together") : 'How many fireflies?'}
      </p>
      <div className="tt-jar" role="img" aria-label={`${round.count} fireflies`}>
        {round.spots.map((p, i) => (
          <span key={`${n}-${i}`} className={`tt-firefly${calm ? ' is-calm' : ''}${counted !== null && i < counted ? ' is-counted' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${(i % 5) * -0.7}s` }}>
            {counted !== null && i < counted ? i + 1 : ''}
          </span>
        ))}
      </div>
      <div className="tt-answers">
        {round.options.map((v) => (
          <button key={v} type="button" className={right && v === round.count ? 'is-right' : ''} onClick={() => answer(v)} disabled={right || counted !== null}>
            {v}
          </button>
        ))}
      </div>
      <div className="tt-mini__buddy">
        <PetPortrait pet={pet} size={90} expr={right ? 'love' : 'normal'} calm={calm} />
      </div>
    </div>
  );
}
