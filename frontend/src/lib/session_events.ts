// DATA FLOW: Host session invalidation / cross-tab login switch -> permission display and query-cache subscribers.
const SESSION_INVALIDATED_EVENT = 'gym:session-invalidated';
const SESSION_SYNC_STORAGE_KEY = 'gym:session-sync-epoch';
const SESSION_SYNC_CHANNEL = 'gym:session-sync';
const TAB_INSTANCE_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function broadcastCrossTabSessionEvent(type: 'invalidated' | 'switched'): void {
  if (typeof window === 'undefined') return;
  let sentViaChannel = false;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SESSION_SYNC_CHANNEL);
      ch.postMessage({ type, ts: Date.now(), tabId: TAB_INSTANCE_ID });
      ch.close();
      sentViaChannel = true;
    }
  } catch {
    sentViaChannel = false;
  }
  if (!sentViaChannel) {
    try {
      window.localStorage.setItem(SESSION_SYNC_STORAGE_KEY, `${type}:${Date.now()}:${TAB_INSTANCE_ID}`);
    } catch {
      // Ignore storage quota / privacy-mode errors safely.
    }
  }
}

export function notifySessionInvalidated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
  broadcastCrossTabSessionEvent('invalidated');
}

/** Invalidates ONLY the current tab (e.g., on detected cookie identity drift) without kicking out another tab's fresh login. */
export function notifyLocalSessionInvalidated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
}

/** Notifies OTHER open tabs (never the caller tab itself) when login switches the active browser session cookie. */
export function notifySessionSwitched(): void {
  broadcastCrossTabSessionEvent('switched');
}

export function subscribeSessionInvalidated(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === SESSION_SYNC_STORAGE_KEY && event.newValue) callback();
  };
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SESSION_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string; tabId?: string }>) => {
        if (event.data?.tabId === TAB_INSTANCE_ID) return;
        callback();
      };
    }
  } catch {
    channel = null;
  }
  window.addEventListener(SESSION_INVALIDATED_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SESSION_INVALIDATED_EVENT, callback);
    window.removeEventListener('storage', onStorage);
    channel?.close();
  };
}

const LOGOUT_FAILED_EVENT = 'gym:logout-failed';
export function notifyLogoutFailed(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(LOGOUT_FAILED_EVENT));
}
export function subscribeLogoutFailed(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(LOGOUT_FAILED_EVENT, callback);
  return () => window.removeEventListener(LOGOUT_FAILED_EVENT, callback);
}
