// RESPONSIBILITY: Neutralizes spreadsheet formula injection in CSV export cells.

/**
 * Escapes CSV values and prefixes formula-leading characters (`=`, `+`, `-`, `@`, `\t`, `\r`) with `'`.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}
