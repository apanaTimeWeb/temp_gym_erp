// RESPONSIBILITY: Verifies that the membership-report leaf issues only its own query and preserves request filters.
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { AdminSalesApi } from '@/app/frontend_admin/admin_sales/sales_membership_report/api/admin_sales_membership_report_api';
import { useAdminSalesReportingQueries } from '@/app/frontend_admin/admin_sales/sales_membership_report/hooks/useAdminSalesMembershipReportReportingQueries';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin' } }) }));
vi.mock('@/app/frontend_admin/admin_sales/sales_membership_report/api/admin_sales_membership_report_api', () => ({ AdminSalesApi: { fetchMembershipReport: vi.fn() } }));

const refetch = vi.fn();
describe('useAdminSalesReportingQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({
      data: { data: { report: [{ id: 1, name: 'Plan A' }], totals: { activeCount: 4, revenue: 500 } } },
      status: 'success', error: null, refetch,
    } as never);
  });

  it('exposes membership-report rows, totals, status and retry only', () => {
    const { result } = renderHook(() => useAdminSalesReportingQueries({
      selectedBranchId: 'branch-3', range: 'custom',
      dateParams: { startDate: '2026-10-01', endDate: '2026-10-23' },
      search: 'Plan', enabled: true,
    }));
    expect(result.current.membershipReport).toEqual([{ id: 1, name: 'Plan A' }]);
    expect(result.current.membershipTotals).toEqual({ activeCount: 4, revenue: 500 });
    expect(result.current.membershipReportStatus).toBe('success');
    expect(result.current.retryMembershipReport).toBe(refetch);
  });

  it('creates one tenant/user-scoped cache entry and calls only the verified membership-report operation', async () => {
    renderHook(() => useAdminSalesReportingQueries({
      selectedBranchId: 'branch-3', range: 'custom',
      dateParams: { startDate: '2026-10-01', endDate: '2026-10-23' },
      search: 'Plan', enabled: true,
    }));
    expect(useQuery).toHaveBeenCalledTimes(1);
    const config = vi.mocked(useQuery).mock.calls[0]?.[0] as {
      queryKey: unknown[];
      queryFn: () => Promise<unknown>;
      enabled: boolean;
      placeholderData: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
    };
    expect(config.enabled).toBe(true);
    expect(config.queryKey[1]).toEqual({
      tenantId: 'tenant-1',
      branchId: 'branch-3',
      role: 'admin',
      userId: 'user-1',
    });

    const prevData = { data: { report: [{ id: 9, name: 'Prev' }], totals: {} } };
    expect(config.placeholderData(prevData, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBe(prevData);
    expect(config.placeholderData(prevData, { queryKey: ['admin_sales', { tenantId: 'tenant-2', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prevData, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-4', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prevData, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'staff', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prevData, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-2' }] })).toBeUndefined();

    await config.queryFn();
    expect(AdminSalesApi.fetchMembershipReport).toHaveBeenCalledWith('branch-3', 'custom', 'Plan', '2026-10-01', '2026-10-23');
  });
});
