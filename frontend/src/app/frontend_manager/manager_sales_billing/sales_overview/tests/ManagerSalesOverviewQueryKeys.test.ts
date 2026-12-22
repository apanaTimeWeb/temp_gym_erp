import { describe, expect, it } from 'vitest';

import {
  isSameSalesScope,
  ManagerSalesOverviewQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';

describe('manager_sales query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerSalesOverviewQueryKeys.all).toEqual(['manager_sales']);
  });

  it('normalizes missing branchId to all in scopedAll and overview keys', () => {
    const scope = { tenantId: 'tenant-1', userId: 'user-1' };
    expect(ManagerSalesOverviewQueryKeys.scopedAll(scope)).toEqual([
      'manager_sales',
      'tenant-1',
      'all',
      'user-1',
    ]);
    expect(ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scope)).toEqual([
      'manager_sales',
      'tenant-1',
      'all',
      'user-1',
      'overview',
      { range: 'this_month' },
    ]);
  });

  it('isolates scoped sales query keys across tenants, branches, and users', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' };
    const scopeC = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    const scopeD = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-2' };
    const overviewA = ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeA);
    expect(overviewA).not.toEqual(ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeB));
    expect(overviewA).not.toEqual(ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeC));
    expect(overviewA).not.toEqual(ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeD));
    expect(ManagerSalesOverviewQueryKeys.allMemberships({ page: '1' }, scopeA)).not.toEqual(
      ManagerSalesOverviewQueryKeys.allMemberships({ page: '1' }, scopeB),
    );
  });

  it('guards placeholderData scope equality with isSameSalesScope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const keyA = ManagerSalesOverviewQueryKeys.overview({ range: 'this_month' }, scopeA);
    expect(isSameSalesScope(keyA, scopeA)).toBe(true);
    expect(isSameSalesScope(keyA, { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' })).toBe(false);
    expect(isSameSalesScope(keyA, { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' })).toBe(false);
    expect(isSameSalesScope(undefined, scopeA)).toBe(false);
  });
});
