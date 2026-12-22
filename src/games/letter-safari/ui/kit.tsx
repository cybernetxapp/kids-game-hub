import { useEffect, useRef, type ReactNode } from 'react';
import type { SafariAudio, SayPart } from '../audio/voice';

/** Shared UI pieces: icons, buttons, the star counter, sparkles. */

export type IconName = 'home' | 'back' | 'speaker' | 'star' | 'lock' | 'check' | 'book' | 'tent' | 'letters' | 'map' | 'grownups' | 'next' | 'pencil' | 'ear' | 'binoculars' | 'trail' | 'close' | 'play' | 'hand';

export function Icon({ name, size = 28 }: { name: IconName; size?: number }) {
  const s = { width: size, height: size };
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'home':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M3 11 12 3l9 8" {...common} /><path d="M5 10v10h5v-6h4v6h5V10" {...common} /></svg>;
    case 'back':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M15 4 7 12l8 8" {...common} strokeWidth={3.2} /></svg>;
    case 'next':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M9 4l8 8-8 8" {...common} strokeWidth={3.2} /></svg>;
    case 'play':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor" /></svg>;
    case 'speaker':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12" {...common} /></svg>;
    case 'ear':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0" {...common} /><path d="M10 9a2 2 0 0 1 4 0c0 1.5-2 2-2 3.5" {...common} /></svg>;
    case 'star':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z" fill="currentColor" /></svg>;
    case 'lock':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" /><path d="M8 10V7a4 4 0 0 1 8 0v3" {...common} /></svg>;
    case 'check':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" {...common} strokeWidth={3.4} /></svg>;
    case 'close':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" {...common} strokeWidth={3.2} /></svg>;
    case 'book':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" {...common} /><path d="M4 19V5M8 7h7" {...common} /></svg>;
    case 'tent':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M2 20 12 4l10 16z" {...common} /><path d="M12 4v16M9 20l3-6 3 6" {...common} /></svg>;
    case 'letters':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M3 19 7.5 6 12 19M5 14.5h5" {...common} /><path d="M15 9.5a3 3 0 1 1 0 6h-0.5v-6zM14.5 15.5V19" {...common} /></svg>;
    case 'map':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" {...common} /><path d="M9 4v14M15 6v14" {...common} /></svg>;
    case 'grownups':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><circle cx="12" cy="12" r="3.2" {...common} /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" {...common} /></svg>;
    case 'pencil':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" {...common} /><path d="M13.5 6.5l4 4" {...common} /></svg>;
    case 'binoculars':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><circle cx="6.5" cy="15" r="4" {...common} /><circle cx="17.5" cy="15" r="4" {...common} /><path d="M10.5 15h3M5 11l2-6h3l1 6M19 11l-2-6h-3l-1 6" {...common} /></svg>;
    case 'trail':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M5 21c0-4 4-4 4-8s-4-4-4-8M15 21c0-4 4-4 4-8s-4-4-4-8" {...common} strokeDasharray="2 3" /></svg>;
    case 'hand':
      return <svg viewBox="0 0 24 24" {...s} aria-hidden="true"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v7M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.5 0-4-1.5-5.5-4L4 13.5a1.5 1.5 0 0 1 2.5-1.6L8 14" {...common} /></svg>;
  }
}

export function RoundButton({ icon, label, onClick, tone = 'light', size = 'md', badge, pulse, disabled }: { icon: IconName; label: string; onClick: () => void; tone?: 'light' | 'gold' | 'green' | 'blue'; size?: 'sm' | 'md' | 'lg'; badge?: ReactNode; pulse?: boolean; disabled?: boolean }) {
  return (
    <button type="button" className={`ls-round ls-round--${tone} ls-round--${size}${pulse ? ' is-pulsing' : ''}`} onClick={onClick} aria-label={label} title={label} disabled={disabled}>
      <Icon name={icon} size={size === 'lg' ? 40 : size === 'sm' ? 22 : 28} />
      {badge != null && <span className="ls-badge">{badge}</span>}
    </button>
  );
}

export function StarCount({ n }: { n: number }) {
  return (
    <div className="ls-starcount" aria-label={`${n} safari stars`}>
      <Icon name="star" size={26} />
      <span>{n}</span>
    </div>
  );
}

export function Stars({ n, of = 3, size = 34, animate = false }: { n: number; of?: number; size?: number; animate?: boolean }) {
  return (
    <div className={`ls-stars${animate ? ' ls-stars--pop' : ''}`} aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={i < n ? 'is-on' : ''} style={{ animationDelay: `${0.25 + i * 0.3}s` }}>
          <Icon name="star" size={size} />
        </span>
      ))}
    </div>
  );
}

/** A speaker button that replays a spoken prompt. */
export function Replay({ audio, parts, label = 'Hear it again', size = 'md' }: { audio: SafariAudio; parts: SayPart[]; label?: string; size?: 'sm' | 'md' | 'lg' }) {
  return <RoundButton icon="speaker" label={label} tone="blue" size={size} onClick={() => void audio.say(parts)} />;
}

/** Bursting sparkles for celebrations (decorative; hidden with reduced motion). */
export function Sparkles({ count = 14 }: { count?: number }) {
  const colours = ['#FFD54F', '#FF7096', '#4FC3F7', '#81C784', '#FFB13D', '#C77DFF'];
  return (
    <div className="ls-sparkles" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const d = 90 + (i % 3) * 40;
        return (
          <span
            key={i}
            style={{
              ['--dx' as string]: `${Math.cos(a) * d}px`,
              ['--dy' as string]: `${Math.sin(a) * d}px`,
              background: colours[i % colours.length],
              animationDelay: `${(i % 4) * 0.05}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * False once the component has gone. Activities speak, wait, then move on; check this after every
 * wait, or a child who has already left is pulled back (or hears the old activity carry on).
 */
export function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

/** Letter card colours, cycled so neighbouring cards look different. */
export const CARD_COLOURS = ['#FF8A65', '#4FC3F7', '#81C784', '#FFB13D', '#BA68C8', '#F06292', '#4DB6AC', '#7986CB'];
