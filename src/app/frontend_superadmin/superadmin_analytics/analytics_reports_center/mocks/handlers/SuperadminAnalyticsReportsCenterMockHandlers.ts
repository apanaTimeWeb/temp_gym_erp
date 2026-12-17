import { http, HttpResponse, delay } from 'msw';

import { SUPERADMIN_ANALYTICS_REPORTS_CENTER_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/config/superadmin_analytics_reports_center.url_config';
import {
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS,
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH,
  MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/mocks/fixtures/SuperadminAnalyticsReportsCenterMockFixtures';

import type {
  CancellationsRecord,
  RevenueRow,
  TenantHealthScore,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center.types';
import type { ApiResponse } from '@/lib/api';

/**
 * Module-owned MSW handlers for Reports Center revenue rows, summary projections, and async export.
 */
export const superadminReportsHandlers = [
  http.get(`*${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.REVENUE}`, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const currentMonthLabel = new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date());
    const currentMonthStart = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`;
    const monthStartByLabel: Record<string, string> = {
      Jul: '2026-07-01',
      Aug: '2026-08-01',
      Sep: '2026-09-01',
      [currentMonthLabel]: currentMonthStart,
    };
    const revenueRows = MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE.some((row) => row.month === currentMonthLabel)
      ? MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE
      : [
          ...MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE,
          { ...MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE[MOCK_SUPERADMIN_ANALYTICS_REPORTS_REVENUE.length - 1]!, month: currentMonthLabel },
        ];
    const filtered = revenueRows.filter((row) => {
      const monthDate = monthStartByLabel[row.month];
      if (!monthDate) return false;
      return (!startDate || monthDate >= startDate) && (!endDate || monthDate <= endDate);
    });
    return HttpResponse.json<ApiResponse<RevenueRow[]>>({
      success: true,
      message: 'Success',
      data: filtered,
      requestId: crypto.randomUUID(),
    });
  }),

  http.get(`*${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.CANCELLATIONS_SUMMARY}`, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const planFilter = url.searchParams.get('plan');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS];
    if (search) {
      filtered = filtered.filter((c) => c.gymName.toLowerCase().includes(search));
    }
    if (planFilter && planFilter !== 'ALL') {
      filtered = filtered.filter((c) => c.plan.toUpperCase() === planFilter.toUpperCase());
    }
    if (startDate || endDate) {
      filtered = filtered.filter((c) => {
        if (!c.cancelledAt) return true;
        if (startDate && c.cancelledAt < startDate) return false;
        if (endDate && c.cancelledAt > endDate) return false;
        return true;
      });
    }
    return HttpResponse.json<ApiResponse<CancellationsRecord[]>>({
      success: true,
      message: 'Success',
      data: filtered,
      requestId: crypto.randomUUID(),
    });
  }),

  http.post(`*${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.EXPORT}`, async () =>
    HttpResponse.json<ApiResponse<null>>({
      success: true,
      message: 'Export started',
      data: null,
      requestId: crypto.randomUUID(),
    }),
  ),

  http.get(`*${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.HEALTH_SUMMARY}`, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const planFilter = url.searchParams.get('plan');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH];
    if (search) filtered = filtered.filter((row) => row.gymName.toLowerCase().includes(search));
    if (planFilter && planFilter !== 'ALL') filtered = filtered.filter((row) => row.plan.toUpperCase() === planFilter.toUpperCase());
    if (startDate) filtered = filtered.filter((row) => row.lastLogin >= startDate);
    if (endDate) filtered = filtered.filter((row) => row.lastLogin <= endDate);
    return HttpResponse.json<ApiResponse<TenantHealthScore[]>>({
      success: true,
      message: 'Success',
      data: filtered,
      requestId: crypto.randomUUID(),
    });
  }),
];
