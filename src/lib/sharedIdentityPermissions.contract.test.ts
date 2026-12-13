import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

import { getUser } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

vi.mock('@/lib/mockApiHandler', () => ({ handleMockApiRequest: vi.fn(() => null) }));

const originalPath = window.location.pathname + window.location.search + window.location.hash;
const profileKey = 'gymsmart_user';
const tokenKey = 'gymsmart_token';
const untrustedProfile = {
  id: 'unverified-test-user',
  name: 'Unverified test profile',
  email: 'unverified@example.test',
  role: 'SUPERADMIN',
  tenantId: 'unverified-test-tenant',
  permissions: ['*', 'test:write'],
};

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.removeItem(profileKey);
  localStorage.removeItem(tokenKey);
  document.cookie = profileKey + '=; path=/; max-age=0';
  document.cookie = tokenKey + '=; path=/; max-age=0';
  window.history.replaceState(null, '', originalPath);
});

describe('shared identity and permission boundary — SH01', () => {
  it.each(['/frontend_superadmin', '/frontend_admin', '/frontend_manager', '/frontend_trainer'])(
    'does not fabricate an identity or grant access from the role path %s',
    (path) => {
      window.history.replaceState(null, '', path);
      expect(getUser()).toBeNull();
      const { result } = renderHook(() => usePermissions());
      expect(result.current.user).toBeNull();
      expect(result.current.can('test:write')).toBe(false);
    },
  );

  it('does not trust browser storage, a client-writable cookie, or a wildcard grant', () => {
    localStorage.setItem(profileKey, JSON.stringify(untrustedProfile));
    localStorage.setItem(tokenKey, 'unverified-test-value');
    document.cookie = profileKey + '=' + encodeURIComponent(JSON.stringify(untrustedProfile)) + '; path=/';
    document.cookie = tokenKey + '=unverified-test-value; path=/';
    expect(getUser()).toBeNull();
    const { result } = renderHook(() => usePermissions());
    expect(result.current.user).toBeNull();
    expect(result.current.can('test:write')).toBe(false);
    expect(result.current.can('*')).toBe(false);
  });

  it('denies malformed browser-controlled identity data', () => {
    localStorage.setItem(profileKey, '{malformed');
    document.cookie = profileKey + '=%E0%A4%A; path=/';
    const { result } = renderHook(() => usePermissions());
    expect(getUser()).toBeNull();
    expect(result.current.can('test:write')).toBe(false);
  });

  it('does not fabricate a server-rendered identity when window is absent', () => {
    vi.stubGlobal('window', undefined);
    expect(getUser()).toBeNull();
  });
});
