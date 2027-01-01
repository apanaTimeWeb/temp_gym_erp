// RBG132 strict 1:1 regression: upgrade target validation, single-flight lock, and retry-key semantics (FCR-104).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansLogic';

const confirm = vi.fn().mockResolvedValue(true);
const clear = vi.fn();
const key = vi.fn((x: string) => `key:${x}`);
const mutations = {
  upgradeMutation: { isPending: false, mutateAsync: vi.fn().mockResolvedValue({}) },
  getIntentKey: key,
  clearIntentKey: clear,
};

vi.mock('next-intl', () => ({ useTranslations: () => (x: string) => x }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansConfirm', () => ({ useAdminNavigationLayoutConfirm: () => ({ confirm }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/state/useAdminBillingSubscriptionPlansStore', () => ({ useAdminSubscriptionsStore: () => ({ showUpgradeConfirm: null, setShowUpgradeConfirm: vi.fn() }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansQueries', () => ({
  useAdminSubscriptionsQueries: () => ({
    plans: [{ id: 'pro', name: 'Pro', tier: 'pro', isCurrent: false }],
    plansStatus: 'success',
    plansError: null,
    retryPlans: vi.fn(),
    status: 'success',
    isPending: false,
  }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansMutations', () => ({
  useAdminSubscriptionsMutations: () => mutations,
}));

describe('RBG132 subscription plans financial-action gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirm.mockResolvedValue(true);
    mutations.upgradeMutation.mutateAsync.mockResolvedValue({});
  });

  it('rejects missing upgrade targets before confirmation', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await act(async () => {
      await result.current.handleUpgrade('missing', 'Unknown');
    });
    expect(confirm).not.toHaveBeenCalled();
    expect(mutations.upgradeMutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('holds single-flight lock until upgrade API settles and preserves key on failure', async () => {
    let release!: () => void;
    mutations.upgradeMutation.mutateAsync.mockImplementationOnce(() => new Promise<void>((resolve) => { release = resolve; }));
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    let running!: Promise<void>;
    await act(async () => {
      running = result.current.handleUpgrade('pro', 'Pro');
      await Promise.resolve();
    });
    await act(async () => {
      await result.current.handleUpgrade('pro', 'Pro');
    });
    expect(mutations.upgradeMutation.mutateAsync).toHaveBeenCalledTimes(1);
    await act(async () => {
      release();
      await running;
    });
    expect(mutations.upgradeMutation.mutateAsync).toHaveBeenCalledWith({ planId: 'pro', idempotencyKey: 'key:upgrade-plan:pro' });

    mutations.upgradeMutation.mutateAsync.mockRejectedValueOnce(new Error('network error'));
    await act(async () => {
      await result.current.handleUpgrade('pro', 'Pro');
    });
    expect(clear).not.toHaveBeenCalledWith('upgrade-plan:pro');
  });
});
