import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

/**
 * Named timers, cleared on unmount. Starting a timer with a name that is already running replaces
 * it, so an older action can never finish on top of a newer one. Unnamed timers just run.
 */
export function useTimers() {
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach((x) => clearTimeout(x));
      t.clear();
    };
  }, []);
  return useMemo(() => {
    let n = 0;
    const cancel = (name: string) => {
      clearTimeout(timers.current.get(name));
      timers.current.delete(name);
    };
    const after = (ms: number, fn: () => void, name = `#${n++}`) => {
      cancel(name);
      timers.current.set(
        name,
        setTimeout(() => {
          timers.current.delete(name);
          fn();
        }, ms),
      );
    };
    return { after, cancel };
  }, []);
}

interface DragHandlers {
  /** pixels a finger may wobble before a tap becomes a drag */
  slop?: number;
  onStart?: () => void;
  onMove?: (x: number, y: number) => void;
  onDrop?: (x: number, y: number) => void;
  onTap?: () => void;
  /** the phone took the touch away (a call, a system gesture…): put things back */
  onCancel?: () => void;
}

/**
 * Tap or drag with one finger. Follows only the finger that started it, so a second hand on the
 * screen can't steal or drop what is being carried, and never mistakes an interrupted touch for a drop.
 */
export function useDrag() {
  const active = useRef<{ id: number; abort: () => void } | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  return useCallback((e: React.PointerEvent, h: DragHandlers) => {
    // A new "primary" touch means every earlier finger has gone, even if its pointerup was lost.
    if (active.current && !e.isPrimary && active.current.id !== e.pointerId) return;
    active.current?.abort();
    const { pointerId, clientX, clientY } = e;
    const slop = h.slop ?? 10;
    let moved = false;
    const mine = (ev: PointerEvent) => ev.pointerId === undefined || pointerId === undefined || ev.pointerId === pointerId;
    const move = (ev: PointerEvent) => {
      if (!mine(ev)) return;
      if (!moved) {
        if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) <= slop) return;
        moved = true;
        h.onStart?.();
      }
      h.onMove?.(ev.clientX, ev.clientY);
    };
    const up = (ev: PointerEvent) => {
      if (!mine(ev)) return;
      stop();
      if (moved) h.onDrop?.(ev.clientX, ev.clientY);
      else h.onTap?.();
    };
    const abort = () => {
      stop();
      if (moved) h.onCancel?.();
    };
    const cancel = (ev: PointerEvent) => mine(ev) && abort();
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      active.current = null;
    };
    active.current = { id: pointerId, abort };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }, []);
}

/**
 * Friends strolling from place to place. `walking[id]` is how long the current stroll takes (used as
 * the CSS transition). Sending someone off again, or picking them up, replaces their old stroll.
 */
export function useWalks() {
  const [walking, setWalking] = useState<Record<string, number>>({});
  const { after, cancel } = useTimers();
  const legs = useRef(new Map<string, { x0: number; x1: number; t0: number; ms: number }>());
  const clear = useCallback((id: string) => {
    legs.current.delete(id);
    setWalking((m) => {
      if (!(id in m)) return m;
      const n = { ...m };
      delete n[id];
      return n;
    });
  }, []);
  /** Where someone really is right now, half way through a stroll or not. */
  const nowAt = useCallback((id: string, x: number) => {
    const l = legs.current.get(id);
    return l ? l.x0 + (l.x1 - l.x0) * Math.min(1, (performance.now() - l.t0) / l.ms) : x;
  }, []);
  const walk = useCallback(
    (id: string, x0: number, x1: number, ms: number, done?: () => void) => {
      legs.current.set(id, { x0, x1, t0: performance.now(), ms });
      setWalking((m) => ({ ...m, [id]: ms }));
      after(
        ms,
        () => {
          clear(id);
          done?.();
        },
        id,
      );
    },
    [after, clear],
  );
  const halt = useCallback(
    (id: string) => {
      cancel(id);
      clear(id);
    },
    [cancel, clear],
  );
  return { walking, walk, halt, nowAt, after };
}

/** Calls `fn` now and then while `on`, so a quiet scene still feels lived in. */
export function useAmbient(on: boolean, fn: () => void, every = 6500) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => latest.current(), every);
    return () => clearInterval(t);
  }, [on, every]);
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
  allGone: ['All gone!', 'That was yummy!', 'More, please!'],
  quiet: ['La la la…', 'Hmm hmm…', 'What a nice day!', 'I like it here!', 'Tra la la!'],
  home: ['Home sweet home!', 'I love my house!'],
  visit: (name: string) => [`Hi ${name}, I came to visit!`, `Can I come in, ${name}?`],
  welcome: (name: string) => [`Welcome, ${name}!`, `Hello new friend ${name}!`],
};

export const pickOne = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
