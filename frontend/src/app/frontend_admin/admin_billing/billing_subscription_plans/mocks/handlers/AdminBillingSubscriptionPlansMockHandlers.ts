// RESPONSIBILITY: Strict 1:1 MSW handlers for billing_subscription_plans (FCR-104 — fetchPlans & upgradePlan only).
// DATA FLOW: AdminSubscriptionsApi → MSW handler → MOCK_SAAS_PLANS → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { MOCK_SAAS_PLANS } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/mocks/fixtures/AdminBillingSubscriptionPlansMockFixtures';

const ok = <T>(data: T, message = 'Success') => HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });
const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status = 500) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

let plansState = structuredClone(MOCK_SAAS_PLANS);

/** Reset mutable plans MSW fixtures between isolated tests. */
export function resetAdminSubscriptionsMockState(): void {
  plansState = structuredClone(MOCK_SAAS_PLANS);
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchPlans', ({ request }) => simulatedError(request) ? errorResponse('Plans request failed') : ok(plansState)),
  http.post('*/api/v1/admin/subscriptions/upgradePlan', async ({ request }) => {
    const body = (await request.json()) as { planId?: string; id?: string };
    const planId = String(body.planId ?? body.id ?? '');
    if (!plansState.some((p) => p.id === planId)) return errorResponse('Plan not found', 404);
    plansState = plansState.map((p) => ({ ...p, isCurrent: p.id === planId }));
    return ok(null, 'Plan upgraded');
  }),
];
