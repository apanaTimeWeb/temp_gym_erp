/**
 * Module-owned MSW scenario overrides for global_audit_overview.
 * ACTIVE and EMPTY payloads are supplied by the owning module's own fixtures;
 * this file deliberately does not invent business response fields.
 */
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type GlobalAuditOverviewScenarioName = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';
export type GlobalAuditOverviewDataScenario = 'ACTIVE' | 'EMPTY';

export function createGlobalAuditOverviewScenarioHandler(
  endpoint: string,
  resolveData: (scenario: GlobalAuditOverviewDataScenario, request: Request) => unknown,
) {
  return http.all(endpoint.startsWith('/') ? `*${endpoint}` : endpoint, ({ request }) => {
    const rawScenario = new URL(request.url).searchParams.get('__mockScenario');
    if (!rawScenario) return undefined;

    const scenario = rawScenario.toUpperCase() as GlobalAuditOverviewScenarioName;
    switch (scenario) {
      case 'ACTIVE':
      case 'EMPTY': {
        const resolved = resolveData(scenario, request);
        const rows = Array.isArray(resolved) ? resolved : [];
        const url = new URL(request.url);
        const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 20, 1), 100);
        const requestedPage = Math.max(Number(url.searchParams.get('page')) || 1, 1);
        const total = rows.length;
        const totalPages = Math.max(Math.ceil(total / limit), 1);
        const page = Math.min(requestedPage, totalPages);
        const data = rows.slice((page - 1) * limit, page * limit);
        return HttpResponse.json({
          success: true,
          message: scenario === 'EMPTY' ? 'Empty scenario' : 'Active scenario',
          data,
          meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
          requestId: crypto.randomUUID(),
        });
      }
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
export function createGlobalAuditOverviewEmptyScenarioData<T>(fixture: T): T {
  if (Array.isArray(fixture)) return [] as unknown as T;
  if (fixture === null || typeof fixture !== 'object') return fixture;
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fixture as Record<string, unknown>)) {
    if (Array.isArray(value)) {
      result[key] = [];
    } else if (typeof value === 'number' && /(?:count|total|amount|revenue|mrr|arr|arpu|score|members|staff|pending|overdue|trial|active|delta|percent|limit)/i.test(key)) {
      result[key] = 0;
    } else if (value !== null && typeof value === 'object') {
      result[key] = createGlobalAuditOverviewEmptyScenarioData(value);
    } else {
      result[key] = value;
    }
  }
  return result as unknown as T;
}
