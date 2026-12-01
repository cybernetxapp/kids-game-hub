import type { ReactNode } from 'react';

/** Hand-made SVG icons (no icon fonts, no network). 24x24 viewBox, chunky and friendly. */

export type IconName =
  | 'food'
  | 'play'
  | 'clean'
  | 'medicine'
  | 'moon'
  | 'sun'
  | 'bulb'
  | 'teach'
  | 'status'
  | 'menu'
  | 'coin'
  | 'heart'
  | 'back'
  | 'close'
  | 'shop'
  | 'hat'
  | 'room'
  | 'book'
  | 'album'
  | 'award'
  | 'gear'
  | 'lock'
  | 'check'
  | 'star'
  | 'egg'
  | 'grow'
  | 'sad'
  | 'tired'
  | 'poop'
  | 'ball'
  | 'hand'
  | 'music'
  | 'sparkle'
  | 'clock'
  | 'help'
  | 'dice';

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const PATHS: Record<IconName, ReactNode> = {
  food: (
    <>
      <path d="M3 11h18a9 9 0 0 1-18 0z" fill="currentColor" opacity="0.25" />
      <path d="M3 11h18a9 9 0 0 1-18 0z" {...S} />
      <circle cx="9" cy="8" r="1.6" fill="currentColor" />
      <circle cx="13" cy="7" r="1.6" fill="currentColor" />
      <circle cx="16" cy="9" r="1.4" fill="currentColor" />
    </>
  ),
  play: (
    <>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" opacity="0.25" />
      <circle cx="12" cy="12" r="8.5" {...S} />
      <path d="M4 10c5 2 11 2 16 0M5 15c4 1.5 10 1.5 14 0" {...S} />
    </>
  ),
  clean: (
    <>
      <circle cx="8" cy="8" r="3.5" {...S} />
      <circle cx="15.5" cy="6" r="2.2" {...S} />
      <circle cx="15" cy="14" r="5" fill="currentColor" opacity="0.25" />
      <circle cx="15" cy="14" r="5" {...S} />
      <path d="M13 12.5a2 2 0 0 1 2-1.5" {...S} />
    </>
  ),
  medicine: (
    <>
      <rect x="6" y="7" width="12" height="14" rx="3" fill="currentColor" opacity="0.25" />
      <rect x="6" y="7" width="12" height="14" rx="3" {...S} />
      <path d="M9 3h6v4H9z" {...S} />
      <path d="M12 11.5c-1.2-1.4-3.3-.4-2.6 1.3.5 1.2 2.6 2.7 2.6 2.7s2.1-1.5 2.6-2.7c.7-1.7-1.4-2.7-2.6-1.3z" fill="currentColor" />
    </>
  ),
  moon: (
    <>
      <path d="M19 15.5A8 8 0 0 1 8.5 5a8 8 0 1 0 10.5 10.5z" fill="currentColor" opacity="0.25" />
      <path d="M19 15.5A8 8 0 0 1 8.5 5a8 8 0 1 0 10.5 10.5z" {...S} />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" opacity="0.3" />
      <circle cx="12" cy="12" r="4.5" {...S} />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" {...S} />
    </>
  ),
  bulb: (
    <>
      <path d="M8.5 15.5a6 6 0 1 1 7 0V18h-7z" fill="currentColor" opacity="0.25" />
      <path d="M8.5 15.5a6 6 0 1 1 7 0V18h-7z" {...S} />
      <path d="M9.5 21h5" {...S} />
    </>
  ),
  teach: (
    <>
      <path d="M12 3l9 4.5-9 4.5-9-4.5z" fill="currentColor" opacity="0.25" />
      <path d="M12 3l9 4.5-9 4.5-9-4.5z" {...S} />
      <path d="M6.5 9.5v5c2.8 2.5 8.2 2.5 11 0v-5M21 7.5v6" {...S} />
    </>
  ),
  status: (
    <>
      <path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.2 12 20 12 20z" fill="currentColor" opacity="0.25" />
      <path d="M3.5 12h4l2-3 3 6 2-3h6" {...S} />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" {...S} />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="9" fill="#FFD34D" stroke="#C98A00" strokeWidth="2" />
      <path d="M12 16.5s-4.5-2.7-4.5-5.7a2.4 2.4 0 0 1 4.5-1.2 2.4 2.4 0 0 1 4.5 1.2c0 3-4.5 5.7-4.5 5.7z" fill="#FF8FB1" />
    </>
  ),
  heart: (
    <path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.2 12 20 12 20z" fill="currentColor" />
  ),
  back: <path d="M15 5l-7 7 7 7" {...S} strokeWidth={3} />,
  close: <path d="M6 6l12 12M18 6L6 18" {...S} strokeWidth={3} />,
  shop: (
    <>
      <path d="M4 9h16l-1.5 11h-13z" fill="currentColor" opacity="0.25" />
      <path d="M4 9h16l-1.5 11h-13z" {...S} />
      <path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" {...S} />
    </>
  ),
  hat: (
    <>
      <path d="M7 16V9a5 5 0 0 1 10 0v7" fill="currentColor" opacity="0.25" />
      <path d="M7 16V9a5 5 0 0 1 10 0v7M3.5 16.5h17" {...S} />
      <path d="M7 13h10" {...S} />
    </>
  ),
  room: (
    <>
      <path d="M4 11l8-7 8 7v9H4z" fill="currentColor" opacity="0.25" />
      <path d="M4 11l8-7 8 7v9H4z" {...S} />
      <path d="M10 20v-5h4v5" {...S} />
    </>
  ),
  book: (
    <>
      <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" fill="currentColor" opacity="0.25" />
      <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" {...S} />
    </>
  ),
  album: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" opacity="0.25" />
      <rect x="4" y="4" width="16" height="16" rx="3" {...S} />
      <path d="M12 16s-3.5-2-3.5-4.4a1.9 1.9 0 0 1 3.5-1 1.9 1.9 0 0 1 3.5 1C15.5 14 12 16 12 16z" fill="currentColor" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5.5" fill="currentColor" opacity="0.25" />
      <circle cx="12" cy="9" r="5.5" {...S} />
      <path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5" {...S} />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" {...S} />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" {...S} />
      <circle cx="12" cy="12" r="6.5" {...S} />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" opacity="0.25" />
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" {...S} />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" {...S} />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" {...S} strokeWidth={3} />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" />,
  egg: (
    <>
      <path d="M12 3c3.8 0 6.5 6 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 9 8.2 3 12 3z" fill="currentColor" opacity="0.25" />
      <path d="M12 3c3.8 0 6.5 6 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 9 8.2 3 12 3z" {...S} />
    </>
  ),
  grow: (
    <>
      <path d="M12 21V10" {...S} />
      <path d="M12 12c-4 0-6-2.5-6-6 4 0 6 2.5 6 6zM12 10c0-3.5 2-6 6-6 0 3.5-2 6-6 6z" fill="currentColor" opacity="0.35" />
      <path d="M12 12c-4 0-6-2.5-6-6 4 0 6 2.5 6 6zM12 10c0-3.5 2-6 6-6 0 3.5-2 6-6 6z" {...S} />
    </>
  ),
  sad: (
    <>
      <circle cx="12" cy="12" r="9" {...S} />
      <circle cx="9" cy="10" r="1.2" fill="currentColor" />
      <circle cx="15" cy="10" r="1.2" fill="currentColor" />
      <path d="M8.5 16.5a4.5 4.5 0 0 1 7 0" {...S} />
    </>
  ),
  tired: (
    <>
      <path d="M5 8h5l-5 6h5M13 4h6l-6 7h6" {...S} />
    </>
  ),
  poop: (
    <>
      <path d="M5 19h14a3 3 0 0 0-2-5 3 3 0 0 0-2-4 3 3 0 0 0-3-5c-1 2-3 2.5-3 5a3 3 0 0 0-2 4 3 3 0 0 0-2 5z" fill="currentColor" opacity="0.3" />
      <path d="M5 19h14a3 3 0 0 0-2-5 3 3 0 0 0-2-4 3 3 0 0 0-3-5c-1 2-3 2.5-3 5a3 3 0 0 0-2 4 3 3 0 0 0-2 5z" {...S} />
    </>
  ),
  ball: (
    <>
      <circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.25" />
      <circle cx="12" cy="12" r="8" {...S} />
      <path d="M4.5 9.5c5 2 10 2 15 0" {...S} />
    </>
  ),
  hand: (
    <>
      <path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-7a1.5 1.5 0 0 1 3 0v7M14 11.5V7a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.5-1.6L8 15" {...S} />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6l10-2v12" {...S} />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
    </>
  ),
  sparkle: <path d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z" fill="currentColor" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" {...S} />
      <path d="M12 7v5l3 2" {...S} />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" {...S} />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7" {...S} />
      <circle cx="12" cy="17" r="1.2" fill="currentColor" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" {...S} />
      <circle cx="9" cy="9" r="1.4" fill="currentColor" />
      <circle cx="15" cy="15" r="1.4" fill="currentColor" />
      <circle cx="15" cy="9" r="1.4" fill="currentColor" />
      <circle cx="9" cy="15" r="1.4" fill="currentColor" />
    </>
  ),
};
