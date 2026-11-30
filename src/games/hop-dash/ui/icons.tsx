import type { ReactNode } from 'react';
/** Small inline SVG icons (no icon font or image requests). */
type IconProps = { size?: number; className?: string };

const svg = (size: number, className: string | undefined, children: ReactNode, viewBox = '0 0 24 24') => (
  <svg width={size} height={size} viewBox={viewBox} className={className} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export function StarIcon({ size = 24, className, filled = true }: IconProps & { filled?: boolean }) {
  return svg(
    size,
    className,
    <path
      d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z"
      fill={filled ? '#FFD23F' : 'rgba(0,0,0,0.18)'}
      stroke={filled ? '#fff' : 'rgba(255,255,255,0.8)'}
      strokeWidth="2"
      strokeLinejoin="round"
    />,
  );
}

export function PlayIcon({ size = 24, className }: IconProps) {
  return svg(size, className, <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z" fill="currentColor" />);
}

export function RetryIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4 4v5h5" />
    </g>,
  );
}

export function NextIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h13" />
      <path d="M13 6l6 6-6 6" />
    </g>,
  );
}

export function BackIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H6" />
      <path d="M11 6l-6 6 6 6" />
    </g>,
  );
}

export function GridIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g fill="currentColor">
      <rect x="3" y="3" width="8" height="8" rx="2.5" />
      <rect x="13" y="3" width="8" height="8" rx="2.5" />
      <rect x="3" y="13" width="8" height="8" rx="2.5" />
      <rect x="13" y="13" width="8" height="8" rx="2.5" />
    </g>,
  );
}

export function GearIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5" />
    </g>,
  );
}

export function LockIcon({ size = 24, className }: IconProps) {
  return svg(
    size,
    className,
    <g>
      <rect x="4.5" y="10" width="15" height="11" rx="3.5" fill="currentColor" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" strokeWidth="2.8" />
      <circle cx="12" cy="15.5" r="1.7" fill="#fff" />
    </g>,
  );
}

export function CheckIcon({ size = 24, className }: IconProps) {
  return svg(size, className, <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />);
}
