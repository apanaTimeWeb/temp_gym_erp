// RESPONSIBILITY: Verifies tenant/user-scoped query key and placeholderData isolation for memberships list.
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { useAdminSalesMembershipsEntityQueries } from '@/app/frontend_admin/admin_sales/sales_memberships/hooks/useAdminSalesMembershipsEntityQueries';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin' } }) }));
vi.mock('@/app/frontend_admin/admin_sales/sales_memberships/api/admin_sales_memberships_api', () => ({
  AdminSalesApi: { fetchAllMemberships: vi.fn() },
}));

describe('useAdminSalesMembershipsEntityQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({ data: undefined, status: 'pending' } as never);
  });

  it('includes userId in queryKey[1] and guards placeholderData across tenant/branch/role/user changes', () => {
    renderHook(() => useAdminSalesMembershipsEntityQueries({
      queryParams: { page: '1', limit: '10' },
      range: 'this_month',
      selectedBranchId: 'branch-3',
      enabled: true,
    }));
    const config = vi.mocked(useQuery).mock.calls[0]?.[0] as {
      queryKey: unknown[];
      placeholderData: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
    };
    expect(config.queryKey[1]).toEqual({ tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' });
    const prev = { data: { members: [], total: 1 } };
    expect(config.placeholderData(prev, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBe(prev);
    expect(config.placeholderData(prev, { queryKey: ['admin_sales', { tenantId: 'tenant-2', branchId: 'branch-3', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-9', role: 'admin', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'staff', userId: 'user-1' }] })).toBeUndefined();
    expect(config.placeholderData(prev, { queryKey: ['admin_sales', { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-2' }] })).toBeUndefined();
  });
});
