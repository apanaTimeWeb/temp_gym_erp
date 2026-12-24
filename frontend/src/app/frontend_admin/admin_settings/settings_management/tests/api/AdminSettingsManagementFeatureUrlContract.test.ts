import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_admin/admin_settings/settings_management/config/admin_settings_management.url_config';
import {
  ADMIN_SETTINGS_MANAGEMENT_API,
  ADMIN_SETTINGS_MANAGEMENT_ROUTES,
} from '@/app/frontend_admin/admin_settings/settings_management/config/admin_settings_management.url_config';

describe('settings_management route and Rule 11 API contract', () => {
  it('declares its canonical internal route and strictly owns two exports', () => {
    expect(ADMIN_SETTINGS_MANAGEMENT_ROUTES.root).toBe('/frontend_admin/admin_settings/settings_management');
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'ADMIN_SETTINGS_MANAGEMENT_API',
      'ADMIN_SETTINGS_MANAGEMENT_ROUTES',
    ]);
  });

  it('exposes only /api/v1/admin/settings/* backend endpoints owned strictly 1-to-1 by this leaf', () => {
    Object.values(ADMIN_SETTINGS_MANAGEMENT_API).forEach((endpoint) => {
      expect(endpoint.startsWith('/api/v1/admin/settings/')).toBe(true);
    });
    expect(Object.keys(ADMIN_SETTINGS_MANAGEMENT_API).sort()).toEqual([
      'fetchSettings',
      'rolePermissions',
      'updateSettings',
    ]);
  });
});
