// RESPONSIBILITY: HTTP transport client for Manager Dashboard Overview via approved apiFetch<T> and Zod boundary validation.
import type { ApiResponse } from '@/lib/api';
import { apiFetch } from '@/lib/api';

import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { managerDashboardOverviewStatsSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/manager_dashboard_overview.schemas';
import type { ManagerDashboardOverviewStats } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/manager_dashboard_overview.types';

/**
 * @description Fetches aggregate dashboard statistics via typed apiFetch<T> and Zod boundary validation.
 * @dependencies @/lib/api; local url_config, schemas, and types.
 */
export const ManagerDashboardOverviewApi = {
  fetchDashboardStats: async (params?: Record<string, string>): Promise<ApiResponse<ManagerDashboardOverviewStats>> => {
    const query = new URLSearchParams(params ?? {}).toString();
    return apiFetch(`${MANAGER_DASHBOARD_OVERVIEW_API.STATS}${query ? `?${query}` : ''}`, {
      dataSchema: managerDashboardOverviewStatsSchema,
    });
  },
};
