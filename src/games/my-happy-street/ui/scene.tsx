import { memo, type ReactNode } from 'react';
import { Character } from '../character/Character';
import type { Anim, Appearance, Expression, Outfit, Pose } from '../character/types';

/** A speech bubble drawn in SVG world space above a point. */
export function SvgBubble({ x, y, text, size = 26 }: { x: number; y: number; text: string; size?: number }) {
  const w = Math.max(80, text.length * size * 0.56 + 36);
  const h = size + 24;
  return (
    <g className="mhs-svg-bubble" transform={`translate(${x} ${y})`} pointerEvents="none">
      <path d="M -12,-16 L 0,0 L 12,-16 Z" fill="#FFFFFF" stroke="#5A3D8A" strokeWidth={3} strokeLinejoin="round" />
      <rect x={-w / 2} y={-h - 14} width={w} height={h} rx={20} fill="#FFFFFF" stroke="#5A3D8A" strokeWidth={3} />
      <path d="M -10.5,-15.5 L 0,-2 L 10.5,-15.5 Z" fill="#FFFFFF" />
      <text x={0} y={-h / 2 - 14 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={700} fill="#4A2F7A" fontFamily="Fredoka Variable, Fredoka, sans-serif">
        {text}
      </text>
    </g>
  );
}

/** A resident placed in a scene. Transform via CSS so walking can transition smoothly. */
export const Placed = memo(function Placed({
  x,
  y,
  s,
  look,
  outfit,
  anim,
  expr,
  pose,
  selected,
  walkMs,
  lie,
  onPointerDown,
  label,
  held,
  children,
}: {
  x: number;
  y: number;
  s: number;
  look: Appearance;
  outfit: Outfit;
  anim: Anim;
  expr: Expression;
  pose?: Pose;
  selected?: boolean;
  walkMs?: number;
  /** lying down: rotate around the hips */
  lie?: boolean;
  onPointerDown?: (e: React.PointerEvent<SVGGElement>) => void;
  label: string;
  /** something in their hand for a while, such as an ice cream */
  held?: ReactNode;
  children?: ReactNode;
}) {
  const t = lie ? `translate(${x}px, ${y}px) rotate(-90deg) scale(${s}) translate(0px, 100px)` : `translate(${x}px, ${y}px) scale(${s})`;
  return (
    <g
      className={`mhs-placed${selected ? ' is-selected' : ''}`}
      style={{ transform: t, transition: walkMs ? `transform ${walkMs}ms linear` : undefined }}
      onPointerDown={onPointerDown}
      role="button"
      aria-label={label}
    >
      {selected && <ellipse cx={0} cy={2} rx={52} ry={12} fill="none" stroke="#FFFFFF" strokeWidth={5} strokeDasharray="10 8" className="mhs-ring" />}
      <rect x={-76} y={-300} width={152} height={310} fill="transparent" />
      <Character look={look} outfit={outfit} anim={anim} expression={expr} pose={lie ? 'stand' : pose} held={held} className={held ? 'mhs-holding' : undefined} />
      {children}
    </g>
  );
});

/** Confetti burst overlay (HTML). */
export function Confetti({ n = 40 }: { n?: number }) {
  const cols = ['#FF7FB0', '#FFD54F', '#7EC8FF', '#7ED97E', '#B99BFF', '#FF8A73'];
  return (
    <div className="mhs-confetti" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: cols[i % cols.length],
            animationDelay: `${(i % 10) * 0.08}s`,
            animationDuration: `${1.6 + (i % 5) * 0.3}s`,
            transform: `rotate(${i * 47}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** Camera flash + photo frame overlay. */
export function PhotoFlash() {
  return (
    <div className="mhs-photo" aria-hidden="true">
      <div className="mhs-photo__flash" />
      <div className="mhs-photo__frame" />
    </div>
  );
}
