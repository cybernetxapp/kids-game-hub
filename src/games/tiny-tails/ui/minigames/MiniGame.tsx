import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Sfx } from '../../audio/Sound';
import type { PetLook } from '../../render/petArt';
import type { Expr } from '../../render/kit';
import { Icon } from '../icons';
import { Btn, Coins, FoodPic, PetPortrait } from '../kit';
import { ButterflyCatch, FireflyCount } from './GardenGames';
import { GAMES, type GameId } from './games';

/**
 * The mini-games. All are short, forgiving and have no failure state: every game ends
 * with praise and a few Pet Coins. Calm Motion slows everything down and removes shuffling.
 */

export interface GameProps {
  pet: PetLook;
  calm: boolean;
  paused: boolean;
  sfx: (s: Sfx) => void;
  cheer: () => void;
  onScore: (score: number, max: number) => void;
}

export function MiniGame({ id, pet, calm, paused, sfx, cheer, onFinish, onQuit, petName }: { id: GameId; pet: PetLook; petName: string; calm: boolean; paused: boolean; sfx: (s: Sfx) => void; cheer: () => void; onFinish: (score: number, max: number) => number; onQuit: () => void }) {
  const def = GAMES.find((g) => g.id === id)!;
  const [phase, setPhase] = useState<'how' | 'play' | 'done'>('how');
  const [result, setResult] = useState<{ score: number; max: number; coins: number } | null>(null);
  const onScore = useCallback(
    (score: number, max: number) => {
      const coins = onFinish(score, max);
      setResult({ score, max, coins });
      setPhase('done');
      sfx('win');
    },
    [onFinish, sfx],
  );
  const props: GameProps = { pet, calm, paused: paused || phase !== 'play', sfx, cheer, onScore };
  return (
    <div className="tt-mini" style={{ ['--g' as string]: def.color }}>
      <header className="tt-mini__head">
        <h1>
          <Icon name={def.icon} size={24} /> {def.name}
        </h1>
        <Btn kind="ghost" icon="close" onClick={onQuit} label="Stop playing">
          Stop
        </Btn>
      </header>
      <div className="tt-mini__body">
        {phase === 'how' && (
          <div className="tt-card tt-mini__how">
            <PetPortrait pet={pet} size={120} expr="happy" calm={calm} />
            <p>{def.how}</p>
            <Btn kind="go" icon="play" onClick={() => setPhase('play')}>
              Let's play!
            </Btn>
          </div>
        )}
        {phase === 'play' && id === 'stars' && <CatchStars {...props} />}
        {phase === 'play' && id === 'treat' && <FindTreat {...props} />}
        {phase === 'play' && id === 'beat' && <FollowBeat {...props} />}
        {phase === 'play' && id === 'ball' && <BallChase {...props} />}
        {phase === 'play' && id === 'pattern' && <Pattern {...props} />}
        {phase === 'play' && id === 'butterfly' && <ButterflyCatch {...props} />}
        {phase === 'play' && id === 'firefly' && <FireflyCount {...props} />}
        {phase === 'done' && result && (
          <div className="tt-card tt-mini__how">
            <PetPortrait pet={pet} size={130} expr="love" calm={calm} />
            <h2>{result.score >= result.max * 0.7 ? 'Amazing!' : result.score >= result.max * 0.35 ? 'Great playing!' : 'That was fun!'}</h2>
            <p>
              {petName} loved playing with you. You got {result.score} out of {result.max}.
            </p>
            <p className="tt-big">
              + <Coins n={result.coins} />
            </p>
            <Btn kind="go" icon="check" onClick={onQuit}>
              Back to {petName}
            </Btn>
          </div>
        )}
      </div>
    </div>
  );
}

/** A small pet that reacts to how the game is going. */
function Buddy({ pet, calm, expr }: { pet: PetLook; calm: boolean; expr: Expr }) {
  return (
    <div className="tt-mini__buddy">
      <PetPortrait pet={pet} size={96} expr={expr} calm={calm} />
    </div>
  );
}

function usePausedInterval(fn: () => void, ms: number, paused: boolean) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
  }, [ms, paused]);
}

// ---- Catch the Star ---------------------------------------------------------------------------

const STAR_TOTAL = 12;

