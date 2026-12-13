import { useEffect, useRef, type ReactNode } from 'react';
import { CoinIcon } from './art';

/** Shared interface pieces: chunky buttons, sheets, switches and sliders. */

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  bag: 'M7 8h10l1.5 11h-13zM9 8a3 3 0 016 0',
  play: 'M8 5l11 7-11 7z',
  star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z',
  hat: 'M4 17h16M7 17c0-7 2-11 5-11s5 4 5 11',
  book: 'M5 5h6a2 2 0 012 2v12a2 2 0 00-2-2H5zM19 5h-4a2 2 0 00-2 2v12a2 2 0 012-2h4z',
  cup: 'M8 4h8v6a4 4 0 01-8 0zM8 6H5c0 4 1 5 3 5M16 6h3c0 4-1 5-3 5M12 14v4M8 20h8',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2',
  lock: 'M7 11h10v8H7zM9 11V8a3 3 0 016 0v3',
  help: 'M9 9a3 3 0 115 2.2c-1 .8-2 1.3-2 2.8M12 18v.2',
  shuffle: 'M4 7h4l8 10h4M4 17h4l2-2.5M14 9.5L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  home: 'M4 11l8-7 8 7M6 10v9h12v-9',
  replay: 'M5 12a7 7 0 107-7H8M11 2L8 5l3 3',
  clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2',
  pop: 'M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, fill }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill || name === 'play' || name === 'star' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Btn({ children, onClick, kind = 'plain', icon, disabled, label, small, className }: { children?: ReactNode; onClick?: () => void; kind?: 'plain' | 'go' | 'gold' | 'pink' | 'blue' | 'soft'; icon?: IconName; disabled?: boolean; label?: string; small?: boolean; className?: string }) {
  return (
    <button type="button" className={`cc-btn cc-btn--${kind}${small ? ' cc-btn--small' : ''}${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <Icon name={icon} size={small ? 18 : 24} />}
      {children}
    </button>
  );
}

export function Round({ icon, label, onClick, className }: { icon: IconName; label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" className={`cc-round${className ? ` ${className}` : ''}`} onClick={onClick} aria-label={label}>
      <Icon name={icon} size={26} />
    </button>
  );
}

export function Coins({ n }: { n: number }) {
  return (
    <span className="cc-coins" aria-label={`${n} shiny acorns`}>
      <CoinIcon size={26} />
      <b>{n.toLocaleString('en')}</b>
    </span>
  );
}

export function Stars({ n, of = 3, size = 18 }: { n: number; of?: number; size?: number }) {
  return (
    <span className="cc-stars" role="img" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''}>
          <Icon name="star" size={size} />
        </span>
      ))}
    </span>
  );
}

export function Screen({ title, onBack, children, right, className }: { title: string; onBack: () => void; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={`cc-screen${className ? ` ${className}` : ''}`} aria-label={title}>
      <header className="cc-head">
        <Round icon="back" label="Back" onClick={onBack} />
        <h2>{title}</h2>
        <div className="cc-head__right">{right}</div>
      </header>
      <div className="cc-body">{children}</div>
    </section>
  );
}

/** A panel on top of everything. Focus moves into it, and Escape closes it when that makes sense. */
export function Sheet({ title, children, onClose, className, hideTitle }: { title: string; children: ReactNode; onClose?: () => void; className?: string; hideTitle?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current?.();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className="cc-scrim">
      <div ref={ref} className={`cc-sheet${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        {!hideTitle && <h2>{title}</h2>}
        {onClose && <Round icon="close" label="Close" onClick={onClose} className="cc-sheet__x" />}
        {children}
      </div>
    </div>
  );
}

export function Toggle({ label, on, onChange, disabled, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  return (
    <div className="cc-row">
      <div>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={`cc-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)} disabled={disabled}>
        <i />
      </button>
    </div>
  );
}

export function Slider({ label, value, onChange, disabled, hint }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; hint?: string }) {
  return (
    <div className="cc-row">
      <div>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </div>
      <input type="range" className="cc-range" min={0} max={100} step={5} value={Math.round(value * 100)} aria-label={label} disabled={disabled} style={{ ['--v' as string]: `${value * 100}%` }} onChange={(e) => onChange(Number(e.target.value) / 100)} />
    </div>
  );
}

export function Pick<T extends string>({ label, value, options, onChange, hint }: { label: string; value: T; options: readonly { id: T; name: string }[]; onChange: (v: T) => void; hint?: string }) {
  return (
    <div className="cc-row">
      <div>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </div>
      <div className="cc-pick" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className={value === o.id ? 'is-on' : ''} onClick={() => onChange(o.id)}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Meter({ k, color }: { k: number; color?: string }) {
  return (
    <span className="cc-meter" aria-hidden="true">
      <i style={{ width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%`, background: color }} />
    </span>
  );
}

/** Little level dots. */
export function Pips({ n, of }: { n: number; of: number }) {
  return (
    <span className="cc-pips" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  );
}
