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
  onEnd,
  onLeave,
  onError,
}: {
  setup: DerbySetup;
  look?: Look;
  sound: Sound;
  paused: boolean;
  calm: boolean;
  onEnd: (r: DerbyResult[]) => void;
  onLeave: () => void;
  onError: (e: unknown) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<DerbyRunner | null>(null);
  const [hud, setHud] = useState<DerbyHud>({ push: 0, racing: false });
  const [leaving, setLeaving] = useState(false);
  const [hint, setHint] = useState(true);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    let runner: DerbyRunner;
    try {
      runner = new DerbyRunner(canvas, setup, look, sound, { onHud: setHud, onEnd: (r) => endRef.current(r) });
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
    const t = window.setTimeout(() => setHint(false), 7000);
    return () => {
      window.clearTimeout(t);
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      runner.destroy();
      runnerRef.current = null;
    };
    // one race per mount (the parent re-keys it for a new race)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => runnerRef.current?.setPaused(paused || leaving), [paused, leaving]);
  useEffect(() => runnerRef.current?.setCalm(calm), [calm]);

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
        <Confirm title="Leave this race?" yes="Leave" no="Keep rolling" kind="danger" onYes={onLeave} onNo={() => setLeaving(false)}>
          <p>You won't lose anything you've already earned.</p>
        </Confirm>
      )}
    </div>
  );
}
