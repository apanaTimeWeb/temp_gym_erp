import { delay, http, HttpResponse } from 'msw';

import { SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/config/superadmin_analytics_reports_health.url_config';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/mocks/fixtures/SuperadminAnalyticsReportsHealthMockFixtures';

import type { TenantHealthScore } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health.types';
import type { ApiResponse } from '@/lib/api';

/**
 * Module-owned MSW handlers bound strictly to `/superadmin/reports/health`.
 */
export const superadminReportsHandlers = [
  http.get(`*${SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API.REPORT}`, async ({ request }) => {
    await delay(250);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const planFilter = url.searchParams.get('plan');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH];
    if (search) {
      filtered = filtered.filter((row) => row.gymName.toLowerCase().includes(search));
    }
    if (planFilter && planFilter !== 'ALL') {
      filtered = filtered.filter((row) => row.plan.toUpperCase() === planFilter.toUpperCase());
    }
    if (startDate) {
      filtered = filtered.filter((row) => row.lastLogin >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter((row) => row.lastLogin <= endDate);
    }

    return HttpResponse.json<ApiResponse<TenantHealthScore[]>>({
      success: true,
      message: 'Success',
      data: filtered,
      requestId: crypto.randomUUID(),
    });
  }),
];
