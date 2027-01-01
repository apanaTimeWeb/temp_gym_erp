// RESPONSIBILITY: Pure CSV formula-injection neutralization and safe external URL validation helpers for Leave Requests.

/** Neutralizes spreadsheet formula prefixes and escapes RFC-4180 CSV cells. */
export function sanitizeLeaveRequestCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/** Returns true only for safe http/https URLs so javascript: or data: links are never rendered. */
export function isSafeLeaveAttachmentUrl(value: string | undefined | null): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
