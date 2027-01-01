// RESPONSIBILITY: Module-local displayValue helper ensuring null, undefined, and blank strings render as an em-dash while preserving 0 and false.
// DATA FLOW: nullable cell/profile value → displayValue → safe UI string

/** Formats nullable or blank UI values as an em-dash while preserving numeric 0 and boolean false. */
export function displayValue(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value.trim().length > 0 ? value : fallback;
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : fallback;
  if (typeof value === 'boolean') return String(value);
  return String(value);
}
