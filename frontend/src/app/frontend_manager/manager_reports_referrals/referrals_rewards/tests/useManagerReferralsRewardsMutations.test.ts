import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';
import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsMutations';

const mutationConfigs = vi.hoisted(() => [] as Array<{ mutationFn: (vars: never) => Promise<unknown> }>);

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn((config: { mutationFn: (vars: never) => Promise<unknown> }) => {
    mutationConfigs.push(config);
    return { mutateAsync: vi.fn(), isPending: false };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn() })),
}));

vi.mock('@/components/ui/manager_confirm_provider/ManagerConfirmProvider', () => ({
  useConfirm: vi.fn(() => ({ confirm: vi.fn().mockResolvedValue(true) })),
}));

describe('useManagerReferralsRewardsMutations contract', () => {
  it('exports the dedicated mutation hook', () => {
    expect(typeof moduleUnderTest.useManagerReferralsRewardsMutations).toBe('function');
  });

  it('throws ManagerInfrastructureDomainError when createReferral or claimReward returns !res.success', async () => {
    mutationConfigs.length = 0;
    renderHook(() => moduleUnderTest.useManagerReferralsRewardsMutations());
    expect(mutationConfigs).toHaveLength(2);

    const createSpy = vi.spyOn(ManagerReferralsRewardsApi, 'createReferral').mockResolvedValueOnce({ success: false, message: 'Duplicate referral', data: null });
    await expect(
      mutationConfigs[0]?.mutationFn({ dto: { referrerName: 'A', referrerId: '1', refereeName: 'B', refereePhone: '9876543210' }, idempotencyKey: 'k1' } as never)
    ).rejects.toThrow(ManagerInfrastructureDomainError);
    createSpy.mockRestore();

    const claimSpy = vi.spyOn(ManagerReferralsRewardsApi, 'claimReward').mockResolvedValueOnce({ success: false, message: 'Already claimed', data: null });
    await expect(
      mutationConfigs[1]?.mutationFn({ id: 'ref-1', idempotencyKey: 'k2' } as never)
    ).rejects.toThrow(ManagerInfrastructureDomainError);
    claimSpy.mockRestore();
  });
});
