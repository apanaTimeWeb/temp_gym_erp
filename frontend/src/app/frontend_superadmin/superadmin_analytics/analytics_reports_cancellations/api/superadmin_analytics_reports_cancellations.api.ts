import { superadminAnalyticsReportsCancellationsApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations_api_fetch.api';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';
import { SuperadminAnalyticsReportsCancellationsListDataSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/schemas/superadmin_analytics_reports_cancellations_contract.schemas';

import type { CancellationsRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations.types';

/**
 * @description Owns strictly 1:1 HTTP read endpoint for Superadmin Cancellations Reports.
 * @dependencies Uses centralized URL config and Zod runtime response boundary validation.
 * @edge-case Passes explicit URL search/plan/date filters cleanly via URLSearchParams.
 */
export const superadminReportsCancellationsApi = {
  fetchCancellationsData: (params?: Record<string, string>) => {
    const query = params && Object.keys(params).length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
    return apiFetch<CancellationsRecord[]>(
      `${SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API.CANCELLATIONS}${query}`,
      {
        method: 'GET',
        dataSchema: SuperadminAnalyticsReportsCancellationsListDataSchema,
      },
    );
  },
};
