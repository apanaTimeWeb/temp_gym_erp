// RESPONSIBILITY: Strict 1:1 API client for billing_subscription_invoices (FCR-100 — invoices endpoint only).
// DATA FLOW: feature hook/view → AdminSubscriptionsApi.fetchInvoices → apiFetch → Zod validation → UI/cache.

import { z } from 'zod';
import { ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/config/admin_billing_subscription_invoices.url_config';
import { invoiceSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/schemas/AdminBillingSubscriptionInvoicesSchemas';
import type { Invoice } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';
import { adminSubscriptionsManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesApiResponse';

export const AdminSubscriptionsApi = {
  fetchInvoices: async (params: { page: number; limit: number }) => {
    const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) }).toString();
    return apiFetch<Invoice[]>(`${ADMIN_SUBSCRIPTIONS_API.invoices}?${query}`, { method: 'GET', dataSchema: z.array(invoiceSchema) });
  },
};
