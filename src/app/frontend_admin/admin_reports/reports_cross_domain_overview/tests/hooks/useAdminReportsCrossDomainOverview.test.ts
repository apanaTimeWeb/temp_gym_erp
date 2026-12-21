import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { useAdminReportsCrossDomainOverview } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/hooks/useAdminReportsCrossDomainOverview';
import { ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/fixtures/AdminReportsCrossDomainOverviewMockFixtures';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin' } }),
}));

describe('useAdminReportsCrossDomainOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('scopes the TanStack Query key to tenant/role and switches chart tabs', () => {
    vi.mocked(useQuery).mockReturnValue({
      data: { data: ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE },
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    } as never);

    const { result } = renderHook(() => useAdminReportsCrossDomainOverview());

    expect(vi.mocked(useQuery)).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: ['admin_reports_cross_domain_overview', 'overview', { tenantId: 'tenant-1', branchId: 'all', role: 'admin', userId: 'user-1' }],
      }),
    );
    expect(result.current.activeChartTab).toBe('financial');
    expect(result.current.overview?.branchBenchmarks).toHaveLength(4);

    act(() => {
      result.current.setActiveChartTab('attendance');
    });
    expect(result.current.activeChartTab).toBe('attendance');
  });
});
