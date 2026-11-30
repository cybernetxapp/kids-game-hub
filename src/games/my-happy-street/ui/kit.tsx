import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useGame } from '../state/context';
import { Icon, type IconName } from './icons';

/** Big round icon button. `label` is read by screen readers and shown as a tooltip. */
export function RoundBtn({
  icon,
  label,
  onClick,
  tone = 'white',
  size = 'm',
  active,
  disabled,
  className,
  style,
  sfx = 'tap',
  children,
}: {
  icon?: IconName;
  label: string;
  onClick?: () => void;
  tone?: 'white' | 'pink' | 'purple' | 'green' | 'yellow' | 'blue' | 'red' | 'ghost';
  size?: 's' | 'm' | 'l';
  active?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  sfx?: string | null;
  children?: ReactNode;
}) {
  const g = useGame();
  return (
    <button
      type="button"
      className={`mhs-rbtn mhs-rbtn--${tone} mhs-rbtn--${size}${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      title={label}
      disabled={disabled}
      style={style}
      onClick={() => {
        if (sfx) g.sfx(sfx);
        onClick?.();
      }}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** A pill button with an icon and a short word. */
export function PillBtn({ icon, children, onClick, tone = 'purple', disabled, sfx = 'tap', className }: { icon?: IconName; children: ReactNode; onClick?: () => void; tone?: string; disabled?: boolean; sfx?: string | null; className?: string }) {
  const g = useGame();
  return (
    <button
      type="button"
      className={`mhs-pill mhs-pill--${tone}${className ? ` ${className}` : ''}`}
      disabled={disabled}
      onClick={() => {
        if (sfx) g.sfx(sfx);
        onClick?.();
      }}
    >
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}

/** Modal card over a dimmed backdrop. */
export function Dialog({ children, onClose, className }: { children: ReactNode; onClose?: () => void; className?: string }) {
  return (
    <div className="mhs-dialog-wrap" role="dialog" aria-modal="true" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`mhs-dialog${className ? ` ${className}` : ''}`}>{children}</div>
    </div>
  );
}

/**
 * Press and hold to confirm (for deleting things). A quick tap does nothing except show
 * the ring filling, so creations can't be deleted by accident.
 */
export function HoldButton({ label, onConfirm, ms = 1400, icon = 'trash' }: { label: string; onConfirm: () => void; ms?: number; icon?: IconName }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const done = useRef(false);
  const g = useGame();
  const stop = () => {
    cancelAnimationFrame(raf.current);
    if (!done.current) setP(0);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const begin = () => {
    done.current = false;
    start.current = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - start.current) / ms);
      setP(t);
      if (t >= 1) {
        done.current = true;
        g.sfx('trash');
        onConfirm();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  return (
    <button
      type="button"
      className="mhs-hold"
      aria-label={`${label} (press and hold)`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        begin();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) begin();
      }}
      onKeyUp={stop}
      style={{ ['--p' as string]: p }}
    >
      <span className="mhs-hold__ring" />
      <Icon name={icon} />
      <span>{label}</span>
      <small>Hold</small>
    </button>
  );
}

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Big friendly on-screen keyboard for names. Only letters, so no personal details sneak in. */
export function Keyboard({ value, onChange, max, onDone }: { value: string; onChange: (v: string) => void; max: number; onDone?: () => void }) {
  const g = useGame();
  const press = (ch: string) => {
    if (value.length >= max) return;
    g.sfx('tap');
    const next = value.length === 0 || value.endsWith(' ') ? ch.toUpperCase() : ch.toLowerCase();
    onChange(value + next);
  };
  return (
    <div className="mhs-kbd" role="group" aria-label="Keyboard">
      {ROWS.map((row, i) => (
        <div key={row} className="mhs-kbd__row">
          {row.split('').map((ch) => (
            <button key={ch} type="button" className="mhs-kbd__key" onClick={() => press(ch)} aria-label={ch}>
              {value.length === 0 || value.endsWith(' ') ? ch : ch.toLowerCase()}
            </button>
          ))}
          {i === 2 && (
            <button
              type="button"
              className="mhs-kbd__key mhs-kbd__key--wide"
              aria-label="Delete letter"
              onClick={() => {
                g.sfx('click');
                onChange(value.slice(0, -1));
              }}
            >
              <Icon name="back" />
            </button>
          )}
        </div>
      ))}
      <div className="mhs-kbd__row">
        <button
          type="button"
          className="mhs-kbd__key mhs-kbd__key--space"
          aria-label="Space"
          onClick={() => {
            if (value && !value.endsWith(' ') && value.length < max) onChange(value + ' ');
          }}
        >
          space
        </button>
        {onDone && (
          <button type="button" className="mhs-kbd__key mhs-kbd__key--done" aria-label="Done" onClick={onDone}>
            <Icon name="check" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Speech bubble positioned in screen space. */
export function Bubble({ text, x, y }: { text: string; x: number; y: number }) {
  return (
    <div className="mhs-bubble" style={{ left: x, top: y }}>
      {text}
    </div>
  );
}

/** Horizontal scrolling strip of tiles. */
export function Strip({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="mhs-strip" role="listbox" aria-label={label}>
      {children}
    </div>
  );
}
