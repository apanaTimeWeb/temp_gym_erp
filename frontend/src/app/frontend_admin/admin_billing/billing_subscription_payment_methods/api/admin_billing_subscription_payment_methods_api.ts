// RESPONSIBILITY: Strict 1:1 API client for billing_subscription_payment_methods (FCR-036 — 3 payment-method endpoints only).
// DATA FLOW: feature hook/view → AdminSubscriptionsApi → apiFetch → Zod validation → UI/cache.

import { z } from 'zod';
import { ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/config/admin_billing_subscription_payment_methods.url_config';
import { paymentMethodSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/schemas/AdminBillingSubscriptionPaymentMethodsSchemas';
import type { PaymentMethod } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/types/AdminBillingSubscriptionPaymentMethodsTypes';
import { adminSubscriptionsManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsApiResponse';

export interface AddPaymentMethodPayload {
  methodType: 'CARD' | 'UPI' | 'NETBANKING';
  provider?: string;
  brand?: string;
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  upiId?: string;
  bankName?: string;
  isDefault?: boolean;
}

export const AdminSubscriptionsApi = {
  fetchPaymentMethods: async () => {
    return apiFetch<PaymentMethod[]>(ADMIN_SUBSCRIPTIONS_API.paymentMethods, { method: 'GET', dataSchema: z.array(paymentMethodSchema) });
  },
  addPaymentMethod: async (payload: AddPaymentMethodPayload, idempotencyKey: string) => {
    return apiFetch<PaymentMethod>(ADMIN_SUBSCRIPTIONS_API.addPaymentMethod, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: paymentMethodSchema,
    });
  },
  setDefaultPaymentMethod: async (id: string, idempotencyKey: string) => {
    return apiFetch<null>(ADMIN_SUBSCRIPTIONS_API.setDefaultPaymentMethod, {
      method: 'POST',
      body: JSON.stringify({ id }),
      dataSchema: z.null(),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  },
  removePaymentMethod: async (id: string, idempotencyKey: string) => {
    return apiFetch<null>(ADMIN_SUBSCRIPTIONS_API.removePaymentMethod, {
      method: 'DELETE',
      body: JSON.stringify({ id }),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: z.null(),
    });
  },
};
