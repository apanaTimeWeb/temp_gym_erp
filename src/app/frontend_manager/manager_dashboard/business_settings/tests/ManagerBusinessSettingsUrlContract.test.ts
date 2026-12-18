import { describe, expect, it } from 'vitest';
import * as UrlConfig from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';
import { MANAGER_BUSINESS_SETTINGS_API, MANAGER_BUSINESS_SETTINGS_ROUTES } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';

describe('manager_settings API URL contract (Rule 11)', () => {
  it('enforces Rule 11 strict two-export url_config contract', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'MANAGER_BUSINESS_SETTINGS_API',
      'MANAGER_BUSINESS_SETTINGS_ROUTES',
    ]);
    expect(Object.keys(MANAGER_BUSINESS_SETTINGS_API)).toEqual(['BASE']);
  });

  it('matches the feature API and route contract for business_settings', () => {
    expect(MANAGER_BUSINESS_SETTINGS_API.BASE).toBe('/api/v1/manager/settings');
    expect(MANAGER_BUSINESS_SETTINGS_ROUTES.PAGES.SETTINGS).toBe('/frontend_manager/manager_dashboard/business_settings');
  });
});
