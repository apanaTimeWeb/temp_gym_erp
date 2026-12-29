// RESPONSIBILITY: Owns module-local MSW branch reference handling for Admin reports.
// DATA FLOW: AdminFinanceProfitAndLossReportBranchReferenceApi → module-owned handler → module-owned fixture.

import { http, HttpResponse } from 'msw';
import { MOCK_REPORTS_BRANCH_REFERENCES } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/mocks/fixtures/AdminFinanceProfitAndLossReportBranchReferenceMockFixtures';
export const adminFinanceProfitAndLossReportBranchReferenceMockHandlers = [
  http.get('*/api/v1/admin/reports/pnl/branch-references', ({ request }) => {
    const url = new URL(request.url);
    const consumer = url.searchParams.get('consumer');
    if (consumer && consumer !== 'reports') return;
    return HttpResponse.json({ success: true, message: 'Success', data: MOCK_REPORTS_BRANCH_REFERENCES, requestId: globalThis.crypto.randomUUID() });
  }),
];
