// RBG134 strict 1:1 regression: auto-renew state guard, single-flight lock, and retry-key semantics (FCR-108).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewLogic';

const confirm = vi.fn().mockResolvedValue(true);
const clear = vi.fn();
const key = vi.fn((x: string) => `key:${x}`);
let subscription: { autoRenew: boolean } | null = { autoRenew: true };
const mutations = {
  autoRenewMutation: { isPending: false, mutateAsync: vi.fn().mockResolvedValue({}) },
  getIntentKey: key,
  clearIntentKey: clear,
};

vi.mock('next-intl', () => ({ useTranslations: () => (x: string) => x }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewConfirm', () => ({ useAdminNavigationLayoutConfirm: () => ({ confirm }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewQueries', () => ({
  useAdminSubscriptionsQueries: () => ({
    subscription,
    kpis: {},
    status: 'success',
    isPending: false,
    subscriptionStatus: 'success',
    subscriptionError: null,
    retrySubscription: vi.fn(),
    kpisStatus: 'success',
    kpisError: null,
    retryKpis: vi.fn(),
  }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewMutations', () => ({
  useAdminSubscriptionsMutations: () => mutations,
}));

describe('RBG134 subscription overview financial-action gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirm.mockResolvedValue(true);
    subscription = { autoRenew: true };
    mutations.autoRenewMutation.mutateAsync.mockResolvedValue({});
  });

  it('blocks auto-renew mutation when subscription state is missing', async () => {
    subscription = null;
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await act(async () => {
      await result.current.toggleAutoRenew();
    });
    expect(confirm).not.toHaveBeenCalled();
    expect(mutations.autoRenewMutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('holds single-flight lock until toggleAutoRenew settles and preserves key on failure', async () => {
    let release!: () => void;
    mutations.autoRenewMutation.mutateAsync.mockImplementationOnce(() => new Promise<void>((resolve) => { release = resolve; }));
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    let running!: Promise<void>;
    await act(async () => {
      running = result.current.toggleAutoRenew();
      await Promise.resolve();
    });
    await act(async () => {
      await result.current.toggleAutoRenew();
    });
    expect(mutations.autoRenewMutation.mutateAsync).toHaveBeenCalledTimes(1);
    await act(async () => {
      release();
      await running;
    });
    expect(mutations.autoRenewMutation.mutateAsync).toHaveBeenCalledWith({ intentId: 'toggle-auto-renew:off', idempotencyKey: 'key:toggle-auto-renew:off' });

    mutations.autoRenewMutation.mutateAsync.mockRejectedValueOnce(new Error('network failure'));
    await act(async () => {
      await result.current.toggleAutoRenew();
    });
    expect(clear).not.toHaveBeenCalledWith('toggle-auto-renew:off');
  });
});
