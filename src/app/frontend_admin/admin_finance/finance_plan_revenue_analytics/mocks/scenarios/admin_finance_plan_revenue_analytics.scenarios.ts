// RESPONSIBILITY: Defines isolated mock scenario behavior for finance_plan_revenue_analytics; it does not invent production endpoints or response payload shapes.
// DATA FLOW: test-supplied verified route and payload → scenario handler → canonical mock response → test assertions (admin_finance/finance_plan_revenue_analytics/mocks/scenarios/admin_finance_plan_revenue_analytics.scenarios.ts)

/** Canonical MSW scenario factory for the admin_finance/finance_plan_revenue_analytics leaf. Routes and EMPTY payloads are caller-supplied from verified feature contracts. */
import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

export type AdminFinancePlanRevenueAnalyticsScenarioId = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';
export type AdminFinancePlanRevenueAnalyticsFailureScenarioId = Exclude<AdminFinancePlanRevenueAnalyticsScenarioId, 'ACTIVE'>;

export const ADMIN_PLANS_REVENUE_ANALYTICS_SCENARIOS = {
  ACTIVE: { id: 'ACTIVE', statusCode: StatusCodes.OK, strategy: 'Use the feature-owned default mock handlers; do not install an override.' },
  EMPTY: { id: 'EMPTY', statusCode: StatusCodes.OK, strategy: 'Supply an empty payload matching the verified endpoint response schema.' },
  SERVER_500: { id: 'SERVER_500', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, strategy: 'Return canonical ApiFailure envelope for server failure.' },
  TIMEOUT: { id: 'TIMEOUT', statusCode: StatusCodes.GATEWAY_TIMEOUT, defaultDelayMs: 15000, strategy: 'Delay then return canonical ApiFailure envelope for timeout.' },
  UNAUTHORIZED: { id: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, strategy: 'Return canonical ApiFailure envelope for expired/unauthorized session.' },
} as const;

export function createAdminFinancePlanRevenueAnalyticsScenarioHandler(
  scenario: AdminFinancePlanRevenueAnalyticsFailureScenarioId,
  verifiedRoute: string,
  options: { emptyData?: unknown; timeoutDelayMs?: number } = {},
) {
  if (scenario === 'EMPTY' && !Object.prototype.hasOwnProperty.call(options, 'emptyData')) {
    throw new Error('EMPTY scenario requires an explicit schema-correct emptyData payload.');
  }
  return http.all(verifiedRoute, async () => {
    if (scenario === 'EMPTY') return HttpResponse.json({ success: true, message: 'Empty scenario', data: options.emptyData, requestId: globalThis.crypto.randomUUID() });
    if (scenario === 'SERVER_500') return HttpResponse.json({ success: false, message: 'Simulated server failure', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'ERR_INTERNAL', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
    if (scenario === 'TIMEOUT') {
      await delay(options.timeoutDelayMs ?? ADMIN_PLANS_REVENUE_ANALYTICS_SCENARIOS.TIMEOUT.defaultDelayMs);
      return HttpResponse.json({ success: false, message: 'Simulated request timeout', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'ERR_TIMEOUT', statusCode: StatusCodes.GATEWAY_TIMEOUT, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.GATEWAY_TIMEOUT });
    }
    return HttpResponse.json({ success: false, message: 'Session is unauthorized', data: null, error: 'UNAUTHORIZED', errorCode: 'ERR_UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.UNAUTHORIZED });
  });
}
