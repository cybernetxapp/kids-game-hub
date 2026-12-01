import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Sound } from '../audio/Sound';
import { CLASSES } from '../data/classes';
import { SPECIES_BY_ID } from '../data/species';
import type { BattleResultSummary, BattleSetup } from '../engine/battle';
import { loadoutFor } from '../engine/rules';
import { BattleRunner, type HudState } from '../render/BattleRunner';
import { Icon } from './icons';
import { Confirm } from './kit';

function readSafeArea(probe: HTMLElement | null) {
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}

const INITIAL_HUD: HudState = { s1: null, s2: null, def: null, dodge: 0, fighting: false, charging: false };

/**
 * The battle: a full-screen canvas with a floating joystick on the left and big buttons on the
 * right (attack, dodge and up to three abilities with cooldown rings). Keyboard works too:
 * WASD/arrows, Space, Q, E, R and Shift.
 */
export function BattleScreen({
  setup,
  sound,
  paused,
  calm,
  playerName,
  hint,
  title,
  onEnd,
  onLeave,
  onError,
}: {
  setup: BattleSetup;
  sound: Sound;
  paused: boolean;
  calm: boolean;
  playerName: string;
  hint?: string;
  title: string;
  onEnd: (r: BattleResultSummary) => void;
  onLeave: () => void;
  onError: (e: unknown) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<BattleRunner | null>(null);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(!!hint);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const sp = SPECIES_BY_ID.get(setup.player.species)!;
  const lo = loadoutFor(sp, setup.player.level, setup.player.tree);
  const cls = CLASSES[sp.cls];
  const fine = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let runner: BattleRunner;
    try {
      runner = new BattleRunner(canvas, setup, sound, { onHud: setHud, onEnd: (r) => endRef.current(r) }, playerName);
    } catch (e) {
      onError(e);
      return;
    }
    runnerRef.current = runner;
    const fit = () => {
      const rect = root.getBoundingClientRect();
      runner.resize(rect.width, rect.height, window.devicePixelRatio || 1, readSafeArea(probeRef.current));
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(root);
    window.addEventListener('resize', fit);
    if (import.meta.env.DEV) {
      const w = window as unknown as Record<string, unknown>;
      w.__bugBattle = runner;
    }
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      runner.destroy();
      runnerRef.current = null;
    };
    // the battle is created once per mount (the parent re-keys it for a new battle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => runnerRef.current?.setPaused(paused || leaving), [paused, leaving]);
  useEffect(() => runnerRef.current?.setCalm(calm), [calm]);
  useEffect(() => {
    if (!showHint) return;
    const t = window.setTimeout(() => setShowHint(false), 6000);
    return () => window.clearTimeout(t);
  }, [showHint]);

  // ---- Floating joystick ------------------------------------------------------------------------
  const stick = useRef<{ id: number; x: number; y: number } | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const R = 56;
  const onStickDown = (e: RPointerEvent<HTMLDivElement>) => {
    // a new touch always takes over, so a missed "finger up" can never leave the stick stuck
    sound.unlock();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic events */
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    stick.current = { id: e.pointerId, x, y };
    setKnob({ x, y, dx: 0, dy: 0 });
  };
  const onStickMove = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (!s || s.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let dx = e.clientX - rect.left - s.x;
    let dy = e.clientY - rect.top - s.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    const dead = 8;
    const k = d < dead ? 0 : Math.min(1, (d - dead) / (R - dead));
    runnerRef.current?.setStick(d > 0 ? (dx / Math.max(1, Math.hypot(dx, dy))) * k : 0, d > 0 ? (dy / Math.max(1, Math.hypot(dx, dy))) * k : 0);
    setKnob({ x: s.x, y: s.y, dx, dy });
  };
  const onStickUp = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (!s || s.id !== e.pointerId) return;
    stick.current = null;
    runnerRef.current?.setStick(0, 0);
    setKnob(null);
  };

  const press = (b: 'dodge' | 's1' | 's2' | 'def') => (e: RPointerEvent) => {
    e.preventDefault();
    sound.unlock();
    runnerRef.current?.press(b);
  };
  const attackDown = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    sound.unlock();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic events */
    }
    runnerRef.current?.setAttack(true);
  };
  const attackUp = () => runnerRef.current?.setAttack(false);

  const ab = (key: 's1' | 's2' | 'def', slot: 'special1' | 'special2' | 'defense', keyHint: string, pos: string) => {
    const a = lo[slot];
    if (!a) return null;
    const cd = hud[key] ?? 1;
    const ready = cd <= 0.001;
    return (
      <button
        type="button"
        className={`bb-ctl bb-ctl--ab bb-ctl--${pos}${ready ? ' is-ready' : ''}`}
        style={{ ['--cd' as string]: String(cd), ['--fx' as string]: sp.playable?.fxColor ?? cls.color }}
        onPointerDown={press(key)}
        aria-label={`${a.name}${ready ? '' : ' (recharging)'}`}
      >
        <span className="bb-ctl__ring" />
        <Icon name={a.icon} size={30} />
        {fine && <kbd>{keyHint}</kbd>}
      </button>
    );
  };

  return (
    <div ref={rootRef} className="bb-battle" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="bb-battle__canvas" aria-label={`Battle: ${title}`} role="img" />
      <div ref={probeRef} className="bb-safe-probe" aria-hidden="true" />
      <div className="bb-stickzone" role="application" aria-label="Move your bug: drag anywhere on the left side, or use the arrow keys" onPointerDown={onStickDown} onPointerMove={onStickMove} onPointerUp={onStickUp} onPointerCancel={onStickUp} onLostPointerCapture={onStickUp}>
        {knob ? (
          <div className="bb-stick" style={{ left: knob.x, top: knob.y }}>
            <div className="bb-stick__knob" style={{ transform: `translate(${knob.dx}px, ${knob.dy}px)` }} />
          </div>
        ) : (
          <div className="bb-stick bb-stick--idle" aria-hidden="true">
            <div className="bb-stick__knob" />
          </div>
        )}
      </div>
      <div className="bb-controls">
        {ab('s1', 'special1', 'Q', 'a')}
        {ab('s2', 'special2', 'E', 'b')}
        {ab('def', 'defense', 'R', 'c')}
        <button type="button" className={`bb-ctl bb-ctl--dodge${hud.dodge <= 0.001 ? ' is-ready' : ''}`} style={{ ['--cd' as string]: String(hud.dodge) }} onPointerDown={press('dodge')} aria-label={cls.dodge.kind === 'guard' ? 'Brace' : 'Dodge'}>
          <span className="bb-ctl__ring" />
          <Icon name={cls.dodge.kind === 'guard' ? 'shell' : 'dash'} size={28} />
          {fine && <kbd>Shift</kbd>}
        </button>
        <button type="button" className={`bb-ctl bb-ctl--attack${hud.charging ? ' is-charging' : ''}`} onPointerDown={attackDown} onPointerUp={attackUp} onPointerCancel={attackUp} onLostPointerCapture={attackUp} aria-label="Attack (hold for a heavy attack)">
          <Icon name={cls.icon} size={44} />
          <span>{fine ? 'Space' : 'Hold = heavy'}</span>
        </button>
      </div>
      <button type="button" className="bb-leave" onClick={() => setLeaving(true)} aria-label="Leave battle">
        <Icon name="flag" size={18} />
      </button>
      {showHint && hint && (
        <div className="bb-hint" role="status">
          <Icon name="help" size={18} /> {hint}
        </div>
      )}
      {leaving && (
        <Confirm title="Leave this battle?" yes="Leave" no="Keep fighting" kind="danger" onYes={onLeave} onNo={() => setLeaving(false)}>
          <p>You won't lose anything you've already earned. You can come back any time.</p>
        </Confirm>
      )}
    </div>
  );
}
