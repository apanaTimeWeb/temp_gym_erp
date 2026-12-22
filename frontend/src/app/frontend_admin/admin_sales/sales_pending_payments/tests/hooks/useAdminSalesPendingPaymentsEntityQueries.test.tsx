// RESPONSIBILITY: Verifies tenant/branch/role/user scoping and placeholderData guard for pending payments.
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { useAdminSalesPendingPaymentsEntityQueries } from '@/app/frontend_admin/admin_sales/sales_pending_payments/hooks/useAdminSalesPendingPaymentsEntityQueries';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin' } }),
}));
vi.mock('@/app/frontend_admin/admin_sales/sales_pending_payments/api/admin_sales_pending_payments_api', () => ({
  AdminSalesPendingPaymentsApi: { fetchPendingPayments: vi.fn() },
}));

describe('useAdminSalesPendingPaymentsEntityQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({ data: undefined, status: 'pending' } as never);
  });

  it('scopes queryKey[1] by tenant/branch/role/user and blocks cross-scope placeholderData', () => {
    renderHook(() =>
      useAdminSalesPendingPaymentsEntityQueries({
        queryParams: { page: '1', limit: '10', branchId: 'branch-3' },
        enabled: true,
      }),
    );
    const config = vi.mocked(useQuery).mock.calls[0]?.[0] as {
      queryKey: unknown[];
      placeholderData: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
    };
    expect(config.queryKey[1]).toEqual({ tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' });
    const prev = { data: { members: [], total: 1 } };
    expect(config.placeholderData(prev, { queryKey: ['admin_sales_pending_payments', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBe(prev);
    expect(config.placeholderData(prev, { queryKey: ['admin_sales_pending_payments', { tenantId: 'tenant-2', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales_pending_payments', { tenantId: 'tenant-1', branchId: 'branch-9', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales_pending_payments', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'staff', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales_pending_payments', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-2' }] })).toBeUndefined();
  });
});
