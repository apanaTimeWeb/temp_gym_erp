// RESPONSIBILITY: Strict 1:1 API client for billing_subscription_plans (FCR-104 — fetchPlans & upgradePlan only).
// DATA FLOW: feature hook/view → AdminSubscriptionsApi → apiFetch → Zod validation → UI/cache.

import { z } from 'zod';
import { ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/config/admin_billing_subscription_plans.url_config';
import { saaSPlanSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/schemas/AdminBillingSubscriptionPlansSchemas';
import type { SaaSPlan } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/types/AdminBillingSubscriptionPlansTypes';
import { adminSubscriptionsManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansApiResponse';

export const AdminSubscriptionsApi = {
  fetchPlans: async () => {
    return apiFetch<SaaSPlan[]>(ADMIN_SUBSCRIPTIONS_API.plans, { method: 'GET', dataSchema: z.array(saaSPlanSchema) });
  },
  upgradePlan: async (planId: string, idempotencyKey: string) => {
    return apiFetch<null>(ADMIN_SUBSCRIPTIONS_API.upgradePlan, {
      method: 'POST',
      body: JSON.stringify({ planId }),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: z.null(),
    });
  },
};
