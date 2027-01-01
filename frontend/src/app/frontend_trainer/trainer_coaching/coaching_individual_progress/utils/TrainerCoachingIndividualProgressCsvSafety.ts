// RESPONSIBILITY: Neutralizes spreadsheet formula injection in exported CSV cell values.

/** Wraps a CSV cell value in double quotes and prefixes leading formula characters with a single quote. */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
