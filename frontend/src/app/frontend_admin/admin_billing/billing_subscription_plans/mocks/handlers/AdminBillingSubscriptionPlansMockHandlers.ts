// RESPONSIBILITY: Strict 1:1 MSW handlers for billing_subscription_plans (FCR-104 — fetchPlans & upgradePlan only).
// DATA FLOW: AdminSubscriptionsApi → MSW handler → MOCK_SAAS_PLANS → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { MOCK_SAAS_PLANS } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/mocks/fixtures/AdminBillingSubscriptionPlansMockFixtures';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ok = <T>(data: T, message = 'Success') => HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });
const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status: number = StatusCodes.INTERNAL_SERVER_ERROR) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

let plansState = structuredClone(MOCK_SAAS_PLANS);

/** Reset mutable plans MSW fixtures between isolated tests. */
export function resetAdminSubscriptionsMockState(): void {
  plansState = structuredClone(MOCK_SAAS_PLANS);
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchPlans', ({ request }) => simulatedError(request) ? errorResponse('Plans request failed') : ok(plansState)),
  http.post('*/api/v1/admin/subscriptions/upgradePlan', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const planId = typeof body.planId === 'string' ? body.planId.trim() : '';
    if (!UUID_PATTERN.test(planId)) return errorResponse('Plan identifier must be a valid UUID.', StatusCodes.BAD_REQUEST);
    if (!plansState.some((p) => p.id === planId)) return errorResponse('Plan not found', StatusCodes.NOT_FOUND);
    plansState = plansState.map((p) => ({ ...p, isCurrent: p.id === planId }));
    return ok(null, 'Plan upgraded');
  }),
];
