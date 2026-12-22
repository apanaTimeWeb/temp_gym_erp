// RESPONSIBILITY: Verifies tenant/branch/role/user scoping and placeholderData guard for store sales.
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { useAdminSalesStoreSalesEntityQueries } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesEntityQueries';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin' } }),
}));
vi.mock('@/app/frontend_admin/admin_sales/sales_store_sales/api/admin_sales_store_sales_api', () => ({
  AdminSalesStoreSalesApi: { fetchStoreOrders: vi.fn(), fetchStoreSummary: vi.fn() },
}));

describe('useAdminSalesStoreSalesEntityQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({ data: undefined, status: 'pending' } as never);
  });

  it('scopes orders and summary by tenant/branch/role/user and blocks cross-scope placeholderData', () => {
    renderHook(() =>
      useAdminSalesStoreSalesEntityQueries({
        queryParams: { page: '1', limit: '10', branchId: 'branch-3' },
        summaryParams: { range: 'this_month', branchId: 'branch-3' },
        enabled: true,
      }),
    );
    const ordersConfig = vi.mocked(useQuery).mock.calls[0]?.[0] as {
      queryKey: unknown[];
      placeholderData: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
    };
    const summaryConfig = vi.mocked(useQuery).mock.calls[1]?.[0] as { queryKey: unknown[] };
    const expectedScope = { tenantId: 'tenant-1', branchId: 'branch-3', role: 'admin', userId: 'user-1' };
    expect(ordersConfig.queryKey[1]).toEqual(expectedScope);
    expect(summaryConfig.queryKey[1]).toEqual(expectedScope);
    const prev = { data: { orders: [], total: 1 } };
    expect(ordersConfig.placeholderData(prev, { queryKey: ['admin_sales_store_sales', expectedScope] })).toBe(prev);
    expect(ordersConfig.placeholderData(prev, { queryKey: ['admin_sales_store_sales', { ...expectedScope, tenantId: 'tenant-2' }] })).toBeUndefined();
    expect(ordersConfig.placeholderData(prev, { queryKey: ['admin_sales_store_sales', { ...expectedScope, branchId: 'branch-9' }] })).toBeUndefined();
    expect(ordersConfig.placeholderData(prev, { queryKey: ['admin_sales_store_sales', { ...expectedScope, role: 'staff' }] })).toBeUndefined();
    expect(ordersConfig.placeholderData(prev, { queryKey: ['admin_sales_store_sales', { ...expectedScope, userId: 'user-2' }] })).toBeUndefined();
  });
});