function CatchStars({ pet, calm, paused, sfx, cheer, onScore }: GameProps) {
  const [stars, setStars] = useState<{ id: number; x: number; y: number; born: number }[]>([]);
  const [caught, setCaught] = useState(0);
  const [expr, setExpr] = useState<Expr>('normal');
  const life = calm ? 4200 : 3000;
  const gap = calm ? 1400 : 1000;
  // Counters live in refs so every timer tick sees the latest values.
  const g = useRef({ now: 0, made: 0, caught: 0, stars: [] as { id: number; x: number; y: number; born: number }[], done: false });
  usePausedInterval(
    () => {
      const st = g.current;
      if (st.done) return;
      st.now += 200;
      st.stars = st.stars.filter((x) => st.now - x.born < life);
      if (st.made < STAR_TOTAL && st.now % gap === 0) {
        st.stars = [...st.stars, { id: st.made, x: 10 + Math.random() * 75, y: 8 + Math.random() * 60, born: st.now }];
        st.made++;
      }
      setStars(st.stars);
      if (st.made >= STAR_TOTAL && st.stars.length === 0) {
        st.done = true;
        onScore(st.caught, STAR_TOTAL);
      }
    },
    200,
    paused,
  );
  const tap = (id: number) => {
    const st = g.current;
    if (!st.stars.some((x) => x.id === id)) return;
    st.stars = st.stars.filter((x) => x.id !== id);
    st.caught++;
    setStars(st.stars);
    setCaught(st.caught);
    sfx('pop');
    setExpr('happy');
    cheer();
    setTimeout(() => setExpr('normal'), 600);
  };
  return (
    <div className="tt-mini__field tt-mini__field--sky">
      <div className="tt-mini__score">
        <Icon name="star" size={18} /> {caught}
      </div>
      {stars.map((s) => (
        <button key={s.id} type="button" className={`tt-star${calm ? ' is-calm' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%`, animationDuration: `${life}ms` }} onClick={() => tap(s.id)} aria-label="Star">
          <Icon name="star" size={52} />
        </button>
      ))}
      <Buddy pet={pet} calm={calm} expr={expr} />
    </div>
  );
}

// ---- Find the Treat ---------------------------------------------------------------------------

