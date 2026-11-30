import { useSyncExternalStore } from 'react';

/**
 * App install / offline / update status, filled in by main.tsx (service worker registration)
 * and read by the Grown-ups area. Kept free of the PWA virtual module so it is testable.
 */
export interface PwaStatus {
  offlineReady: boolean;
  updateAvailable: boolean;
  /** Set when the browser offers its own install prompt (Android Chrome/Edge). */
  canPromptInstall: boolean;
  installed: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let status: PwaStatus = {
  offlineReady: false,
  updateAvailable: false,
  canPromptInstall: false,
  installed: typeof window !== 'undefined' && isStandalone(),
};
let applyUpdate: (() => Promise<void>) | null = null;
let installEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<PwaStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export const pwaStatus = {
  setOfflineReady: () => set({ offlineReady: true }),
  setUpdateAvailable: (update: () => Promise<void>) => {
    applyUpdate = update;
    set({ updateAvailable: true });
  },
  async applyUpdate() {
    await applyUpdate?.();
  },
  listenForInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      installEvent = e as BeforeInstallPromptEvent;
      set({ canPromptInstall: true });
    });
    window.addEventListener('appinstalled', () => {
      installEvent = null;
      set({ canPromptInstall: false, installed: true });
    });
  },
  async promptInstall() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    installEvent = null;
    set({ canPromptInstall: false, installed: choice.outcome === 'accepted' || status.installed });
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function usePwaStatus(): PwaStatus {
  return useSyncExternalStore(subscribe, () => status);
}
