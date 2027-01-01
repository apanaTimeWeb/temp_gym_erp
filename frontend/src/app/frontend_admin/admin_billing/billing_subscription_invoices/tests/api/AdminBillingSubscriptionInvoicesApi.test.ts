// RESPONSIBILITY: Strict 1:1 API contract tests for billing_subscription_invoices (FCR-100 — fetchInvoices only).
// DATA FLOW: AdminSubscriptionsApi.fetchInvoices -> mocked apiFetch -> endpoint/method/query assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

describe('AdminSubscriptionsApi — invoices leaf request contract', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: [] });
  });

  it('fetches paginated invoices via the owned GET endpoint', async () => {
    await AdminSubscriptionsApi.fetchInvoices({ page: 2, limit: 10 });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/admin/subscriptions/fetchInvoices?page=2&limit=10',
      expect.objectContaining({
        method: 'GET',
      }),
    );
  });

  it('exposes only fetchInvoices on the invoices leaf API client', () => {
    expect(Object.keys(AdminSubscriptionsApi)).toEqual(['fetchInvoices']);
  });
});
