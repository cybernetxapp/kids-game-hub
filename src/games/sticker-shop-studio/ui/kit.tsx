import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sceneSvg } from '../art';
import { dataUrl } from '../art/kit';
import type { ShopId } from '../data/types';
import type { Scene } from '../engine/scene';
import { Icon, type IconName } from './icons';

/** Shared interface pieces. */

export function Btn({ icon, label, children, onClick, kind = 'plain', disabled, className = '' }: { icon?: IconName; label?: string; children?: ReactNode; onClick: () => void; kind?: 'plain' | 'go' | 'pink' | 'mint'; disabled?: boolean; className?: string }) {
  return (
    <button type="button" className={`sss-btn sss-btn--${kind} ${children ? '' : 'sss-btn--round'} ${className}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {icon && <Icon name={icon} />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Stars({ n, of }: { n: number; of: number }) {
  return (
    <span className="sss-stars" role="img" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <Icon key={i} name={i < n ? 'star' : 'star-empty'} size={24} />
      ))}
    </span>
  );
}

export function Dialog({ title, children, actions, onClose, className = '' }: { title: string; children?: ReactNode; actions?: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') return onClose();
    if (e.key !== 'Tab') return;
    const all = ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled)');
    const first = all[0];
    const last = all[all.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };
  return (
    <div className="sss-veil" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={onKeyDown}>
      <div ref={ref} className={`sss-dialog ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <button type="button" className="sss-dialog__close" aria-label="Close" onClick={onClose}>
          <Icon name="close" size={26} />
        </button>
        <h2>{title}</h2>
        {children}
        {actions && <div className="sss-dialog__actions">{actions}</div>}
      </div>
    </div>
  );
}

/** A decorated shop as a single picture. */
export function ScenePicture({ shop, scene, alt, width = 420 }: { shop: ShopId; scene: Scene; alt: string; width?: number }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const svg = sceneSvg(shop, scene, width);
    if (typeof URL.createObjectURL !== 'function') {
      setUrl(dataUrl(svg));
      return;
    }
    const made = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [shop, scene, width]);
  return <img className="sss-scene-picture" src={url} alt={alt} draggable={false} decoding="async" />;
}

/** Paper stars that flutter down after a challenge. */
export const Confetti = () => (
  <div className="sss-confetti" aria-hidden="true">
    {Array.from({ length: 26 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, background: ['#FFA9BE', '#F9C96A', '#9FDCCB', '#96C9EA', '#BC9FE2'][i % 5], animationDelay: `${(i % 9) * 0.09}s`, animationDuration: `${2 + (i % 5) * 0.3}s` }} />
    ))}
  </div>
);
