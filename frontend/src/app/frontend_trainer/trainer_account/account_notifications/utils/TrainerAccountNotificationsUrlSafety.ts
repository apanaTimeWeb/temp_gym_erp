// RESPONSIBILITY: Validates notification action URLs so untrusted external or script URLs cannot be navigated.
// DATA FLOW: Notification actionUrl -> isSafeInternalActionUrl -> safe Next.js Link rendering.

const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;

/**
 * @description Allows only same-origin relative paths starting with a single forward slash.
 * @dependencies None (pure URL safety predicate).
 * @edge-case Rejects javascript:, data:, http(s):, protocol-relative //, backslashes, and control chars.
 */
export function isSafeInternalActionUrl(rawUrl: string | null | undefined): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) return false;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (trimmed.includes('\\')) return false;
  return true;
}
