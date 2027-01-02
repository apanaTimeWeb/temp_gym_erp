// RESPONSIBILITY: Typed API client for Admin membership change requests list and decision endpoints (Rule 59).
// DATA FLOW: ChangeRequestsPanel -> apiFetch<T> + Zod validation -> /api/v1/admin/plans/change-requests.

import { z } from 'zod';

import { apiFetch, type ApiResponse } from '@/lib/api';

import { ADMIN_PLANS_API } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/config/admin_billing_plans_catalog.url_config';

export const adminChangeRequestItemSchema = z.object({
  id: z.string(),
  branchId: z.string(),
  branchName: z.string().nullable(),
  subscriptionId: z.string().nullable(),
  requestedPlanId: z.string().nullable(),
  planName: z.string().nullable(),
  requestType: z.string(),
  reason: z.string().nullable(),
  status: z.string(),
  decidedAt: z.string().nullable(),
  createdAt: z.string(),
});

export const adminChangeRequestDecisionSchema = z.object({
  requestId: z.string(),
  status: z.string(),
  applied: z.boolean(),
});

export type AdminChangeRequestItem = z.infer<typeof adminChangeRequestItemSchema>;
export type AdminChangeRequestDecision = z.infer<typeof adminChangeRequestDecisionSchema>;

/** Lists gym-wide membership change requests with optional status filter. */
export async function fetchAdminChangeRequests(status?: string): Promise<ApiResponse<AdminChangeRequestItem[]>> {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<AdminChangeRequestItem[]>(`${ADMIN_PLANS_API.changeRequests}${qs}`, {
    dataSchema: z.array(adminChangeRequestItemSchema),
  });
}

/** Approves or rejects a pending membership change request with idempotency key. */
export async function decideAdminChangeRequest(
  id: string,
  status: 'APPROVED' | 'REJECTED',
  idempotencyKey: string,
): Promise<ApiResponse<AdminChangeRequestDecision>> {
  return apiFetch<AdminChangeRequestDecision>(ADMIN_PLANS_API.decideChangeRequest(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ status }),
    dataSchema: adminChangeRequestDecisionSchema,
  });
}
