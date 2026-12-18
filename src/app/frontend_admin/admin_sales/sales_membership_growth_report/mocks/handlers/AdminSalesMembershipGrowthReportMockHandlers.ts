// RESPONSIBILITY: MSW mocks only the membership endpoint owned by this leaf; export remains blocked pending a verified binary contract.
import { http, HttpResponse } from 'msw';
import { ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config';
import { getAdminSalesMembershipGrowthReportFixture } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/mocks/fixtures/AdminSalesMembershipGrowthReportMockFixtures';

const ok = <T,>(data: T) => HttpResponse.json({ success: true, message: 'Success', data, requestId: globalThis.crypto.randomUUID() });

export const adminSalesMembershipGrowthReportMockHandlers = [
  http.get(`*${ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.membership}`, ({ request }) => {
    const url = new URL(request.url);
    const fixture = getAdminSalesMembershipGrowthReportFixture({ gymId: url.searchParams.get('branchId') ?? 'all' });
    return ok(fixture);
  }),
];
