// RESPONSIBILITY: Strict 1:1 MSW handlers for billing_subscription_payment_methods (FCR-036 — 3 owned endpoints).
// DATA FLOW: AdminSubscriptionsApi → MSW handler → paymentMethodsState → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { MOCK_PAYMENT_METHODS } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/mocks/fixtures/AdminBillingSubscriptionPaymentMethodsMockFixtures';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ok = <T>(data: T, message = 'Success') => HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });
const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status: number = StatusCodes.INTERNAL_SERVER_ERROR) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

let paymentMethodsState = structuredClone(MOCK_PAYMENT_METHODS);

/** Reset mutable payment-method MSW fixtures between isolated tests. */
export function resetAdminSubscriptionsMockState(): void {
  paymentMethodsState = structuredClone(MOCK_PAYMENT_METHODS);
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchPaymentMethods', ({ request }) => simulatedError(request) ? errorResponse('Payment methods request failed') : ok(paymentMethodsState)),
  http.post('*/api/v1/admin/subscriptions/addPaymentMethod', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const rawType = typeof body.methodType === 'string' ? body.methodType.toLowerCase() : 'card';
    const isDefault = Boolean(body.isDefault) || paymentMethodsState.length === 0;
    const item = {
      id: globalThis.crypto.randomUUID(),
      type: rawType as 'card' | 'upi' | 'netbanking',
      ...(typeof body.brand === 'string' ? { brand: body.brand } : {}),
      ...(typeof body.last4 === 'string' ? { last4: body.last4 } : {}),
      ...(typeof body.expiryMonth === 'number' ? { expiryMonth: body.expiryMonth } : {}),
      ...(typeof body.expiryYear === 'number' ? { expiryYear: body.expiryYear } : {}),
      ...(typeof body.upiId === 'string' ? { upiId: body.upiId } : {}),
      ...(typeof body.bankName === 'string' ? { bankName: body.bankName } : {}),
      isDefault,
    };
    paymentMethodsState = isDefault
      ? [...paymentMethodsState.map((p) => ({ ...p, isDefault: false })), item]
      : [...paymentMethodsState, item];
    return HttpResponse.json(
      { success: true, message: 'Payment method added successfully.', data: item, requestId: globalThis.crypto.randomUUID() },
      { status: StatusCodes.CREATED },
    );
  }),
  http.post('*/api/v1/admin/subscriptions/setDefaultPaymentMethod', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!UUID_PATTERN.test(id)) return errorResponse('Payment method identifier must be a valid UUID.', StatusCodes.BAD_REQUEST);
    if (!paymentMethodsState.some((p) => p.id === id)) return errorResponse('Payment method not found', StatusCodes.NOT_FOUND);
    paymentMethodsState = paymentMethodsState.map((p) => ({ ...p, isDefault: p.id === id }));
    return ok(null, 'Default payment method updated');
  }),
  http.delete('*/api/v1/admin/subscriptions/removePaymentMethod', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!UUID_PATTERN.test(id)) return errorResponse('Payment method identifier must be a valid UUID.', StatusCodes.BAD_REQUEST);
    const target = paymentMethodsState.find((p) => p.id === id);
    if (!target) return errorResponse('Payment method not found', StatusCodes.NOT_FOUND);
    if (target.isDefault) return errorResponse('Choose another default payment method before removing this one', StatusCodes.CONFLICT);
    paymentMethodsState = paymentMethodsState.filter((p) => p.id !== id);
    return ok(null, 'Payment method removed');
  }),
];
