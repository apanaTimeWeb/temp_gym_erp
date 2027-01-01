// RESPONSIBILITY: Normalizes TypeORM raw RETURNING query outputs safely across driver return shapes (Rule 70).
// FLOW: Parameterized UPDATE/DELETE ... RETURNING -> extractReturningRows<T>() -> strictly typed array.

/**
 * Extracts typed rows from TypeORM query() RETURNING responses without letting raw `any` leak (Rule 70).
 * Handles both `[rows, affectedCount]` tuples (pg/TypeORM) and flat `rows[]` arrays deterministically.
 *
 * @typeParam T - Expected typed row shape.
 * @param rawResult - Raw unknown output returned by QueryRunner.query or EntityManager.query.
 * @returns Strictly typed array of returned rows (never null/undefined).
 */
export function extractReturningRows<T>(rawResult: unknown): T[] {
  if (!Array.isArray(rawResult)) {
    return [];
  }

  if (rawResult.length === 2 && Array.isArray(rawResult[0]) && typeof rawResult[1] === 'number') {
    return rawResult[0] as T[];
  }

  return rawResult as T[];
}
