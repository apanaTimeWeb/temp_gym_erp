import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';

import { getUser, getVerifiedSessionUser } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

vi.mock('@/lib/mockApiHandler', () => ({ handleMockApiRequest: vi.fn(() => null) }));

const fetchMock = vi.fn<typeof fetch>();
const profileKey = 'gymsmart_user';
const originalPath = window.location.pathname + window.location.search + window.location.hash;
const identity = { id: 'test-user', name: 'Test User', email: 'user@example.test', role: 'ADMIN', tenantId: 'test-tenant' };
const envelope = (data: unknown) => ({ success: true, message: 'Session status', requestId: '12345678-1234-4234-8234-123456789abc', data });
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json' },
});

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => json(envelope({ authenticated: false, user: null })));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.removeItem(profileKey);
  document.cookie = profileKey + '=; path=/; max-age=0';
  window.history.replaceState(null, '', originalPath);
});

describe('SH01 session identity and capability boundary', () => {
  it.each(['/frontend_superadmin', '/frontend_admin', '/frontend_manager', '/frontend_trainer'])(
    'does not derive user identity from route %s', async path => {
      window.history.replaceState(null, '', path);
      expect(getUser()).toBeNull();
      expect(await getVerifiedSessionUser()).toBeNull();
    },
  );

  it('restores only documented fields of a validated session response', async () => {
    fetchMock.mockImplementation(async () => json(envelope({
      authenticated: true, user: { ...identity, permissions: ['*'], accessToken: 'unexpected' },
    })));
    const { result } = renderHook(() => usePermissions());
    await waitFor(() => expect(result.current.user).toEqual(identity));
    expect(result.current.can('test:write')).toBe(false);
    expect(result.current.can('*')).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith('/frontend_auth/auth/token', expect.objectContaining({
      method: 'GET', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    }));
  });

  it('ignores forged storage and readable cookies', async () => {
    localStorage.setItem(profileKey, JSON.stringify({ ...identity, permissions: ['*'] }));
    document.cookie = profileKey + '=' + encodeURIComponent(JSON.stringify(identity)) + '; path=/';
    expect(getUser()).toBeNull();
    expect(await getVerifiedSessionUser()).toBeNull();
  });

  it.each([
    { authenticated: true, user: null },
    { authenticated: false, user: identity },
    { authenticated: true, user: { ...identity, role: 'UNKNOWN' } },
    { authenticated: true, user: { ...identity, email: 'invalid' } },
    { authenticated: true, user: { ...identity, tenantId: 1 } },
  ])('rejects inconsistent or malformed identity %j', async data => {
    fetchMock.mockImplementation(async () => json(envelope(data)));
    expect(await getVerifiedSessionUser()).toBeNull();
  });

  it.each([401, 403, 500])('rejects HTTP %s', async status => {
    fetchMock.mockImplementation(async () => json(envelope({ authenticated: true, user: identity }), status));
    expect(await getVerifiedSessionUser()).toBeNull();
  });

  it('rejects transport failure', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(await getVerifiedSessionUser()).toBeNull();
  });

  it('clears identity when a subsequent session check fails', async () => {
    fetchMock.mockImplementation(async () => json(envelope({ authenticated: true, user: identity })));
    const { result } = renderHook(() => usePermissions());
    await waitFor(() => expect(result.current.user).toEqual(identity));
    fetchMock.mockImplementation(async () => json(envelope({ authenticated: false, user: null })));
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(result.current.user).toBeNull());
    expect(result.current.can('test:write')).toBe(false);
  });

  it('rejects an aborted request', async () => {
    const controller = new AbortController();
    controller.abort();
    expect(await getVerifiedSessionUser(controller.signal)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not fabricate SSR identity', async () => {
    vi.stubGlobal('window', undefined);
    expect(getUser()).toBeNull();
    expect(await getVerifiedSessionUser()).toBeNull();
  });
});
