import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import type { Sound } from '../audio/Sound';
import { CLASSES } from '../data/classes';
import { SPECIES_BY_ID } from '../data/species';
import type { BattleResultSummary, BattleSetup, FighterSetup } from '../engine/battle';
import { loadoutFor } from '../engine/rules';
import { BattleRunner, type Button, type HudState } from '../render/BattleRunner';
import { Icon } from './icons';
import { Confirm } from './kit';
import { readSafeArea, Stick } from './Stick';

const initialHud = (species: string): HudState => ({ s1: null, s2: null, def: null, dodge: 0, fighting: false, charging: false, species, swap: null });

const KEYS = {
  one: { attack: 'Space', dodge: 'Shift', s1: 'Q', s2: 'E', def: 'R', swap: 'C' },
  left: { attack: 'Space', dodge: 'Shift', s1: 'Q', s2: 'E', def: 'R', swap: '' },
  right: { attack: 'Enter', dodge: 'L', s1: 'I', s2: 'O', def: 'P', swap: '' },
};

/**
 * The battle: a full-screen canvas with a floating joystick on the left and big buttons on the
 * right (attack, dodge and up to three abilities with cooldown rings). In a two-player match each
 * child gets a full set of controls on their own half. Keyboard works too.
 */
export function BattleScreen({
  setup,
  sound,
  paused,
  calm,
  playerName,
  names,
  hint,
  title,
  onDecided,
  onEnd,
  onLeave,
  onClose,
  leaveNote,
  onError,
}: {
  setup: BattleSetup;
  sound: Sound;
  paused: boolean;
  calm: boolean;
  playerName: string;
  names?: { buddy?: string; rival?: string };
  hint?: string;
  title: string;
  /** The battle is decided; the victory pose is still to come. */
  onDecided: (r: BattleResultSummary) => void;
  onEnd: (r: BattleResultSummary) => void;
  /** The child chose to leave; `soFar` is how it stood. */
  onLeave: (soFar?: BattleResultSummary) => void;
  /** The screen is going away for any reason, such as leaving through the hub. */
  onClose: (soFar: BattleResultSummary) => void;
  leaveNote?: string;
  onError: (e: unknown) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<BattleRunner | null>(null);
  const [huds, setHuds] = useState<HudState[]>(() => [setup.player, setup.rival ?? setup.player].map((f) => initialHud(f.species)));
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(!!hint);
  const cbRef = useRef({ onDecided, onEnd, onClose, onError });
  cbRef.current = { onDecided, onEnd, onClose, onError };

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let runner: BattleRunner;
    try {
      runner = new BattleRunner(canvas, setup, sound, { onHud: (h, i) => setHuds((prev) => prev.map((p, k) => (k === i ? h : p))), onDecided: (r) => cbRef.current.onDecided(r), onEnd: (r) => cbRef.current.onEnd(r), onError: (e) => cbRef.current.onError(e) }, playerName, { ...names });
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
      cbRef.current.onClose(runner.battle.summary(false));
      runner.destroy();
      runnerRef.current = null;
    };
    // the battle is created once per mount (the parent re-keys it for a new battle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => runnerRef.current?.setPaused(paused || leaving), [paused, leaving]);
  useEffect(() => runnerRef.current?.setCalm(calm), [calm]);
  const waiting = paused || leaving;
  useEffect(() => {
    // the hint waits too, so it's still there once "How to play" has been read
    if (!showHint || waiting) return;
    const t = window.setTimeout(() => setShowHint(false), 6000);
    return () => window.clearTimeout(t);
  }, [showHint, waiting]);

  const two = !!setup.rival;
  const active = setup.buddy?.species === huds[0].species ? setup.buddy : setup.player;
  return (
    <div ref={rootRef} className={`bb-battle${two ? ' bb-battle--two' : ''}`} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="bb-battle__canvas" aria-label={`Battle: ${title}`} role="img" />
      <div ref={probeRef} className="bb-safe-probe" aria-hidden="true" />
      <PlayerControls player={0} side={two ? 'left' : 'one'} bug={active} hud={huds[0]} runner={runnerRef} sound={sound} />
      {setup.rival && <PlayerControls player={1} side="right" bug={setup.rival} hud={huds[1]} runner={runnerRef} sound={sound} />}
      <button type="button" className="bb-leave" onClick={() => setLeaving(true)} aria-label="Leave battle">
        <Icon name="flag" size={18} />
      </button>
      {showHint && hint && (
        <div className="bb-hint" role="status">
          <Icon name="help" size={18} /> {hint}
        </div>
      )}
      {leaving && (
        <Confirm title="Leave this battle?" yes="Leave" no="Keep fighting" kind="danger" onYes={() => onLeave(runnerRef.current?.battle.summary(false))} onNo={() => setLeaving(false)}>
          <p>{leaveNote ?? "You won't lose anything you've already earned. You can come back any time."}</p>
        </Confirm>
      )}
    </div>
  );
}

function PlayerControls({ player, side, bug, hud, runner, sound }: { player: number; side: 'one' | 'left' | 'right'; bug: FighterSetup; hud: HudState; runner: RefObject<BattleRunner | null>; sound: Sound }) {
  const sp = SPECIES_BY_ID.get(bug.species)!;
  const lo = loadoutFor(sp, bug.level, bug.tree);
  const cls = CLASSES[sp.cls];
  const keys = KEYS[side];
  const fine = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;
  const who = side === 'one' ? '' : `Player ${player + 1}: `;

  const grab = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    sound.unlock();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* synthetic events */
    }
  };
  /** Buttons know when they're held, not just tapped: the cicada's song builds while you hold it. */
  const hold = (b: Button) => {
    const up = () => runner.current?.release(b, player);
    return {
      onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => {
        grab(e);
        runner.current?.press(b, player);
      },
      onPointerUp: up,
      onPointerCancel: up,
      onLostPointerCapture: up,
    };
  };
  const attackUp = () => runner.current?.setAttack(false, player);

  const ab = (key: 's1' | 's2' | 'def', slot: 'special1' | 'special2' | 'defense', pos: string) => {
    const a = lo[slot];
    if (!a) return null;
    const cd = hud[key] ?? 1;
    const ready = cd <= 0.001;
    return (
      <button
        type="button"
        className={`bb-ctl bb-ctl--ab bb-ctl--${pos}${ready ? ' is-ready' : ''}`}
        style={{ ['--cd' as string]: String(cd), ['--fx' as string]: sp.playable?.fxColor ?? cls.color }}
        {...hold(key)}
        aria-label={`${who}${a.name}${ready ? '' : ' (recharging)'}`}
      >
        <span className="bb-ctl__ring" />
        <Icon name={a.icon} size={30} />
        {a.kind === 'song' && <em className="bb-ctl__word">Hold</em>}
        {fine && <kbd>{keys[key]}</kbd>}
      </button>
    );
  };
  const swapReady = hud.swap !== null && hud.swap <= 0.001;

  return (
    <div className={`bb-player bb-player--${side}`}>
      <Stick
        label={side === 'one' ? 'Move your bug: drag anywhere on the left side, or use the arrow keys' : `${who}move your bug`}
        onTouch={() => sound.unlock()}
        onMove={(x, y) => runner.current?.setStick(x, y, player)}
      />
      <div className="bb-controls">
        {ab('s1', 'special1', 'a')}
        {ab('s2', 'special2', 'b')}
        {ab('def', 'defense', 'c')}
        {hud.swap !== null && (
          <button type="button" className={`bb-ctl bb-ctl--ab bb-ctl--swap${swapReady ? ' is-ready' : ''}`} style={{ ['--cd' as string]: String(hud.swap), ['--fx' as string]: '#E8A020' }} {...hold('swap')} aria-label={`Swap bugs${swapReady ? '' : ' (recharging)'}`}>
            <span className="bb-ctl__ring" />
            <Icon name="counter" size={28} />
            <em className="bb-ctl__word">Swap</em>
            {fine && <kbd>{keys.swap}</kbd>}
          </button>
        )}
        <button type="button" className={`bb-ctl bb-ctl--dodge${hud.dodge <= 0.001 ? ' is-ready' : ''}`} style={{ ['--cd' as string]: String(hud.dodge) }} {...hold('dodge')} aria-label={`${who}${cls.dodge.kind === 'guard' ? 'Brace' : 'Dodge'}`}>
          <span className="bb-ctl__ring" />
          <Icon name={cls.dodge.kind === 'guard' ? 'shell' : 'dash'} size={28} />
          {fine && <kbd>{keys.dodge}</kbd>}
        </button>
        <button
          type="button"
          className={`bb-ctl bb-ctl--attack${hud.charging ? ' is-charging' : ''}`}
          onPointerDown={(e) => {
            grab(e);
            runner.current?.setAttack(true, player);
          }}
          onPointerUp={attackUp}
          onPointerCancel={attackUp}
          onLostPointerCapture={attackUp}
          aria-label={`${who}Attack (hold for a heavy attack)`}
        >
          <Icon name={cls.icon} size={44} />
          <span>{fine ? keys.attack : 'Hold = heavy'}</span>
        </button>
      </div>
    </div>
  );
}
