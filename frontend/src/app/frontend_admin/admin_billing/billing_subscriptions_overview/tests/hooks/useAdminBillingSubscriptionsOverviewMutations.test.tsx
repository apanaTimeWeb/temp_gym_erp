// RESPONSIBILITY: Strict 1:1 mutation hook tests for billing_subscriptions_overview (FCR-108 — toggleAutoRenew only).
// DATA FLOW: mocked API -> useAdminSubscriptionsMutations -> idempotency key & safe error redaction assertions.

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
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api', () => ({
  AdminSubscriptionsApi: {
    toggleAutoRenew: vi.fn().mockResolvedValue({ message: 'ok' }),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useAdminSubscriptionsMutations — overview leaf', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('passes the direction-specific idempotency key to toggleAutoRenew', async () => {
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await result.current.autoRenewMutation.mutateAsync({ intentId: 'toggle-auto-renew:off', idempotencyKey: 'idem-off' });
    });
    await waitFor(() => expect(AdminSubscriptionsApi.toggleAutoRenew).toHaveBeenCalledWith('idem-off'));
  });

  it('does not reveal backend exception details in failure toast', async () => {
    vi.mocked(AdminSubscriptionsApi.toggleAutoRenew).mockRejectedValueOnce(new Error('PRIVATE_DB_CONNECTION_STRING'));
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await expect(result.current.autoRenewMutation.mutateAsync({ intentId: 'toggle-auto-renew:off', idempotencyKey: 'test-idempotency' })).rejects.toThrow('PRIVATE_DB_CONNECTION_STRING');
    });
    expect(adminToast.error).toHaveBeenCalledWith('subscriptions.AdminRepair.requestFailed', expect.stringMatching(/^admin-error-/));
    expect(JSON.stringify(vi.mocked(adminToast.error).mock.calls)).not.toContain('PRIVATE_DB_CONNECTION_STRING');
  });

  it('passes through safe 4xx domain messages and redacts 5xx/SQL errors', async () => {
    vi.mocked(AdminSubscriptionsApi.toggleAutoRenew).mockRejectedValueOnce(
      new AdminSubscriptionsManagementApiResponseError({
        success: false,
        message: 'Auto-renew cannot be changed while invoice is overdue',
        data: null,
        errorCode: 'INVOICE_OVERDUE',
        statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
        requestId: '33333333-3333-4333-8333-333333333333',
      }),
    );
    const { result } = renderHook(() => useAdminSubscriptionsMutations(), { wrapper });
    await act(async () => {
      await expect(
        result.current.autoRenewMutation.mutateAsync({ intentId: 'toggle-auto-renew:on', idempotencyKey: 'idem-4xx' }),
      ).rejects.toThrow();
    });
    expect(adminToast.error).toHaveBeenCalledWith('Auto-renew cannot be changed while invoice is overdue', 'admin-error-1067ba6b06');

    vi.mocked(AdminSubscriptionsApi.toggleAutoRenew).mockRejectedValueOnce(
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
        result.current.autoRenewMutation.mutateAsync({ intentId: 'toggle-auto-renew:on', idempotencyKey: 'idem-5xx' }),
      ).rejects.toThrow();
    });
    expect(adminToast.error).toHaveBeenLastCalledWith('subscriptions.AdminRepair.requestFailed', 'admin-error-1067ba6b06');
  });
});
