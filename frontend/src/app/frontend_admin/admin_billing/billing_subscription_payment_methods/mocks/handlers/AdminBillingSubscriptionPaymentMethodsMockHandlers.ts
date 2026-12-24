// RESPONSIBILITY: Strict 1:1 MSW handlers for billing_subscription_payment_methods (FCR-036 — 3 owned endpoints).
// DATA FLOW: AdminSubscriptionsApi → MSW handler → paymentMethodsState → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { MOCK_PAYMENT_METHODS } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/mocks/fixtures/AdminBillingSubscriptionPaymentMethodsMockFixtures';

const ok = <T>(data: T, message = 'Success') => HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });
const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status = 500) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

let paymentMethodsState = structuredClone(MOCK_PAYMENT_METHODS);

/** Reset mutable payment-method MSW fixtures between isolated tests. */
export function resetAdminSubscriptionsMockState(): void {
  paymentMethodsState = structuredClone(MOCK_PAYMENT_METHODS);
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchPaymentMethods', ({ request }) => simulatedError(request) ? errorResponse('Payment methods request failed') : ok(paymentMethodsState)),
  http.post('*/api/v1/admin/subscriptions/setDefaultPaymentMethod', async ({ request }) => {
    const body = (await request.json()) as { id?: string; paymentMethodId?: string };
    const id = String(body.id ?? body.paymentMethodId ?? '');
    if (!paymentMethodsState.some((p) => p.id === id)) return errorResponse('Payment method not found', 404);
    paymentMethodsState = paymentMethodsState.map((p) => ({ ...p, isDefault: p.id === id }));
    return ok(null, 'Default payment method updated');
  }),
  http.delete('*/api/v1/admin/subscriptions/removePaymentMethod', async ({ request }) => {
    const body = (await request.json()) as { id?: string; paymentMethodId?: string };
    const id = String(body.id ?? body.paymentMethodId ?? '');
    const target = paymentMethodsState.find((p) => p.id === id);
    if (!target) return errorResponse('Payment method not found', 404);
    if (target.isDefault) return errorResponse('Choose another default payment method before removing this one', 409);
    paymentMethodsState = paymentMethodsState.filter((p) => p.id !== id);
    return ok(null, 'Payment method removed');
  }),
];
