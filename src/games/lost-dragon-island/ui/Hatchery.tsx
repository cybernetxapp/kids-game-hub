import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { RARITY, SPECIES_BY_ID, type SpeciesDef } from '../data/dragons';
import { ELEMENTS, elementOf, type ElementId } from '../data/elements';
import * as L from '../engine/logic';
import type { DragonState, LdiSave } from '../engine/state';
import { rgba } from '../render/color';
import { drawDragon, dragonHeight, dragonScale } from '../render/dragonArt';
import { drawEgg } from '../render/eggArt';
import { ArtPaused, CostList, EggPic, Stars } from './art';
import { Icon } from './icons';
import { Bar, Btn, ElementBadge, Panel, article, elementInk } from './kit';
import { Notes } from './WishPanel';

export function HatcheryPanel({
  save,
  onClose,
  onPlace,
  onWarm,
  onFind,
  upgrade,
}: {
  save: LdiSave;
  onClose: () => void;
  onPlace: (eggId: string) => void;
  onWarm: (nest: number) => void;
  onFind: (el: ElementId) => void;
  /** The building's restore/upgrade box (only when the Hatchery's island is the one on screen). */
  upgrade?: ReactNode;
}) {
  const count = L.nestCount(save);
  const level = L.buildingLevel(save, 'hatchery');
  const elements = L.searchableElements(save);
  const [el, setEl] = useState<ElementId | null>(null);
  const chosen = el && elements.includes(el) ? el : (elements[0] ?? null);
  const cost = L.findEggCost(save);
  return (
    <Panel title="Dragon Hatchery" subtitle={level ? `Level ${level}: ${count} nest${count > 1 ? 's' : ''}` : 'The Old Nest'} onClose={onClose} wide>
      <div className="ldi-nests">
        {Array.from({ length: count }, (_, i) => {
          const n = save.nests[i];
          return (
            <div key={i} className={`ldi-nest${n ? ' is-full' : ''}`}>
              {n ? (
                <>
                  <button type="button" className="ldi-nest__egg" onClick={() => onWarm(i)} aria-label="Look after the egg">
                    <EggPic species={n.egg.species} size={110} warmth={n.warmth} animate />
                  </button>
                  <Bar value={n.warmth} max={100} color="#FF9A2E" label="Warmth" />
                  <Btn kind="gold" icon="egg" small onClick={() => onWarm(i)}>
                    {n.warmth > 0 ? 'Carry on!' : 'Look after it!'}
                  </Btn>
                </>
              ) : (
                <div className="ldi-nest__empty">
                  <span className="ldi-nest__bowl" />
                  <small>{save.eggs.length ? 'Pick an egg below' : 'Empty nest'}</small>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {save.eggs.length > 0 && (
        <div className="ldi-box">
          <h3 className="ldi-box__title">Your eggs ({save.eggs.length})</h3>
          <div className="ldi-eggs">
            {save.eggs.map((e) => (
              <button key={e.id} type="button" className="ldi-eggbtn" onClick={() => onPlace(e.id)} aria-label={`Put this ${elementOf(SPECIES_BY_ID.get(e.species)!.element).name} egg in a nest`}>
                <EggPic species={e.species} size={70} />
                <ElementBadge element={SPECIES_BY_ID.get(e.species)!.element} small />
                <small>{e.from}</small>
              </button>
            ))}
          </div>
          {save.nests.slice(0, count).every((n) => n) && <p className="ldi-note">All nests are busy. Hatch an egg to make space{level < 3 ? ', or upgrade the Hatchery for more nests' : ''}!</p>}
        </div>
      )}
      {level >= 1 ? (
        <div className="ldi-box">
          <h3 className="ldi-box__title">Find a new egg</h3>
          <p className="ldi-box__text">Choose an element. New eggs always try to bring a dragon you haven't met yet!</p>
          <div className="ldi-elpick">
            {ELEMENTS.filter((e) => elements.includes(e.id)).map((e) => (
              <button key={e.id} type="button" className={`ldi-elchip${chosen === e.id ? ' is-on' : ''}`} style={{ background: e.colors.main, borderColor: e.colors.dark, color: elementInk(e.id), textShadow: elementInk(e.id) === '#fff' ? undefined : 'none' }} onClick={() => setEl(e.id)} aria-pressed={chosen === e.id}>
                {e.name}
              </button>
            ))}
          </div>
          {chosen && (
            <div className="ldi-row ldi-row--space">
              <CostList cost={cost} have={save.res} />
              <Btn kind="gold" icon="sparkle" onClick={() => onFind(chosen)}>
                Find egg
              </Btn>
            </div>
          )}
          {level >= 3 && <p className="ldi-hint">Your grand Hatchery can now find Rare and Epic eggs too!</p>}
        </div>
      ) : (
        <p className="ldi-note">Restore the Old Hatchery to look for new eggs.</p>
      )}
      {upgrade}
    </Panel>
  );
}

// =================================================================================================
// The hatching scene
// =================================================================================================

type Phase = 'care' | 'burst' | 'reveal';

const STEPS: Record<L.HatchStep, { title: string; text: string; label: string; short: string }> = {
  warm: { title: 'Keep the egg warm', text: 'Hold your finger on the egg.', label: 'Hold the egg to warm it', short: 'Warm it' },
  turn: { title: 'Now turn it gently', text: 'Rock the egg from side to side.', label: 'Rock the egg from side to side', short: 'Turn it' },
  sing: { title: 'Sing to your egg', text: 'Tap the three notes. Something is listening...', label: 'The egg is listening', short: 'Sing to it' },
};
/** Points per moment of holding, per 30 px of rocking, and for a single tap (so every step also works with taps). */
const HOLD_POINTS = 1.3;
const ROCK_POINTS = 0.9;
const TAP_POINTS = 3;

export function HatchScene({
  save,
  nest,
  calm,
  onTend,
  onRest,
  onNote,
  onHatch,
  onDone,
  onClose,
  hatched,
  isNew,
}: {
  save: LdiSave;
  nest: number;
  calm: boolean;
  /** A little care for the egg (fills the current step). */
  onTend: (points: number) => void;
  /** The finger lifted: a good moment to save. */
  onRest: () => void;
  onNote: (i: number) => void;
  /** Called once warmth is full: hatch it (save immediately). */
  onHatch: () => void;
  /** Reveal finished: go and name the dragon. */
  onDone: () => void;
  onClose: () => void;
  hatched: DragonState | null;
  isNew: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const n = save.nests[nest];
  const [phase, setPhase] = useState<Phase>(hatched ? 'reveal' : 'care');
  const species = useRef<SpeciesDef | null>(n ? SPECIES_BY_ID.get(n.egg.species)! : hatched ? SPECIES_BY_ID.get(hatched.species)! : null);
  const warmthRef = useRef(n?.warmth ?? 100);
  const wobble = useRef(0);
  const phaseAt = useRef(0);
  const tRef = useRef(0);
  const clock = useRef(performance.now());
  const hatchedRef = useRef(false);
  const alive = useRef(true);
  const paused = useContext(ArtPaused);
  const hold = useRef(0);
  const drag = useRef<{ x: number; moved: number } | null>(null);
  const angle = useRef(0);
  const step = L.hatchStep(n?.warmth ?? 100).step;
  const stepRef = useRef(step);
  stepRef.current = step;
  const tendRef = useRef(onTend);
  tendRef.current = onTend;
  // notes already sung before the egg was put down for a rest stay lit
  const [sung, setSung] = useState(() => {
    const done = Math.floor(((n?.warmth ?? 0) - 67) / 10.9);
    return [0, 1, 2].map((i) => i < done);
  });
  warmthRef.current = n?.warmth ?? warmthRef.current;

  useEffect(() => {
    if (phase === 'care' && warmthRef.current >= 99.9 && !hatchedRef.current) {
      hatchedRef.current = true;
      phaseAt.current = tRef.current;
      setPhase('burst');
      window.setTimeout(
        () => {
          // left in the middle of the big moment? The egg is saved, and hatches next time instead
          if (!alive.current) return;
          onHatch();
          phaseAt.current = tRef.current;
          setPhase('reveal');
        },
        calm ? 300 : 1300,
      );
    }
  });

  const tend = (points: number) => {
    wobble.current = Math.max(wobble.current, 0.35);
    tendRef.current(points / L.eggPatience(species.current?.id ?? ''));
  };
  const letGo = () => {
    window.clearInterval(hold.current);
    if (drag.current) onRest();
    drag.current = null;
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearInterval(hold.current);
    };
  }, []);
  // a finger that was holding the egg when the game paused isn't holding it any more
  useEffect(() => {
    if (paused) letGo();
  }, [paused]);

  const pointer = {
    down(e: React.PointerEvent<HTMLCanvasElement>) {
      if (phase !== 'care' || step === 'sing') return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic event */
      }
      drag.current = { x: e.clientX, moved: 0 };
      tend(TAP_POINTS);
      window.clearInterval(hold.current);
      if (step === 'warm')
        hold.current = window.setInterval(() => {
          if (stepRef.current === 'warm') tend(HOLD_POINTS);
          else letGo();
        }, 180);
    },
    move(e: React.PointerEvent<HTMLCanvasElement>) {
      const d = drag.current;
      if (!d || phase !== 'care' || stepRef.current !== 'turn') return;
      const dx = e.clientX - d.x;
      d.x = e.clientX;
      d.moved += Math.abs(dx);
      angle.current = Math.max(-0.45, Math.min(0.45, angle.current + dx * 0.006));
      if (d.moved > 30) {
        tend(ROCK_POINTS * Math.floor(d.moved / 30));
        d.moved %= 30;
      }
    },
  };
  const sing = (i: number) => {
    onNote(i);
    wobble.current = 0.6;
    if (phase !== 'care' || sung[i]) return;
    const next = sung.map((s, j) => s || j === i);
    setSung(next);
    tendRef.current(next.every(Boolean) ? 100 : 11);
  };

  useEffect(() => {
    const c = ref.current;
    const sp = species.current;
    if (!c || !sp) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = c.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    if (paused) return;
    let raf = 0;
    const start = clock.current;
    const el = elementOf(sp.element);
    const shards: { x: number; y: number; vx: number; vy: number; r: number; s: number }[] = [];
    const frame = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      tRef.current = t;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== Math.round(w * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, w, h);
      // once the info card appears (right side in landscape), the dragon moves left to make room
      const cx = phase === 'reveal' && w > h ? w * 0.34 : w / 2;
      const cy = h * 0.6;
      const unit = Math.min(w, h) / 260;
      // light rays
      const k = t - phaseAt.current;
      const burst = phase === 'burst' ? Math.min(1, k / 1.2) : phase === 'reveal' ? 1 : 0;
      const glow = Math.max(burst, warmthRef.current > 60 ? (warmthRef.current - 60) / 40 : 0);
      if (glow > 0) {
        ctx!.save();
        ctx!.translate(cx, cy - 40 * unit);
        for (let i = 0; i < 12; i++) {
          ctx!.rotate(Math.PI / 6 + (calm ? 0 : 0.003));
          ctx!.fillStyle = rgba(el.colors.glow, 0.12 * glow);
          ctx!.beginPath();
          ctx!.moveTo(0, 0);
          ctx!.lineTo(-30 * unit, -400 * unit);
          ctx!.lineTo(30 * unit, -400 * unit);
          ctx!.fill();
        }
        ctx!.restore();
      }
      // nest
      ctx!.save();
      ctx!.translate(cx, cy + 30 * unit);
      ctx!.scale(unit * 2.4, unit * 2.4);
      ctx!.fillStyle = '#A8763A';
      ctx!.beginPath();
      ctx!.ellipse(0, 0, 40, 14, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.strokeStyle = '#E8C07A';
      ctx!.lineWidth = 2;
      for (let i = -4; i <= 4; i++) {
        ctx!.beginPath();
        ctx!.moveTo(i * 8 - 8, -6 + Math.abs(i));
        ctx!.quadraticCurveTo(i * 8, 6, i * 8 + 8, -5 + Math.abs(i));
        ctx!.stroke();
      }
      ctx!.restore();

      if (phase !== 'reveal') {
        // the egg (shakes harder when bursting)
        ctx!.save();
        const shake = phase === 'burst' ? Math.sin(t * 60) * 6 * unit * (1 - burst * 0.5) : 0;
        ctx!.translate(cx + shake, cy + 58 * unit);
        ctx!.rotate(angle.current);
        ctx!.translate(0, -78 * unit);
        if (!drag.current) angle.current *= 0.92;
        const s = unit * 2.6 * (phase === 'burst' ? 1 + burst * 0.15 : 1);
        ctx!.scale(s, s);
        drawEgg(ctx!, sp.id, { t, warmth: phase === 'burst' ? 100 : warmthRef.current, wobble: Math.max(wobble.current, phase === 'burst' ? 0.8 : 0) });
        ctx!.restore();
        wobble.current = Math.max(0, wobble.current - 0.04);
      } else {
        if (!shards.length && !calm) {
          for (let i = 0; i < 14; i++) shards.push({ x: cx, y: cy - 30 * unit, vx: (Math.random() - 0.5) * 500 * unit / 2, vy: -Math.random() * 400 * unit / 2, r: Math.random() * 6, s: 6 + Math.random() * 8 });
        }
        for (const sh of shards) {
          sh.vy += 600 * unit * (1 / 60) / 2;
          sh.x += sh.vx / 60;
          sh.y += sh.vy / 60;
          sh.r += 0.1;
          ctx!.save();
          ctx!.translate(sh.x, sh.y);
          ctx!.rotate(sh.r);
          ctx!.fillStyle = el.colors.light;
          ctx!.beginPath();
          ctx!.moveTo(-sh.s * unit, 0);
          ctx!.lineTo(0, -sh.s * unit * 0.8);
          ctx!.lineTo(sh.s * unit, sh.s * unit * 0.4);
          ctx!.closePath();
          ctx!.fill();
          ctx!.restore();
        }
        // baby dragon pops up
        const pop = Math.min(1, k / 0.6);
        const bounce = 1 + Math.sin(pop * Math.PI) * 0.25;
        const unitD = (h * 0.42) / Math.max(90, dragonHeight(sp, 2) * dragonScale(sp, 2));
        ctx!.save();
        ctx!.translate(cx, cy + 12 * unit - (calm ? 0 : Math.abs(Math.sin(t * 3)) * 6 * unit));
        const ds = unitD * dragonScale(sp, 0) * 1.6 * bounce * (0.4 + 0.6 * pop);
        ctx!.scale(ds, ds);
        drawDragon(ctx!, sp, { t, stage: 0, happy: k < 2.5 ? 1 : 0.4, blink: t % 3 > 2.85 });
        ctx!.restore();
        // sparkles
        if (!calm) {
          for (let i = 0; i < 10; i++) {
            const a = t * 1.5 + i;
            const r = 110 * unit + Math.sin(t * 3 + i) * 10 * unit;
            const x = cx + Math.cos(a) * r;
            const y = cy - 40 * unit + Math.sin(a) * r * 0.5;
            const z = (2 + Math.sin(t * 6 + i) * 1.5) * unit;
            ctx!.fillStyle = '#FFF6C2';
            ctx!.beginPath();
            ctx!.moveTo(x, y - z * 2);
            ctx!.lineTo(x + z * 0.6, y);
            ctx!.lineTo(x, y + z * 2);
            ctx!.lineTo(x - z * 0.6, y);
            ctx!.fill();
          }
        }
      }
      if (phase === 'burst' && burst > 0.8) {
        ctx!.fillStyle = `rgba(255,252,235,${(burst - 0.8) * 5})`;
        ctx!.fillRect(0, 0, w, h);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, calm, paused]);

  const sp = species.current;
  if (!sp) return null;
  const el = elementOf(sp.element);
  const r = RARITY[sp.rarity];
  return (
    <div className="ldi-hatch" style={{ background: `radial-gradient(circle at 50% 55%, ${el.colors.light}, ${el.colors.dark})` }}>
      <canvas
        ref={ref}
        className="ldi-hatch__canvas"
        role={phase === 'care' && step !== 'sing' ? 'button' : 'img'}
        tabIndex={phase === 'care' && step !== 'sing' ? 0 : undefined}
        aria-label={phase === 'care' ? STEPS[step].label : `A baby ${sp.name}`}
        onPointerDown={pointer.down}
        onPointerMove={pointer.move}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDown={(e) => {
          if (phase !== 'care' || (e.key !== 'Enter' && e.key !== ' ')) return;
          e.preventDefault();
          tend(TAP_POINTS);
        }}
      />
      {phase === 'care' && (
        <>
          <div className="ldi-hatch__top" aria-live="polite">
            <h2>{STEPS[step].title}</h2>
            <p>{STEPS[step].text}</p>
          </div>
          {step === 'sing' && (
            <div className="ldi-hatch__notes">
              <Notes sung={sung} onNote={sing} />
            </div>
          )}
          <div className="ldi-hatch__bar">
            <ol className="ldi-hatch__steps">
              {L.HATCH_STEPS.map((s) => (
                <li key={s.step} className={step === s.step ? 'is-now' : (n?.warmth ?? 100) >= s.to ? 'is-done' : ''}>
                  {STEPS[s.step].short}
                </li>
              ))}
            </ol>
            <Bar value={n?.warmth ?? 100} max={100} color="#FF9A2E" label="Nearly hatched" />
          </div>
          <button type="button" className="ldi-round ldi-hatch__close" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </>
      )}
      {phase === 'reveal' && (
        <div className="ldi-hatch__card">
          {isNew && <span className="ldi-new">New dragon discovered!</span>}
          <h2>
            It's {article(sp.name)} {sp.name}!
          </h2>
          <div className="ldi-row ldi-row--center">
            <ElementBadge element={sp.element} />
            <span style={{ color: r.color }}>
              <Stars n={r.stars} color={r.color} /> {r.label}
            </span>
          </div>
          <p>{sp.text}</p>
          <Btn kind="gold" icon="pencil" onClick={onDone}>
            Give it a name
          </Btn>
        </div>
      )}
    </div>
  );
}

// =================================================================================================
// Letters-only naming keyboard
// =================================================================================================

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function NameKeyboard({ initial, ideas, onDone, title }: { initial: string; ideas: string[]; onDone: (name: string) => void; title: string }) {
  const [name, setName] = useState(initial);
  const add = (ch: string) => setName((n) => (n.length >= 12 ? n : n.length === 0 ? ch : n + ch.toLowerCase()));
  return (
    <div className="ldi-keyboard" role="dialog" aria-label={title}>
      <h2>{title}</h2>
      <div className="ldi-keyboard__name" aria-live="polite">
        {name || <span className="ldi-keyboard__ph">Type a name</span>}
        <span className="ldi-caret" />
      </div>
      <div className="ldi-keyboard__ideas">
        {ideas.map((i) => (
          <button key={i} type="button" className="ldi-idea" onClick={() => setName(i)}>
            {i}
          </button>
        ))}
      </div>
      <div className="ldi-keys">
        {ROWS.map((row) => (
          <div key={row} className="ldi-keys__row">
            {row.split('').map((ch) => (
              <button key={ch} type="button" className="ldi-key" onClick={() => add(ch)}>
                {ch}
              </button>
            ))}
          </div>
        ))}
        <div className="ldi-keys__row">
          <button type="button" className="ldi-key ldi-key--wide" onClick={() => setName((n) => (n.length < 12 && n && !n.endsWith(' ') ? `${n} ` : n))}>
            Space
          </button>
          <button type="button" className="ldi-key ldi-key--wide" onClick={() => setName((n) => n.slice(0, -1))} aria-label="Delete a letter">
            <Icon name="back" size={20} /> Delete
          </button>
          <button type="button" className="ldi-key ldi-key--go" disabled={!name.trim()} onClick={() => onDone(name.trim())}>
            <Icon name="check" size={20} /> Done
          </button>
        </div>
      </div>
    </div>
  );
}

