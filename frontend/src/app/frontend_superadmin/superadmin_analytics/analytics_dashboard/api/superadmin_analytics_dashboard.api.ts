import { superadminAnalyticsDashboardApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard_api_fetch.api';
import { SUPERADMIN_ANALYTICS_DASHBOARD_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/config/superadmin_analytics_dashboard.url_config';
import { AnalyticsApiDataSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/schemas/superadmin_analytics_dashboard_types.schemas';

import type { AnalyticsApiData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard.types';

/**
 * @description Owns strictly 1:1 HTTP read endpoint for Superadmin Revenue Analytics Dashboard.
 * @dependencies Uses centralized URL config and Zod response validation.
 * @edge-case Passes normalized timeRange/custom date params and validates payload at boundary.
 */
export const analyticsApi = {
  fetchRevenueMetrics: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return apiFetch<AnalyticsApiData>(`${SUPERADMIN_ANALYTICS_DASHBOARD_API.BASE}${query}`, {
      method: 'GET',
      dataSchema: AnalyticsApiDataSchema,
    });
  },
};
