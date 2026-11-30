import { settingsStore } from '../settings/settingsStore';

/**
 * Small synthesized UI sounds (no audio files, no network).
 * Every sound checks the global sound setting first.
 */
let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

function tone(freqs: number[], { duration = 0.09, type = 'sine' as OscillatorType, gain = 0.12, gap = 0.07 } = {}) {
  if (!settingsStore.get().soundEnabled) return;
  const ac = getContext();
  if (!ac) return;
  freqs.forEach((freq, i) => {
    const start = ac.currentTime + i * gap;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, start + duration);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  });
}

export const uiSounds = {
  tap: () => tone([520], { duration: 0.07 }),
  open: () => tone([440, 660, 880], { duration: 0.1, type: 'triangle', gap: 0.06 }),
  back: () => tone([600, 420], { duration: 0.08, type: 'triangle' }),
  nope: () => tone([300, 260], { duration: 0.1, type: 'square', gain: 0.05 }),
  success: () => tone([523, 659, 784, 1046], { duration: 0.12, type: 'triangle', gap: 0.08 }),
};
