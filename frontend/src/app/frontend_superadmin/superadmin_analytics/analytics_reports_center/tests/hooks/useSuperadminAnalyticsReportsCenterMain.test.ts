import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSuperadminAnalyticsReportsCenterMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterMain';



const replace = vi.fn();
const requestExport = vi.fn().mockResolvedValue({ success: true, message: 'Export started' , requestId: 'test-request-id'});
vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams({ tab: 'revenue', preset: 'THIS_MONTH' }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterPage', () => ({ useSuperadminAnalyticsReportsCenterPage: () => ({ revenue: { data: { data: [{ mrr: 110 }] }, isPending: false, isError: false, refetch: vi.fn() }, cancellations: { data: { data: [{ mrr: 10, daysActive: 30 }] }, isPending: false, isError: false, refetch: vi.fn() }, health: { data: { data: [{ score: 80 }] }, isPending: false, isError: false, refetch: vi.fn() } }) }));
vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterExportMutation', () => ({ useSuperadminAnalyticsReportsCenterExportMutation: () => ({ requestExport, isRequesting: false }) }));

describe('useSuperadminAnalyticsReportsCenterMain', () => {
  it('derives report metrics and keeps filters in URL state', async () => {
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCenterMain());
    expect(result.current.totalMRR).toBe(110);
    expect(result.current.totalCancelledRevenue).toBe(10);
    expect(result.current.avgHealthScore).toBe(80);
    act(() => result.current.setPlanFilter('PRO'));
    expect(replace).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_center?tab=revenue&preset=THIS_MONTH&planFilter=PRO',
      { scroll: false },
    );
    act(() => result.current.handlePresetChange('LAST_6_MONTHS', '2026-07-01', '2026-12-30'));
    expect(replace).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_center?tab=revenue&preset=LAST_6_MONTHS&startDate=2026-07-01&endDate=2026-12-30',
      { scroll: false },
    );
    await act(async () => { await result.current.handleExportCSV(); });
    expect(requestExport).toHaveBeenCalled();
  });
});
