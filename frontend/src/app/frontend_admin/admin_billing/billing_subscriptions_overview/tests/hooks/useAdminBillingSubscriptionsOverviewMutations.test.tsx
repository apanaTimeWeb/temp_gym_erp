// RESPONSIBILITY: Defines regression tests for useAdminSubscriptionsManagementMutations.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_subscriptions/subscriptions_overview/tests/hooks/useAdminSubscriptionsManagementMutations.test.tsx)

import { describe, expect, it, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewMutations';
import { AdminSubscriptionsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewApiResponse';

import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewToastService';

vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewToastService', () => ({ adminToast: { error: vi.fn(), success: vi.fn() } }));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api', () => ({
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

  it('does not reveal backend exception details in failure toast', async () => {
    vi.mocked(AdminSubscriptionsApi.upgradePlan).mockRejectedValueOnce(new Error('PRIVATE_DB_CONNECTION_STRING'));
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await expect(result.current.upgradeMutation.mutateAsync({ planId: 'plan-1', idempotencyKey: 'test-idempotency' })).rejects.toThrow('PRIVATE_DB_CONNECTION_STRING');
    });
    expect(adminToast.error).toHaveBeenCalledWith('subscriptions.AdminRepair.requestFailed', expect.stringMatching(/^admin-error-/));
    expect(JSON.stringify(vi.mocked(adminToast.error).mock.calls)).not.toContain('PRIVATE_DB_CONNECTION_STRING');
  });

  it('passes through safe 4xx domain messages and redacts 5xx/SQL errors', async () => {
    vi.mocked(AdminSubscriptionsApi.upgradePlan).mockRejectedValueOnce(
      new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'Upgrade blocked while invoice is overdue',
        data: null,
        errorCode: 'INVOICE_OVERDUE',
        statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
        requestId: '33333333-3333-4333-8333-333333333333',
      }),
    );
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await expect(
        result.current.upgradeMutation.mutateAsync({ planId: 'plan-4xx', idempotencyKey: 'idem-4xx' }),
      ).rejects.toThrow();
    });
    expect(adminToast.error).toHaveBeenCalledWith('Upgrade blocked while invoice is overdue', 'admin-error-adfbfcf78b');

    vi.mocked(AdminSubscriptionsApi.upgradePlan).mockRejectedValueOnce(
      new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'SELECT * FROM billing_secrets trace',
        data: null,
        errorCode: 'INTERNAL_SERVER_ERROR',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: '44444444-4444-4444-8444-444444444444',
      }),
    );
    await act(async () => {
      await expect(
        result.current.upgradeMutation.mutateAsync({ planId: 'plan-5xx', idempotencyKey: 'idem-5xx' }),
      ).rejects.toThrow();
    });
    expect(adminToast.error).toHaveBeenLastCalledWith('subscriptions.AdminRepair.requestFailed', 'admin-error-adfbfcf78b');
  });
});
