// RESPONSIBILITY: Defines regression tests for useAdminDashboardOverviewLogic.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_dashboard/dashboard_overview/tests/hooks/useAdminDashboardOverviewLogic.test.ts)

import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { isSameDashboardTenantScope, useAdminDashboardLogic } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic';
import { AdminDashboardOverviewApiResponseError } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewApiResponse';

const searchParams = new URLSearchParams('branchId=branch-2&range=this_month&startDate=2026-10-01&endDate=2026-10-05');
vi.mock('next/navigation', () => ({ useSearchParams: () => searchParams }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin', permissions: [] } }),
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview_api', () => ({ AdminDashboardApi: { fetchDashboardStats: vi.fn().mockResolvedValue({ data: { totalMembers: 7 } }) } }));

describe('useAdminDashboardLogic', () => {
  it('never exposes private backend diagnostics in dashboard error state', () => {
    vi.mocked(useQuery).mockReturnValue({ data: undefined, status: 'error', error: new Error('Private SQL connection string: password=secret'), refetch: vi.fn() } as never);
    const { result } = renderHook(() => useAdminDashboardLogic());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe('dashboard.DashboardError.text_22b2c820bf');
    expect(result.current.error).not.toContain('password=secret');
  });

  it('surfaces safe 4xx domain message while redacting 5xx server failure messages', () => {
    vi.mocked(useQuery).mockReturnValue({
      data: undefined,
      status: 'error',
      error: new AdminDashboardOverviewApiResponseError({
        success: false,
        message: 'You do not have access to this branch summary.',
        data: null,
        errorCode: 'ERR_FORBIDDEN',
        statusCode: StatusCodes.FORBIDDEN,
        requestId: '44444444-4444-4444-8444-444444444444',
      }),
      refetch: vi.fn(),
    } as never);
    const safeResult = renderHook(() => useAdminDashboardLogic());
    expect(safeResult.result.current.error).toBe('You do not have access to this branch summary.');

    vi.mocked(useQuery).mockReturnValue({
      data: undefined,
      status: 'error',
      error: new AdminDashboardOverviewApiResponseError({
        success: false,
        message: 'Database shard offline',
        data: null,
        errorCode: 'ERR_INTERNAL',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: '55555555-5555-4555-8555-555555555555',
      }),
      refetch: vi.fn(),
    } as never);
    const serverResult = renderHook(() => useAdminDashboardLogic());
    expect(serverResult.result.current.error).toBe('dashboard.DashboardError.text_22b2c820bf');
  });

  it('keeps branch/date identity in both the query key and request', async () => {
    vi.mocked(useQuery).mockReturnValue({ data: { totalMembers: 7 }, status: 'success', error: null } as never);
    const { result } = renderHook(() => useAdminDashboardLogic());
    expect(result.current.stats).toEqual({ totalMembers: 7 });
    const options = vi.mocked(useQuery).mock.calls[0]?.[0] as { queryKey: unknown[]; queryFn: () => Promise<unknown> };
    expect(JSON.stringify(options.queryKey)).toContain('tenant-1');
    expect(JSON.stringify(options.queryKey)).toContain('branch-2');
    await expect(options.queryFn()).resolves.toEqual({ totalMembers: 7 });
  });

  it('restricts placeholderData reuse strictly to the same tenant and user scope', () => {
    const prevKey = ['admin_dashboard', 'scope', 'tenant-1', 'user-1', 'stats', { range: 'this_month' }];
    expect(isSameDashboardTenantScope(prevKey, { tenantId: 'tenant-1', userId: 'user-1' })).toBe(true);
    expect(isSameDashboardTenantScope(prevKey, { tenantId: 'tenant-2', userId: 'user-1' })).toBe(false);
    expect(isSameDashboardTenantScope(prevKey, { tenantId: 'tenant-1', userId: 'user-2' })).toBe(false);
    expect(isSameDashboardTenantScope(undefined, { tenantId: 'tenant-1', userId: 'user-1' })).toBe(false);
  });
});
