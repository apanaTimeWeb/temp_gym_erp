// RESPONSIBILITY: Strict 1:1 MSW handlers for billing_subscriptions_overview (FCR-108 — 3 owned endpoints).
// DATA FLOW: AdminSubscriptionsApi → MSW handler → subscriptionState/KPIs → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { MOCK_CURRENT_SUBSCRIPTION, MOCK_SUBSCRIPTION_KPI } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/mocks/fixtures/AdminBillingSubscriptionsOverviewMockFixtures';

const ok = <T>(data: T, message = 'Success') => HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });
const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status: number = StatusCodes.INTERNAL_SERVER_ERROR) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

let subscriptionState = structuredClone(MOCK_CURRENT_SUBSCRIPTION);

/** Reset mutable overview MSW fixtures between isolated tests. */
export function resetAdminSubscriptionsMockState(): void {
  subscriptionState = structuredClone(MOCK_CURRENT_SUBSCRIPTION);
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchSubscription', ({ request }) => simulatedError(request) ? errorResponse('Subscription request failed') : ok(subscriptionState)),
  http.get('*/api/v1/admin/subscriptions/fetchKPIs', ({ request }) => simulatedError(request) ? errorResponse('Subscription KPI request failed') : ok(MOCK_SUBSCRIPTION_KPI)),
  http.post('*/api/v1/admin/subscriptions/toggleAutoRenew', () => {
    subscriptionState = { ...subscriptionState, autoRenew: !subscriptionState.autoRenew };
    return ok(null, 'Auto-renewal updated');
  }),
];
