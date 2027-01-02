// RESPONSIBILITY: Regression tests for UpgradeRequestsPanel (ApiFailure handling, scoped query key, safe errors, retry-safe Idempotency-Key).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminBillingPlansManagementUpgradeRequestsPanel from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_tables_and_lists/SuperadminBillingPlansManagementUpgradeRequestsPanel';
import { SUPERADMIN_BILLING_PLANS_MANAGEMENT_API } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/config/superadmin_billing_plans_management.url_config';

const listMock = vi.fn();
const approveMock = vi.fn();
const rejectMock = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const confirmMock = vi.fn().mockResolvedValue(true);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'sa-1', tenantId: 'platform' } }) }));
vi.mock('@/lib/toast', () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args), error: (...args: unknown[]) => toastError(...args) } }));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm: confirmMock }) }));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management_upgrades.api', () => ({
  planUpgradesApi: {
    listUpgradeRequests: (...args: unknown[]) => listMock(...args),
    approveUpgradeRequest: (...args: unknown[]) => approveMock(...args),
    rejectUpgradeRequest: (...args: unknown[]) => rejectMock(...args),
  },
}));

describe('SuperadminBillingPlansManagementUpgradeRequestsPanel', () => {
  beforeEach(() => {
    listMock.mockReset();
    approveMock.mockReset();
    rejectMock.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    confirmMock.mockReset().mockResolvedValue(true);
  });

  it('surfaces ApiFailure on list instead of showing an empty state', async () => {
    listMock.mockResolvedValue({ success: false, statusCode: 500, message: 'SQL stack trace', data: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SuperadminBillingPlansManagementUpgradeRequestsPanel />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('upgrades.loadFailed')).toBeInTheDocument();
    expect(screen.queryByTestId('superadmin_billing_plans-upgrade-empty')).not.toBeInTheDocument();
  });

  it('treats ApiFailure on approve as error, hides 500 details, and reuses Idempotency-Key on retry', async () => {
    listMock.mockResolvedValue({
      success: true,
      message: 'ok',
      data: [{
        id: 'req-1', gymId: 'gym-1', gymName: 'Alpha Gym', gymCode: 'ALP',
        currentPlanId: 'p-1', currentPlanName: 'Starter', requestedPlanId: 'p-2', requestedPlanName: 'Pro',
        requestedPlanPriceMinor: 300000, currency: 'INR', status: 'PENDING', note: null,
        decidedAt: null, createdAt: '2027-01-01T00:00:00.000Z',
      }],
    });
    approveMock.mockResolvedValue({
      success: false,
      statusCode: 500,
      message: 'Postgres ECONNREFUSED stack',
      data: null,
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SuperadminBillingPlansManagementUpgradeRequestsPanel />
      </QueryClientProvider>,
    );

    const approveBtn = await screen.findByTestId('superadmin_billing_plans-upgrade-approve-req-1');
    fireEvent.click(approveBtn);
    await waitFor(() => expect(approveMock).toHaveBeenCalledTimes(1));
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('errors.unexpected', { id: 'superadmin-upgrade-approve-err' });

    fireEvent.click(approveBtn);
    await waitFor(() => expect(approveMock).toHaveBeenCalledTimes(2));
    expect(approveMock.mock.calls[0]?.[2]).toBeTruthy();
    expect(approveMock.mock.calls[0]?.[2]).toBe(approveMock.mock.calls[1]?.[2]);

    const keys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(keys[0]).toEqual(['superadmin_billing_plans', { tenantId: 'platform', userId: 'sa-1' }, 'upgrade-requests', 'PENDING']);
  });

  it('fails closed on empty or dot-segment path identifiers in url_config', () => {
    expect(() => SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.BY_ID('..')).toThrow(TypeError);
    expect(() => SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.ARCHIVE('.')).toThrow(TypeError);
    expect(() => SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.APPROVE_UPGRADE_REQUEST('   ')).toThrow(TypeError);
    expect(() => SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.REJECT_UPGRADE_REQUEST('')).toThrow(TypeError);
  });
});
