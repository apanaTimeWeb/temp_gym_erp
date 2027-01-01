// RESPONSIBILITY: Strict 1:1 mutation hook tests for billing_subscription_payment_methods (FCR-036 — setDefault & remove only).
// DATA FLOW: mocked API -> useAdminSubscriptionsMutations -> idempotency key & safe error redaction assertions.

import { describe, expect, it, vi, beforeEach } from 'vitest';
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
    setDefaultPaymentMethod: vi.fn().mockResolvedValue({ message: 'ok' }),
    removePaymentMethod: vi.fn().mockResolvedValue({ message: 'ok' }),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useAdminSubscriptionsMutations — payment methods leaf', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('passes id and idempotency key to setDefaultPaymentMethod', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await result.current.setDefaultPMMutation.mutateAsync({ id: 'pm-2', idempotencyKey: 'idem-default' });
    });
    await waitFor(() => expect(AdminSubscriptionsApi.setDefaultPaymentMethod).toHaveBeenCalledWith('pm-2', 'idem-default'));
  });

  it('passes id and idempotency key to removePaymentMethod', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await result.current.removePMMutation.mutateAsync({ id: 'pm-2', idempotencyKey: 'idem-remove' });
    });
    await waitFor(() => expect(AdminSubscriptionsApi.removePaymentMethod).toHaveBeenCalledWith('pm-2', 'idem-remove'));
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
