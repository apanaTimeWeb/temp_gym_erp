import * as urlConfigModule from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { MANAGER_GRIEVANCE_RESOLUTION_API, MANAGER_GRIEVANCE_RESOLUTION_ROUTES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { describe, expect, it } from 'vitest';

describe('manager_grievance API URL contract (Rule 11)', () => {
  it('exports strictly ROUTES and API namespaces from url_config', () => {
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'MANAGER_GRIEVANCE_RESOLUTION_API',
      'MANAGER_GRIEVANCE_RESOLUTION_ROUTES',
    ]);
    expect(MANAGER_GRIEVANCE_RESOLUTION_ROUTES.PAGES.HOME).toBe('/frontend_manager/manager_grievances/grievance_resolution');
  });

  it('matches the feature API contract for BASE', () => { expect(MANAGER_GRIEVANCE_RESOLUTION_API.BASE).toBe('/api/v1/manager/grievance'); });
  it('matches the feature API contract for RESOLVE', () => { expect(MANAGER_GRIEVANCE_RESOLUTION_API.RESOLVE('sample-id')).toBe('/api/v1/manager/grievance/sample-id/resolve'); });
});
