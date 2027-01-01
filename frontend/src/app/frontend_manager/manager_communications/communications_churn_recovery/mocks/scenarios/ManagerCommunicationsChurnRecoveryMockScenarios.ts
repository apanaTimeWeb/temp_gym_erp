// RESPONSIBILITY: Lists the required mock states and MSW scenario factories for isolated communications_churn_recovery tests.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/config/manager_communications_communications_churn_recovery.url_config';
import { buildChurnRecoveryMockApiUrl } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/mocks/handlers/ManagerCommunicationsChurnRecoveryMockHandlers';

export const MANAGERCOMMUNICATIONSCHURNRECOVERY_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerCommunicationsChurnRecoveryMockScenario = keyof typeof MANAGERCOMMUNICATIONSCHURNRECOVERY_MOCK_SCENARIOS;

export function createChurnRecoveryScenarioHandlers(scenario: 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED') {
  const url = buildChurnRecoveryMockApiUrl(MANAGER_COMMUNICATIONS_CAMPAIGNS_API.CHURNED_MEMBERS);
  if (scenario === 'EMPTY') {
    return [http.get(url, () => HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'No churned members',
      data: [],
    }, { status: StatusCodes.OK }))];
  }
  if (scenario === 'SERVER_500') {
    return [http.get(url, () => HttpResponse.json({
      success: false,
      requestId: crypto.randomUUID(),
      message: 'Internal server error',
      data: null,
      errorCode: 'INTERNAL_SERVER_ERROR',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    }, { status: StatusCodes.INTERNAL_SERVER_ERROR }))];
  }
  if (scenario === 'UNAUTHORIZED') {
    return [http.get(url, () => HttpResponse.json({
      success: false,
      requestId: crypto.randomUUID(),
      message: 'Unauthorized',
      data: null,
      errorCode: 'UNAUTHORIZED',
      statusCode: StatusCodes.UNAUTHORIZED,
    }, { status: StatusCodes.UNAUTHORIZED }))];
  }
  return [http.get(url, () => HttpResponse.error())];
}
