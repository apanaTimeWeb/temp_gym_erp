import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import { ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/fixtures/AdminReportsCrossDomainOverviewMockFixtures';

/** MSW mock handlers used strictly in tests and standalone harnesses (never production runtime). */
export const adminReportsCrossDomainOverviewMockHandlers = [
  http.get(`*${ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview}`, () =>
    HttpResponse.json(
      {
        success: true,
        message: 'Cross-domain report overview loaded',
        data: ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE,
        requestId: globalThis.crypto.randomUUID(),
      },
      { status: StatusCodes.OK },
    ),
  ),
];
