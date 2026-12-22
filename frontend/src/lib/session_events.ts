// DATA FLOW: Host session invalidation -> permission display and query-cache subscribers.
const SESSION_INVALIDATED_EVENT = 'gym:session-invalidated';

export function notifySessionInvalidated(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
}

export function subscribeSessionInvalidated(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(SESSION_INVALIDATED_EVENT, callback);
  return () => window.removeEventListener(SESSION_INVALIDATED_EVENT, callback);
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
