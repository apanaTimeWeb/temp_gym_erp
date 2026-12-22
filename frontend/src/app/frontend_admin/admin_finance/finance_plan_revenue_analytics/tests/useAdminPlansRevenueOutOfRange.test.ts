import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { useAdminPlansRevenueLogic } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/hooks/useAdminFinancePlanRevenueAnalyticsLogic';
vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1' } }) }));
vi.mock('@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/hooks/useAdminFinancePlanRevenueAnalyticsUrlQuerySync', () => ({ useAdminPlansRevenueUrlQuerySync: vi.fn() }));
vi.mock('@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/hooks/useAdminFinancePlanRevenueAnalyticsDebounce', () => ({ useAdminPlansRevenueDebounce: (value: string) => value }));
vi.mock('@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/api/admin_finance_plan_revenue_analytics_api', () => ({ AdminPlansRevenueApi: { fetchPlanRevenue: vi.fn() } }));
describe('RBG114 filter-driven page recovery', () => {
  beforeEach(() => vi.clearAllMocks());
  it('clamps to the last successful response page', () => {
    vi.mocked(useQuery).mockReturnValue({ data: { data: [], meta: { total: 0, totalPages: 1 } }, isPending: false, isError: false, refetch: vi.fn() } as never);
    const { result } = renderHook(() => useAdminPlansRevenueLogic());
    act(() => result.current.setCurrentPage(500));
    expect(result.current.currentPage).toBe(1);
  });
  it('does not correct the page on failed or pending queries', () => {
    vi.mocked(useQuery).mockReturnValue({ data: undefined, isPending: true, isError: false, refetch: vi.fn() } as never);
    const { result, rerender } = renderHook(() => useAdminPlansRevenueLogic());
    act(() => result.current.setCurrentPage(9));
    expect(result.current.currentPage).toBe(9);
    vi.mocked(useQuery).mockReturnValue({ data: { data: [], meta: { total: 1, totalPages: 1 } }, isPending: false, isError: true, refetch: vi.fn() } as never);
    rerender();
    expect(result.current.currentPage).toBe(9);
  });
});
