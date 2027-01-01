// RESPONSIBILITY: Strict 1:1 API contract tests for billing_subscription_plans (FCR-104 — fetchPlans & upgradePlan only).
// DATA FLOW: AdminSubscriptionsApi -> mocked apiFetch -> endpoint/method/body/header assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

describe('AdminSubscriptionsApi — plans leaf request contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: null });
  });

  it('fetches plans via the owned GET endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: [] });
    await AdminSubscriptionsApi.fetchPlans();

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/fetchPlans',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends upgrade-plan with the documented planId payload and intent key', async () => {
    await AdminSubscriptionsApi.upgradePlan('plan-pro', 'intent-456');

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/upgradePlan',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ planId: 'plan-pro' }),
        headers: { 'Idempotency-Key': 'intent-456' },
      }),
    );
  });

  it('exposes only fetchPlans and upgradePlan on the plans leaf API client', () => {
    expect(Object.keys(AdminSubscriptionsApi).sort()).toEqual(['fetchPlans', 'upgradePlan']);
  });
});
