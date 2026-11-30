import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './Button';

interface SheetProps {
  open: boolean;
  title: string;
  onClose?: () => void;
  children: ReactNode;
  /** Visually hide the title (still read by screen readers). */
  hideTitle?: boolean;
  className?: string;
}

/**
 * A modal panel: slides up from the bottom on phones, centred on wider screens.
 * Escape and tapping the backdrop close it (when onClose is given).
 */
export function Sheet({ open, title, onClose, children, hideTitle, className = '' }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="sheet-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={panelRef}
        className={`sheet ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="sheet__header">
          <h2 id={titleId} className={hideTitle ? 'visually-hidden' : 'sheet__title'}>
            {title}
          </h2>
          {onClose && <IconButton icon="close" label="Close" className="sheet__close" onClick={onClose} />}
        </div>
        <div className="sheet__body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
