// RESPONSIBILITY: Defines the single canonical PaginationMeta contract for all paginated list APIs (Rule 94).
// FLOW: Repositories -> buildPaginationMeta() -> ApiSuccess.meta -> frontend pagination controls.

/**
 * Canonical pagination metadata shape required across all paginated endpoints.
 * Matches frontend src/lib/api.ts metaSchema 1:1.
 *
 * Edge Cases:
 * - total === 0 yields totalPages === 0, hasNextPage === false, hasPrevPage === false.
 * - Non-paginated lookup endpoints MUST omit meta (undefined), never return an empty object.
 */
export interface PaginationMeta {
  /** Total number of matching records before pagination. */
  total: number;
  /** Current 1-indexed page number. */
  page: number;
  /** Maximum number of records returned per page. */
  limit: number;
  /** Pre-calculated Math.ceil(total / limit) computed strictly by the backend. */
  totalPages: number;
  /** True when page < totalPages. */
  hasNextPage: boolean;
  /** True when page > 1. */
  hasPrevPage: boolean;
}
