// RESPONSIBILITY: Lists the required mock states and MSW scenario factories for communications_compose tests.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { MANAGER_COMMUNICATIONS_CAMPAIGNS_API } from '@/app/frontend_manager/manager_communications/communications_compose/config/manager_communications_communications_compose.url_config';
import { buildComposeMockApiUrl } from '@/app/frontend_manager/manager_communications/communications_compose/mocks/handlers/ManagerCommunicationsComposeMockHandlers';

const SEGMENT_ROUTE_PREFIX = MANAGER_COMMUNICATIONS_CAMPAIGNS_API.SEGMENT('placeholder').replace(/\/placeholder$/, '');

export const MANAGERCOMMUNICATIONSCOMPOSE_MOCK_SCENARIOS = {
  ACTIVE: { status: StatusCodes.OK, kind: 'success' },
  EMPTY: { status: StatusCodes.OK, kind: 'empty' },
  SERVER_500: { status: StatusCodes.INTERNAL_SERVER_ERROR, kind: 'server-error' },
  TIMEOUT: { status: 0, kind: 'network-timeout' },
  UNAUTHORIZED: { status: StatusCodes.UNAUTHORIZED, kind: 'unauthorized' },
  INVALID: { status: StatusCodes.OK, kind: 'invalid-payload' },
  CANCELLED: { status: 0, kind: 'cancelled-request' },
  RETRY: { status: StatusCodes.SERVICE_UNAVAILABLE, kind: 'retry-then-success' },
} as const;

export type ManagerCommunicationsComposeMockScenario = keyof typeof MANAGERCOMMUNICATIONSCOMPOSE_MOCK_SCENARIOS;

export function createComposeScenarioHandlers(scenario: 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED') {
  const url = buildComposeMockApiUrl(`${SEGMENT_ROUTE_PREFIX}/:segment`);
  if (scenario === 'EMPTY') {
    return [http.get(url, () => HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'No recipients',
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
