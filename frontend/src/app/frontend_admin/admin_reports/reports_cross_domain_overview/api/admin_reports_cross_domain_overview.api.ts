// RESPONSIBILITY: Issues live backend GET requests for cross-domain report overview analytics.
// DATA FLOW: useAdminReportsCrossDomainOverview → fetchCrossDomainOverview → apiFetch<T> + Zod validation.

import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import { adminReportsCrossDomainOverviewSchema } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/schemas/AdminReportsCrossDomainOverviewSchemas';
import {
  adminReportsCrossDomainOverviewApiFetch,
  type AdminReportsOverviewApiSuccess,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewApiResponse';
import type { AdminReportsCrossDomainOverviewData } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

/** Fetches cross-domain overview; supports optional months (1..12) and branchId (UUIDv4|'all'). Empty check-ins emit peakWindowLabel='N/A' (FCR-151). */
export async function fetchCrossDomainOverview(): Promise<AdminReportsOverviewApiSuccess<AdminReportsCrossDomainOverviewData>> {
  return adminReportsCrossDomainOverviewApiFetch<AdminReportsCrossDomainOverviewData>(
    ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview,
    {
      method: 'GET',
      dataSchema: adminReportsCrossDomainOverviewSchema,
    },
  );
}
