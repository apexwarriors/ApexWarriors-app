// ============================================================================
// APP UPDATES
// 1. Registers the service worker (the part that saves the app on the device for offline use).
// 2. Every time the app is opened or brought back to the screen, asks the server
//    "what is the newest version?" (version.json). If it is newer than the one running,
//    the app shows a "New version - tap to update" bar.
// ============================================================================
import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export const BUILD = __BUILD__;   // set at build time, e.g. "2026-12-06 14:05"

let registration = null;

export function startServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(url, reg) {
      registration = reg || null;
      // Save the page itself for offline use right away. Without this, a brand-new device that
      // opened the app once could not reopen it with no signal (the page was saved only on a 2nd visit).
      navigator.serviceWorker.ready.then(() => savePageForOffline());
    }
  });
}

// Puts the app's start page into the same cache the service worker uses for pages ('pages').
async function savePageForOffline() {
  try {
    const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    const res = await fetch(url, { cache: 'reload' });
    if (res.ok) await (await caches.open('pages')).put(url, res);
  } catch { /* no signal: try again next time */ }
}

async function newestBuild() {
  const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('no version file');
  return (await res.json()).build;
}

// React hook: { newer: "2026-12-07 09:10" | null, update() }
export function useUpdateCheck() {
  const [newer, setNewer] = useState(null);
  useEffect(() => {
    const check = async () => {
      if (!navigator.onLine) return;
      try {
        const b = await newestBuild();
        if (b && b > BUILD) {
          setNewer(b);
          registration?.update().catch(() => {});
        }
      } catch { /* offline or no server: keep running this version */ }
    };
    check();
    const onVis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', check);
    const id = setInterval(check, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', check); clearInterval(id); };
  }, []);
  const update = async () => {
    try { await registration?.update(); } catch { /* ignore */ }
    // A reload asks the internet for the page first, so it always gets the newest version.
    window.location.reload();
  };
  return { newer, update };
}
