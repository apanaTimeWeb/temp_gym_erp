// RESPONSIBILITY: Strict 1:1 logic hook tests for billing_subscription_plans (FCR-104 — confirm, cancel cleanup, idempotency).
// DATA FLOW: mocked queries/mutations/confirm -> useAdminSubscriptionsLogic -> upgrade flow assertions.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansLogic';

const confirm = vi.fn();
const upgradeMutation = { mutateAsync: vi.fn().mockResolvedValue({ message: 'ok' }), isPending: false };
const clearIntentKey = vi.fn();
const getIntentKey = vi.fn((id: string) => `idem:${id}`);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansConfirm', () => ({ useAdminNavigationLayoutConfirm: () => ({ confirm }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/state/useAdminBillingSubscriptionPlansStore', () => ({ useAdminSubscriptionsStore: () => ({ showUpgradeConfirm: false, setShowUpgradeConfirm: vi.fn() }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansQueries', () => ({
  useAdminSubscriptionsQueries: () => ({
    plans: [{ id: 'plan-pro', name: 'Pro', tier: 'pro', isCurrent: false }, { id: 'plan-current', name: 'Current', tier: 'starter', isCurrent: true }],
    plansStatus: 'success',
    plansError: null,
    retryPlans: vi.fn(),
    status: 'success',
    isPending: false,
  }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansMutations', () => ({
  useAdminSubscriptionsMutations: () => ({ upgradeMutation, getIntentKey, clearIntentKey }),
}));

describe('useAdminSubscriptionsLogic — plans leaf', () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue(true);
    upgradeMutation.mutateAsync.mockReset().mockResolvedValue({ message: 'ok' });
    clearIntentKey.mockReset();
    getIntentKey.mockClear();
  });

  it('requires confirmation and submits the upgrade mutation with the stable intent key', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.handleUpgrade('plan-pro', 'Pro');
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ type: 'info' }));
    expect(upgradeMutation.mutateAsync).toHaveBeenCalledWith({ planId: 'plan-pro', idempotencyKey: 'idem:upgrade-plan:plan-pro' });
  });

  it('clears the intent key and skips mutation when upgrade confirmation is declined', async () => {
    confirm.mockResolvedValue(false);
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.handleUpgrade('plan-pro', 'Pro');
    expect(clearIntentKey).toHaveBeenCalledWith('upgrade-plan:plan-pro');
    expect(upgradeMutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('blocks upgrading to the already-current plan', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.handleUpgrade('plan-current', 'Current');
    expect(confirm).not.toHaveBeenCalled();
    expect(upgradeMutation.mutateAsync).not.toHaveBeenCalled();
  });
});
