import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsQueries';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';

const queryConfigs = vi.hoisted(() => [] as Array<{
  queryKey: readonly unknown[];
  queryFn: () => Promise<unknown>;
  gcTime?: number;
  placeholderData?: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
}>);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: (typeof queryConfigs)[number]) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));

describe('useManagerReferralsRewardsQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerReferralsRewardsQueries).toBe('function');
  });

  it('scopes keys, guards placeholderData, and throws ManagerInfrastructureDomainError on !res.success', async () => {
    queryConfigs.length = 0;
    renderHook(() => moduleUnderTest.useManagerReferralsRewardsQueries(1, '', 'ALL'));
    expect(queryConfigs).toHaveLength(2);
    expect(queryConfigs[0]?.queryKey).toEqual(['manager_referrals', 'gym-1', 'all', 'mgr-1', 'kpis']);
    expect(queryConfigs[0]?.gcTime).toBe(300_000);
    expect(queryConfigs[1]?.gcTime).toBe(300_000);
    const sentinel = { success: true, data: [] };
    expect(queryConfigs[1]?.placeholderData?.(sentinel, { queryKey: ['manager_referrals', 'gym-1', 'all', 'mgr-1', 'list', {}] })).toBe(sentinel);
    expect(queryConfigs[1]?.placeholderData?.(sentinel, { queryKey: ['manager_referrals', 'gym-2', 'all', 'mgr-1', 'list', {}] })).toBeUndefined();

    const kpiSpy = vi.spyOn(ManagerReferralsRewardsApi, 'fetchReferralKPIs').mockResolvedValueOnce({ success: false, message: 'KPI fetch failed', data: null });
    await expect(queryConfigs[0]?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    kpiSpy.mockRestore();

    const listSpy = vi.spyOn(ManagerReferralsRewardsApi, 'fetchReferrals').mockResolvedValueOnce({ success: false, message: 'List fetch failed', data: null });
    await expect(queryConfigs[1]?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    listSpy.mockRestore();
  });
});
