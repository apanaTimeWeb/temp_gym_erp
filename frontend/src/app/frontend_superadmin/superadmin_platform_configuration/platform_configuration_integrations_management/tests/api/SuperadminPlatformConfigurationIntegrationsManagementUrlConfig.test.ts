import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_API,
  SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_ROUTES,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/config/superadmin_platform_configuration_integrations_management.url_config';

describe('SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT URL config', () => {
  it('keeps all API endpoints scoped strictly to /api/v1/superadmin/integrations', () => {
    const endpoints = Object.values(SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_API);
    expect(endpoints.length).toBeGreaterThan(0);
    for (const endpoint of endpoints) {
      expect(endpoint.startsWith('/api/v1/superadmin/integrations')).toBe(true);
    }
  });

  it('keeps the main route under /frontend_superadmin/superadmin_platform_configuration', () => {
    expect(SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_MANAGEMENT_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management',
    );
  });
});
