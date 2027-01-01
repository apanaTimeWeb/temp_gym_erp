import { z } from 'zod';

import { superadminReportsCenterApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health_api_fetch.api';
import { SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/config/superadmin_analytics_reports_health.url_config';
import { SuperadminAnalyticsReportsHealthApiResponseSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/schemas/superadmin_analytics_reports_health_api_response.schema';
import { TenantHealthScoreSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/schemas/superadmin_analytics_reports_health_contract.schemas';

import type { TenantHealthScore } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health.types';

function buildQuerySuffix(params?: Record<string, string>): string {
  if (!params) return '';
  const serialized = new URLSearchParams(params).toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Owning API client for Tenant Health scores under `/api/v1/superadmin/reports/health`.
 */
export const superadminReportsHealthApi = {
  fetchHealthReports: (params?: Record<string, string>) =>
    apiFetch<TenantHealthScore[]>(
      `${SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API.REPORT}${buildQuerySuffix(params)}`,
      {
        method: 'GET',
        dataSchema: z.array(TenantHealthScoreSchema),
        responseSchema: SuperadminAnalyticsReportsHealthApiResponseSchema(z.array(TenantHealthScoreSchema)),
      },
    ),
};
