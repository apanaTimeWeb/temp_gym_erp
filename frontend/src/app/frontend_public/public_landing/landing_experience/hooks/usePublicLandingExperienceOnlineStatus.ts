'use client';
// RESPONSIBILITY: Owns the browser connection-status signal used by PublicLanding network forms.
// DATA FLOW: Browser navigator.onLine + online/offline events → local status → form availability/connection notice.
import { useEffect, useState, useSyncExternalStore } from 'react';

function subscribeOnlineStatus(onStoreChange: () => void): () => void {
  window.addEventListener('online', onStoreChange);
  window.addEventListener('offline', onStoreChange);
  return () => {
    window.removeEventListener('online', onStoreChange);
    window.removeEventListener('offline', onStoreChange);
  };
}

function getClientOnlineSnapshot(): boolean {
  return window.navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

/**
 * Tracks browser connectivity for the public landing experience without synchronous effect state updates.
 * @dependencies Browser navigator.onLine and online/offline events.
 * @edge-cases SSR defaults to true; client hydration reads navigator.onLine and reacts to window online/offline events.
 */
export function usePublicLandingOnlineStatus(): boolean {
  const navigatorOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getClientOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const [eventOnline, setEventOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const handleOnline = () => setEventOnline(true);
    const handleOffline = () => setEventOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return eventOnline ?? navigatorOnline;
}
