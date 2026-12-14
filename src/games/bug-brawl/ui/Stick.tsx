import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';

const R = 56;
const DEAD = 8;

/**
 * A floating joystick: it appears wherever the thumb lands in its zone. A new touch always takes
 * over, so a missed "finger up" can never leave the stick stuck.
 */
export function Stick({ label, onMove, onTouch }: { label: string; onMove: (x: number, y: number) => void; onTouch: () => void }) {
  const stick = useRef<{ id: number; x: number; y: number } | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    onTouch();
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
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (!s || s.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - s.x;
    const dy = e.clientY - rect.top - s.y;
    const d = Math.hypot(dx, dy);
    const k = d < DEAD ? 0 : Math.min(1, (d - DEAD) / (R - DEAD));
    const n = Math.max(1, d);
    onMove((dx / n) * k, (dy / n) * k);
    const cap = Math.min(1, R / n);
    setKnob({ x: s.x, y: s.y, dx: dx * cap, dy: dy * cap });
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (!s || s.id !== e.pointerId) return;
    stick.current = null;
    onMove(0, 0);
    setKnob(null);
  };
  return (
    <div className="bb-stickzone" role="application" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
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
  );
}

export function readSafeArea(probe: HTMLElement | null) {
  if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}
