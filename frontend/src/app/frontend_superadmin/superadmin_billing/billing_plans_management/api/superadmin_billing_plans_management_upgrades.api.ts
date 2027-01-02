// RESPONSIBILITY: Strict 1:1 API client & Zod boundary for Superadmin SaaS plan upgrade requests.
// DATA FLOW: UpgradeRequestsPanel -> planUpgradesApi -> apiFetch -> Zod validation -> MASTER_DB.

import { z } from 'zod';

import { SUPERADMIN_BILLING_PLANS_MANAGEMENT_API } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/config/superadmin_billing_plans_management.url_config';
import { createSuperadminBillingPlansApiResponseSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/schemas/superadmin_billing_plans_management_api_response.schema';
import { apiFetch } from '@/lib/api';

export const UpgradeRequestItemSchema = z.object({
  id: z.string(),
  gymId: z.string(),
  gymName: z.string(),
  gymCode: z.string(),
  currentPlanId: z.string().nullable(),
  currentPlanName: z.string().nullable(),
  requestedPlanId: z.string(),
  requestedPlanName: z.string(),
  requestedPlanPriceMinor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']),
  note: z.string().nullable(),
  decidedAt: z.string().nullable(),
  createdAt: z.string(),
});

export type UpgradeRequestItem = z.infer<typeof UpgradeRequestItemSchema>;
export type UpgradeRequestFilterStatus = 'PENDING' | 'ALL' | 'APPROVED' | 'REJECTED';

export const UpgradeRequestDecisionSchema = z.object({
  id: z.string(),
  gymId: z.string(),
  status: z.enum(['APPROVED', 'REJECTED']),
  subscriptionId: z.string().nullable(),
  invoiceId: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  decidedAt: z.string(),
  note: z.string().nullable(),
});

export type UpgradeRequestDecision = z.infer<typeof UpgradeRequestDecisionSchema>;

const UpgradeRequestListSchema = z.array(UpgradeRequestItemSchema);

export const planUpgradesApi = {
  listUpgradeRequests: (status: UpgradeRequestFilterStatus) =>
    apiFetch<UpgradeRequestItem[]>(
      `${SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.UPGRADE_REQUESTS}?status=${encodeURIComponent(status)}`,
      {
        method: 'GET',
        dataSchema: UpgradeRequestListSchema,
        responseSchema: createSuperadminBillingPlansApiResponseSchema(UpgradeRequestListSchema),
      },
    ),
  approveUpgradeRequest: (requestId: string, note: string | undefined, idempotencyKey: string) =>
    apiFetch<UpgradeRequestDecision>(
      SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.APPROVE_UPGRADE_REQUEST(requestId),
      {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(note ? { note } : {}),
        dataSchema: UpgradeRequestDecisionSchema,
        responseSchema: createSuperadminBillingPlansApiResponseSchema(UpgradeRequestDecisionSchema),
      },
    ),
  rejectUpgradeRequest: (requestId: string, note: string, idempotencyKey: string) =>
    apiFetch<UpgradeRequestDecision>(
      SUPERADMIN_BILLING_PLANS_MANAGEMENT_API.REJECT_UPGRADE_REQUEST(requestId),
      {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ note }),
        dataSchema: UpgradeRequestDecisionSchema,
        responseSchema: createSuperadminBillingPlansApiResponseSchema(UpgradeRequestDecisionSchema),
      },
    ),
};
