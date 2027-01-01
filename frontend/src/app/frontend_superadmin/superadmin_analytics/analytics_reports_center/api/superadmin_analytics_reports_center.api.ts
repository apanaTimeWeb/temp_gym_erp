import { z } from 'zod';

import { superadminReportsCenterApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center_api_fetch.api';
import { SUPERADMIN_ANALYTICS_REPORTS_CENTER_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/config/superadmin_analytics_reports_center.url_config';
import { SuperadminAnalyticsReportsCenterApiResponseSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/schemas/superadmin_analytics_reports_center_api_response.schema';
import {
  CancellationsRecordSchema,
  RevenueRowSchema,
  TenantHealthScoreSchema,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/schemas/superadmin_analytics_reports_center_contract.schemas';

import type {
  CancellationsRecord,
  RevenueRow,
  TenantHealthScore,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center.types';

function buildQuerySuffix(params?: Record<string, string>): string {
  if (!params) return '';
  const serialized = new URLSearchParams(params).toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Reports Center server API client for revenue rows and summary KPI projections.
 */
export const superadminReportsApi = {
  fetchRevenueData: (params?: Record<string, string>) =>
    apiFetch<RevenueRow[]>(`${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.REVENUE}${buildQuerySuffix(params)}`, {
      method: 'GET',
      dataSchema: z.array(RevenueRowSchema),
      responseSchema: SuperadminAnalyticsReportsCenterApiResponseSchema(z.array(RevenueRowSchema)),
    }),

  fetchCancellationsData: (params?: Record<string, string>) =>
    apiFetch<CancellationsRecord[]>(
      `${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.CANCELLATIONS_SUMMARY}${buildQuerySuffix(params)}`,
      {
        method: 'GET',
        dataSchema: z.array(CancellationsRecordSchema),
        responseSchema: SuperadminAnalyticsReportsCenterApiResponseSchema(z.array(CancellationsRecordSchema)),
      },
    ),

  fetchHealthData: (params?: Record<string, string>) =>
    apiFetch<TenantHealthScore[]>(
      `${SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.HEALTH_SUMMARY}${buildQuerySuffix(params)}`,
      {
        method: 'GET',
        dataSchema: z.array(TenantHealthScoreSchema),
        responseSchema: SuperadminAnalyticsReportsCenterApiResponseSchema(z.array(TenantHealthScoreSchema)),
      },
    ),
};
