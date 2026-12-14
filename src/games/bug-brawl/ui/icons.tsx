import type { CSSProperties } from 'react';

/**
 * Original line icons for the interface and abilities (24×24, round strokes). Ability data
 * refers to these by name, so a new ability can reuse any icon here.
 */

const P: Record<string, string> = {
  play: 'M8 5.5v13l10.5-6.5z',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  token: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5M12 7v10M9 14.5c0 1.5 1.3 2.5 3 2.5s3-1 3-2.5',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4v3h-4z',
  book: 'M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5zM12 6v13.5',
  hat: 'M4 17h16M6.5 17c0-6 2-10 5.5-10s5.5 4 5.5 10M9 12.5h6',
  shop: 'M4 9h16l-1.5 11h-13zM8 9V7a4 4 0 0 1 8 0v2',
  bug: 'M12 7a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM10 5l-1.5-2M14 5l1.5-2M9 11H5M15 11h4M9 15l-3.5 2M15 15l3.5 2M9 10L6 8M15 10l3-2M10 7.5h4',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  training: 'M4 12h3M17 12h3M7 8v8M17 8v8M7 12h10M10 9v6M14 9v6',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  bolt: 'M13 2L5 13h6l-1 9 8-12h-6z',
  shell: 'M4 15a8 8 0 0 1 16 0zM12 7v8M8 8.5l1.5 6.5M16 8.5L14.5 15M3 15h18v2.5H3z',
  horn: 'M5 19c3-1 5-3 6-6s1-6 4-9c-.5 3 .5 6 2 8s1.5 5-1 7H5z',
  tremor: 'M2 16l3-3 3 3 3-6 3 6 3-3 3 3 2-2M5 20h14',
  ball: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM7 9c2 1 4 1 6-1M8 15c3-1 6 0 8 2',
  jaw: 'M4 8c5-4 11-4 16 0-3 0-5 2-6 4M4 16c5 4 11 4 16 0-3 0-5-2-6-4M9 10l1 2-1 2',
  blade: 'M5 19L17 7l2-3-3 2L4 18zM14 4l6 6',
  pounce: 'M4 18c3-8 9-12 16-12M16 3l4 3-3 4M4 21h8',
  counter: 'M4 9h11l-3-3M20 15H9l3 3',
  flower: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 9.5c-1-3-1-5 0-6.5 1 1.5 1 3.5 0 6.5M14.5 12c3-1 5-1 6.5 0-1.5 1-3.5 1-6.5 0M12 14.5c1 3 1 5 0 6.5-1-1.5-1-3.5 0-6.5M9.5 12c-3 1-5 1-6.5 0 1.5-1 3.5-1 6.5 0',
  combo: 'M5 5l6 6M9 3l6 6M13 11l6 6M5 19h6M14 5h5v5',
  jump: 'M12 21V9M7 13l5-5 5 5M6 4h12',
  kick: 'M5 4l5 7-2 7h4l2-6 6 2M10 11l5-3',
  wind: 'M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8',
  gust: 'M4 7c4-2 8 2 12 0M4 12c4-2 8 2 16 0M4 17c4-2 8 2 12 0',
  dive: 'M12 3v15M6 12l6 6 6-6M5 21h14',
  sting: 'M3 12h12M15 8l6 4-6 4z',
  honey: 'M12 3l7.5 4.5v9L12 21l-7.5-4.5v-9zM12 3v6M4.5 7.5L12 12l7.5-4.5M12 12v9',
  nectar: 'M8 3h8M9 3v5L5 17a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-4-9V3M7 14h10',
  pollen: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 6h.01M19 7h.01M4 15h.01M19 17h.01M12 4h.01M10 20h.01M7 11h.01M17 12h.01',
  shield: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z',
  buzz: 'M3 12c2-3 4 3 6 0s4 3 6 0 4 3 6 0M7 6l2 2M17 6l-2 2M7 18l2-2M17 18l-2-2',
  mud: 'M5 15a7 4 0 1 0 14 0 7 4 0 1 0-14 0zM8 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  nest: 'M4 12c0 5 4 8 8 8s8-3 8-8M3 12h18M6 9c2-2 4-1 6 1M18 9c-2-2-4-1-6 1',
  ants: 'M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 10V7M16 10V7M4 16l3-2M10 16l-1-2M12 16l3-2M20 16l-3-2',
  formation: 'M12 4l3 5H9zM6 13l3 5H3zM18 13l3 5h-6zM12 9v4M9 15h6',
  trap: 'M12 3v18M3 12h18M5.5 5.5l13 13M18.5 5.5l-13 13M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  power: 'M7 11V6a2 2 0 0 1 4 0v4M11 10V5a2 2 0 0 1 4 0v5M15 10V7a2 2 0 0 1 4 0v6a7 7 0 0 1-7 7c-3 0-5-2-6-4l-2-4a2 2 0 0 1 3-2l2 2',
  spray: 'M4 14h5l3-3v6l-3-3M15 9l4-2M15 12h5M15 15l4 2',
  mist: 'M4 10a4 4 0 0 1 7-2 3.5 3.5 0 0 1 6 1 3 3 0 0 1 0 6H6a3 3 0 0 1-2-5zM7 19h3M13 19h4',
  sand: 'M5 18h14M7 15h.01M10 13h.01M13 15h.01M16 12h.01M9 9h.01M14 9h.01M12 6h.01',
  dash: 'M3 8h7M2 12h9M3 16h7M13 6l7 6-7 6z',
  ring: 'M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 12m-7 0a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
  smoke: 'M6 16a3 3 0 0 1 1-6 4 4 0 0 1 7-1 3 3 0 0 1 4 4 2.5 2.5 0 0 1-1 4H6zM9 20h6',
  spin: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  leaf: 'M5 19C5 10 10 5 20 4c-1 10-6 15-15 15zM5 19l8-8',
  glow: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  spikes: 'M3 18l3-8 3 8 3-10 3 10 3-8 3 8z',
  armor: 'M6 4h12v6c0 5-3 8-6 10-3-2-6-5-6-10zM6 9h12M12 4v16',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 3',
  wing: 'M4 18C6 9 12 4 21 4c-2 7-7 12-17 14zM8 14c3-1 6-3 9-6',
  crown: 'M4 18h16M5 18L3.5 7l5 4L12 5l3.5 6 5-4L19 18z',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.5v1',
  music: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  retry: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
  xp: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
  plus: 'M12 5v14M5 12h14',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  paint: 'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8zM7.5 11h.01M9.5 7h.01M14.5 7h.01M17 10.5h.01',
  moon: 'M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5zM17 4l.8 2.2L20 7l-2.2.8L17 10l-.8-2.2L14 7l2.2-.8z',
  wave: 'M2 16c3 0 3-9 8-9 4 0 4 5 1 5 0 4 4 4 5 4 2 0 3-1 6-1M2 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 8 0',
  dig: 'M12 2v11M8 9l4 4 4-4M3 20c2-4 5-6 9-6s7 2 9 6z',
  snake: 'M6 20c8 1 12-3 8-6s-8-3-6-7 8-4 9-1-2 4-4 3M18 8.5l3 1.5M14.5 6h.01',
  two: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 2-5 5-5s4 2 4 5M12 19c0-3 1-5 4-5s5 2 5 5',
  swap: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
};

const FILLED = new Set(['play', 'star', 'heart', 'bolt', 'xp', 'crown', 'sparkle']);

export type IconName = keyof typeof P | string;

export function Icon({ name, size = 22, className, style, title }: { name: IconName; size?: number; className?: string; style?: CSSProperties; title?: string }) {
  const d = P[name] ?? P.star;
  const filled = FILLED.has(name);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 1.2 : 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

/** The Battle Token: a golden coin with a little beetle stamped on it. */
export function TokenIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#F2A300" />
      <circle cx="12" cy="12" r="8.6" fill="#FFD24A" stroke="#E89A00" strokeWidth="1.2" />
      <ellipse cx="12" cy="13" rx="3.6" ry="4.4" fill="#C87A00" />
      <circle cx="12" cy="8.2" r="1.8" fill="#C87A00" />
      <path d="M12 9v8.4M8.4 11l-2-1M15.6 11l2-1M8.4 14.5l-2 1M15.6 14.5l2 1" stroke="#C87A00" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M8.5 6.5a5 5 0 0 1 4-1.8" stroke="#FFF4C8" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
