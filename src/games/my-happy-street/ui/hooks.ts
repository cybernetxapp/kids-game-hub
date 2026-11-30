import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Anim, Expression } from '../character/types';

/** Size of an element, kept up to date on resize and rotation. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize((s) => (Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5 ? s : { w: r.width, h: r.height }));
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
    };
  }, []);
  return [ref, size] as const;
}

export interface Reaction {
  anim: Anim;
  expr: Expression;
  bubble?: string;
}

/**
 * Short-lived reactions per character (an animation, a face and a speech bubble).
 * Timers are cleared on unmount, and paused games simply let them expire later.
 */
export function useReactions() {
  const [map, setMap] = useState<Record<string, Reaction>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((x) => clearTimeout(x));
  }, []);
  const react = useCallback((id: string, r: Reaction, ms = 1800) => {
    const t = timers.current;
    clearTimeout(t.get(id));
    setMap((m) => ({ ...m, [id]: r }));
    t.set(
      id,
      setTimeout(() => {
        setMap((m) => {
          const n = { ...m };
          delete n[id];
          return n;
        });
        t.delete(id);
      }, ms),
    );
  }, []);
  const clear = useCallback((id: string) => {
    clearTimeout(timers.current.get(id));
    setMap((m) => {
      if (!(id in m)) return m;
      const n = { ...m };
      delete n[id];
      return n;
    });
  }, []);
  return { reactions: map, react, clear };
}

/** Things characters say. Kept short, friendly and predefined (no open chat). */
export const PHRASES = {
  greet: (name: string) => [`Hi ${name}!`, `Hello ${name}!`, `Hey ${name}!`, `Yay, it's ${name}!`],
  dance: ['Let’s dance!', 'Wiggle!', 'La la la!', 'Party time!'],
  laugh: ['Hee hee!', 'Ha ha ha!', 'So funny!', 'Giggle!'],
  jump: ['Boing!', 'Up up up!', 'Wheee!', 'Hop hop!'],
  wave: ['Hello!', 'Hi there!', 'Yoo-hoo!', 'Hiya!'],
  spin: ['Twirly!', 'Round and round!', 'Whirl!'],
  clap: ['Hooray!', 'Yay!', 'Bravo!'],
  sit: ['Comfy!', 'Ahh, nice.', 'Sit with me!'],
  sleep: ['Zzz…', 'Night night!', 'So sleepy…'],
  eat: ['Yum yum!', 'Delicious!', 'Munch munch!'],
  bath: ['Splish splash!', 'Bubbles!', 'So clean!'],
  photo: ['Cheese!', 'Say cheese!', 'Smile!'],
  birthday: ['Happy birthday!', 'Make a wish!', 'Cake time!'],
  home: ['Home sweet home!', 'I love my house!'],
  visit: (name: string) => [`Hi ${name}, I came to visit!`, `Can I come in, ${name}?`],
  welcome: (name: string) => [`Welcome, ${name}!`, `Hello new friend ${name}!`],
};

export const pickOne = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
