// RESPONSIBILITY: Strict 1:1 logic hook tests for billing_subscription_payment_methods (FCR-036 — confirm, guards, single-flight).
// DATA FLOW: mocked queries/mutations/confirm -> useAdminSubscriptionsLogic -> payment method action lifecycle assertions.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsLogic';

const confirm = vi.fn();
const setDefaultPMMutation = { mutateAsync: vi.fn().mockResolvedValue({}), isPending: false };
const removePMMutation = { mutateAsync: vi.fn().mockResolvedValue({}), isPending: false };
const clearIntentKey = vi.fn();
const getIntentKey = vi.fn((id: string) => `idem:${id}`);
const methods = [
  { id: 'primary', isDefault: true },
  { id: 'secondary', isDefault: false },
];

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsConfirm', () => ({ useAdminNavigationLayoutConfirm: () => ({ confirm }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsQueries', () => ({
  useAdminSubscriptionsQueries: () => ({ paymentMethods: methods, status: 'success', isPending: false, paymentMethodsStatus: 'success', paymentMethodsError: null, retryPaymentMethods: vi.fn() }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsMutations', () => ({
  useAdminSubscriptionsMutations: () => ({ setDefaultPMMutation, removePMMutation, getIntentKey, clearIntentKey }),
}));

describe('useAdminSubscriptionsLogic — payment methods leaf', () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue(true);
    setDefaultPMMutation.mutateAsync.mockReset().mockResolvedValue({});
    removePMMutation.mutateAsync.mockReset().mockResolvedValue({});
    clearIntentKey.mockReset();
    getIntentKey.mockClear();
  });

  it('requires typed confirmation and does not mutate when declined', async () => {
    confirm.mockResolvedValue(false);
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await result.current.handleRemovePaymentMethod('secondary');
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ type: 'danger', requireTyping: true, confirmationPhrase: 'REMOVE' }));
    expect(removePMMutation.mutateAsync).not.toHaveBeenCalled();
    expect(clearIntentKey).toHaveBeenCalledWith('remove-payment-method:secondary');
  });

  it('blocks removing the default payment method and redundant set-default calls', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    await act(async () => {
      await result.current.handleRemovePaymentMethod('primary');
      await result.current.setDefaultPaymentMethod('primary');
    });
    expect(confirm).not.toHaveBeenCalled();
    expect(removePMMutation.mutateAsync).not.toHaveBeenCalled();
    expect(setDefaultPMMutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('holds single-flight lock while a payment method mutation settles and preserves key on failure', async () => {
    let release!: () => void;
    removePMMutation.mutateAsync.mockImplementationOnce(() => new Promise<void>((resolve) => { release = resolve; }));
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    let running!: Promise<void>;
    await act(async () => {
      running = result.current.handleRemovePaymentMethod('secondary');
      await Promise.resolve();
    });
    await act(async () => {
      await result.current.setDefaultPaymentMethod('secondary');
    });
    expect(removePMMutation.mutateAsync).toHaveBeenCalledTimes(1);
    expect(setDefaultPMMutation.mutateAsync).not.toHaveBeenCalled();
    await act(async () => {
      release();
      await running;
    });

    setDefaultPMMutation.mutateAsync.mockRejectedValueOnce(new Error('network failure'));
    await act(async () => {
      await result.current.setDefaultPaymentMethod('secondary');
    });
    expect(clearIntentKey).not.toHaveBeenCalledWith('set-default-payment-method:secondary');
  });
});
