// RESPONSIBILITY: Typed API client for Admin HR staff/trainer leave requests list & approve/reject (Rule 59).
// DATA FLOW: LeavesPanel -> adminHrManagementApiFetch<T> + Zod validation -> /api/v1/admin/hr/staff/leaves.

import { z } from 'zod';

import { ADMIN_HR_STAFF_MANAGEMENT_API } from '@/app/frontend_admin/admin_hr/hr_staff_management/config/admin_hr_staff_management.url_config';
import {
  adminHrManagementApiFetch,
  type AdminHrManagementApiSuccess,
} from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementApiResponse';

export const adminHrLeaveItemSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  staffName: z.string(),
  branchId: z.string().nullable(),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().nullable(),
  status: z.string(),
  createdAt: z.string(),
});

export const adminHrLeaveDecisionSchema = z.object({
  id: z.string(),
  status: z.string(),
});

export type AdminHrLeaveItem = z.infer<typeof adminHrLeaveItemSchema>;
export type AdminHrLeaveDecision = z.infer<typeof adminHrLeaveDecisionSchema>;

/** Lists gym-scoped staff/trainer leave requests with optional status filter. */
export async function fetchAdminHrLeaves(
  status?: string,
): Promise<AdminHrManagementApiSuccess<AdminHrLeaveItem[]>> {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return adminHrManagementApiFetch<AdminHrLeaveItem[]>(`${ADMIN_HR_STAFF_MANAGEMENT_API.leavesList}${qs}`, {
    method: 'GET',
    dataSchema: z.array(adminHrLeaveItemSchema),
  });
}

/** Approves or rejects a pending staff/trainer leave request with idempotency key. */
export async function decideAdminHrLeave(
  id: string,
  status: 'APPROVED' | 'REJECTED',
  idempotencyKey: string,
): Promise<AdminHrManagementApiSuccess<AdminHrLeaveDecision>> {
  return adminHrManagementApiFetch<AdminHrLeaveDecision>(ADMIN_HR_STAFF_MANAGEMENT_API.leaveDecision(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ status }),
    dataSchema: adminHrLeaveDecisionSchema,
  });
}
