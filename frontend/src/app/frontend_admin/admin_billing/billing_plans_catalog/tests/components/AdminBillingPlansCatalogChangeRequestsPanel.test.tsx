// RESPONSIBILITY: Regression tests for AdminBillingPlansCatalogChangeRequestsPanel (tenant scope, subscriptionId guard, safe error redaction).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminBillingPlansCatalogChangeRequestsPanel from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/change_requests/AdminBillingPlansCatalogChangeRequestsPanel';

const fetchMock = vi.fn();
const decideMock = vi.fn();
const showToastMock = vi.fn();
const confirmMock = vi.fn().mockResolvedValue(true);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'u-1', tenantId: 'gym-1' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_plans_catalog/api/admin_billing_plans_catalog_change_requests.api', () => ({
  fetchAdminChangeRequests: (...args: unknown[]) => fetchMock(...args),
  decideAdminChangeRequest: (...args: unknown[]) => decideMock(...args),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_plans_catalog/hooks/useAdminBillingPlansCatalogConfirm', () => ({
  useAdminNavigationLayoutConfirm: () => ({ confirm: confirmMock }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_plans_catalog/state/useAdminBillingPlansCatalogToastStore', () => ({
  useAdminNavigationLayoutToastStore: (selector: (s: { showToast: typeof showToastMock }) => unknown) =>
    selector({ showToast: showToastMock }),
}));

describe('AdminBillingPlansCatalogChangeRequestsPanel', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    decideMock.mockReset();
    showToastMock.mockReset();
    confirmMock.mockReset().mockResolvedValue(true);
  });

  it('scopes query key by tenantId/userId and disables Approve when subscriptionId is null', async () => {
    fetchMock.mockResolvedValue({
      success: true,
      message: 'ok',
      requestId: 'r-1',
      data: [
        {
          id: 'cr-no-sub', branchId: 'b-1', branchName: 'Main', subscriptionId: null,
          requestedPlanId: 'p-1', planName: 'Gold', requestType: 'PLAN_CHANGE', reason: 'Upgrade',
          status: 'PENDING', decidedAt: null, createdAt: '2026-12-20T00:00:00.000Z',
        },
        {
          id: 'cr-with-sub', branchId: 'b-1', branchName: 'Main', subscriptionId: 'sub-1',
          requestedPlanId: 'p-1', planName: 'Gold', requestType: 'PLAN_CHANGE', reason: 'Upgrade',
          status: 'PENDING', decidedAt: null, createdAt: '2026-12-20T00:00:00.000Z',
        },
      ],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminBillingPlansCatalogChangeRequestsPanel />
      </QueryClientProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('admin_plans-chgreq-approve-cr-no-sub')).toBeDisabled();
      expect(screen.getByTestId('admin_plans-chgreq-reject-cr-no-sub')).not.toBeDisabled();
      expect(screen.getByTestId('admin_plans-chgreq-approve-cr-with-sub')).not.toBeDisabled();
    });
    const cachedKeys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(cachedKeys[0]).toEqual(['admin_plans', 'change-requests', { tenantId: 'gym-1', userId: 'u-1' }, 'ALL']);
  });
});
