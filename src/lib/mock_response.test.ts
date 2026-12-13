import { describe, expect, it } from 'vitest';
import { buildMockSuccess } from '@/lib/mock_response';

describe('development mock envelope infrastructure', () => {
  it('returns a serializable success envelope with a UUIDv4 and no optional metadata', async () => {
    const result = buildMockSuccess({ count: 2 });
    expect(result).toMatchObject({ success: true, message: 'Success', data: { count: 2 }, status: 200, ok: true });
    expect(result.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(result).not.toHaveProperty('meta');
    expect(JSON.parse(await result.text?.() ?? 'null')).toEqual(await result.json?.());
  });
  it('derives both navigation flags from supplied fixture pagination', () => {
    expect(buildMockSuccess([], 'Success', { total: 25, page: 2, limit: 10, totalPages: 3 })).toMatchObject({ meta: { total: 25, page: 2, limit: 10, totalPages: 3, hasNextPage: true, hasPrevPage: true } });
    expect(buildMockSuccess([], 'Success', { total: 0, page: 1, limit: 10, totalPages: 0 })).toMatchObject({ meta: { hasNextPage: false, hasPrevPage: false } });
  });
  it('retains explicitly supplied navigation flags without changing the caller data', () => {
    const pagination = { total: 10, page: 1, limit: 5, totalPages: 2, hasNextPage: false, hasPrevPage: false };
    const original = { ...pagination };
    expect(buildMockSuccess(['item'], 'Success', pagination)).toMatchObject({ meta: original });
    expect(pagination).toEqual(original);
  });
});
