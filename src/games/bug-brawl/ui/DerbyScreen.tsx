import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Sound } from '../audio/Sound';
import type { Look } from '../data/cosmetics';
import type { DerbyResult, DerbySetup } from '../engine/derby';
import { DerbyRunner, type DerbyHud } from '../render/DerbyRunner';
import { Icon } from './icons';
import { Confirm } from './kit';
import { readSafeArea, Stick } from './Stick';

/** Dung Ball Derby: steer with a thumb on the left, push with the big button on the right. */
export function DerbyScreen({
  setup,
  look,
  sound,
  paused,
  calm,
  onDecided,
  onEnd,
  onLeave,
  onClose,
  onError,
}: {
  setup: DerbySetup;
  look?: Look;
  sound: Sound;
  paused: boolean;
  calm: boolean;
  /** The scores are in; the celebration is still to come. */
  onDecided: (r: DerbyResult[]) => void;
  onEnd: (r: DerbyResult[]) => void;
  /** The child chose to leave; with the scores if their ball is already over the line. */
  onLeave: (scores?: DerbyResult[]) => void;
  /** The screen is going away after the child's ball crossed the line. */
  onClose: (r: DerbyResult[]) => void;
  onError: (e: unknown) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<DerbyRunner | null>(null);
  const [hud, setHud] = useState<DerbyHud>({ push: 0, racing: false });
  const [leaving, setLeaving] = useState(false);
  const [hint, setHint] = useState(true);
  const cbRef = useRef({ onDecided, onEnd, onClose, onError });
  cbRef.current = { onDecided, onEnd, onClose, onError };

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let runner: DerbyRunner;
    try {
      runner = new DerbyRunner(canvas, setup, look, sound, { onHud: setHud, onDecided: (r) => cbRef.current.onDecided(r), onEnd: (r) => cbRef.current.onEnd(r), onError: (e) => cbRef.current.onError(e) });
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
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__bugDerby = runner;
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      const scores = scoresOf(runner);
      if (scores) cbRef.current.onClose(scores);
      runner.destroy();
      runnerRef.current = null;
    };
    // one race per mount (the parent re-keys it for a new race)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => runnerRef.current?.setPaused(paused || leaving), [paused, leaving]);
  useEffect(() => runnerRef.current?.setCalm(calm), [calm]);
  const waiting = paused || leaving;
  useEffect(() => {
    if (!hint || waiting) return;
    const t = window.setTimeout(() => setHint(false), 7000);
    return () => window.clearTimeout(t);
  }, [hint, waiting]);

  const ready = hud.push <= 0.001;
  return (
    <div ref={rootRef} className="bb-battle" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvasRef} className="bb-battle__canvas" aria-label="Dung Ball Derby" role="img" />
      <div ref={probeRef} className="bb-safe-probe" aria-hidden="true" />
      <Stick label="Steer your ball: drag up and down on the left side, or use the arrow keys" onTouch={() => sound.unlock()} onMove={(x, y) => runnerRef.current?.setStick(x, y)} />
      <div className="bb-controls">
        <button
          type="button"
          className={`bb-ctl bb-ctl--attack bb-ctl--push${ready ? ' is-ready' : ''}`}
          style={{ ['--cd' as string]: String(hud.push) }}
          onPointerDown={(e) => {
            e.preventDefault();
            sound.unlock();
            runnerRef.current?.push();
          }}
          aria-label={ready ? 'Push!' : 'Push (recharging)'}
        >
          <i className="bb-ctl__ring" />
          <Icon name="dash" size={44} />
          <span>Push!</span>
        </button>
      </div>
      <button type="button" className="bb-leave" onClick={() => setLeaving(true)} aria-label="Leave the race">
        <Icon name="flag" size={18} />
      </button>
      {hint && (
        <div className="bb-hint" role="status">
          <Icon name="help" size={18} /> Roll over clumps to grow your ball. A big ball scores more, but rolls slower!
        </div>
      )}
      {leaving && (
        <Confirm title="Leave this race?" yes="Leave" no="Keep rolling" kind="danger" onYes={() => onLeave(scoresOf(runnerRef.current))} onNo={() => setLeaving(false)}>
          <p>You won't lose anything you've already earned.</p>
        </Confirm>
      )}
    </div>
  );
}

const scoresOf = (r: DerbyRunner | null) => (r && r.derby.player.finish !== null ? r.derby.results() : undefined);
