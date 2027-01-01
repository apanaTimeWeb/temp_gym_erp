// RESPONSIBILITY: Return type contract for the Manager Reports feature facade.
import type { ApiResponse } from '@/lib/api';
import type { ReportExportRequest, ReportExportResponse, ReportSummary, ReportTab } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';

export interface ManagerReportsOverviewViewModel {
  tab: ReportTab;
  setTab: (tab: ReportTab) => void;
  dateRange: string;
  setDateRange: (value: string) => void;
  summary: ReportSummary | null;
  isPending: boolean;
  isFetching?: boolean;
  isError: boolean;
  reload: () => Promise<void>;
  exportReport: (payload: ReportExportRequest) => Promise<ApiResponse<ReportExportResponse>>;
  isExporting: boolean;
}
