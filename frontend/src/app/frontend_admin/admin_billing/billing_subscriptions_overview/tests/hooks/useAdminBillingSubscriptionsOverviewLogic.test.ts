// RESPONSIBILITY: Strict 1:1 logic hook tests for billing_subscriptions_overview (FCR-108 — auto-renew intent & confirm lifecycle).
// DATA FLOW: mocked queries/mutations/confirm -> useAdminSubscriptionsLogic -> toggleAutoRenew assertions.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewLogic';

const confirm = vi.fn();
const autoRenewMutation = { mutateAsync: vi.fn().mockResolvedValue(undefined), isPending: false };
const clearIntentKey = vi.fn();
const getIntentKey = vi.fn((id: string) => `idem:${id}`);
let subscription: { autoRenew: boolean } | undefined = { autoRenew: true };

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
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
  useAdminSubscriptionsMutations: () => ({ autoRenewMutation, getIntentKey, clearIntentKey }),
}));

describe('useAdminSubscriptionsLogic — overview leaf', () => {
  beforeEach(() => {
    subscription = { autoRenew: true };
    confirm.mockReset().mockResolvedValue(true);
    autoRenewMutation.mutateAsync.mockReset().mockResolvedValue(undefined);
    clearIntentKey.mockReset();
    getIntentKey.mockClear();
  });

  it('uses a direction-specific auto-renew key from the current subscription state', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.toggleAutoRenew();
    expect(getIntentKey).toHaveBeenCalledWith('toggle-auto-renew:off');
    expect(autoRenewMutation.mutateAsync).toHaveBeenCalledWith({
      intentId: 'toggle-auto-renew:off',
      idempotencyKey: 'idem:toggle-auto-renew:off',
    });
  });

  it('clears the direction-specific intent when confirmation is cancelled', async () => {
    confirm.mockResolvedValue(false);
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.toggleAutoRenew();
    expect(clearIntentKey).toHaveBeenCalledWith('toggle-auto-renew:off');
    expect(autoRenewMutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('blocks toggling when subscription auto-renew state is unknown', async () => {
    subscription = undefined;
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.toggleAutoRenew();
    expect(confirm).not.toHaveBeenCalled();
    expect(autoRenewMutation.mutateAsync).not.toHaveBeenCalled();
  });
});
