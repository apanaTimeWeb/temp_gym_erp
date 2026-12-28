// RESPONSIBILITY: Pure framework-free domain validation helpers for order date-range & sort direction (Rules 34, 89).
// FLOW: QueryService -> pure domain guards (zero NestJS/TypeORM imports).

import { StoreOrderInvalidDateRangeException } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';

/** Validates YYYY-MM-DD filter bounds so startDate is never strictly after endDate. */
export function assertValidOrderDateRange(startDate?: string, endDate?: string): void {
  if (startDate && endDate && startDate > endDate) {
    throw new StoreOrderInvalidDateRangeException();
  }
}

/** Resolves an allowlisted SQL sort direction keyword (never interpolates user input). */
export function resolveOrderSortSql(sortOrder: 'ASC' | 'DESC'): 'ASC' | 'DESC' {
  return sortOrder === 'ASC' ? 'ASC' : 'DESC';
}
