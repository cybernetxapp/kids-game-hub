import type { ReactNode } from 'react';

/** Rounded, chunky SVG icons drawn for the game (24×24 grid, stroke = currentColor). */
const I = ({ children, fill = 'none', size }: { children: ReactNode; fill?: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size ?? '1em'} height={size ?? '1em'} fill={fill} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export type IconName =
  | 'home'
  | 'back'
  | 'check'
  | 'plus'
  | 'dice'
  | 'heart'
  | 'star'
  | 'undo'
  | 'trash'
  | 'flip'
  | 'palette'
  | 'brush'
  | 'close'
  | 'music'
  | 'sound'
  | 'people'
  | 'camera'
  | 'party'
  | 'cake'
  | 'picnic'
  | 'door'
  | 'pencil'
  | 'shirt'
  | 'face'
  | 'hair'
  | 'eye'
  | 'sparkle'
  | 'left'
  | 'right'
  | 'gear'
  | 'play'
  | 'sofa'
  | 'bed'
  | 'kitchen'
  | 'bath'
  | 'tree'
  | 'wave'
  | 'dance'
  | 'jump'
  | 'laugh'
  | 'spin'
  | 'clap'
  | 'walk'
  | 'smile'
  | 'hanger'
  | 'name'
  | 'wallpaper'
  | 'floor'
  | 'house'
  | 'person-plus'
  | 'outside'
  | 'skin'
  | 'save'
  | 'mouth'
  | 'eraser'
  | 'sun'
  | 'leaf'
  | 'snow'
  | 'moon'
  | 'paw'
  | 'food'
  | 'shop'
  | 'blocks';

export function Icon({ name, size }: { name: IconName; size?: number }) {
  switch (name) {
    case 'home':
    case 'house':
      return (
        <I size={size}>
          <path d="M3 11 12 3.5 21 11" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M10 20v-5h4v5" />
        </I>
      );
    case 'back':
    case 'left':
      return (
        <I size={size}>
          <path d="M15 4 7 12l8 8" />
        </I>
      );
    case 'right':
      return (
        <I size={size}>
          <path d="m9 4 8 8-8 8" />
        </I>
      );
    case 'check':
      return (
        <I size={size}>
          <path d="M4 12.5 9.5 18 20 6" />
        </I>
      );
    case 'plus':
      return (
        <I size={size}>
          <path d="M12 4v16M4 12h16" />
        </I>
      );
    case 'close':
      return (
        <I size={size}>
          <path d="M5 5l14 14M19 5 5 19" />
        </I>
      );
    case 'dice':
      return (
        <I size={size}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
          <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
          <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="8.5" cy="15.5" r="1.2" fill="currentColor" />
        </I>
      );
    case 'heart':
      return (
        <I size={size}>
          <path d="M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7.2 4.2 4.2 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10Z" />
        </I>
      );
    case 'save':
      return (
        <I size={size}>
          <path d="M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7.2 4.2 4.2 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10Z" />
          <path d="M12 10.5v5M9.5 13h5" />
        </I>
      );
    case 'star':
    case 'sparkle':
      return (
        <I size={size}>
          <path d="M12 3.5 14.3 9l5.7.4-4.4 3.7 1.4 5.6L12 15.6l-5 3.1 1.4-5.6L4 9.4 9.7 9Z" />
        </I>
      );
    case 'undo':
      return (
        <I size={size}>
          <path d="M8 5 4 9l4 4" />
          <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
        </I>
      );
    case 'trash':
    case 'eraser':
      return (
        <I size={size}>
          <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />
          <path d="M10 11v5M14 11v5" />
        </I>
      );
    case 'flip':
      return (
        <I size={size}>
          <path d="M12 3v18" strokeDasharray="2 3" />
          <path d="M9 7 3.5 17H9Z" />
          <path d="M15 7l5.5 10H15Z" fill="currentColor" />
        </I>
      );
    case 'palette':
      return (
        <I size={size}>
          <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1.2 1.4-2.3-.7-1.2.1-2.7 1.5-2.7H17a3.5 3.5 0 0 0 3.5-3.5c0-4.7-3.8-8.5-8.5-8.5Z" />
          <circle cx="7.5" cy="11" r="1.3" fill="currentColor" />
          <circle cx="10.5" cy="7.3" r="1.3" fill="currentColor" />
          <circle cx="15" cy="8" r="1.3" fill="currentColor" />
        </I>
      );
    case 'brush':
      return (
        <I size={size}>
          <path d="M14.5 4.5 19.5 9.5 11 18l-5-5Z" />
          <path d="M6 13c-2 0-3 1.5-3 3.5V20h3.5C8.5 20 10 19 10 17" />
        </I>
      );
    case 'music':
      return (
        <I size={size}>
          <path d="M9 18V5l11-2v13" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </I>
      );
    case 'sound':
      return (
        <I size={size}>
          <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4Z" />
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        </I>
      );
    case 'people':
      return (
        <I size={size}>
          <circle cx="8.5" cy="8" r="3" />
          <circle cx="16" cy="9" r="2.5" />
          <path d="M3 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M14 14.5c3 0 6 1.5 6 4.5" />
        </I>
      );
    case 'person-plus':
      return (
        <I size={size}>
          <circle cx="9" cy="8" r="3.4" />
          <path d="M3 20c0-3.4 2.7-6 6-6s6 2.6 6 6" />
          <path d="M18.5 7v6M15.5 10h6" />
        </I>
      );
    case 'camera':
      return (
        <I size={size}>
          <path d="M3.5 8.5h3.5l1.5-2.5h7l1.5 2.5h3.5v10h-17Z" />
          <circle cx="12" cy="13" r="3.5" />
        </I>
      );
    case 'party':
      return (
        <I size={size}>
          <path d="M4 20 8.5 7.5 16.5 15.5Z" />
          <path d="M13 4c.5 1.5 0 2.5-1 3M20 11c-1.5-.5-2.5 0-3 1M17 4l-.5 2M20 7l-2 .5" />
        </I>
      );
    case 'cake':
      return (
        <I size={size}>
          <path d="M4 20h16v-7H4Z" />
          <path d="M4 15.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0 2.7-1 4 0" />
          <path d="M12 13V9M8 13v-3M16 13v-3" />
          <path d="M12 5.5c.8.8.8 1.7 0 2.3-.8-.6-.8-1.5 0-2.3Z" />
        </I>
      );
    case 'picnic':
      return (
        <I size={size}>
          <path d="M5 10h14l-1.5 9h-11Z" />
          <path d="M8 10a4 4 0 0 1 8 0" />
          <path d="M5 14h14" />
        </I>
      );
    case 'door':
    case 'outside':
      return (
        <I size={size}>
          <path d="M6 20V4h10v16" />
          <path d="M3 20h18" />
          <circle cx="13" cy="12" r="1" fill="currentColor" />
        </I>
      );
    case 'pencil':
    case 'name':
      return (
        <I size={size}>
          <path d="M15.5 4.5 19.5 8.5 8.5 19.5H4.5v-4Z" />
          <path d="M13 7l4 4" />
        </I>
      );
    case 'shirt':
    case 'hanger':
      return (
        <I size={size}>
          <path d="M8.5 4 4 6.5 5.5 11 7.5 10v10h9V10l2 1L20 6.5 15.5 4c-.5 1.5-1.8 2.5-3.5 2.5S9 5.5 8.5 4Z" />
        </I>
      );
    case 'face':
    case 'smile':
      return (
        <I size={size}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="9" cy="10.5" r="1" fill="currentColor" />
          <circle cx="15" cy="10.5" r="1" fill="currentColor" />
          <path d="M8.5 14.5c2 2 5 2 7 0" />
        </I>
      );
    case 'skin':
      return (
        <I size={size}>
          <circle cx="12" cy="9" r="5" />
          <path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />
        </I>
      );
    case 'hair':
      return (
        <I size={size}>
          <path d="M5 20c-1-6 0-14 7-14s8 8 7 14" />
          <path d="M8 13c2-.5 4.5-2.5 5.5-5 1 2.5 2 4 3 4.5" />
        </I>
      );
    case 'eye':
      return (
        <I size={size}>
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="3" />
        </I>
      );
    case 'mouth':
      return (
        <I size={size}>
          <path d="M4 10c4 1.5 12 1.5 16 0-1 5-4 8-8 8s-7-3-8-8Z" />
        </I>
      );
    case 'gear':
      return (
        <I size={size}>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
        </I>
      );
    case 'play':
      return (
        <I size={size} fill="currentColor">
          <path d="M8 5v14l11-7Z" />
        </I>
      );
    case 'sofa':
      return (
        <I size={size}>
          <path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3" />
          <path d="M2.5 13a2 2 0 0 1 4 0v1h11v-1a2 2 0 0 1 4 0v5h-19Z" />
          <path d="M5 18v2M19 18v2" />
        </I>
      );
    case 'bed':
      return (
        <I size={size}>
          <path d="M3 6v14M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-8v6" />
          <circle cx="6.5" cy="12" r="2" />
        </I>
      );
    case 'kitchen':
      return (
        <I size={size}>
          <path d="M5 11h14v9H5Z" />
          <path d="M5 11c0-4 3-7 7-7s7 3 7 7" />
          <path d="M10 15h4" />
        </I>
      );
    case 'bath':
      return (
        <I size={size}>
          <path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z" />
          <path d="M6 12V6a2 2 0 0 1 4 0" />
          <path d="M7 19l-1 2M17 19l1 2" />
        </I>
      );
    case 'tree':
      return (
        <I size={size}>
          <circle cx="12" cy="9" r="6" />
          <path d="M12 15v6M9 21h6" />
        </I>
      );
    case 'wave':
      return (
        <I size={size}>
          <path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10V5a1.5 1.5 0 0 1 3 0v6M14 10.5V7a1.5 1.5 0 0 1 3 0v6.5c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3.5 14a1.5 1.5 0 0 1 2.3-2L8 14" />
          <path d="M18.5 3.5c1 .5 1.7 1.3 2 2.5" />
        </I>
      );
    case 'dance':
      return (
        <I size={size}>
          <circle cx="12" cy="4.5" r="2" />
          <path d="M5 6.5 9 9h6l4-3M12 9v5l-3 6.5M12 14l4 3 1 3.5" />
        </I>
      );
    case 'jump':
      return (
        <I size={size}>
          <circle cx="12" cy="4" r="2" />
          <path d="M6 8l6 2 6-2M12 10v5M12 15l-4 3M12 15l4 3" />
          <path d="M6 22h12" strokeDasharray="2 3" />
        </I>
      );
    case 'laugh':
      return (
        <I size={size}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8 10l1.5-1 1.5 1M13 10l1.5-1 1.5 1" />
          <path d="M7.5 13.5h9c-.5 3-2.3 4.5-4.5 4.5s-4-1.5-4.5-4.5Z" fill="currentColor" />
        </I>
      );
    case 'spin':
      return (
        <I size={size}>
          <path d="M20 12a8 8 0 1 1-3-6.2" />
          <path d="M17 2.5v4h-4" />
        </I>
      );
    case 'clap':
      return (
        <I size={size}>
          <path d="M9 21c-3-1-5-4-4.5-7L6 7.5a1.4 1.4 0 0 1 2.7.6L8 12" />
          <path d="M8 12l4-6.5a1.4 1.4 0 0 1 2.4 1.4L12 11l3.5-4.5a1.4 1.4 0 0 1 2.2 1.7l-3.5 5 2.5-2.5a1.4 1.4 0 0 1 2 2L14 17.5c-1.5 2-3 3.5-5 3.5" />
          <path d="M17 2.5l-.5 1.5M20.5 4l-1.2 1" />
        </I>
      );
    case 'walk':
      return (
        <I size={size}>
          <circle cx="13" cy="4" r="2" />
          <path d="M8 9.5l4-2 2.5 2.5 3 1M12 7.5l-1 6 3.5 3 1 4.5M11 13.5l-3 7" />
        </I>
      );
    case 'wallpaper':
      return (
        <I size={size}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
          <path d="M8 3.5v17M12 3.5v17M16 3.5v17" strokeDasharray="1.5 3" />
        </I>
      );
    case 'floor':
      return (
        <I size={size}>
          <path d="M2.5 20 6 10h12l3.5 10Z" />
          <path d="M9 10l-1.5 10M15 10l1.5 10M4 15h16" />
        </I>
      );
    case 'sun':
      return (
        <I size={size}>
          <circle cx="12" cy="12" r="4.2" fill="currentColor" />
          <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
        </I>
      );
    case 'leaf':
      return (
        <I size={size}>
          <path d="M5 19C4 9 10 4 20 4c0 10-5 16-13 14" />
          <path d="M4 21c3-6 6-9 11-12" />
        </I>
      );
    case 'snow':
      return (
        <I size={size}>
          <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
          <path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
        </I>
      );
    case 'moon':
      return (
        <I size={size}>
          <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" fill="currentColor" />
        </I>
      );
    case 'paw':
      return (
        <I size={size}>
          <path d="M12 12c2.6 0 5 2.7 4.6 5-.4 2-2.8 1.6-4.6 1.6S7.800 19 7.400 17c-.4-2.300 2-5 4.600-5Z" fill="currentColor" />
          <path d="M5.200 10.500v.8M9.300 6v1.200M14.700 6v1.200M18.800 10.500v.8" strokeWidth={4} />
        </I>
      );
    case 'food':
      return (
        <I size={size}>
          <path d="M3.500 11h17l-1.700 7.200a2 2 0 0 1-2 1.500H7.200a2 2 0 0 1-2-1.500Z" fill="currentColor" />
          <path d="M7.500 7.500a2 2 0 0 1 3.500-1.200 2 2 0 0 1 3.400.4 1.700 1.700 0 0 1 2.600 1.600" />
        </I>
      );
    case 'shop':
      return (
        <I size={size}>
          <path d="M4 10v10h16V10" />
          <path d="M3 9.500 5 4h14l2 5.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" />
          <path d="M10 20v-5h4v5" />
        </I>
      );
    case 'blocks':
      return (
        <I size={size}>
          <rect x="3.500" y="12.500" width="8" height="8" rx="1.500" />
          <rect x="12.500" y="12.500" width="8" height="8" rx="1.500" fill="currentColor" />
          <path d="M12 3.500 16.500 10.500h-9Z" />
        </I>
      );
  }
}
