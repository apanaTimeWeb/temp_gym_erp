// RESPONSIBILITY: Pure stateless HTTP Cookie header reader shared across auth/impersonation controllers (DRY, F-006).
// FLOW: Express Request headers.cookie -> readCookieValue(header, name) -> decoded string | undefined.

/**
 * Reads and URL-decodes a single named cookie from a raw HTTP `Cookie` header.
 * Returns `undefined` when absent or empty.
 */
export function readCookieValue(
  cookieHeader: string | undefined,
  name: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  for (const segment of cookieHeader.split(';')) {
    const [rawKey, ...rest] = segment.split('=');
    if (rawKey?.trim() === name) {
      const value = rest.join('=').trim();
      if (value.length === 0) return undefined;
      try {
        return decodeURIComponent(value);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}
