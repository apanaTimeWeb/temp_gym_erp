// RESPONSIBILITY: Computes canonical PaginationMeta objects consistently across all repositories (Rule 94).
// FLOW: Repository count/page/limit -> buildPaginationMeta() -> ApiSuccess.meta.

import type { PaginationMeta } from '@/core/types/pagination.types';

/**
 * Builds the single canonical PaginationMeta payload required by Rule 94 and frontend api.ts.
 *
 * Edge Cases:
 * - Zero matching records yields totalPages: 0, hasNextPage: false, hasPrevPage: false.
 * - Guards against non-positive limit by normalizing denominator to at least 1.
 *
 * @param total - Total count of matching records before pagination.
 * @param page - Current 1-indexed page number.
 * @param limit - Page size (records per page).
 * @returns Canonical PaginationMeta object.
 */
export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const safeTotal = Math.max(0, Math.trunc(total));
  const safePage = Math.max(1, Math.trunc(page));
  const safeLimit = Math.max(1, Math.trunc(limit));
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safeLimit);

  return {
    total: safeTotal,
    page: safePage,
    limit: safeLimit,
    totalPages,
    hasNextPage: totalPages > 0 && safePage < totalPages,
    hasPrevPage: totalPages > 0 && safePage > 1,
  };
}
