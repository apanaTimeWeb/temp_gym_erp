// RESPONSIBILITY: Defines isolated mock scenario behavior for hr_management; it does not invent production endpoints or response payload shapes.
// DATA FLOW: test-supplied verified route and payload → scenario handler → canonical mock response → test assertions (admin_finance/finance_salary_advance_management/mocks/scenarios/admin_hr_management.scenarios.ts)

/** Canonical MSW scenario factory for the admin_finance/finance_salary_advance_management leaf. Routes and EMPTY payloads are caller-supplied from verified feature contracts. */
import { delay, http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

export type AdminFinanceSalaryAdvanceManagementScenarioId = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';
export type AdminFinanceSalaryAdvanceManagementFailureScenarioId = Exclude<AdminFinanceSalaryAdvanceManagementScenarioId, 'ACTIVE'>;

export const ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_MANAGEMENT_SCENARIOS = {
  ACTIVE: { id: 'ACTIVE', statusCode: StatusCodes.OK, strategy: 'Use the feature-owned default mock handlers; do not install an override.' },
  EMPTY: { id: 'EMPTY', statusCode: StatusCodes.OK, strategy: 'Supply an empty payload matching the verified endpoint response schema.' },
  SERVER_500: { id: 'SERVER_500', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, strategy: 'Return canonical ApiFailure envelope for server failure.' },
  TIMEOUT: { id: 'TIMEOUT', statusCode: StatusCodes.GATEWAY_TIMEOUT, defaultDelayMs: 15000, strategy: 'Delay then return canonical ApiFailure envelope for timeout.' },
  UNAUTHORIZED: { id: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, strategy: 'Return canonical ApiFailure envelope for expired/unauthorized session.' },
} as const;

export function createAdminFinanceSalaryAdvanceManagementScenarioHandler(
  scenario: AdminFinanceSalaryAdvanceManagementFailureScenarioId,
  verifiedRoute: string,
  options: { emptyData?: unknown; timeoutDelayMs?: number } = {}
) {
  if (scenario === 'EMPTY' && !Object.prototype.hasOwnProperty.call(options, 'emptyData')) {
    throw new Error('EMPTY scenario requires an explicit schema-correct emptyData payload.');
  }
  return http.all(verifiedRoute, async () => {
    if (scenario === 'EMPTY') {
      return HttpResponse.json({ success: true, message: 'Empty scenario', data: options.emptyData, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.OK });
    }
    if (scenario === 'SERVER_500') {
      return HttpResponse.json({ success: false, message: 'Simulated server failure', error: 'ERR_INTERNAL', data: null, errorCode: 'ERR_INTERNAL', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
    }
    if (scenario === 'TIMEOUT') {
      await delay(options.timeoutDelayMs ?? ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_MANAGEMENT_SCENARIOS.TIMEOUT.defaultDelayMs);
      return HttpResponse.json({ success: false, message: 'Simulated request timeout', error: 'ERR_TIMEOUT', data: null, errorCode: 'ERR_TIMEOUT', statusCode: StatusCodes.GATEWAY_TIMEOUT, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.GATEWAY_TIMEOUT });
    }
    return HttpResponse.json({ success: false, message: 'Session is unauthorized', error: 'ERR_UNAUTHORIZED', data: null, errorCode: 'ERR_UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, requestId: globalThis.crypto.randomUUID() }, { status: StatusCodes.UNAUTHORIZED });
  });
}
