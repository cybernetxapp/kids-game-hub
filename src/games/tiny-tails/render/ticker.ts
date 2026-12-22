/**
 * One animation clock shared by every little pet portrait on a screen. The Pet Book can show more
 * than a dozen at once: they tick together at 30 frames a second, only while they can be seen, and
 * nothing runs at all when there are none or the game is paused.
 */
type Draw = (now: number) => void;

const GAP = 1000 / 30;
const active = new Set<Draw>();
let raf = 0;
let last = 0;
let paused = false;

function loop(now: number) {
  raf = 0;
  if (paused || !active.size) return;
  if (now - last >= GAP - 4 || now < last) {
    last = now;
    for (const draw of active) draw(now);
  }
  raf = requestAnimationFrame(loop);
}

function wake() {
  if (!raf && !paused && active.size) raf = requestAnimationFrame(loop);
}

export function pausePortraits(p: boolean) {
  paused = p;
  wake();
}

/** Calls `draw` while `el` is on screen. Returns a function that stops it. */
export function animate(el: Element, draw: Draw): () => void {
  const show = (visible: boolean) => {
    if (visible) active.add(draw);
    else active.delete(draw);
    wake();
  };
  if (typeof IntersectionObserver === 'undefined') {
    show(true);
    return () => show(false);
  }
  const io = new IntersectionObserver((entries) => show(entries[entries.length - 1].isIntersecting), { rootMargin: '40px' });
  io.observe(el);
  return () => {
    io.disconnect();
    show(false);
  };
}
