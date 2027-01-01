import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_admin/admin_security/security_permissions_management/config/admin_security_permissions_management.url_config';
import {
  ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API,
  ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_ROUTES,
} from '@/app/frontend_admin/admin_security/security_permissions_management/config/admin_security_permissions_management.url_config';
import { adminPermissionsChangeIntentId, adminPermissionsResetIntentId } from '@/app/frontend_admin/admin_security/security_permissions_management/utils/AdminSecurityPermissionsManagementIntentId';

describe('Permissions URL and idempotency boundaries', () => {
  it('strictly owns two canonical url_config exports and points permissions to backend endpoint', () => {
    expect(ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_ROUTES.root).toBe('/frontend_admin/admin_security/security_permissions_management');
    expect(ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.permissions).toBe('/api/v1/admin/permissions');
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API',
      'ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_ROUTES',
    ]);
  });

  it('keeps arbitrary staff IDs inside one encoded path segment', () => {
    expect(ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.staff('s/1?x#y')).toBe('/api/v1/admin/permissions/s%2F1%3Fx%23y');
    expect(ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.reset('s/1?x#y')).toBe('/api/v1/admin/permissions/s%2F1%3Fx%23y/reset');
    expect(ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.staff('50%')).toBe('/api/v1/admin/permissions/50%25');
  });

  it('distinguishes enabled state and tuple boundaries without changing retry identity', () => {
    const first = adminPermissionsChangeIntentId('a:b', 'c', true);
    expect(first).toBe(adminPermissionsChangeIntentId('a:b', 'c', true));
    expect(first).not.toBe(adminPermissionsChangeIntentId('a:b', 'c', false));
    expect(first).not.toBe(adminPermissionsChangeIntentId('a', 'b:c', true));
    expect(adminPermissionsResetIntentId('a:b')).not.toBe(adminPermissionsResetIntentId('a'));
  });

  it('rejects reserved dot-only or empty ID path segments before browser normalization', () => {
    expect(() => ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.staff('.')).toThrow('Invalid path identifier');
    expect(() => ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.staff('..')).toThrow('Invalid path identifier');
    expect(() => ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API.staff('')).toThrow('Invalid path identifier');
  });
});
