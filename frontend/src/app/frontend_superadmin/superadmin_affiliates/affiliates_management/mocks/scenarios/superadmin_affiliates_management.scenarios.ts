/**
 * Module-owned MSW scenario overrides for affiliates_management.
 * ACTIVE and EMPTY payloads are supplied by the owning module's own fixtures;
 * this file deliberately does not invent business response fields.
 */
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type AffiliatesManagementScenarioName = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';
export type AffiliatesManagementDataScenario = 'ACTIVE' | 'EMPTY';

export function createAffiliatesManagementScenarioHandler(
  endpoint: string,
  resolveData: (scenario: AffiliatesManagementDataScenario, request: Request) => unknown,
) {
  return http.all(endpoint.startsWith('/') ? `*${endpoint}` : endpoint, ({ request }) => {
    const rawScenario = new URL(request.url).searchParams.get('__mockScenario');
    if (!rawScenario) return undefined;

    const scenario = rawScenario.toUpperCase() as AffiliatesManagementScenarioName;
    switch (scenario) {
      case 'ACTIVE':
      case 'EMPTY':
        return HttpResponse.json({
          success: true,
          message: scenario === 'EMPTY' ? 'Empty scenario' : 'Active scenario',
          data: resolveData(scenario, request),
          requestId: crypto.randomUUID(),
        });
      case 'SERVER_500':
        return HttpResponse.json({
          success: false,
          message: 'Simulated server failure.',
          data: null,
          error: 'Internal Server Error',
          errorCode: 'INTERNAL_SERVER_ERROR',
          statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
          requestId: crypto.randomUUID(),
        }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
      case 'TIMEOUT':
        return HttpResponse.error();
      case 'UNAUTHORIZED':
        return HttpResponse.json({
          success: false,
          message: 'Authentication is required for this scenario.',
          data: null,
          error: 'Unauthorized',
          errorCode: 'UNAUTHORIZED',
          statusCode: StatusCodes.UNAUTHORIZED,
          requestId: crypto.randomUUID(),
        }, { status: StatusCodes.UNAUTHORIZED });
      default:
        return HttpResponse.json({
          success: false,
          message: 'Unknown mock scenario.',
          data: null,
          error: 'Bad Request',
          errorCode: 'VALIDATION_ERROR',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        }, { status: StatusCodes.BAD_REQUEST });
    }
  });
}

/** Produces an empty-list scenario while preserving fixture-defined field names and object shape. */
export function createAffiliatesManagementEmptyScenarioData<T>(fixture: T): T {
  if (Array.isArray(fixture)) return [] as unknown as T;
  if (fixture === null || typeof fixture !== 'object') return fixture;
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fixture as Record<string, unknown>)) {
    if (Array.isArray(value)) {
      result[key] = [];
    } else if (typeof value === 'number' && /(?:count|total|amount|revenue|mrr|arr|arpu|score|members|staff|pending|overdue|trial|active|delta|percent|limit)/i.test(key)) {
      result[key] = 0;
    } else if (value !== null && typeof value === 'object') {
      result[key] = createAffiliatesManagementEmptyScenarioData(value);
    } else {
      result[key] = value;
    }
  }
  return result as unknown as T;
}
