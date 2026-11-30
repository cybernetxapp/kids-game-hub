import { StarIcon } from './icons';

/** Three star slots for a bit mask (bit i = star i). */
export function Stars({ mask, size = 22, label }: { mask: number; size?: number; label?: string }) {
  const count = [0, 1, 2].filter((i) => mask & (1 << i)).length;
  return (
    <span className="hd-stars" role="img" aria-label={label ?? `${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <StarIcon key={i} size={size} filled={(mask & (1 << i)) !== 0} />
      ))}
    </span>
  );
}

export function Logo() {
  const letters = 'Hop Dash'.split('');
  return (
    <h1 className="hd-logo" aria-label="Hop Dash">
      {letters.map((ch, i) =>
        ch === ' ' ? (
          <span key={i} className="hd-logo__space" />
        ) : (
          <span key={i} className="hd-logo__letter" style={{ animationDelay: `${i * 0.07}s` }} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
    </h1>
  );
}