function FindTreat({ pet, calm, sfx, cheer, onScore }: GameProps) {
  const ROUNDS = 3;
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  // order[slot] = bowl id; the treat is under bowl 0
  const [order, setOrder] = useState([0, 1, 2]);
  const [phase, setPhase] = useState<'show' | 'shuffle' | 'pick' | 'reveal'>('show');
  const [picked, setPicked] = useState<number | null>(null);
  const [expr, setExpr] = useState<Expr>('normal');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (phase !== 'show') return;
    later(() => setPhase('shuffle'), 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);
  useEffect(() => {
    if (phase !== 'shuffle') return;
    const swaps = calm ? 1 : 2 + round;
    const gap = calm ? 900 : 650;
    for (let i = 0; i < swaps; i++) {
      later(() => {
        setOrder((o) => {
          const n = [...o];
          const a = Math.floor(Math.random() * 3);
          const b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
          [n[a], n[b]] = [n[b], n[a]];
          return n;
        });
        sfx('tap');
      }, (i + 1) * gap);
    }
    later(() => setPhase('pick'), (swaps + 1) * gap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const pick = (slot: number) => {
    if (phase !== 'pick') return;
    setPicked(slot);
    setPhase('reveal');
    const right = order[slot] === 0;
    if (right) {
      setScore((s) => s + 1);
      sfx('correct');
      setExpr('love');
      cheer();
    } else {
      sfx('wrong');
      setExpr('surprised');
    }
    later(() => {
      setExpr('normal');
      setPicked(null);
      if (round + 1 >= ROUNDS) onScore(score + (right ? 1 : 0), ROUNDS);
      else {
        setRound((r) => r + 1);
        setPhase('show');
      }
    }, 1600);
  };

  return (
    <div className="tt-mini__field tt-mini__field--table">
      <div className="tt-mini__score">
        Round {round + 1} of {ROUNDS} · <Icon name="star" size={18} /> {score}
      </div>
      <p className="tt-mini__say">{phase === 'show' ? 'Watch the treat…' : phase === 'shuffle' ? 'Shuffle, shuffle…' : phase === 'pick' ? 'Which bowl has the treat?' : order[picked ?? 0] === 0 ? 'Found it!' : 'Oops! It was over here.'}</p>
      <div className="tt-bowls">
        {[0, 1, 2].map((bowl) => {
          const slot = order.indexOf(bowl);
          const lifted = phase === 'show' || (phase === 'reveal' && (bowl === 0 || slot === picked));
          return (
            <button key={bowl} type="button" className={`tt-bowl${lifted ? ' is-up' : ''}${calm ? ' is-calm' : ''}`} style={{ left: `${12 + slot * 28}%` }} onClick={() => pick(slot)} disabled={phase !== 'pick'} aria-label={`Bowl ${slot + 1}`}>
              {bowl === 0 && <span className="tt-bowl__treat"><FoodPic id="cookie" size={44} /></span>}
              <span className="tt-bowl__cup" />
            </button>
          );
        })}
      </div>
      <Buddy pet={pet} calm={calm} expr={expr} />
    </div>
  );
}

// ---- Follow the Beat --------------------------------------------------------------------------

function FollowBeat({ pet, calm, paused, sfx, cheer, onScore }: GameProps) {
  const BEATS = 16;
  const period = calm ? 1000 : 800;
  const [hits, setHits] = useState(0);
  const [beat, setBeat] = useState(-2);
  const [flash, setFlash] = useState<'good' | 'miss' | null>(null);
  const start = useRef(0);
  const elapsed = useRef(0);
  const lastHitBeat = useRef(-5);
  const [phase, setPhaseVal] = useState(0);
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      elapsed.current += now - prev;
      prev = now;
      const b = Math.floor(elapsed.current / period) - 2;
      setPhaseVal((elapsed.current % period) / period);
      setBeat((old) => {
        if (b !== old && b >= 0 && b < BEATS) sfx('drum');
        return b;
      });
      if (b >= BEATS + 1) {
        onScore(hitsRef.current, BEATS);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);
  const hitsRef = useRef(0);
  void start;
  const tap = () => {
    const t = elapsed.current;
    const nearest = Math.round(t / period);
    const off = Math.abs(t - nearest * period);
    const b = nearest - 2;
    if (b >= 0 && b < BEATS && off < (calm ? 300 : 230) && lastHitBeat.current !== b) {
      lastHitBeat.current = b;
      hitsRef.current++;
      setHits(hitsRef.current);
      setFlash('good');
      sfx('pad1');
      cheer();
    } else {
      setFlash('miss');
      sfx('tap');
    }
    setTimeout(() => setFlash(null), 200);
  };
  const ring = 1 + (1 - phase) * 1.4;
  return (
    <div className="tt-mini__field tt-mini__field--stage">
      <div className="tt-mini__score">
        <Icon name="music" size={18} /> {hits} · {Math.max(0, Math.min(BEATS, beat + 1))}/{BEATS}
      </div>
      <p className="tt-mini__say">{beat < 0 ? 'Get ready…' : 'Tap when the ring reaches the drum!'}</p>
      <button type="button" className={`tt-drum${flash ? ` is-${flash}` : ''}`} onPointerDown={tap} aria-label="Drum">
        {beat >= 0 && beat < BEATS && <span className="tt-drum__ring" style={{ transform: `scale(${ring})`, opacity: 0.25 + phase * 0.75 }} />}
        <Icon name="music" size={44} />
      </button>
      <Buddy pet={pet} calm={calm} expr={flash === 'good' ? 'happy' : 'normal'} />
    </div>
  );
}

// ---- Ball Chase -------------------------------------------------------------------------------

function BallChase({ pet, calm, paused, sfx, cheer, onScore }: GameProps) {
  const GOAL = 5;
  const field = useRef<HTMLDivElement>(null);
  const [ball, setBall] = useState({ x: 70, y: 40 });
  const [petPos, setPetPos] = useState({ x: 20, y: 60 });
  const [catches, setCatches] = useState(0);
  const [expr, setExpr] = useState<Expr>('happy');
  const dragging = useRef(false);
  const ballRef = useRef(ball);
  ballRef.current = ball;
  const caughtAt = useRef(0);
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      setPetPos((p) => {
        const b = ballRef.current;
        const dx = b.x - p.x;
        const dy = b.y - p.y;
        const d = Math.hypot(dx, dy);
        const speed = (calm ? 16 : 22) * dt;
        if (d < 6 && now - caughtAt.current > 900) {
          caughtAt.current = now;
          setCatches((c) => {
            const n = c + 1;
            if (n >= GOAL) setTimeout(() => onScore(GOAL, GOAL), 700);
            return n;
          });
          sfx('correct');
          cheer();
          setExpr('love');
          setTimeout(() => setExpr('happy'), 700);
          setBall({ x: 10 + Math.random() * 80, y: 15 + Math.random() * 60 });
          return p;
        }
        if (d < 0.5) return p;
        return { x: p.x + (dx / d) * Math.min(d, speed), y: p.y + (dy / d) * Math.min(d, speed) };
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);
  const move = (e: RPointerEvent) => {
    if (!dragging.current || !field.current) return;
    const r = field.current.getBoundingClientRect();
    setBall({ x: Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(6, Math.min(90, ((e.clientY - r.top) / r.height) * 100)) });
  };
  return (
    <div className="tt-mini__field tt-mini__field--grass" ref={field} onPointerMove={move} onPointerUp={() => (dragging.current = false)} onPointerLeave={() => (dragging.current = false)} style={{ touchAction: 'none' }}>
      <div className="tt-mini__score">
        <Icon name="ball" size={18} /> {catches}/{GOAL}
      </div>
      <div className="tt-chase-pet" style={{ left: `${petPos.x}%`, top: `${petPos.y}%` }}>
        <PetPortrait pet={pet} size={86} expr={expr} calm={calm} />
      </div>
      <button
        type="button"
        className="tt-chase-ball"
        style={{ left: `${ball.x}%`, top: `${ball.y}%` }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          sfx('boing');
        }}
        onPointerMove={move}
        onPointerUp={() => (dragging.current = false)}
        aria-label="Ball: drag me"
      />
    </div>
  );
}

// ---- Remember the Pattern ---------------------------------------------------------------------

const PADS = ['#FF6F91', '#FFC83D', '#5CCB7A', '#4FC3F7'];

function Pattern({ pet, calm, sfx, cheer, onScore }: GameProps) {
  const LENGTHS = [2, 3, 4, 5];
  const [round, setRound] = useState(0);
  const [seq, setSeq] = useState<number[]>(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)));
  const [lit, setLit] = useState<number | null>(null);
  const [phase, setPhase] = useState<'watch' | 'copy' | 'yay' | 'again'>('watch');
  const [pos, setPos] = useState(0);
  const [score, setScore] = useState(0);
  const [tries, setTries] = useState(0);
  const [expr, setExpr] = useState<Expr>('normal');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const len = LENGTHS[round];
  useEffect(() => {
    if (phase !== 'watch') return;
    const step = calm ? 900 : 700;
    for (let i = 0; i < len; i++) {
      later(() => {
        setLit(seq[i]);
        sfx(`pad${seq[i]}` as Sfx);
      }, 600 + i * step);
      later(() => setLit(null), 600 + i * step + step * 0.6);
    }
    later(() => {
      setPhase('copy');
      setPos(0);
    }, 600 + len * step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);
  const press = (i: number) => {
    if (phase !== 'copy') return;
    setLit(i);
    later(() => setLit(null), 200);
    if (seq[pos] === i) {
      sfx(`pad${i}` as Sfx);
      if (pos + 1 >= len) {
        setScore((s) => s + 1);
        setPhase('yay');
        setExpr('love');
        cheer();
        later(() => {
          setExpr('normal');
          next(score + 1);
        }, 1100);
      } else setPos(pos + 1);
    } else {
      sfx('wrong');
      setExpr('surprised');
      if (tries < 1) {
        setTries(1);
        setPhase('again');
        later(() => {
          setExpr('normal');
          setPhase('watch');
        }, 1200);
      } else {
        later(() => {
          setExpr('normal');
          next(score);
        }, 1000);
        setPhase('again');
      }
    }
  };
  const next = (s: number) => {
    setTries(0);
    if (round + 1 >= LENGTHS.length) onScore(s, LENGTHS.length);
    else {
      setRound((r) => r + 1);
      setSeq((q) => q);
      setPhase('watch');
    }
  };
  void setSeq;
  return (
    <div className="tt-mini__field tt-mini__field--soft">
      <div className="tt-mini__score">
        Round {round + 1} of {LENGTHS.length} · <Icon name="star" size={18} /> {score}
      </div>
      <p className="tt-mini__say">{phase === 'watch' ? 'Watch carefully…' : phase === 'copy' ? `Your turn! (${pos}/${len})` : phase === 'yay' ? 'Brilliant!' : "Let's watch it again!"}</p>
      <div className="tt-pads">
        {PADS.map((col, i) => (
          <button key={col} type="button" className={`tt-pad${lit === i ? ' is-lit' : ''}`} style={{ ['--pad' as string]: col }} onClick={() => press(i)} disabled={phase !== 'copy'} aria-label={['Pink', 'Yellow', 'Green', 'Blue'][i]} />
        ))}
      </div>
      <Buddy pet={pet} calm={calm} expr={expr} />
    </div>
  );
}
