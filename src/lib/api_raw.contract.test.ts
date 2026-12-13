import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetchRaw } from '@/lib/api-raw';
import { env } from '@/config/env';

const request = vi.fn<typeof fetch>();
beforeEach(() => { request.mockReset(); vi.stubGlobal('fetch', request); });
afterEach(() => vi.unstubAllGlobals());

describe('raw upstream transport destination policy', () => {
  it('preserves original Response and forces manual redirect/no-store for configured upstream', async () => {
    const response = new Response(null, { status: 302, headers: { location: 'https://unapproved.invalid' } });
    request.mockResolvedValue(response);
    const url = new URL('/auth/me', env.NEXT_PUBLIC_API_URL).href;
    expect(await apiFetchRaw(url, { method: 'GET', redirect: 'follow', cache: 'force-cache', headers: { Authorization: 'Bearer test-only' } })).toBe(response);
    expect(request).toHaveBeenCalledWith(url, expect.objectContaining({ redirect: 'manual', cache: 'no-store', headers: { Authorization: 'Bearer test-only' } }));
  });
  it.each(['https://unapproved.invalid/auth/me', '//unapproved.invalid/auth/me', '/auth/me', 'data:text/plain,private', 'https://user:secret@unapproved.invalid/auth/me'])(
    'rejects invalid destinations before forwarding server credentials: %s', async url => {
      await expect(apiFetchRaw(url, { headers: { Authorization: 'Bearer test-only' } })).rejects.toThrow('Invalid upstream API destination.');
      expect(request).not.toHaveBeenCalled();
    },
  );
});
