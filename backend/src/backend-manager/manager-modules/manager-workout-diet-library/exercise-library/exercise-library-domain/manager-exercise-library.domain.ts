// RESPONSIBILITY: Pure framework-free domain helpers for exercise muscle-group normalization & PG error checks (Rules 34, 95).
export function normalizeMuscleGroups(input: string[] | undefined): string[] {
  if (!input || input.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (clean.length > 0 && !seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; driverError?: { code?: unknown } };
  return record.code === '23505' || record.driverError?.code === '23505';
}

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
export function escapeExerciseLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}
