// RESPONSIBILITY: Strict 1:1 API client for billing_subscriptions_overview (FCR-108 — 3 overview endpoints only).
// DATA FLOW: feature hook/view → AdminSubscriptionsApi → apiFetch → Zod validation → UI/cache.

import { z } from 'zod';
import { ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/config/admin_billing_subscriptions_overview.url_config';
import { subscriptionKpiDataSchema, currentSubscriptionSchema } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/schemas/AdminBillingSubscriptionsOverviewSchemas';
import type { CurrentSubscription, SubscriptionKPIData } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewTypes';
import { adminSubscriptionsManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewApiResponse';

export const AdminSubscriptionsApi = {
  fetchSubscription: async () => {
    return apiFetch<CurrentSubscription>(ADMIN_SUBSCRIPTIONS_API.subscription, { method: 'GET', dataSchema: currentSubscriptionSchema });
  },
  fetchKPIs: async () => {
    return apiFetch<SubscriptionKPIData>(ADMIN_SUBSCRIPTIONS_API.kpis, { method: 'GET', dataSchema: subscriptionKpiDataSchema });
  },
  toggleAutoRenew: async (idempotencyKey: string) => {
    return apiFetch<null>(ADMIN_SUBSCRIPTIONS_API.toggleAutoRenew, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: z.null(),
    });
  },
};
