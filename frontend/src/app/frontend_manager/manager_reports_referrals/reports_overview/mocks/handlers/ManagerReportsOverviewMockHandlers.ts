import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_REPORTS_OVERVIEW_API } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';
import { MOCK_REPORT_SUMMARY } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/mocks/fixtures/ManagerReportsOverviewMockData';
import { MANAGERREPORTSOVERVIEW_MOCK_SCENARIOS } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/mocks/scenarios/ManagerReportsOverviewMockScenarios';

/**
 * @description Provides the Manager Reports summary and export MSW handlers for frontend-first testing.
 * @dependencies ManagerInfrastructureMockApiUrl, ManagerReportsOverviewMockData, ManagerReportsOverviewUrlConfig, StatusCodes.
 * @edge-case Keeps responses strictly symmetric with the canonical ApiResponse<T> contract across all scenarios.
 */
export const managerReportsHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_REPORTS_OVERVIEW_API.SUMMARY), ({ request }) => {
    const url = new URL(request.url);
    const scenario = url.searchParams.get('scenario') as keyof typeof MANAGERREPORTSOVERVIEW_MOCK_SCENARIOS | null;
    const selectedScenario = scenario ? MANAGERREPORTSOVERVIEW_MOCK_SCENARIOS[scenario] : undefined;
    const requestId = crypto.randomUUID();
    if (selectedScenario?.kind === 'server-error' || selectedScenario?.kind === 'unauthorized') {
      const status = selectedScenario.status;
      return HttpResponse.json(
        {
          success: false,
          message: selectedScenario.kind === 'unauthorized' ? 'Unauthorized' : 'Report service unavailable',
          data: null,
          errorCode: selectedScenario.kind === 'unauthorized' ? 'UNAUTHORIZED' : 'SERVER_ERROR',
          statusCode: status,
          requestId,
        },
        { status },
      );
    }
    if (selectedScenario?.kind === 'network-timeout' || selectedScenario?.kind === 'cancelled-request') return HttpResponse.error();
    if (selectedScenario?.kind === 'retry-then-success') {
      return HttpResponse.json(
        {
          success: false,
          message: 'Please retry the report request',
          data: null,
          errorCode: 'RETRY',
          statusCode: StatusCodes.SERVICE_UNAVAILABLE,
          requestId,
        },
        { status: StatusCodes.SERVICE_UNAVAILABLE },
      );
    }
    if (selectedScenario?.kind === 'invalid-payload') {
      return HttpResponse.json({
        success: true,
        message: 'Invalid report fixture',
        data: { kpis: { totalRevenue: -1 }, revenueData: [], attendanceData: [], memberChurnData: [], expenseBreakdown: [] },
        requestId,
      });
    }
    const range = url.searchParams.get('range') ?? 'this_month';
    const baseSummary = structuredClone(MOCK_REPORT_SUMMARY);
    const summary = selectedScenario?.kind === 'empty'
      ? { ...baseSummary, revenueData: [], attendanceData: [], memberChurnData: [], expenseBreakdown: [] }
      : baseSummary;
    const currentMonth = new Date().getMonth();
    const monthly = summary.revenueData.filter((point) => {
      const monthIndex = new Date(`${point.month} 1, ${new Date().getFullYear()}`).getMonth();
      if (range === 'this_month') return monthIndex === currentMonth;
      if (range === 'last_month') return monthIndex === (currentMonth + 11) % 12;
      if (range === 'last_3_months') return (currentMonth - monthIndex + 12) % 12 < 3;
      if (range === 'last_6_months') return (currentMonth - monthIndex + 12) % 12 < 6;
      if (range === 'this_year' || range === 'custom') return true;
      return false;
    });
    return HttpResponse.json({ success: true, message: 'Report summary fetched', data: { ...summary, revenueData: monthly }, requestId });
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_REPORTS_OVERVIEW_API.EXPORT), async ({ request }) => {
    const requestId = crypto.randomUUID();
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Idempotency-Key is required',
          data: null,
          errorCode: 'IDEMPOTENCY_KEY_REQUIRED',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId,
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    try {
      const parsed = await request.json() as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return HttpResponse.json(
          { success: false, message: 'Request body must be a valid JSON object', data: null, errorCode: 'REPORTS.EXPORT.INVALID_JSON', statusCode: StatusCodes.BAD_REQUEST, requestId },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
    } catch {
      return HttpResponse.json(
        { success: false, message: 'Request body must be a valid JSON object', data: null, errorCode: 'REPORTS.EXPORT.INVALID_JSON', statusCode: StatusCodes.BAD_REQUEST, requestId },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    return HttpResponse.json(
      { success: true, message: 'Report export queued cleanly.', data: { jobId: `exp-${requestId.slice(0, 8)}`, status: 'QUEUED' }, requestId },
      { status: StatusCodes.ACCEPTED },
    );
  }),
];
