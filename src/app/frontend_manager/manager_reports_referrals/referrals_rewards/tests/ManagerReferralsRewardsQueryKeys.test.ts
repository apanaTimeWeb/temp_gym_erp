import { describe, expect, it } from 'vitest';

import {
  isSameReferralsScope,
  ManagerReferralsRewardsQueryKeys,
} from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.query_keys';

describe('manager_referrals query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerReferralsRewardsQueryKeys.all).toEqual(['manager_referrals']);
  });

  it('isolates scoped KPI and list keys across tenants, branches, and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerReferralsRewardsQueryKeys.kpis(scopeA)).toEqual([
      'manager_referrals',
      'tenant-1',
      'all',
      'user-1',
      'kpis',
    ]);
    expect(ManagerReferralsRewardsQueryKeys.kpis(scopeA)).not.toEqual(ManagerReferralsRewardsQueryKeys.kpis(scopeB));
    expect(ManagerReferralsRewardsQueryKeys.list({ page: 1 }, { tenantId: 'tenant-1', branchId: 'br-2', userId: 'user-1' })).toEqual([
      'manager_referrals',
      'tenant-1',
      'br-2',
      'user-1',
      'list',
      { page: 1 },
    ]);
    expect(isSameReferralsScope(['manager_referrals', 'tenant-1', 'all', 'user-1', 'list', {}], scopeA)).toBe(true);
    expect(isSameReferralsScope(['manager_referrals', 'tenant-2', 'all', 'user-1', 'list', {}], scopeA)).toBe(false);
    expect(isSameReferralsScope(undefined, scopeA)).toBe(false);
  });
});
