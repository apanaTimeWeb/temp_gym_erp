// RESPONSIBILITY: Fetches minimal branch reference data for the Admin reports module without importing the Branches business module.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_finance/finance_revenue_report/api/admin_finance_revenue_report_branch_reference_api.ts)

import { adminFinanceRevenueReportApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_revenue_report/utils/AdminFinanceRevenueReportApiResponse';
import { z } from 'zod';
import { ADMIN_FINANCE_REVENUE_REPORT_API } from '@/app/frontend_admin/admin_finance/finance_revenue_report/config/admin_finance_revenue_report.url_config';
import type { AdminFinanceRevenueReportBranchReference } from '@/app/frontend_admin/admin_finance/finance_revenue_report/types/AdminFinanceRevenueReportBranchReferenceTypes';
const branchRefSchema = z.object({ id: z.string(), name: z.string(), code: z.string().optional() });
const schema = z
  .union([z.array(branchRefSchema), z.object({ items: z.array(branchRefSchema) })])
  .transform((value) => (Array.isArray(value) ? { items: value } : value));
export const AdminFinanceRevenueReportBranchReferenceApi = { fetchReportBranchReferences: () => apiFetch<{ items: AdminFinanceRevenueReportBranchReference[] }>(`${ADMIN_FINANCE_REVENUE_REPORT_API.branchReference}?consumer=reports`, { method: 'GET', dataSchema: schema }) };
