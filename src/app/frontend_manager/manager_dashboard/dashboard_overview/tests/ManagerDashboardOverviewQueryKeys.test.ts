import { describe, expect, it } from 'vitest';

import { ManagerDashboardOverviewQueryKeys } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';

describe('manager_dashboard query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerDashboardOverviewQueryKeys.all).toEqual(['manager_dashboard']);
  });

  it('scopes stats keys by tenant, branch, and user identity', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    expect(ManagerDashboardOverviewQueryKeys.scopedAll(scopeA)).not.toEqual(
      ManagerDashboardOverviewQueryKeys.scopedAll(scopeB),
    );
    expect(ManagerDashboardOverviewQueryKeys.stats({ range: 'this_month' }, scopeA)).toEqual([
      'manager_dashboard',
      'overview',
      'tenant-1',
      'branch-a',
      'user-1',
      'stats',
      { range: 'this_month' },
    ]);
  });
});
