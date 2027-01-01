// RESPONSIBILITY: Tests only the revenue report query and export boundary owned by this leaf.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { AdminFinanceRevenueReportApi } from '@/app/frontend_admin/admin_finance/finance_revenue_report/api/admin_finance_revenue_report_api';
import { isSameRevenueReportTenantScope } from '@/app/frontend_admin/admin_finance/finance_revenue_report/constants/AdminFinanceRevenueReportQueryKeys';
import { useAdminFinanceRevenueReportLogic } from '@/app/frontend_admin/admin_finance/finance_revenue_report/hooks/useAdminFinanceRevenueReportLogic';

const exportReport = vi.fn();
const refetch = vi.fn();
const fixture = { revenueByGym: [], revenueByMethod: [], revenueByPlan: [], monthlyRevenue: [], kpis: { totalRevenue: 0, totalExpenses: 0, netProfit: 0, totalMembers: 0, newMembers: 0, avgAttendanceRate: 0, totalPayroll: 0 } };
const testState = vi.hoisted(() => ({ search: 'range=this_month' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(testState.search), useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '' }));
vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1' } }) }));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/api/admin_finance_revenue_report_api', () => ({ AdminFinanceRevenueReportApi: { fetchRevenueReport: vi.fn(), exportReport: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/state/useAdminFinanceRevenueReportStore', () => ({ useAdminFinanceRevenueReportStore: () => ({ selectedGymId: '11111111-1111-4111-8111-111111111101' }) }));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/hooks/useAdminFinanceRevenueReportMutations', () => ({ useAdminFinanceRevenueReportMutations: () => ({ exportMutation: { status: 'idle' }, exportReport }) }));

describe('AdminFinanceRevenueReportLogic', () => {
  beforeEach(() => {
    testState.search = 'range=this_month';
    vi.mocked(useQuery).mockReturnValue({ data: fixture, status: 'success', error: null, refetch } as never);
    exportReport.mockReset(); refetch.mockReset();
    vi.mocked(AdminFinanceRevenueReportApi.fetchRevenueReport).mockReset();
  });
  it('uses one owning report query with date and branch scope', async () => {
    const { result } = renderHook(() => useAdminFinanceRevenueReportLogic());
    expect(result.current.reportData).toEqual(fixture);
    expect(vi.mocked(useQuery).mock.calls).toHaveLength(1);
    const options = vi.mocked(useQuery).mock.calls[0]?.[0] as { queryKey: unknown[]; queryFn: () => Promise<unknown>; enabled?: boolean };
    expect(JSON.stringify(options.queryKey)).toContain('revenue');
    expect(JSON.stringify(options.queryKey)).toContain('11111111-1111-4111-8111-111111111101');
    expect(options.enabled).toBe(true);
    vi.mocked(AdminFinanceRevenueReportApi.fetchRevenueReport).mockResolvedValue({ success: true, message: 'ok', data: fixture, requestId: 'report-test' } as never);
    await options.queryFn();
    expect(AdminFinanceRevenueReportApi.fetchRevenueReport).toHaveBeenCalledWith({ from: expect.any(String), to: expect.any(String), branchId: '11111111-1111-4111-8111-111111111101' });
    await result.current.handleExport('csv');
    expect(exportReport).toHaveBeenCalledWith({ type: 'revenue', format: 'csv', from: expect.any(String), to: expect.any(String), branchId: '11111111-1111-4111-8111-111111111101' });
  });
  it('does not query or export with an incomplete custom date range', async () => {
    testState.search = 'range=custom&startDate=2026-10-01';
    const { result } = renderHook(() => useAdminFinanceRevenueReportLogic());
    const options = vi.mocked(useQuery).mock.calls[0]?.[0] as { enabled?: boolean };
    expect(result.current.isDateRangeValid).toBe(false);
    expect(result.current.status).toBe('error');
    expect(options.enabled).toBe(false);
    await result.current.handleExport('csv');
    expect(exportReport).not.toHaveBeenCalled();
    expect(AdminFinanceRevenueReportApi.fetchRevenueReport).not.toHaveBeenCalled();
  });
  it('retries only the owning report query', async () => {
    const { result } = renderHook(() => useAdminFinanceRevenueReportLogic());
    await result.current.retryReport();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

describe('isSameRevenueReportTenantScope', () => {
  it('allows placeholder reuse only when tenantId and userId match queryKey[1]', () => {
    expect(
      isSameRevenueReportTenantScope(
        ['admin_reports', { tenantId: 'tenant-1', userId: 'user-1' }, 'report'],
        { tenantId: 'tenant-1', userId: 'user-1' },
      ),
    ).toBe(true);
    expect(
      isSameRevenueReportTenantScope(
        ['admin_reports', { tenantId: 'tenant-1', userId: 'user-1' }, 'report'],
        { tenantId: 'tenant-2', userId: 'user-1' },
      ),
    ).toBe(false);
    expect(
      isSameRevenueReportTenantScope(
        ['admin_reports', { tenantId: 'tenant-1', userId: 'user-1' }, 'branch-reference'],
        { tenantId: 'tenant-1', userId: 'user-2' },
      ),
    ).toBe(false);
    expect(isSameRevenueReportTenantScope(['admin_reports'], { tenantId: 'tenant-1', userId: 'user-1' })).toBe(false);
    expect(isSameRevenueReportTenantScope(undefined, { tenantId: 'tenant-1', userId: 'user-1' })).toBe(false);
  });
});
