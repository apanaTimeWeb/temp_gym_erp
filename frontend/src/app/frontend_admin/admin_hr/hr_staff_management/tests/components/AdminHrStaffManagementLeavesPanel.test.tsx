// RESPONSIBILITY: Regression tests for AdminHrStaffManagementLeavesPanel (tenant-scoped query key, safe 500 error masking, retry-safe Idempotency-Key).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminHrStaffManagementLeavesPanel from '@/app/frontend_admin/admin_hr/hr_staff_management/components/leaves/AdminHrStaffManagementLeavesPanel';

const fetchMock = vi.fn();
const decideMock = vi.fn();
const showToastMock = vi.fn();
const confirmMock = vi.fn().mockResolvedValue(true);

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'u-1', tenantId: 'gym-1', role: 'ADMIN' } }) }));
vi.mock('@/app/frontend_admin/admin_hr/hr_staff_management/api/admin_hr_staff_management_leaves.api', () => ({
  fetchAdminHrLeaves: (...args: unknown[]) => fetchMock(...args),
  decideAdminHrLeave: (...args: unknown[]) => decideMock(...args),
}));
vi.mock('@/app/frontend_admin/admin_hr/hr_staff_management/hooks/useAdminHrStaffManagementConfirm', () => ({
  useAdminNavigationLayoutConfirm: () => ({ confirm: confirmMock }),
}));
vi.mock('@/app/frontend_admin/admin_hr/hr_staff_management/state/useAdminHrStaffManagementToastStore', () => ({
  useAdminNavigationLayoutToastStore: (selector: (s: { showToast: typeof showToastMock }) => unknown) =>
    selector({ showToast: showToastMock }),
}));

describe('AdminHrStaffManagementLeavesPanel', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    decideMock.mockReset();
    showToastMock.mockReset();
    confirmMock.mockReset().mockResolvedValue(true);
  });

  it('scopes query key by tenantId/branchId/role/userId, masks 500 errors, and reuses Idempotency-Key on retry', async () => {
    fetchMock.mockResolvedValue({
      success: true,
      message: 'ok',
      requestId: 'r-1',
      data: [{
        id: 'lv-1', staffId: 's-1', staffName: 'Rahul', branchId: 'b-1',
        startDate: '2027-01-10', endDate: '2027-01-12', reason: 'Medical',
        status: 'PENDING', createdAt: '2027-01-01T00:00:00.000Z',
      }],
    });
    decideMock.mockRejectedValue(Object.assign(new Error('SQLSTATE 42P01'), { statusCode: 500 }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminHrStaffManagementLeavesPanel />
      </QueryClientProvider>,
    );

    const approveBtn = await screen.findByTestId('admin_hr-leaves-approve-lv-1');
    fireEvent.click(approveBtn);
    await waitFor(() => expect(decideMock).toHaveBeenCalledTimes(1));
    expect(showToastMock).toHaveBeenCalledWith('error', 'error', 'hr-leave-err');

    fireEvent.click(approveBtn);
    await waitFor(() => expect(decideMock).toHaveBeenCalledTimes(2));
    expect(decideMock.mock.calls[0]?.[2]).toBeTruthy();
    expect(decideMock.mock.calls[0]?.[2]).toBe(decideMock.mock.calls[1]?.[2]);

    const keys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(keys[0]).toEqual([
      'admin_hr',
      { tenantId: 'gym-1', branchId: 'all', role: 'ADMIN', userId: 'u-1' },
      'leaves',
      'ALL',
    ]);
  });
});
