import { afterEach, describe, expect, it, vi } from 'vitest';
import { logout } from '@/lib/api';
import { subscribeLogoutFailed, subscribeSessionInvalidated } from '@/lib/session_events';

describe('host logout uses the existing HttpOnly session route', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('notifies invalidation, surfaces failure and reuses the same retry key', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const invalidated = vi.fn();
    const failed = vi.fn();
    const stopInvalidation = subscribeSessionInvalidated(invalidated);
    const stopFailure = subscribeLogoutFailed(failed);
    try {
      await logout();
      await logout();
      expect(invalidated).toHaveBeenCalledTimes(2);
      expect(failed).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const first = fetchMock.mock.calls[0];
      const second = fetchMock.mock.calls[1];
      expect(first?.[0]).toContain('/frontend_auth/auth/logout');
      expect(first?.[1]?.method).toBe('POST');
      const key = new Headers(first?.[1]?.headers).get('Idempotency-Key');
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(new Headers(second?.[1]?.headers).get('Idempotency-Key')).toBe(key);
    } finally { stopInvalidation(); stopFailure(); }
  });
});
