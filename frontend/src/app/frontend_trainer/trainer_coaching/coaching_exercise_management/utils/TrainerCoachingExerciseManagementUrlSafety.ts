// RESPONSIBILITY: Validates external media URLs before rendering them in anchor href attributes.

/** Returns true only for well-formed http/https URLs; blocks javascript:, data:, vbscript:, and malformed inputs. */
export function isSafeHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
