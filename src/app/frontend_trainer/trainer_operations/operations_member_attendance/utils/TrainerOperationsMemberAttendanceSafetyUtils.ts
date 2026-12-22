// RESPONSIBILITY: Pure CSV formula-injection neutralization helper for Member Attendance exports.

/** Neutralizes spreadsheet formula prefixes (=, +, -, @, tab, CR) and escapes RFC-4180 quotes. */
export function sanitizeMemberAttendanceCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
