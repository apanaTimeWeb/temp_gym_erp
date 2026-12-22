import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_API,
  SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_ROUTES,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/config/superadmin_platform_configuration_settings_general.url_config';

describe('platform_configuration_settings_general URL config', () => {
  it('enforces Rule 11 strict /superadmin/settings ownership across endpoints', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_API.BASE).toBe('/superadmin/settings');
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_API.UPDATE('s1')).toBe('/superadmin/settings/s1');
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_API.GOVERNANCE.BACKEND_API.BASE).toBe(
      '/superadmin/settings/governance',
    );
  });

  it('defines the module route under /frontend_superadmin/superadmin_platform_configuration', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_GENERAL_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general',
    );
  });
});
