// RESPONSIBILITY: Owns only the revenue report API operation. Binary export remains disabled until its host transport contract is verified.
import { adminFinanceRevenueReportApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_revenue_report/utils/AdminFinanceRevenueReportApiResponse';
import { ADMIN_FINANCE_REVENUE_REPORT_API } from '@/app/frontend_admin/admin_finance/finance_revenue_report/config/admin_finance_revenue_report.url_config';
import type { AdminFinanceRevenueReportExportParams, AdminFinanceRevenueReportQueryParams, RevenueReportData } from '@/app/frontend_admin/admin_finance/finance_revenue_report/types/AdminFinanceRevenueReportTypes';
import { reportRevenueDataSchema } from '@/app/frontend_admin/admin_finance/finance_revenue_report/schemas/AdminFinanceRevenueReportSchemas';

function buildQuery(params: AdminFinanceRevenueReportQueryParams): string {
  const query = new URLSearchParams();
  query.set('from', params.from);
  query.set('to', params.to);
  if (params.branchId && params.branchId !== 'all') query.set('branchId', params.branchId);
  return `?${query.toString()}`;
}

export class AdminFinanceRevenueReportBinaryExportContractError extends Error {
  readonly code = 'BINARY_EXPORT_CONTRACT_UNVERIFIED';
  constructor() { super('Export is blocked because the host binary-response contract was not supplied.'); this.name = 'AdminFinanceRevenueReportBinaryExportContractError'; }
}

function sanitizeCsvCell(value: string | number): string {
  const raw = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export const AdminFinanceRevenueReportApi = {
  fetchRevenueReport: async (params: AdminFinanceRevenueReportQueryParams) =>
    apiFetch<RevenueReportData>(`${ADMIN_FINANCE_REVENUE_REPORT_API.revenue}${buildQuery(params)}`, {
      method: 'GET',
      dataSchema: reportRevenueDataSchema,
    }),
  exportReport: async (params: AdminFinanceRevenueReportExportParams): Promise<Blob> => {
    if (params.format === 'pdf') {
      throw new AdminFinanceRevenueReportBinaryExportContractError();
    }
    const report = await AdminFinanceRevenueReportApi.fetchRevenueReport({
      from: params.from,
      to: params.to,
      branchId: params.branchId,
    });
    const rows = report.data.revenueByGym;
    const headers = ['GymID', 'Gym', 'Currency', 'Revenue', 'Expenses', 'Profit', 'Trend', 'TrendPercent'];
    const lines = [
      headers.join(','),
      ...rows.map((row) =>
        [
          sanitizeCsvCell(row.gymId),
          sanitizeCsvCell(row.gymName),
          sanitizeCsvCell(row.currency ?? report.data.kpis.currency ?? ''),
          (row.revenue / 100).toFixed(2),
          (row.expenses / 100).toFixed(2),
          (row.profit / 100).toFixed(2),
          sanitizeCsvCell(row.trend),
          row.trendPercent,
        ].join(','),
      ),
    ];
    return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  },
};
