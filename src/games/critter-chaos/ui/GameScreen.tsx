import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import type { Sound } from '../audio/Sound';
import { MAX_ABILITY_LEVEL } from '../data/abilities';
import { bossById, type BossId } from '../data/creatures';
import { worldById } from '../data/worlds';
import { ABILITY_SLOTS, type Build } from '../engine/build';
import { needXp, type Modal, type RunConfig, type Sim } from '../engine/sim';
import { clock, newLedger, type CritterSave, type Ledger, type Settings } from '../progress/save';
import { Runner, type RunnerCallbacks } from '../render/Runner';
import { AbilityIcon, CoinIcon, CreatureArt, PassiveIcon } from './art';
import { Icon, Pips, Round } from './kit';
import { ChestPanel, LevelUpPanel, RunPanel, PerkPanel } from './Panels';

/**
 * The run itself: a canvas, a thumb-stick that appears wherever you touch, and a heads-up display.
 * The display is written straight to the page ten times a second; React only renders when a panel
 * opens or the build changes.
 */
export function GameScreen({
  cfg,
  save,
  sound,
  paused,
  calm,
  demo,
  onBank,
  onEnd,
  onSettings,
  hubSound,
  onError,
}: {
  cfg: RunConfig;
  save: CritterSave;
  sound: Sound;
  paused: boolean;
  calm: boolean;
  /** Show the "how to move" hint. */
  demo: boolean;
  onBank: (sim: Sim, ledger: Ledger) => void;
  onEnd: (sim: Sim, ledger: Ledger) => void;
  onSettings: (p: Partial<Settings>) => void;
  hubSound: { sfx: boolean; music: boolean };
  onError: (e: unknown) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const ledger = useRef<Ledger>(newLedger());
  const [modal, setModal] = useState<Modal | null>(null);
  const [menu, setMenu] = useState(false);
  const [build, setBuild] = useState<Build | null>(null);
  const [ready, setReady] = useState(0);
  const [warn, setWarn] = useState<BossId | null>(null);
  const [intro, setIntro] = useState<BossId | null>(null);
  const [note, setNote] = useState<{ text: string; kind: string; n: number } | null>(null);
  const [hint, setHint] = useState(demo);
  const cbs = useRef({ onBank, onEnd });
  cbs.current = { onBank, onEnd };

  // ---- Heads-up display, written directly -------------------------------------------------------
  const xpRef = useRef<HTMLElement>(null);
  const levelRef = useRef<HTMLElement>(null);
  const timeRef = useRef<HTMLElement>(null);
  const popsRef = useRef<HTMLElement>(null);
  const coinsRef = useRef<HTMLElement>(null);
  const livesRef = useRef<HTMLElement>(null);
  const hpRef = useRef<HTMLElement>(null);
  const hpTextRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLElement>(null);
  const bossHpRef = useRef<HTMLElement>(null);
  const [boss, setBoss] = useState<BossId | null>(null);
  const bossNow = useRef<BossId | null>(null);

  const paintHud = useCallback((sim: Sim) => {
    const p = sim.player;
    if (Math.hypot(p.x, p.y) > 260) setHint(false);
    const text = (r: RefObject<HTMLElement | null>, v: string) => {
      if (r.current && r.current.textContent !== v) r.current.textContent = v;
    };
    const bar = (r: RefObject<HTMLElement | null>, k: number) => {
      if (r.current) r.current.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`;
    };
    setReady(sim.readyToEvolve());
    bar(xpRef, p.xp / needXp(p.level));
    text(levelRef, String(p.level));
    text(timeRef, clock(sim.t));
    text(popsRef, sim.pops.toLocaleString('en'));
    text(coinsRef, String(sim.coins));
    text(livesRef, '♥'.repeat(p.revives));
    const hp = p.hp / sim.stats.maxHp;
    bar(hpRef, hp);
    if (hpRef.current) hpRef.current.style.background = hp > 0.5 ? '#4fdc6a' : hp > 0.25 ? '#ffb83c' : '#ff5a6a';
    text(hpTextRef, String(Math.ceil(p.hp)));
    if (trackRef.current) trackRef.current.style.left = `${Math.min(100, (sim.t / (sim.world.minutes * 60)) * 100).toFixed(1)}%`;
    const b = sim.boss();
    const id = b?.boss?.id ?? null;
    if (id !== bossNow.current) {
      bossNow.current = id;
      setBoss(id);
    }
    if (b) bar(bossHpRef, b.hp / b.maxHp);
  }, []);

  // ---- The thumb-stick ------------------------------------------------------------------------------
  const stick = useRef<{ id: number; x: number; y: number } | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const letGo = useCallback(() => {
    stick.current = null;
    runner.current?.setStick(0, 0);
    runner.current?.setTarget(null);
    setKnob(null);
  }, []);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (f: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.delete(t);
        f();
      }, ms);
      timers.add(t);
    };
    let noteN = 0;
    const cb: RunnerCallbacks = {
      onModal: (m) => {
        letGo();
        setModal(m);
      },
      onHud: paintHud,
      onBuild: (sim) => {
        setBuild({ abilities: sim.build.abilities.map((a) => ({ ...a })), passives: sim.build.passives.map((p) => ({ ...p })) });
        setReady(sim.readyToEvolve());
      },
      onBossWarn: (id) => {
        setWarn(id);
        later(() => setWarn(null), 2600);
      },
      onBossIn: (id) => {
        setWarn(null);
        setIntro(id);
        later(() => setIntro(null), 2000);
      },
      onNote: (kind, text) => {
        const n = ++noteN;
        setNote({ kind, text, n });
        later(() => setNote((x) => (x?.n === n ? null : x)), kind === 'evoReady' ? 4000 : 2400);
      },
      onBank: () => {
        if (runner.current) cbs.current.onBank(runner.current.sim, ledger.current);
      },
      onEnd: (sim) => {
        // save straight away, then let the moment sink in before changing screens
        cbs.current.onBank(sim, ledger.current);
        later(() => cbs.current.onEnd(sim, ledger.current), sim.result === 'victory' ? 500 : 1700);
      },
    };
    let r: Runner;
    try {
      r = new Runner(canvas, cfg, sound, cb);
    } catch (e) {
      onError(e);
      return;
    }
    runner.current = r;
    ledger.current = newLedger();
    cb.onBuild(r.sim);
    paintHud(r.sim);
    const fit = () => {
      const b = root.getBoundingClientRect();
      r.resize(b.width, b.height, window.devicePixelRatio || 1);
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(root);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__critter = r;
    return () => {
      ro?.disconnect();
      timers.forEach(clearTimeout);
      // the phone's Back button leaves without a pause first
      cbs.current.onBank(r.sim, ledger.current);
      r.destroy();
      runner.current = null;
      if (import.meta.env.DEV) delete (window as unknown as Record<string, unknown>).__critter;
    };
    // one run per mount: the parent gives each run its own key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const me = save.critters[cfg.critter];
  useLayoutEffect(() => {
    if (runner.current) runner.current.look = { hat: me.hat, outfit: me.outfit };
  }, [me.hat, me.outfit]);
  const { shake, numbers, quality, control } = save.settings;
  useLayoutEffect(() => runner.current?.setOptions({ calm, shake, numbers, quality }), [calm, shake, numbers, quality]);
  useEffect(() => {
    const stop = paused || menu;
    runner.current?.setPaused(stop);
    if (!stop) return;
    letGo();
    // leaving always goes through a pause, so this is the moment to save
    if (runner.current) cbs.current.onBank(runner.current.sim, ledger.current);
  }, [paused, menu, letGo]);

  // Escape opens "My stuff" (and the panel itself closes on Escape)
  const still = paused || menu || !!modal;
  const stillRef = useRef(still);
  stillRef.current = still;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !stillRef.current) setMenu(true);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const R = 58;
  const spot = (e: RPointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    sound.unlock();
    if (hint) setHint(false);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic events */
    }
    grab(e);
  };
  const grab = (e: RPointerEvent<HTMLDivElement>) => {
    // a new touch always takes over, so a missed "finger up" can never leave the stick stuck
    const { x, y } = spot(e);
    stick.current = { id: e.pointerId, x, y };
    if (control === 'touch') runner.current?.setTarget({ x, y });
    else {
      runner.current?.setStick(0, 0);
      setKnob({ x, y });
    }
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (!s && e.buttons > 0 && !still) {
      // a panel closed while this finger stayed down: carry on steering from here
      grab(e);
      return;
    }
    if (!s || s.id !== e.pointerId) return;
    const { x, y } = spot(e);
    if (control === 'touch') {
      runner.current?.setTarget({ x, y });
      return;
    }
    let dx = x - s.x;
    let dy = y - s.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      // the stick follows a thumb that wanders off, so turning round is always quick
      s.x += (dx / d) * (d - R);
      s.y += (dy / d) * (d - R);
      dx = (dx / d) * R;
      dy = (dy / d) * R;
      if (knobRef.current) {
        knobRef.current.style.left = `${s.x}px`;
        knobRef.current.style.top = `${s.y}px`;
      }
    }
    const k = d < 7 ? 0 : Math.min(1, (d - 7) / (R * 0.55));
    const l = Math.hypot(dx, dy) || 1;
    runner.current?.setStick((dx / l) * k, (dy / l) * k);
    const dot = knobRef.current?.firstElementChild as HTMLElement | null;
    if (dot) dot.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    if (stick.current?.id === e.pointerId) letGo();
  };

  const world = worldById(cfg.world);
  const sim = runner.current?.sim;
  return (
    <div ref={rootRef} className="cc-game" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="cc-game__canvas" role="img" aria-label={world.name} />
      <div className="cc-touch" role="application" aria-label="Move: drag anywhere, or use the arrow keys" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
        {knob ? (
          <div ref={knobRef} className="cc-stick" style={{ left: knob.x, top: knob.y }}>
            <i />
          </div>
        ) : (
          control === 'stick' && (
            <div className="cc-stick cc-stick--idle" aria-hidden="true">
              <i />
            </div>
          )
        )}
      </div>

      <div className="cc-hud">
        <div className="cc-hud__xp" aria-hidden="true">
          <i ref={xpRef} />
          <span>
            Level <b ref={levelRef}>1</b>
          </span>
        </div>
        <div className="cc-hud__left">
          <div className="cc-hud__hp" role="img" aria-label="Health">
            <span className="cc-hud__heart">♥</span>
            <span className="cc-hud__bar">
              <i ref={hpRef} />
              <b ref={hpTextRef} />
            </span>
            <span className="cc-hud__lives" ref={livesRef} />
          </div>
          <div className="cc-hud__items" aria-hidden="true">
            {build?.abilities.map((a) => (
              <span key={a.id} className={`cc-slot${a.evolved ? ' is-evo' : ''}`}>
                <AbilityIcon id={a.id} evolved={a.evolved} size={34} />
                {!a.evolved && <Pips n={a.level} of={MAX_ABILITY_LEVEL} />}
              </span>
            ))}
            {Array.from({ length: ABILITY_SLOTS - (build?.abilities.length ?? 0) }, (_, i) => (
              <span key={i} className="cc-slot is-empty" />
            ))}
          </div>
          <div className="cc-hud__items cc-hud__items--small" aria-hidden="true">
            {build?.passives.map((p) => (
              <span key={p.id} className="cc-slot">
                <PassiveIcon id={p.id} size={24} />
              </span>
            ))}
          </div>
        </div>
        <div className="cc-hud__mid">
          <b className="cc-hud__time" ref={timeRef}>
            0:00
          </b>
          {boss ? (
            <div className="cc-bossbar" role="status" aria-label={`Boss: ${bossById(boss).name}`}>
              <CreatureArt id={boss} size={42} />
              <div>
                <b>{bossById(boss).name}</b>
                <span>
                  <i ref={bossHpRef} />
                </span>
              </div>
            </div>
          ) : (
            cfg.mode === 'adventure' && (
              <div className="cc-track" aria-hidden="true">
                <i ref={trackRef} />
                {world.bosses.map((b) => (
                  <span key={b.id} style={{ left: `${(b.at / world.minutes) * 100}%` }}>
                    <CreatureArt id={b.id} size={26} dark={save.book[b.id] === undefined} />
                  </span>
                ))}
              </div>
            )
          )}
        </div>
        <div className="cc-hud__right">
          <span className="cc-chip">
            <Icon name="pop" size={18} />
            <b ref={popsRef}>0</b>
          </span>
          <span className="cc-chip">
            <CoinIcon size={20} />
            <b ref={coinsRef}>0</b>
          </span>
          <Round icon="bag" label="My stuff" onClick={() => setMenu(true)} className={ready ? 'is-glow' : ''} />
        </div>
      </div>

      {warn && (
        <div className="cc-warn" role="alert">
          <span>Big one coming!</span>
        </div>
      )}
      {intro && (
        <div className="cc-intro" role="alert">
          <CreatureArt id={intro} size={190} />
          <div>
            <b>{bossById(intro).name}</b>
            <span>{bossById(intro).title}</span>
          </div>
        </div>
      )}
      {note && !modal && !intro && (
        <div key={note.n} className={`cc-note cc-note--${note.kind}`} role="status">
          {note.text}
        </div>
      )}
      {hint && !modal && (
        <div className="cc-hint" role="status">
          <span className="cc-hint__thumb" aria-hidden="true" />
          <b>Drag anywhere to run!</b>
          <small>You attack all by yourself. Grab the stars!</small>
        </div>
      )}

      {modal?.type === 'level' && sim && !menu && (
        <LevelUpPanel
          key={`${modal.level}:${modal.cards.map((c) => ('id' in c ? c.id : c.kind)).join()}`}
          level={modal.level}
          cards={modal.cards}
          build={sim.build}
          known={save.evolutions}
          shuffles={sim.shuffles}
          frozen={paused}
          onPick={(i) => {
            sound.play('card');
            runner.current?.choose(i);
          }}
          onShuffle={() => {
            sound.play('shuffle');
            runner.current?.shuffle();
          }}
        />
      )}
      {modal?.type === 'perk' && !menu && (
        <PerkPanel
          key={modal.perks.join()}
          perks={modal.perks}
          frozen={paused}
          onPick={(i) => {
            sound.play('card');
            runner.current?.choose(i);
          }}
        />
      )}
      {modal?.type === 'chest' && sim && !menu && <ChestPanel key={`chest${sim.tick}:${sim.coins}`} reward={modal.reward} tier={modal.tier} sound={sound} calm={calm} onDone={() => runner.current?.closeChest()} />}
      {menu && build && (
        <RunPanel
          build={build}
          perks={sim?.perks ?? []}
          ready={ready > 0}
          known={save.evolutions}
          settings={save.settings}
          hubSound={hubSound}
          onSettings={onSettings}
          onClose={() => {
            sound.play('tap');
            setMenu(false);
          }}
          onQuit={() => {
            if (runner.current) cbs.current.onEnd(runner.current.sim, ledger.current);
          }}
        />
      )}
    </div>
  );
}
