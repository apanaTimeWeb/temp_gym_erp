// RESPONSIBILITY: Defines regression tests for useAdminSubscriptionsManagementMutations.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_finance/finance_subscription_payment_methods/tests/hooks/useAdminSubscriptionsManagementMutations.test.tsx)

import { describe, expect, it, vi, beforeEach } from 'vitest';
// Hook now uses localized error fallback; keep host-independent tests deterministic.
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsMutations';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastService';
import { AdminSubscriptionsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsApiResponse';

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api', () => ({
  AdminSubscriptionsApi: {
    upgradePlan: vi.fn().mockResolvedValue({ message: 'ok' }),
    toggleAutoRenew: vi.fn().mockResolvedValue({ message: 'ok' }),
    setDefaultPaymentMethod: vi.fn().mockResolvedValue({ message: 'ok' }),
    removePaymentMethod: vi.fn().mockResolvedValue({ message: 'ok' })
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useAdminSubscriptionsMutations', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('executes the mutation through the module API boundary', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => { await result.current.upgradeMutation.mutateAsync({ id: 'id-1', staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', planId: 'plan-1', permission: 'view', enabled: true, payload: {}, data: {}, planName: 'Pro', intentId: 'intent-1', idempotencyKey: 'idem-1' } as never); });
    await waitFor(() => expect(AdminSubscriptionsApi.upgradePlan).toHaveBeenCalled());
  });

  it('passes the recorded direction-specific idempotency key to the existing API toggle', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await result.current.autoRenewMutation.mutateAsync({
        intentId: 'toggle-auto-renew:off', idempotencyKey: 'idem-off',
      });
    });
    await waitFor(() => expect(AdminSubscriptionsApi.toggleAutoRenew).toHaveBeenCalledWith('idem-off'));
  });

  it('surfaces safe 4xx domain messages while hiding unsafe 5xx internals', async () => {
    const errorSpy = vi.spyOn(adminToast, 'error');
    try {
      vi.mocked(AdminSubscriptionsApi.removePaymentMethod).mockRejectedValueOnce(new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'Default payment method cannot be removed',
        data: null,
        errorCode: 'ADMIN_API_CONFLICT',
        statusCode: 409,
        requestId: '11111111-1111-4111-8111-111111111111',
      }));
      const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
      await act(async () => {
        await expect(result.current.removePMMutation.mutateAsync({ id: 'pm-1', idempotencyKey: 'k1' })).rejects.toThrow();
      });
      expect(errorSpy).toHaveBeenCalledWith('Default payment method cannot be removed', 'admin-error-3b8d91063d');

      vi.mocked(AdminSubscriptionsApi.setDefaultPaymentMethod).mockRejectedValueOnce(new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'SELECT * FROM payment_tokens',
        data: null,
        errorCode: 'ERR_INTERNAL',
        statusCode: 500,
        requestId: '22222222-2222-4222-8222-222222222222',
      }));
      await act(async () => {
        await expect(result.current.setDefaultPMMutation.mutateAsync({ id: 'pm-1', idempotencyKey: 'k2' })).rejects.toThrow();
      });
      expect(errorSpy).toHaveBeenCalledWith('admin_billing_subscription_payment_methods.requestFailed', 'admin-error-638550b7de');
    } finally {
      errorSpy.mockRestore();
    }
  });
});
