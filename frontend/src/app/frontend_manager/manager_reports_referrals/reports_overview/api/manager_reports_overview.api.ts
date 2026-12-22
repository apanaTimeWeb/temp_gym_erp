// RESPONSIBILITY: Owns Manager Reports summary fetch and async report export API transport via apiFetch with Zod boundary validation.
import { MANAGER_REPORTS_OVERVIEW_API } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';



import { managerReportExportResponseSchema, managerReportSummarySchema } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/schemas/manager_reports_overview.schemas';
import type { ReportExportRequest, ReportExportResponse, ReportSummary } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';

/**
 * @description Retrieves the server-owned Manager Reports summary and initiates async report exports.
 * @dependencies Uses only the global apiFetch transport and Manager Reports schema/types/URL configuration.
 * @edge-case Returns normalized ApiResponse envelopes so owning hooks surface loading/error/retry state without mock fallbacks.
 */
export const ManagerReportsOverviewApi = {
  fetchReportsSummary: async (params?: Record<string, string>): Promise<ApiResponse<ReportSummary>> => {
    const query = new URLSearchParams(params || {}).toString();
    return apiFetch(`${MANAGER_REPORTS_OVERVIEW_API.SUMMARY}${query ? `?${query}` : ''}`, { dataSchema: managerReportSummarySchema });
  },
  exportReportsReport: async (payload: ReportExportRequest, idempotencyKey: string): Promise<ApiResponse<ReportExportResponse>> => {
    return apiFetch(MANAGER_REPORTS_OVERVIEW_API.EXPORT, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: managerReportExportResponseSchema,
    });
  },
};
