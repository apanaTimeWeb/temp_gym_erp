// RESPONSIBILITY: Unit tests verifying canonical PaginationMeta calculations and edge cases (Rules 94 & 101).
// FLOW: buildPaginationMeta() -> asserts exact totalPages, hasNextPage, hasPrevPage across boundary inputs.

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

describe('buildPaginationMeta', () => {
  it('returns zero totalPages and false navigation flags when total is 0', () => {
    expect(buildPaginationMeta(0, 1, 20)).toEqual({
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('computes middle-page metadata matching Rule 94 example', () => {
    expect(buildPaginationMeta(243, 2, 20)).toEqual({
      total: 243,
      page: 2,
      limit: 20,
      totalPages: 13,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  it('sets hasNextPage false on the final page', () => {
    const meta = buildPaginationMeta(40, 2, 20);
    expect(meta.totalPages).toBe(2);
    expect(meta.hasNextPage).toBe(false);
    expect(meta.hasPrevPage).toBe(true);
  });

  it('clamps non-positive limit and page inputs safely', () => {
    const meta = buildPaginationMeta(10, 0, 0);
    expect(meta.page).toBe(1);
    expect(meta.limit).toBe(1);
    expect(meta.totalPages).toBe(10);
  });
});
