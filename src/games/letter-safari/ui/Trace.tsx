import { useEffect, useMemo, useRef, useState } from 'react';
import { line, type SafariAudio } from '../audio/voice';
import { letter as getLetter } from '../data/letters';
import { strokeArrows, strokePath, TOLERANCE, TraceTracker, type Pt } from '../engine/trace';
import { praiseLine, type ActivityProps } from './activities';
import { Icon, Replay, Sparkles, useAlive } from './kit';

/**
 * E: Letter tracing.
 *
 * The letter is drawn as a wide, friendly "road" with a dotted centre line, numbered green start
 * dots and arrows showing the direction of each stroke. A glowing guide demonstrates a stroke
 * (every stroke on Beginner, the first on Standard, on request on Challenge). The child's finger
 * paints the road as it moves along it; wandering off just pauses, lifting the finger keeps what
 * has been done, and there is no way to fail.
 */

const STROKE_COLOURS = ['#FF7043', '#42A5F5', '#66BB6A', '#AB47BC'];

export function Trace({ q, audio, difficulty, onDone }: ActivityProps<'trace'>) {
  const l = getLetter(q.letter);
  const strokes = q.letterCase === 'upper' ? l.trace.upper : l.trace.lower;
  const tracker = useMemo(() => new TraceTracker(strokes, TOLERANCE[difficulty]), [strokes, difficulty]);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  const svgRef = useRef<SVGSVGElement>(null);
  const [demo, setDemo] = useState<Pt | null>(null);
  const [usedHelp, setUsedHelp] = useState(false);
  const [finished, setFinished] = useState(false);
  const demoTimer = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const alive = useAlive();
  /** The finger doing the tracing. Others (a resting palm, a helping hand) are ignored. */
  const finger = useRef<number | null>(null);

  const promptParts = [line('trace'), `name-${l.id}`];

  // Demonstrate a stroke by moving a glowing dot along it.
  function demonstrate(strokeIndex: number) {
    const s = tracker.strokes[strokeIndex];
    if (!s) return;
    if (demoTimer.current) window.clearInterval(demoTimer.current);
    let i = 0;
    const step = Math.max(1, Math.round(s.points.length / 40));
    demoTimer.current = window.setInterval(() => {
      if (i >= s.points.length) {
        if (demoTimer.current) window.clearInterval(demoTimer.current);
        demoTimer.current = null;
        setDemo(null);
        return;
      }
      setDemo(s.points[i]);
      i += step;
    }, 28);
  }

  useEffect(() => {
    void audio.say(promptParts);
    if (difficulty !== 'challenge') demonstrate(0);
    return () => {
      audio.stopVoice();
      if (demoTimer.current) window.clearInterval(demoTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio, tracker]);

  function toLetter(e: React.PointerEvent): Pt | null {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const r = p.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  }

  function afterProgress(prevStroke: number) {
    if (tracker.stroke !== prevStroke) {
      audio.sfx('pop');
      if (tracker.done) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          setFinished(true);
          audio.sfx('sparkle');
          void audio.say([line('trace-done'), praiseLine()]).then(() => window.setTimeout(() => alive.current && onDone(!usedHelp), audio.audible ? 200 : 900));
        }
      } else {
        const next = tracker.current!;
        if (next.dot) void audio.say([line('trace-tap-dot')]);
        else if (difficulty === 'beginner') demonstrate(tracker.stroke);
      }
    }
    rerender();
  }

  function onDown(e: React.PointerEvent) {
    if (finished) return;
    audio.unlock();
    if (tracker.tracing && e.pointerId !== finger.current) return;
    const p = toLetter(e);
    if (!p) return;
    finger.current = e.pointerId;
    try {
      // On the pad itself: the dot under the finger may be redrawn, which would drop the capture.
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Capture is a nicety (keeps the trace going if the finger slips off the pad); never block on it.
    }
    const prev = tracker.stroke;
    tracker.down(p);
    afterProgress(prev);
  }

  function onMove(e: React.PointerEvent) {
    if (finished || e.pointerId !== finger.current) return;
    const p = toLetter(e);
    if (!p) return;
    const prev = tracker.stroke;
    if (tracker.move(p)) {
      if (Math.random() < 0.15) audio.sfx('chalk');
      afterProgress(prev);
    }
  }

  function onUp(e: React.PointerEvent) {
    if (e.pointerId !== finger.current) return;
    finger.current = null;
    tracker.up();
    rerender();
  }

  const lower = q.letterCase === 'lower';
  const next = tracker.nextPoint;

  return (
    <div className="ls-act ls-trace">
      <div className="ls-prompt">
        <Replay audio={audio} parts={promptParts} />
        <p className="ls-prompt__text">
          Trace the {lower ? 'small' : 'big'} letter <b>{lower ? l.lower : l.upper}</b>
        </p>
        <button
          type="button"
          className="ls-pill ls-pill--help"
          onClick={() => {
            setUsedHelp(true);
            demonstrate(Math.min(tracker.stroke, tracker.strokes.length - 1));
          }}
        >
          <Icon name="hand" size={22} /> Show me
        </button>
      </div>
      <div className="ls-trace__pad">
        <svg
          ref={svgRef}
          viewBox="-12 -2 124 146"
          className="ls-trace__svg"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label={`Tracing the letter ${lower ? l.lower : l.upper}. Start at the green dot.`}
        >
          {/* Writing lines: top, middle (dashed) and the baseline. */}
          <path d="M-10 10 H110" className="ls-trace__guide" />
          <path d="M-10 50 H110" className="ls-trace__guide ls-trace__guide--mid" />
          <path d="M-10 100 H110" className="ls-trace__guide ls-trace__guide--base" />
          {tracker.strokes.map((s, i) =>
            s.dot ? (
              <circle key={`r${i}`} cx={s.points[0].x} cy={s.points[0].y} r={8} className="ls-trace__road" />
            ) : (
              <path key={`r${i}`} d={strokePath(s)} className="ls-trace__road" />
            ),
          )}
          {tracker.strokes.map((s, i) => !s.dot && <path key={`c${i}`} d={strokePath(s)} className="ls-trace__centre" />)}
          {/* Painted progress */}
          {tracker.strokes.map((s, i) => {
            const colour = STROKE_COLOURS[i % STROKE_COLOURS.length];
            if (i < tracker.stroke) return s.dot ? <circle key={`p${i}`} cx={s.points[0].x} cy={s.points[0].y} r={7} fill={colour} /> : <path key={`p${i}`} d={strokePath(s)} className="ls-trace__paint" style={{ stroke: colour }} />;
            if (i === tracker.stroke && !s.dot && tracker.reached > 0) {
              return <path key={`p${i}`} d={strokePath({ points: s.points.slice(0, tracker.reached + 1), dot: false })} className="ls-trace__paint" style={{ stroke: colour }} />;
            }
            return null;
          })}
          {/* Arrows on the current stroke */}
          {tracker.current &&
            strokeArrows(tracker.current).map((a, i) => (
              <path key={`a${i}`} d="M-3 -3.5 L3 0 L-3 3.5" transform={`translate(${a.x} ${a.y}) rotate(${a.angle})`} className="ls-trace__arrow" />
            ))}
          {/* Numbered start dots */}
          {/* Later strokes first, so the current start dot is drawn on top when two strokes share a start. */}
          {[...tracker.strokes.map((s, i) => [s, i] as const)].reverse().map(([s, i]) =>
            i >= tracker.stroke ? (
              <g key={`s${i}`} className={`ls-trace__start${i === tracker.stroke ? ' is-current' : ''}`}>
                <circle cx={s.points[0].x} cy={s.points[0].y} r={i === tracker.stroke ? 6.5 : 5} />
                {tracker.strokes.length > 1 && !s.dot && (
                  <text x={s.points[0].x} y={s.points[0].y + 2.6} textAnchor="middle">
                    {i + 1}
                  </text>
                )}
              </g>
            ) : null,
          )}
          {next && !finished && tracker.reached > 0 && <circle cx={next.x} cy={next.y} r={4} className="ls-trace__finger" />}
          {demo && <circle cx={demo.x} cy={demo.y} r={6} className="ls-trace__demo" />}
        </svg>
        {finished && <Sparkles count={18} />}
      </div>
    </div>
  );
}

export type { SafariAudio };
