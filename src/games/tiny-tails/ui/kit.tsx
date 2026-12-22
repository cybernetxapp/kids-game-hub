import { useEffect, useRef, type ReactNode } from 'react';
import type { Stage } from '../engine/types';
import { basePose, type Expr } from '../render/kit';
import { drawEgg, drawPet, type PetLook } from '../render/petArt';
import { drawFood, drawToy } from '../render/itemArt';
import { animate } from '../render/ticker';
import { Icon, type IconName } from './icons';

/** Small shared UI pieces. */

export function Btn({
  children,
  icon,
  kind = 'plain',
  onClick,
  disabled,
  label,
  className = '',
  badge,
}: {
  children?: ReactNode;
  icon?: IconName;
  kind?: 'plain' | 'go' | 'soft' | 'ghost' | 'danger';
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
  badge?: boolean;
}) {
  return (
    <button type="button" className={`tt-btn tt-btn--${kind} ${className}`} onClick={onClick} disabled={disabled} aria-label={label}>
      {icon && <Icon name={icon} size={22} />}
      {children && <span>{children}</span>}
      {badge && <span className="tt-badge" aria-hidden="true">!</span>}
    </button>
  );
}

export function Coins({ n }: { n: number }) {
  return (
    <span className="tt-coins" aria-label={`${n} Pet Coins`}>
      <Icon name="coin" size={20} />
      <b>{n}</b>
    </span>
  );
}

/** A bottom sheet / dialog that slides up over the room. */
export function Sheet({ title, onClose, children, className = '', wide }: { title: string; onClose: () => void; children: ReactNode; className?: string; wide?: boolean }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="tt-sheet-back" onClick={onClose}>
      <div className={`tt-sheet ${wide ? 'tt-sheet--wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="tt-sheet__head">
          <h2>{title}</h2>
          <button type="button" className="tt-iconbtn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="tt-sheet__body">{children}</div>
      </div>
    </div>
  );
}

/** A full screen with a back button and title (kept clear of the hub's pause button). */
export function Screen({ title, subtitle, onBack, children, className = '', right }: { title: string; subtitle?: ReactNode; onBack: () => void; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={`tt-screen ${className}`}>
      <header className="tt-screen__head">
        <button type="button" className="tt-iconbtn tt-iconbtn--big" onClick={onBack} aria-label="Back">
          <Icon name="back" size={24} />
        </button>
        <div className="tt-screen__title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {right}
      </header>
      <div className="tt-screen__body">{children}</div>
    </div>
  );
}

/** A small card that slides in to celebrate something. It goes away by itself, or with a tap. */
export function NewsBanner({ icon, title, text, onClose }: { icon: IconName; title: string; text: string; onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const t = setTimeout(() => close.current(), 4200);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" className="tt-news" onClick={onClose}>
      <span className="tt-news__icon">
        <Icon name={icon} size={26} />
      </span>
      <span aria-live="polite">
        <b>{title}</b>
        <small>{text}</small>
      </span>
    </button>
  );
}

export function Meter({ label, value, icon, tone }: { label: string; value: number; icon: IconName; tone: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const level = v < 25 ? 'low' : v < 50 ? 'mid' : 'ok';
  return (
    <div className={`tt-meter tt-meter--${level}`} role="meter" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} style={{ ['--tone' as string]: tone }}>
      <span className="tt-meter__icon">
        <Icon name={icon} size={18} />
      </span>
      <span className="tt-meter__bar">
        <span style={{ width: `${v}%` }} />
      </span>
    </div>
  );
}

/**
 * A pet drawn into a small canvas. Animated (blinks, breathes) unless `still`.
 * `silhouette` shows an undiscovered form as a soft shadow shape.
 */
export function PetPortrait({ pet, size = 120, expr = 'normal', still = false, silhouette = false, calm = false, egg = false, asleep = false, className = '' }: { pet: PetLook; size?: number; expr?: Expr; still?: boolean; silhouette?: boolean; calm?: boolean; egg?: boolean; asleep?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(pet) + expr + silhouette + egg + asleep;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    let blinkAt = 1 + Math.random() * 2;
    const start = performance.now();
    const draw = (now: number) => {
      const t = Math.max(0, now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      if (egg) drawEgg(ctx, pet.species, pet.look, size / 2, size * 0.92, size * 0.85, t, 0, calm);
      else {
        const pose = basePose(t);
        pose.calm = calm;
        pose.expr = expr;
        pose.asleep = asleep;
        if (!still) {
          pose.squash = 1 + Math.sin(t * 2.2) * (calm ? 0.008 : 0.018);
          if (t > blinkAt) {
            pose.blink = Math.max(0, 1 - (t - blinkAt) * 7);
            if (t > blinkAt + 0.2) blinkAt = t + 2 + Math.random() * 3;
          }
        }
        drawPet(ctx, pet, pose, size / 2, size * 0.9, size * (pet.species === 'wiggles' ? 0.62 : 0.85) / (scaleFor(pet.stage)));
      }
      if (silhouette) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = 'rgba(90,74,94,0.35)';
        ctx.fillRect(0, 0, size, size);
        ctx.globalCompositeOperation = 'source-over';
      }
    };
    draw(start);
    if (!still && !silhouette) return animate(canvas, draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size, still, calm]);
  return <canvas ref={ref} className={`tt-portrait ${className}`} style={{ width: size, height: size }} aria-hidden="true" />;
}

/** Portraits fill their frame at every stage. */
function scaleFor(stage: Stage) {
  return stage === 'baby' || stage === 'egg' ? 0.62 * 1.25 : stage === 'child' ? 0.76 * 1.15 : stage === 'teen' ? 0.88 * 1.05 : 1;
}

export function FoodPic({ id, size = 56 }: { id: string; size?: number }) {
  return <ArtCanvas size={size} draw={(c) => drawFood(c, id, size / 2, size * 0.55, size * 0.85)} deps={id} />;
}

export function ToyPic({ id, size = 56 }: { id: string; size?: number }) {
  return <ArtCanvas size={size} draw={(c) => drawToy(c, id, size / 2, size * 0.85, size * 0.85)} deps={id} />;
}

export function ArtCanvas({ size, draw, deps }: { size: number; draw: (c: CanvasRenderingContext2D) => void; deps: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    draw(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />;
}

export function Toggle({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`tt-toggle${disabled ? ' is-disabled' : ''}`}>
      <span className="tt-toggle__text">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="tt-toggle__track" aria-hidden="true">
        <span />
      </span>
    </label>
  );
}
