import { describe, expect, it } from 'vitest';

import {
  isSameReportsScope,
  ManagerReportsOverviewQueryKeys,
} from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';

describe('manager_reports query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerReportsOverviewQueryKeys.all).toEqual(['manager_reports']);
  });

  it('normalizes missing branchId to all in scopedAll and summary keys', () => {
    const scope = { tenantId: 'tenant-1', userId: 'user-1' };
    expect(ManagerReportsOverviewQueryKeys.scopedAll(scope)).toEqual([
      'manager_reports',
      'tenant-1',
      'all',
      'user-1',
    ]);
    expect(ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scope)).toEqual([
      'manager_reports',
      'tenant-1',
      'all',
      'user-1',
      'summary',
      { range: 'this_month' },
    ]);
  });

  it('isolates summary keys across tenants, branches, and users', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' };
    const scopeC = { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' };
    const scopeD = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-2' };
    const keyA = ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeA);
    expect(keyA).not.toEqual(ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeB));
    expect(keyA).not.toEqual(ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeC));
    expect(keyA).not.toEqual(ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeD));
  });

  it('guards placeholderData scope equality with isSameReportsScope', () => {
    const scopeA = { tenantId: 'tenant-1', branchId: 'branch-a', userId: 'user-1' };
    const keyA = ManagerReportsOverviewQueryKeys.summary({ range: 'this_month' }, scopeA);
    expect(isSameReportsScope(keyA, scopeA)).toBe(true);
    expect(isSameReportsScope(keyA, { tenantId: 'tenant-1', branchId: 'branch-b', userId: 'user-1' })).toBe(false);
    expect(isSameReportsScope(keyA, { tenantId: 'tenant-2', branchId: 'branch-a', userId: 'user-1' })).toBe(false);
    expect(isSameReportsScope(undefined, scopeA)).toBe(false);
  });
});
