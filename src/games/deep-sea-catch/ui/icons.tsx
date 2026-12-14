import type { ReactNode } from 'react';

/** Small original SVG icons for the Deep Sea Catch interface. */

function Svg({ size = 24, children, label }: { size?: number; children: ReactNode; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined} focusable="false">
      {children}
    </svg>
  );
}

/** Shell Coin: a golden coin with a scallop shell. */
export function CoinIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="10.5" fill="#FFC83A" stroke="#C98A00" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="7.6" fill="#FFDD6E" />
      <path d="M12 6.4c-3.3 0-5.6 2.6-5.6 5.4 0 .6.3 1 .8 1.2l3.2 1.6h3.2l3.2-1.6c.5-.2.8-.6.8-1.2 0-2.8-2.3-5.4-5.6-5.4z" fill="#F29E1F" />
      <path d="M12 7v7.2M9.4 7.7l1.4 6.5M14.6 7.7l-1.4 6.5M7.4 9.6l2.6 4.8M16.6 9.6l-2.6 4.8" stroke="#FFE9A6" strokeWidth="0.9" strokeLinecap="round" />
      <rect x="10.2" y="14.6" width="3.6" height="2" rx="0.8" fill="#F29E1F" />
    </Svg>
  );
}

export function PlayIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8a1 1 0 000-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2z" fill="currentColor" />
    </Svg>
  );
}

export function CloseIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

export function BackIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function GearIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path
        d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8.2 4.6l1.6 1.3-1.8 3.2-2-.6a7.6 7.6 0 01-1.6.9l-.4 2.1h-3.6l-.4-2.1a7.6 7.6 0 01-1.6-.9l-2 .6L4.6 14.4l1.6-1.3a7.6 7.6 0 010-1.8L4.6 10l1.8-3.2 2 .6a7.6 7.6 0 011.6-.9L10.4 4.4h3.6l.4 2.1c.6.2 1.1.5 1.6.9l2-.6 1.8 3.2-1.6 1.3c.1.6.1 1.2 0 1.8z"
        fill="currentColor"
      />
    </Svg>
  );
}

export function ShopIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4 9h16l-1.3 10.2a2 2 0 01-2 1.8H7.3a2 2 0 01-2-1.8L4 9z" fill="currentColor" />
      <path d="M8.5 9V7.5a3.5 3.5 0 017 0V9" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function BookIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M3 5.5C5.5 4.3 8.6 4.3 11 5.8v14c-2.4-1.5-5.5-1.5-8-.3v-14zM21 5.5c-2.5-1.2-5.6-1.2-8 .3v14c2.4-1.5 5.5-1.5 8-.3v-14z" fill="currentColor" />
    </Svg>
  );
}

export function FishIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M2.5 12c3.5-5 9-6.2 13.6-3.4L21 5.5v13l-4.9-3.1C11.5 18.2 6 17 2.5 12z" fill="currentColor" />
      <circle cx="7" cy="11" r="1.3" fill="#fff" />
    </Svg>
  );
}

export function TackleIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4 20L18 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 4v9.5a2.8 2.8 0 11-5.6 0" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="7.5" cy="16.5" r="2.4" fill="currentColor" />
    </Svg>
  );
}

export function ArrowIcon({ size = 24, dir }: { size?: number; dir: 'left' | 'right' }) {
  return (
    <Svg size={size}>
      <path d={dir === 'left' ? 'M15 4L7 12l8 8' : 'M9 4l8 8-8 8'} stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function HookIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M13 2.5v11.5a4 4 0 11-8 0v-2.2l2.5 2" stroke="currentColor" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="2.8" r="1.6" fill="currentColor" />
    </Svg>
  );
}

export function ReelIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2.6" fill="none" />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      <path d="M12 12l5.5-5.5M19 3v4.5h-4.5" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SonarIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="2.6" fill="currentColor" />
      <path d="M7.5 7.5a6.4 6.4 0 000 9M16.5 7.5a6.4 6.4 0 010 9M4.5 4.5a10.6 10.6 0 000 15M19.5 4.5a10.6 10.6 0 010 15" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function LockIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor" />
      <path d="M8 10V7.5a4 4 0 018 0V10" stroke="currentColor" strokeWidth="2.6" fill="none" />
    </Svg>
  );
}

export function CheckIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M4.5 12.5l5 5 10-11" stroke="currentColor" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function StarIcon({ size = 16, filled = true }: { size?: number; filled?: boolean }) {
  return (
    <Svg size={size}>
      <path
        d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DepthIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M12 3v15M6.5 13l5.5 6 5.5-6" stroke="currentColor" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function HomeIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.5h4.5V15h3v4.5H18V10" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PearlIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx="12" cy="12" r="9.5" fill="#EFE6FF" stroke="#9C8ACB" strokeWidth="1.6" />
      <path d="M19.5 14.5a8 8 0 01-11 4.6 9 9 0 0011-4.6z" fill="#C9B8EE" />
      <ellipse cx="8.8" cy="8.2" rx="3.2" ry="2.1" fill="#fff" transform="rotate(-35 8.8 8.2)" />
    </Svg>
  );
}

export function MapIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" fill="currentColor" />
      <path d="M9 4v13.5M15 6.5V20" stroke="#fff" strokeWidth="1.4" opacity=".55" />
      <path d="M10.8 10.5l2.6 2.6m0-2.6l-2.6 2.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function ListIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" />
      <path d="M7.5 8.5l1.2 1.2 2-2.2M7.5 14.5l1.2 1.2 2-2.2M13 8.8h4M13 14.8h4" stroke="#fff" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function TankIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M3 5h18v13a2 2 0 01-2 2H5a2 2 0 01-2-2z" fill="currentColor" />
      <path d="M7 12.5c1.8-2.6 4.8-3 7-1.4l2.4-1.6v6l-2.4-1.6c-2.2 1.6-5.2 1.2-7-1.4z" fill="#fff" />
      <circle cx="9.6" cy="12" r=".8" fill="currentColor" />
      <path d="M2.5 4.2h19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}
