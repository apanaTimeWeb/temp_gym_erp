// RESPONSIBILITY: Owns only the payroll report API operation. Binary export remains disabled until its host transport contract is verified.
import { adminFinancePayrollReportApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_payroll_report/utils/AdminFinancePayrollReportApiResponse';
import { ADMIN_FINANCE_PAYROLL_REPORT_API } from '@/app/frontend_admin/admin_finance/finance_payroll_report/config/admin_finance_payroll_report.url_config';
import type { AdminFinancePayrollReportExportParams, AdminFinancePayrollReportQueryParams, PayrollReportData } from '@/app/frontend_admin/admin_finance/finance_payroll_report/types/AdminFinancePayrollReportTypes';
import { reportPayrollDataSchema } from '@/app/frontend_admin/admin_finance/finance_payroll_report/schemas/AdminFinancePayrollReportSchemas';

function buildQuery(params: AdminFinancePayrollReportQueryParams): string {
  const query = new URLSearchParams();
  query.set('from', params.from);
  query.set('to', params.to);
  if (params.branchId && params.branchId !== 'all') query.set('branchId', params.branchId);
  return `?${query.toString()}`;
}

export class AdminFinancePayrollReportBinaryExportContractError extends Error {
  readonly code = 'BINARY_EXPORT_CONTRACT_UNVERIFIED';
  constructor() { super('Export is blocked because the host binary-response contract was not supplied.'); this.name = 'AdminFinancePayrollReportBinaryExportContractError'; }
}

function sanitizeCsvCell(value: string | number): string {
  const raw = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export const AdminFinancePayrollReportApi = {
  fetchPayrollReport: async (params: AdminFinancePayrollReportQueryParams) =>
    apiFetch<PayrollReportData>(`${ADMIN_FINANCE_PAYROLL_REPORT_API.payroll}${buildQuery(params)}`, {
      method: 'GET',
      dataSchema: reportPayrollDataSchema,
    }),
  exportReport: async (params: AdminFinancePayrollReportExportParams): Promise<Blob> => {
    if (params.format === 'pdf') {
      throw new AdminFinancePayrollReportBinaryExportContractError();
    }
    const report = await AdminFinancePayrollReportApi.fetchPayrollReport({
      from: params.from,
      to: params.to,
      branchId: params.branchId,
    });
    const rows = report.data.payrollSummary;
    const headers = ['GymID', 'Gym', 'Currency', 'StaffCount', 'TotalPayroll', 'Paid', 'Pending', 'Advances'];
    const lines = [
      headers.join(','),
      ...rows.map((row) =>
        [
          sanitizeCsvCell(row.gymId),
          sanitizeCsvCell(row.gymName),
          sanitizeCsvCell(row.currency ?? ''),
          row.totalStaff,
          (row.totalPayroll / 100).toFixed(2),
          (row.paid / 100).toFixed(2),
          (row.pending / 100).toFixed(2),
          (row.advances / 100).toFixed(2),
        ].join(','),
      ),
    ];
    return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  },
};
