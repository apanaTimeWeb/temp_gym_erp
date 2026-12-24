// RESPONSIBILITY: Defines regression tests for useAdminSubscriptionsManagementMutations.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_subscriptions/subscriptions_plans/tests/hooks/useAdminSubscriptionsManagementMutations.test.tsx)

import { describe, expect, it, vi, beforeEach } from 'vitest';
// Hook now uses localized error fallback; keep host-independent tests deterministic.
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansMutations';
import { AdminSubscriptionsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansApiResponse';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansToastService';
import { StatusCodes } from 'http-status-codes';

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansToastService', () => ({
  adminToast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api', () => ({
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

  it('passes through safe 4xx domain messages and redacts 5xx/raw SQL errors', async () => {
    vi.mocked(AdminSubscriptionsApi.upgradePlan).mockRejectedValueOnce(
      new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'Plan upgrade blocked for overdue account',
        data: null,
        errorCode: 'PLAN_UPGRADE_BLOCKED',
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
    expect(adminToast.error).toHaveBeenCalledWith('Plan upgrade blocked for overdue account', 'admin-error-adfbfcf78b');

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
    expect(adminToast.error).toHaveBeenLastCalledWith('admin_billing_subscription_plans.requestFailed', 'admin-error-adfbfcf78b');
  });
});
