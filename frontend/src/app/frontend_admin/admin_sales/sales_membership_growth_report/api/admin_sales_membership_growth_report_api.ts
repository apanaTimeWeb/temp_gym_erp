// RESPONSIBILITY: Owns the membership growth report API operations with strict live error surfacing.
import { adminSalesMembershipGrowthReportAnalyticsApiFetch as apiFetch } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/utils/AdminSalesMembershipGrowthReportApiResponse';
import { ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config';
import { reportMembershipDataSchema } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/schemas/AdminSalesMembershipGrowthReportSchemas';
import type { AdminSalesMembershipGrowthReportExportParams, AdminSalesMembershipGrowthReportQueryParams, MembershipReportData } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/types/AdminSalesMembershipGrowthReportTypes';

function buildQuery(params: AdminSalesMembershipGrowthReportQueryParams): string {
  const query = new URLSearchParams();
  query.set('from', params.from);
  query.set('to', params.to);
  if (params.branchId && params.branchId !== 'all') query.set('branchId', params.branchId);
  return `?${query.toString()}`;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export class AdminSalesMembershipGrowthReportBinaryExportContractError extends Error {
  readonly code = 'BINARY_EXPORT_CONTRACT_UNVERIFIED';
  constructor() {
    super('Export is blocked because the host binary-response contract was not supplied.');
    this.name = 'AdminSalesMembershipGrowthReportBinaryExportContractError';
  }
}

export const AdminSalesMembershipGrowthReportApi = {
  /** Queries membership growth report. Non-'all' branchId must be RFC UUIDv4; backend also supports ?format=rag Markdown (FCR-154). */
  fetchMembershipReport: async (params: AdminSalesMembershipGrowthReportQueryParams) =>
    apiFetch<MembershipReportData>(
      `${ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.membership}${buildQuery(params)}`,
      { method: 'GET', dataSchema: reportMembershipDataSchema },
    ),
  exportReport: async (params: AdminSalesMembershipGrowthReportExportParams): Promise<Blob> => {
    if (params.format !== 'csv') {
      throw new AdminSalesMembershipGrowthReportBinaryExportContractError();
    }
    const report = await AdminSalesMembershipGrowthReportApi.fetchMembershipReport({
      from: params.from,
      to: params.to,
      branchId: params.branchId,
    });
    const rows = report.data.membershipGrowth ?? [];
    const headers = ['Branch', 'ActiveMembers', 'NewMembers', 'Renewals', 'Exits', 'NetGrowth'];
    const lines = [
      headers.join(','),
      ...rows.map((row) =>
        [
          escapeCsvCell(row.gymName),
          row.activeMembers,
          row.newMembers,
          row.renewals,
          row.exits,
          row.netGrowth,
        ].join(','),
      ),
    ];
    return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  },
};
