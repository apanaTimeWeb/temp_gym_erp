// RESPONSIBILITY: Owns typed HTTP calls for listing, approving, and rejecting pending salary advance requests.
// DATA FLOW: PendingPanel -> apiFetch host transport -> /api/v1/admin/hr/advances/{pending,:id/approve,:id/reject}.

import { z } from 'zod';
import { ADMIN_FINANCE_SALARY_ADVANCE_API } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/config/admin_finance_salary_advance_management.url_config';
import { adminFinanceSalaryAdvanceManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementApiResponse';

export const pendingSalaryAdvanceSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  staffName: z.string(),
  branchId: z.string(),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  reason: z.string().nullable(),
  status: z.string(),
  createdAt: z.string(),
});

export type PendingSalaryAdvance = z.infer<typeof pendingSalaryAdvanceSchema>;

const decideAdvanceSchema = z.object({
  id: z.string(),
  status: z.string(),
});

export const AdminFinanceSalaryAdvancePendingApi = {
  listPending: async () =>
    apiFetch<PendingSalaryAdvance[]>(`${ADMIN_FINANCE_SALARY_ADVANCE_API.advances}/pending`, {
      method: 'GET',
      dataSchema: z.array(pendingSalaryAdvanceSchema),
    }),
  approve: async (id: string, idempotencyKey: string) =>
    apiFetch<{ id: string; status: string }>(`${ADMIN_FINANCE_SALARY_ADVANCE_API.advances}/${encodeURIComponent(id)}/approve`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: decideAdvanceSchema,
    }),
  reject: async (id: string, idempotencyKey: string) =>
    apiFetch<{ id: string; status: string }>(`${ADMIN_FINANCE_SALARY_ADVANCE_API.advances}/${encodeURIComponent(id)}/reject`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: decideAdvanceSchema,
    }),
} as const;
