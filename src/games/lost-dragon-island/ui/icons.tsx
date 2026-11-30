import type { ReactElement } from 'react';

/** Hand-drawn style SVG icons for buttons (original artwork, no icon fonts or emoji). */

type IconName =
  | 'close'
  | 'book'
  | 'egg'
  | 'build'
  | 'brush'
  | 'map'
  | 'gear'
  | 'scroll'
  | 'heart'
  | 'food'
  | 'ball'
  | 'music'
  | 'jump'
  | 'wing'
  | 'moon'
  | 'stretch'
  | 'magic'
  | 'camera'
  | 'star'
  | 'starOutline'
  | 'home'
  | 'eye'
  | 'pencil'
  | 'undo'
  | 'flip'
  | 'palette'
  | 'trash'
  | 'check'
  | 'plus'
  | 'minus'
  | 'arrowUp'
  | 'move'
  | 'lock'
  | 'back'
  | 'sparkle'
  | 'boat'
  | 'leaf'
  | 'cog';

const PATHS: Record<IconName, ReactElement> = {
  close: <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" fill="none" />,
  book: (
    <>
      <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" fill="currentColor" opacity=".85" />
      <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="currentColor" />
      <path d="M15 8h3M15 11h3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
    </>
  ),
  egg: (
    <>
      <path d="M12 2.5c4 0 7 6.2 7 11.2A7 7 0 0 1 5 13.7C5 8.7 8 2.5 12 2.5z" fill="currentColor" />
      <path d="M7 12l2.5-1.5L12 12l2.5-1.5L17 12" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".8" />
    </>
  ),
  build: (
    <>
      <path d="M3 21l9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M11 4.5l3-2 7.5 7.5-2 3-3-3-2.5 2.5L11 9.5l2-2z" fill="currentColor" />
    </>
  ),
  brush: (
    <>
      <path d="M20 3c-3 1-9 7-11 10l2 2c3-2 9-8 10-11z" fill="currentColor" />
      <path d="M8.5 14C6 14 4 16 4 18.5c0 1-.5 1.5-1 2 3 .5 7-.5 7.5-4z" fill="currentColor" opacity=".8" />
    </>
  ),
  map: <path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5zM9 4v14M15 6.5v14" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinejoin="round" />,
  gear: (
    <path
      d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8 3.5l2-1.5-2-3.5-2.4.8a7 7 0 0 0-1.7-1L15.5 4h-4l-.4 2.8a7 7 0 0 0-1.7 1L7 7 5 10.5 7 12l-2 1.5 2 3.5 2.4-.8a7 7 0 0 0 1.7 1l.4 2.8h4l.4-2.8a7 7 0 0 0 1.7-1l2.4.8 2-3.5z"
      fill="currentColor"
      fillRule="evenodd"
    />
  ),
  cog: <circle cx="12" cy="12" r="4" fill="currentColor" />,
  scroll: (
    <>
      <path d="M6 3h11a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6" fill="currentColor" />
      <path d="M8 8h8M8 11.5h8M8 15h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
    </>
  ),
  heart: <path d="M12 20.5S3.5 15 3.5 9A4.5 4.5 0 0 1 12 6.6 4.5 4.5 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5z" fill="currentColor" />,
  food: (
    <>
      <circle cx="9" cy="14" r="5" fill="currentColor" />
      <circle cx="15.5" cy="12.5" r="4.5" fill="currentColor" opacity=".8" />
      <path d="M12 8c0-2 1-4 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
  ball: (
    <>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" />
      <path d="M4 10c5 2 11 2 16 0M6 17c4-3 8-3 12 0" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".7" />
    </>
  ),
  music: <path d="M9 18a3 3 0 1 1-2-2.8V5l11-2v12a3 3 0 1 1-2-2.8V6.4L9 7.7z" fill="currentColor" />,
  jump: (
    <>
      <path d="M12 3l5 6h-3v5h-4V9H7z" fill="currentColor" />
      <path d="M5 20h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  wing: <path d="M3 18C6 8 13 4 21 4c-2 3-3 5-6 6 2 0 3 0 4-1-2 4-5 6-9 6 1 1 2 1 3 1-3 2-6 2-10 2z" fill="currentColor" />,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" />,
  stretch: <path d="M3 17c3-1 4-5 7-5s4 3 7 3 3-3 4-6" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />,
  magic: (
    <>
      <path d="M4 20L15 9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M17 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM8 3l.6 1.6 1.6.6-1.6.6L8 7.4l-.6-1.6L5.8 5.2l1.6-.6z" fill="currentColor" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="currentColor" />
      <circle cx="12" cy="13.5" r="3.8" fill="#fff" opacity=".85" />
    </>
  ),
  star: <path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17.4l-6.1 3.4 1.4-6.7-5-4.6 6.8-.8z" fill="currentColor" />,
  starOutline: <path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17.4l-6.1 3.4 1.4-6.7-5-4.6 6.8-.8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="currentColor" />
      <circle cx="12" cy="12" r="3.5" fill="#fff" />
    </>
  ),
  pencil: <path d="M4 20l1-4L16 5l3 3L8 19zM14.5 6.5l3 3" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinejoin="round" />,
  undo: <path d="M9 7H4V2M4.5 7A8 8 0 1 1 5 16.5" stroke="currentColor" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  flip: <path d="M12 3v18M9 7L3 17h6zM15 7l6 10h-6z" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinejoin="round" />,
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z" fill="currentColor" />
      <circle cx="7.5" cy="11" r="1.6" fill="#fff" />
      <circle cx="11" cy="7" r="1.6" fill="#fff" />
      <circle cx="15.5" cy="8" r="1.6" fill="#fff" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  check: <path d="M4.5 12.5l5 5 10-11" stroke="currentColor" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  plus: <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />,
  minus: <path d="M5 12h14" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />,
  arrowUp: <path d="M12 20V5M5.5 11L12 4.5 18.5 11" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  move: <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />,
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.6" fill="none" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  sparkle: <path d="M12 2c.7 5 2.5 7 8 8-5.5 1-7.3 3-8 8-.7-5-2.5-7-8-8 5.5-1 7.3-3 8-8z" fill="currentColor" />,
  boat: (
    <>
      <path d="M3 15h18l-3 5H6z" fill="currentColor" />
      <path d="M12 3v11M12 4l7 9h-7z" fill="currentColor" opacity=".8" />
    </>
  ),
  leaf: <path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8" fill="currentColor" stroke="currentColor" strokeWidth="1" />,
};

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

export type { IconName };
