export function EmptyLibrary({
  title = 'Games are on their way!',
  text = 'New games will pop up right here, ready to play.',
}: {
  title?: string;
  text?: string;
}) {
  return (
    <section className="empty-library" aria-labelledby="empty-title">
      <svg className="empty-library__art" viewBox="0 0 320 240" aria-hidden="true">
        <defs>
          <linearGradient id="box" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF8FB8" />
            <stop offset="1" stopColor="#FF5F7E" />
          </linearGradient>
          <linearGradient id="lid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9B7BFF" />
            <stop offset="1" stopColor="#6C4DF6" />
          </linearGradient>
        </defs>
        <ellipse cx="160" cy="214" rx="110" ry="12" fill="#2B1E5C" opacity=".08" />
        <g className="float float--1">
          <path d="M92 58l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#FFD23F" />
        </g>
        <g className="float float--2">
          <circle cx="232" cy="62" r="14" fill="#2EC4B6" />
          <circle cx="227" cy="57" r="4" fill="#fff" opacity=".6" />
        </g>
        <g className="float float--3">
          <rect x="146" y="22" width="28" height="28" rx="7" fill="#4DA3FF" transform="rotate(14 160 36)" />
        </g>
        <g className="float float--2">
          <path d="M262 118c0-9 14-9 14 0 0-9 14-9 14 0 0 10-14 18-14 18s-14-8-14-18z" fill="#FF8FB8" />
        </g>
        <g className="float float--1">
          <path d="M40 120l4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" fill="#B8F28C" />
        </g>
        <rect x="88" y="120" width="144" height="92" rx="18" fill="url(#box)" />
        <rect x="88" y="150" width="144" height="12" fill="#fff" opacity=".25" />
        <circle cx="138" cy="180" r="6" fill="#2B1E5C" />
        <circle cx="182" cy="180" r="6" fill="#2B1E5C" />
        <path d="M150 192q10 9 20 0" stroke="#2B1E5C" strokeWidth="5" fill="none" strokeLinecap="round" />
        <g className="lid">
          <rect x="78" y="98" width="164" height="30" rx="12" fill="url(#lid)" />
          <rect x="146" y="92" width="28" height="12" rx="6" fill="#FFD23F" />
        </g>
      </svg>
      <h2 id="empty-title" className="empty-library__title">
        {title}
      </h2>
      <p className="empty-library__text">{text}</p>
      <ul className="empty-library__slots" aria-hidden="true">
        <li />
        <li />
        <li />
      </ul>
    </section>
  );
}
