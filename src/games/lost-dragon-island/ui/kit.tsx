import type { ReactNode } from 'react';
import { SPECIES_BY_ID, type Stage } from '../data/dragons';
import { elementOf, type ElementId } from '../data/elements';
import type { DragonState } from '../engine/state';
import { DragonPic } from './art';
import { Icon, type IconName } from './icons';

/** Shared interface pieces: panels, buttons, element badges, progress bars, dragon chips. */

export function Panel({ title, onClose, children, wide, className, subtitle }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; className?: string; subtitle?: ReactNode }) {
  return (
    <section className={`ldi-panel${wide ? ' ldi-panel--wide' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-label={typeof title === 'string' ? title : undefined}>
      <header className="ldi-panel__head">
        <div className="ldi-panel__titles">
          <h2 className="ldi-panel__title">{title}</h2>
          {subtitle && <p className="ldi-panel__sub">{subtitle}</p>}
        </div>
        <button type="button" className="ldi-round ldi-round--close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
      </header>
      <div className="ldi-panel__body">{children}</div>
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
  small,
  className,
}: {
  children?: ReactNode;
  onClick?: () => void;
  kind?: 'plain' | 'go' | 'gold' | 'soft' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  label?: string;
  small?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={`ldi-btn ldi-btn--${kind}${small ? ' ldi-btn--small' : ''}${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <Icon name={icon} size={small ? 18 : 22} />}
      {children}
    </button>
  );
}

/** Light elements get dark text so every badge stays readable. */
export const elementInk = (element: ElementId) => (element === 'light' || element === 'lightning' || element === 'air' || element === 'ice' ? '#3A2A20' : '#fff');

export function ElementBadge({ element, small }: { element: ElementId; small?: boolean }) {
  const e = elementOf(element);
  return (
    <span className={`ldi-el${small ? ' ldi-el--small' : ''}`} style={{ background: e.colors.main, color: elementInk(element), borderColor: e.colors.dark }}>
      {e.name}
    </span>
  );
}

export function Bar({ value, max, color = '#7CC46B', label }: { value: number; max: number; color?: string; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 100;
  return (
    <div className="ldi-bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} aria-label={label}>
      <div className="ldi-bar__fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function DragonChip({ d, onClick, selected, size = 64, note }: { d: DragonState; onClick?: () => void; selected?: boolean; size?: number; note?: ReactNode }) {
  const sp = SPECIES_BY_ID.get(d.species)!;
  return (
    <button type="button" className={`ldi-dchip${selected ? ' is-selected' : ''}`} onClick={onClick} aria-pressed={selected} aria-label={`${d.name}, ${sp.name}`}>
      <span className="ldi-dchip__pic" style={{ background: elementOf(sp.element).colors.light }}>
        <DragonPic species={d.species} stage={d.stage as Stage} size={size} />
      </span>
      <span className="ldi-dchip__name">
        {d.favourite && <Icon name="heart" size={12} className="ldi-fav" />}
        {d.name}
      </span>
      {note && <span className="ldi-dchip__note">{note}</span>}
    </button>
  );
}

export function Toggle({ label, on, onChange, disabled, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  return (
    <label className={`ldi-toggle${disabled ? ' is-disabled' : ''}`}>
      <span className="ldi-toggle__text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`ldi-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
        <span className="ldi-switch__knob" />
      </button>
    </label>
  );
}

/** "a" or "an" for a word ("an Ice egg", "a Fire egg"). */
export const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
