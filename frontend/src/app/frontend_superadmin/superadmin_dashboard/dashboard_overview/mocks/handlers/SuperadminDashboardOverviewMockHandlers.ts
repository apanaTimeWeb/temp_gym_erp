import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';
import { SUPERADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { MOCK_SUPERADMIN_DASHBOARD_DATA } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/mocks/fixtures/SuperadminDashboardOverviewMockFixtures';
import type { SuperadminDashboardApiData } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/superadmin_dashboard_overview.types';
import type { ApiResponse } from '@/lib/api';

export type SuperadminDashboardMockScenario = 'success' | 'empty' | 'error';
export function getSuperadminDashboardMockData(scenario: SuperadminDashboardMockScenario = 'success'): SuperadminDashboardApiData {
  const data = structuredClone(MOCK_SUPERADMIN_DASHBOARD_DATA);
  if (scenario === 'empty') return { metrics: { ...data.metrics, totalGyms: 0, activeGyms: 0, trialGyms: 0, totalEndUsers: 0, monthlyRecurringRevenue: 0, overdueInvoicesCount: 0, pendingRevenue: 0, recentOnboards: [], revenueByTier: [], revenueByGeography: [] }, revenue: [], growth: [] };
  return data;
}
async function getResponse(request: Request) {
  await delay(80);
  const scenario = (new URL(request.url).searchParams.get('__mockScenario') ?? 'success') as SuperadminDashboardMockScenario;
  if (scenario === 'error') {
    const errorMsg = 'Dashboard metrics unavailable.';
    return HttpResponse.json({ success: false, message: errorMsg, error: errorMsg, data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: crypto.randomUUID()}, { status: StatusCodes.INTERNAL_SERVER_ERROR });
  }
  if (scenario !== 'success' && scenario !== 'empty') {
    const errorMsg = 'Invalid dashboard mock scenario.';
    return HttpResponse.json({ success: false, message: errorMsg, error: errorMsg, data: null, errorCode: 'VALIDATION_ERROR', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID()}, { status: StatusCodes.BAD_REQUEST });
  }
  return HttpResponse.json<ApiResponse<SuperadminDashboardApiData>>({ success: true, message: 'Success', data: getSuperadminDashboardMockData(scenario), requestId: crypto.randomUUID()});
}
export const superadminDashboardHandlers = [
  http.get(SUPERADMIN_DASHBOARD_OVERVIEW_API.METRICS, ({ request }) => getResponse(request)),
  http.get(SUPERADMIN_DASHBOARD_OVERVIEW_API.BASE, ({ request }) => getResponse(request)),
];
