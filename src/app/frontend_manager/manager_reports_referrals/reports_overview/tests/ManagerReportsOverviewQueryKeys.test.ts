import { describe, expect, it } from 'vitest';

import { ManagerReportsOverviewQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';

describe('manager_reports query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerReportsOverviewQueryKeys.all).toEqual(['manager_reports']);
  });

  it('isolates summary keys across tenants and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeA)).not.toEqual(
      ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeB)
    );
  });
});
