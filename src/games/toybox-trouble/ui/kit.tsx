import { useEffect, useRef, type ReactNode } from 'react';
import { StarIcon } from '../art/Icons';

/** Shared interface pieces: screens, buttons, star counter, dialogs and small UI icons. */

export type UiIconName = 'back' | 'pause' | 'gear' | 'zoom-in' | 'zoom-out' | 'help' | 'check' | 'close' | 'play' | 'shop' | 'book' | 'trophy' | 'restart' | 'home' | 'sound' | 'mute' | 'menu';

export function UiIcon({ name, size = 24 }: { name: UiIconName; size?: number }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 3.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<UiIconName, ReactNode> = {
    back: <path d="M15 5 L8 12 L15 19" {...s} />,
    pause: (
      <>
        <path d="M9 6 V18 M15 6 V18" {...s} />
      </>
    ),
    gear: (
      <>
        <circle cx={12} cy={12} r={3.4} {...s} />
        <path d="M12 2.5 V5.5 M12 18.5 V21.5 M2.5 12 H5.5 M18.5 12 H21.5 M5.3 5.3 L7.4 7.4 M16.6 16.6 L18.7 18.7 M5.3 18.7 L7.4 16.6 M16.6 7.4 L18.7 5.3" {...s} />
      </>
    ),
    'zoom-in': (
      <>
        <circle cx={10.5} cy={10.5} r={6.5} {...s} />
        <path d="M15.5 15.5 L21 21 M10.5 7.5 V13.5 M7.5 10.5 H13.5" {...s} />
      </>
    ),
    'zoom-out': (
      <>
        <circle cx={10.5} cy={10.5} r={6.5} {...s} />
        <path d="M15.5 15.5 L21 21 M7.5 10.5 H13.5" {...s} />
      </>
    ),
    help: (
      <>
        <path d="M9 9 Q9 5 12 5 Q15.5 5 15.5 8.5 Q15.5 11 12 12 V14" {...s} />
        <circle cx={12} cy={18.5} r={1.2} fill="currentColor" />
      </>
    ),
    check: <path d="M5 12.5 L10 17.5 L19 7" {...s} />,
    close: <path d="M6 6 L18 18 M18 6 L6 18" {...s} />,
    play: <path d="M8 5 L19 12 L8 19 Z" fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />,
    shop: (
      <>
        <path d="M4 9 H20 L18.5 20 H5.5 Z" {...s} />
        <path d="M8.5 9 V7 Q8.5 3.5 12 3.5 Q15.5 3.5 15.5 7 V9" {...s} />
      </>
    ),
    book: (
      <>
        <path d="M4 5 Q8 3.5 12 6 Q16 3.5 20 5 V19 Q16 17.5 12 20 Q8 17.5 4 19 Z" {...s} />
        <path d="M12 6 V20" {...s} />
      </>
    ),
    trophy: (
      <>
        <path d="M7 4 H17 V9 Q17 14 12 14 Q7 14 7 9 Z M12 14 V18 M8 20 H16 M7 6 H4 Q4 10 7.5 11 M17 6 H20 Q20 10 16.5 11" {...s} />
      </>
    ),
    restart: (
      <>
        <path d="M5 12 A7 7 0 1 0 8 6.3" {...s} />
        <path d="M8 2.5 V6.5 H4" {...s} />
      </>
    ),
    home: <path d="M4 11 L12 4 L20 11 M6.5 9.5 V20 H17.5 V9.5" {...s} />,
    sound: (
      <>
        <path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" {...s} />
        <path d="M16.5 8.5 Q19 12 16.5 15.5" {...s} />
      </>
    ),
    menu: <path d="M5 7 H19 M5 12 H19 M5 17 H19" {...s} />,
    mute: (
      <>
        <path d="M4 9 H8 L13 5 V19 L8 15 H4 Z M16 9 L21 15 M21 9 L16 15" {...s} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      {paths[name]}
    </svg>
  );
}

export function Screen({ title, onBack, children, right, className }: { title: ReactNode; onBack: () => void; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={`tt-screen${className ? ` ${className}` : ''}`} aria-label={typeof title === 'string' ? title : undefined}>
      <header className="tt-screen__head">
        <button type="button" className="tt-round" onClick={onBack} aria-label="Back">
          <UiIcon name="back" />
        </button>
        <h2 className="tt-screen__title">{title}</h2>
        <div className="tt-screen__right">{right}</div>
      </header>
      <div className="tt-screen__body">{children}</div>
    </section>
  );
}

export function Btn({
  children,
  onClick,
  kind = 'plain',
  icon,
  disabled,
  label,
  big,
  className,
}: {
  children?: ReactNode;
  onClick?: () => void;
  kind?: 'plain' | 'go' | 'gold' | 'pink' | 'blue' | 'soft';
  icon?: UiIconName;
  disabled?: boolean;
  label?: string;
  big?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={`tt-btn tt-btn--${kind}${big ? ' tt-btn--big' : ''}${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <UiIcon name={icon} size={big ? 28 : 22} />}
      {children}
    </button>
  );
}

export function Stars({ n, big, label }: { n: number; big?: boolean; label?: string }) {
  return (
    <span className={`tt-stars${big ? ' tt-stars--big' : ''}`} aria-label={label ?? `${n} stars`} role="status">
      <StarIcon size={big ? 30 : 22} />
      <b>{n.toLocaleString('en')}</b>
    </span>
  );
}

export function Dialog({ title, children, actions, onClose, className }: { title: string; children?: ReactNode; actions: ReactNode; onClose?: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="tt-dialog-back"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !onClose) return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div ref={ref} className={`tt-dialog${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <h3 className="tt-dialog__title">{title}</h3>
        {children && <div className="tt-dialog__body">{children}</div>}
        <div className="tt-dialog__actions">{actions}</div>
      </div>
    </div>
  );
}

export function Progress({ value, goal, label }: { value: number; goal: number; label?: string }) {
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  return (
    <div className="tt-progress" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={value} aria-label={label}>
      <div className="tt-progress__fill" style={{ width: `${pct}%` }} />
      <span className="tt-progress__text">
        {value} / {goal}
      </span>
    </div>
  );
}
