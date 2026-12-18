import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';
import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsQueries';

const queryConfigs = vi.hoisted(() => [] as Array<{ queryFn: () => Promise<unknown>; gcTime?: number; placeholderData?: unknown }>);

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryFn: () => Promise<unknown>; gcTime?: number; placeholderData?: unknown }) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));

describe('useManagerReferralsRewardsQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerReferralsRewardsQueries).toBe('function');
  });

  it('configures gcTime, placeholderData, and throws ManagerInfrastructureDomainError on !res.success', async () => {
    queryConfigs.length = 0;
    renderHook(() => moduleUnderTest.useManagerReferralsRewardsQueries(1, '', 'ALL'));
    expect(queryConfigs).toHaveLength(2);
    expect(queryConfigs[0]?.gcTime).toBe(300_000);
    expect(queryConfigs[1]?.gcTime).toBe(300_000);
    expect(typeof queryConfigs[1]?.placeholderData).toBe('function');

    const kpiSpy = vi.spyOn(ManagerReferralsRewardsApi, 'fetchReferralKPIs').mockResolvedValueOnce({ success: false, message: 'KPI fetch failed', data: null });
    await expect(queryConfigs[0]?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    kpiSpy.mockRestore();

    const listSpy = vi.spyOn(ManagerReferralsRewardsApi, 'fetchReferrals').mockResolvedValueOnce({ success: false, message: 'List fetch failed', data: null });
    await expect(queryConfigs[1]?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    listSpy.mockRestore();
  });
});
