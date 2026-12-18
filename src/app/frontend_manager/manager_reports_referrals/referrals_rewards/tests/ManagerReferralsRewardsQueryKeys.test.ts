import { describe, expect, it } from 'vitest';

import { ManagerReferralsRewardsQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.query_keys';

describe('manager_referrals query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerReferralsRewardsQueryKeys.all).toEqual(['manager_referrals']);
  });

  it('isolates scoped KPI and list keys across tenants and users', () => {
    const scopeA = { tenantId: 'tenant-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-2', userId: 'user-1' };
    expect(ManagerReferralsRewardsQueryKeys.kpis(scopeA)).not.toEqual(ManagerReferralsRewardsQueryKeys.kpis(scopeB));
    expect(ManagerReferralsRewardsQueryKeys.list({ page: 1 }, scopeA)).not.toEqual(
      ManagerReferralsRewardsQueryKeys.list({ page: 1 }, scopeB)
    );
  });
});
