import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/fredoka/wght.css';
import './styles/global.css';
import './styles/launcher.css';
import './styles/parent.css';
import './styles/game.css';
import { App } from './launcher/App';
import { registry } from './game-system/gameRegistry';
import { isStandalone, pwaStatus } from './settings/pwaStatus';

// --- Offline support -------------------------------------------------------
const updateSW = registerSW({
  onOfflineReady: () => pwaStatus.setOfflineReady(),
  onNeedRefresh: () => pwaStatus.setUpdateAvailable(() => updateSW(true)),
  onRegisteredSW: (_url, registration) => {
    if (registration?.active) pwaStatus.setOfflineReady();
  },
});
pwaStatus.listenForInstallPrompt();

// Ask the browser not to evict saved progress (granted silently for installed apps).
if (isStandalone()) void navigator.storage?.persist?.().catch(() => {});

// --- Block browser gestures that get in the way of young players -----------
// iOS Safari ignores user-scalable=no, so stop pinch-zoom explicitly.
for (const type of ['gesturestart', 'gesturechange'] as const) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App registry={registry} />
  </StrictMode>,
);
