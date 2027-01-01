// RESPONSIBILITY: Strict 1:1 API contract tests for billing_subscriptions_overview (FCR-108 — 3 owned endpoints only).
// DATA FLOW: AdminSubscriptionsApi -> mocked apiFetch -> endpoint/method/header assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

describe('AdminSubscriptionsApi — overview leaf request contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: null });
  });

  it('fetches current subscription via the owned GET endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      requestId: 'admin-api-test-request',
      message: 'ok',
      data: {
        planId: '33333333-3333-4333-8333-333333333402',
        planName: 'Growth',
        tier: 'growth',
        currency: 'INR',
        monthlyPrice: 2999,
        annualPrice: 29990,
        billingCycle: 'monthly',
        status: 'active',
        currentPeriodStart: '2026-12-01T00:00:00.000Z',
        currentPeriodEnd: '2026-12-31T23:59:59.000Z',
        nextBillingDate: '2027-01-01T00:00:00.000Z',
        autoRenew: true,
        gymCount: 2,
        memberLimit: 1000,
        staffLimit: 25,
        storageGb: 50,
      },
    });
    await AdminSubscriptionsApi.fetchSubscription();
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/fetchSubscription',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('fetches subscription KPIs via the owned GET endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      requestId: 'admin-api-test-request',
      message: 'ok',
      data: {
        currency: 'INR',
        currentPlan: 'Growth',
        monthlySpend: 2999,
        totalInvoices: 12,
        nextBillingAmount: 2999,
        daysUntilRenewal: 7,
        savedWithAnnual: 5998,
      },
    });
    await AdminSubscriptionsApi.fetchKPIs();
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/fetchKPIs',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends toggleAutoRenew with the documented Idempotency-Key header', async () => {
    await AdminSubscriptionsApi.toggleAutoRenew('intent-toggle-789');
    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/toggleAutoRenew',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Idempotency-Key': 'intent-toggle-789' },
      }),
    );
  });

  it('exposes only the 3 owned overview endpoints', () => {
    expect(Object.keys(AdminSubscriptionsApi).sort()).toEqual(['fetchKPIs', 'fetchSubscription', 'toggleAutoRenew']);
  });
});
