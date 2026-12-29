// RESPONSIBILITY: Defines runtime validation schemas for usage_analytics; it does not determine server-owned business rules without a verified contract.
// DATA FLOW: API/form boundary → Zod schema → validated typed data or field-level errors → owning hook/view (admin_usage/usage_analytics/schemas/AdminBillingUsageAnalyticsUpgradeSchemas.ts)

import { z } from 'zod';

export const adminUsagePlanTierSchema = z.enum(['Starter', 'Growth', 'Pro', 'Enterprise']);
const adminUsageWirePlanTierSchema = z.preprocess((v) => {
  if (typeof v !== 'string') return v;
  const u = v.toUpperCase();
  if (u === 'STARTER') return 'Starter';
  if (u === 'GROWTH') return 'Growth';
  if (u === 'PRO') return 'Pro';
  if (u === 'ENTERPRISE') return 'Enterprise';
  return v;
}, adminUsagePlanTierSchema);
const adminUsageUpgradeStatusSchema = z.preprocess(
  (v) => (typeof v === 'string' ? v.toLowerCase() : v),
  z.literal('pending'),
);
export const adminUsageUpgradePayloadSchema = z.object({ planName: adminUsagePlanTierSchema }).strict();
export const adminUsageUpgradeRequestSchema = z.object({
  requestId: z.string().min(1),
  planName: adminUsageWirePlanTierSchema,
  status: adminUsageUpgradeStatusSchema,
  requestedAt: z.string().datetime({ offset: true }),
});
