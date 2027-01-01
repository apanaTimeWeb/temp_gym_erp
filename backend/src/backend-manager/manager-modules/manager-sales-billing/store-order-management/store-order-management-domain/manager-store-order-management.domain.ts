// RESPONSIBILITY: Pure framework-free domain validation, escaping & allowlist helpers for store orders (Rules 34, 89).
// FLOW: QueryService/ReadRepo -> pure domain guards (zero NestJS/TypeORM imports).

import { StoreOrderInvalidDateRangeException } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';

/** Validates strict YYYY-MM-DD civil calendar date (rejects impossible dates like 2026-02-31). */
export function isValidOrderCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Validates YYYY-MM-DD filter bounds so dates are real calendar dates and startDate <= endDate. */
export function assertValidOrderDateRange(startDate?: string, endDate?: string): void {
  if (startDate && !isValidOrderCivilDate(startDate)) throw new StoreOrderInvalidDateRangeException();
  if (endDate && !isValidOrderCivilDate(endDate)) throw new StoreOrderInvalidDateRangeException();
  if (startDate && endDate && startDate > endDate) {
    throw new StoreOrderInvalidDateRangeException();
  }
}

/** Escapes PostgreSQL LIKE/ILIKE wildcards (\\, %, _) to prevent wildcard injection. */
export function escapeOrderLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Resolves an allowlisted SQL sort direction keyword (never interpolates user input). */
export function resolveOrderSortSql(sortOrder: 'ASC' | 'DESC'): 'ASC' | 'DESC' {
  return sortOrder === 'ASC' ? 'ASC' : 'DESC';
}
