// RESPONSIBILITY: Module-isolated MSW handlers for dashboard_overview with ApiResponse symmetry, date validation, and StatusCodes.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { MOCK_DASHBOARD_STATS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/ManagerDashboardOverviewMockData';

function buildDashboardOverviewMockApiUrl(path: string): string {
  return `*${path}`;
}

function isValidCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

export const managerDashboardHandlers = [
  http.get(buildDashboardOverviewMockApiUrl(MANAGER_DASHBOARD_OVERVIEW_API.STATS), ({ request }) => {
    const url = new URL(request.url);
    const range = (url.searchParams.get('range') || 'this_month').trim().toLowerCase();
    const startDate = url.searchParams.get('startDate')?.trim();
    const endDate = url.searchParams.get('endDate')?.trim();
    if (
      range === 'custom' &&
      ((startDate && !isValidCivilDate(startDate)) ||
        (endDate && !isValidCivilDate(endDate)) ||
        (startDate && endDate && startDate > endDate))
    ) {
      return HttpResponse.json(
        {
          success: false,
          statusCode: StatusCodes.BAD_REQUEST,
          errorCode: 'DASHBOARD.OVERVIEW.INVALID_DATE_RANGE',
          message: 'Custom date range is invalid.',
          data: null,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }

    const search = (url.searchParams.get('recentMembersSearch') || '').trim().toLowerCase();
    const rawPage = Number.parseInt(url.searchParams.get('recentMembersPage') || '1', 10);
    const rawLimit = Number.parseInt(url.searchParams.get('recentMembersLimit') || '5', 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 50) : 5;
    const filtered = MOCK_DASHBOARD_STATS.recentMembers.filter((member) => {
      const planName = typeof member.plan === 'string' ? member.plan : member.plan.name;
      return !search || member.name.toLowerCase().includes(search) || planName.toLowerCase().includes(search);
    });
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      statusCode: StatusCodes.OK,
      message: 'Stats fetched successfully',
      data: {
        ...structuredClone(MOCK_DASHBOARD_STATS),
        recentMembers: filtered.slice(start, start + limit),
        totalRecentMembers: filtered.length,
      },
      requestId: crypto.randomUUID(),
    });
  }),
];
