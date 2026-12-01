import type { ReactNode } from 'react';
import { CLASSES, type ClassId, type Stats } from '../data/classes';
import { RARITY_INFO, type Rarity } from '../data/species';
import { Icon, TokenIcon, type IconName } from './icons';

/** Shared interface pieces. */

export function Screen({ title, onBack, children, right, className, subtitle }: { title: ReactNode; onBack: () => void; children: ReactNode; right?: ReactNode; className?: string; subtitle?: ReactNode }) {
  return (
    <section className={`bb-screen${className ? ` ${className}` : ''}`} aria-label={typeof title === 'string' ? title : undefined}>
      <header className="bb-screen__head">
        <button type="button" className="bb-round" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="bb-screen__titles">
          <h2 className="bb-screen__title">{title}</h2>
          {subtitle && <p className="bb-screen__sub">{subtitle}</p>}
        </div>
        <div className="bb-screen__right">{right}</div>
      </header>
      <div className="bb-screen__body">{children}</div>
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
  kind?: 'plain' | 'go' | 'gold' | 'soft' | 'danger' | 'blue';
  icon?: IconName;
  disabled?: boolean;
  label?: string;
  small?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={`bb-btn bb-btn--${kind}${small ? ' bb-btn--small' : ''}${className ? ` ${className}` : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <Icon name={icon} size={small ? 18 : 22} />}
      {children}
    </button>
  );
}

export function Tokens({ n, big }: { n: number; big?: boolean }) {
  return (
    <span className={`bb-tokens${big ? ' bb-tokens--big' : ''}`} aria-label={`${n} Battle Tokens`}>
      <TokenIcon size={big ? 26 : 20} />
      <b>{n.toLocaleString('en')}</b>
    </span>
  );
}

export function Bar({ value, max, color = '#7CC46B', label, thin }: { value: number; max: number; color?: string; label?: string; thin?: boolean }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 100;
  return (
    <div className={`bb-bar${thin ? ' bb-bar--thin' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} aria-label={label}>
      <div className="bb-bar__fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const r = RARITY_INFO[rarity];
  return (
    <span className="bb-badge" style={{ background: r.color, color: r.ink }}>
      {r.name}
    </span>
  );
}

export function ClassBadge({ cls, small }: { cls: ClassId; small?: boolean }) {
  const c = CLASSES[cls];
  return (
    <span className={`bb-badge bb-badge--class${small ? ' bb-badge--small' : ''}`} style={{ background: c.color }}>
      <Icon name={c.icon} size={small ? 13 : 15} />
      {c.name}
    </span>
  );
}

/** Stat bars, scaled against the strongest value any class has at the same level. */
export function StatBars({ s, compare }: { s: Stats; compare?: Stats }) {
  const rows: { label: string; v: number; max: number; color: string; cmp?: number }[] = [
    { label: 'Health', v: s.hp, max: 1700 * (s.hp > 1700 ? s.hp / 1500 : 1), color: '#5CD65C', cmp: compare?.hp },
    { label: 'Attack', v: s.atk, max: 30 * (s.atk > 30 ? s.atk / 25 : 1), color: '#FF7A5A', cmp: compare?.atk },
    { label: 'Defence', v: s.def, max: 32 * (s.def > 32 ? s.def / 28 : 1), color: '#5AA8FF', cmp: compare?.def },
    { label: 'Speed', v: s.speed, max: 7.5, color: '#FFC23A', cmp: compare?.speed },
  ];
  // keep the bars comparable: health/attack/defence share one scale per level
  const scale = Math.max(1, s.hp / 1700, s.atk / 30, s.def / 32);
  return (
    <div className="bb-stats">
      {rows.map((r) => {
        const max = r.label === 'Speed' ? r.max : r.label === 'Health' ? 1700 * scale : r.label === 'Attack' ? 30 * scale : 32 * scale;
        return (
          <div className="bb-stat" key={r.label}>
            <span className="bb-stat__label">{r.label}</span>
            <div className="bb-stat__track">
              <div className="bb-stat__fill" style={{ width: `${Math.min(100, (r.v / max) * 100)}%`, background: r.color }} />
              {r.cmp !== undefined && r.cmp > r.v && <div className="bb-stat__gain" style={{ left: `${Math.min(100, (r.v / max) * 100)}%`, width: `${Math.min(100, ((r.cmp - r.v) / max) * 100)}%` }} />}
            </div>
            <span className="bb-stat__val">{r.label === 'Speed' ? r.v.toFixed(1) : Math.round(r.v)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Toggle({ label, on, onChange, disabled, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  return (
    <label className={`bb-toggle${disabled ? ' is-disabled' : ''}`}>
      <span className="bb-toggle__text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`bb-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
        <span className="bb-switch__knob" />
      </button>
    </label>
  );
}

export function Confirm({ title, children, yes, no = 'Not now', onYes, onNo, kind = 'gold' }: { title: string; children: ReactNode; yes: ReactNode; no?: string; onYes: () => void; onNo: () => void; kind?: 'gold' | 'go' | 'danger' }) {
  return (
    <div className="bb-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="bb-modal__card">
        <h3 className="bb-modal__title">{title}</h3>
        <div className="bb-modal__body">{children}</div>
        <div className="bb-modal__actions">
          <Btn kind="soft" onClick={onNo}>
            {no}
          </Btn>
          <Btn kind={kind} onClick={onYes}>
            {yes}
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function AbilityIcon({ icon, color, size = 40, locked }: { icon: string; color: string; size?: number; locked?: boolean }) {
  return (
    <span className={`bb-abicon${locked ? ' is-locked' : ''}`} style={{ width: size, height: size, background: locked ? '#B8B4C8' : color }}>
      <Icon name={locked ? 'lock' : icon} size={Math.round(size * 0.58)} />
    </span>
  );
}

export const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
