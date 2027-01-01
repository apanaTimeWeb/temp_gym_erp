import * as urlConfig from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import {
  MANAGER_PROFILE_AND_SECURITY_API,
  MANAGER_PROFILE_AND_SECURITY_ROUTES,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { describe, expect, it } from 'vitest';

describe('manager_profile API URL contract', () => {
  it('matches the feature API contract for BASE', () => {
    expect(MANAGER_PROFILE_AND_SECURITY_API.BASE).toBe('/api/v1/manager/profile');
  });

  it('matches the feature API contract for PASSWORD', () => {
    expect(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD).toBe('/api/v1/manager/profile/password');
  });

  it('enforces Rule 11 strict submodule export ownership and prefix scoping', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'MANAGER_PROFILE_AND_SECURITY_API',
      'MANAGER_PROFILE_AND_SECURITY_ROUTES',
    ]);
    expect(MANAGER_PROFILE_AND_SECURITY_ROUTES.UI.HOME).toBe('/frontend_manager/manager_dashboard/profile_and_security');
    for (const endpoint of Object.values(MANAGER_PROFILE_AND_SECURITY_API)) {
      expect(endpoint.startsWith('/api/v1/manager/profile')).toBe(true);
    }
  });
});
