import { delay, http, HttpResponse } from 'msw';

import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';
import { MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/mocks/fixtures/SuperadminAnalyticsReportsCancellationsMockFixtures';

import type { CancellationsRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations.types';
import type { ApiResponse } from '@/lib/api';

// RESPONSIBILITY: Owns MSW handlers strictly matching the 1:1 cancellations report endpoint.

export const superadminReportsHandlers = [
  http.get('*' + SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API.CANCELLATIONS, async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase().trim() || '';
    const planFilter = url.searchParams.get('plan');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    let filtered = [...MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS];
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.gymName.toLowerCase().includes(search) ||
          c.ownerName.toLowerCase().includes(search) ||
          c.reason.toLowerCase().includes(search),
      );
    }
    if (planFilter && planFilter !== 'ALL') {
      filtered = filtered.filter((c) => c.plan.toUpperCase() === planFilter.toUpperCase());
    }
    if (startDate || endDate) {
      filtered = filtered.filter((c) => {
        if (!c.cancelledAt) return true;
        const cancelled = new Date(c.cancelledAt);
        if (startDate && cancelled < new Date(startDate)) return false;
        if (endDate && cancelled > new Date(endDate)) return false;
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
];
