import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_API,
  SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_ROUTES,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/config/superadmin_platform_configuration_white_labeling_settings.url_config';

describe('platform_configuration_white_labeling_settings URL config', () => {
  it('enforces Rule 11 strict /api/v1/superadmin/white-labeling endpoint prefix ownership', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_API.DOMAINS).toBe(
      '/api/v1/superadmin/white-labeling/domains',
    );
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_API.UPDATE_STATUS('dom-1')).toBe(
      '/api/v1/superadmin/white-labeling/domains/dom-1/status',
    );
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_API.UPDATE_STATUS_PATTERN).toBe(
      '/api/v1/superadmin/white-labeling/domains/:id/status',
    );
  });

  it('defines module route under /frontend_superadmin/superadmin_platform_configuration', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_SETTINGS_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings',
    );
  });
});
