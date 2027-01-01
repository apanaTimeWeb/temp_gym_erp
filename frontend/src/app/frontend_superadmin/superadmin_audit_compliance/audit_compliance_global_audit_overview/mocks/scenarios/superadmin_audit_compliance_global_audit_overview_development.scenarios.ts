/** Leaf-owned browser scenarios; resolves original local handlers without making network requests. */
import { StatusCodes } from 'http-status-codes';
import { delay, getResponse, http, HttpResponse, matchRequestUrl } from 'msw';
import { superadminGlobalAuditHandlers as superadminGlobalAuditHandlers } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/mocks/handlers/SuperadminAuditComplianceGlobalAuditOverviewMockHandlers';
export type SuperadminAuditComplianceGlobalAuditOverviewDevelopmentScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';
export const SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT_OVERVIEW_DEVELOPMENT_SCENARIOS = ['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED'] as const;
/** Clear response collections and derived counts while preserving singleton identity, dates and pagination constraints. */
function emptyData(value: unknown, key = ''): unknown {
 if (Array.isArray(value)) return [];
 if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, emptyData(item, name)]));
 if (typeof value === 'number' && /^(total|totalPages|.*Count|.*Revenue|.*Amount|.*Members|pending|overdue|registered|missing|mrr|arr)$/i.test(key)) return 0;
 return value;
}
export function createSuperadminAuditComplianceGlobalAuditOverviewDevelopmentHandler(getScenario: () => SuperadminAuditComplianceGlobalAuditOverviewDevelopmentScenario) {
 return http.all('*', async ({ request }) => {
  const scenario = getScenario();
  // Unrelated framework resources are outside the feature network contract.
  const matches = superadminGlobalAuditHandlers.some(handler => (typeof handler.info.path === 'string' || handler.info.path instanceof RegExp) && matchRequestUrl(new URL(request.url), handler.info.path, new URL(request.url).origin).matches && (handler.info.method === 'ALL' || handler.info.method === request.method));
  if (!matches) return undefined;
  if (scenario === 'TIMEOUT') await delay(15000);
  if (scenario === 'SERVER_500' || scenario === 'UNAUTHORIZED') {
   const status = scenario === 'UNAUTHORIZED' ? StatusCodes.UNAUTHORIZED : StatusCodes.INTERNAL_SERVER_ERROR;
   return HttpResponse.json({ success: false, message: status === StatusCodes.UNAUTHORIZED ? 'Authentication required.' : 'Simulated server failure.', data: null, error: status === StatusCodes.UNAUTHORIZED ? 'Unauthorized' : 'Internal Server Error', errorCode: status === StatusCodes.UNAUTHORIZED ? 'UNAUTHORIZED' : 'INTERNAL_SERVER_ERROR', statusCode: status, requestId: crypto.randomUUID() }, { status });
  }
  const response = await getResponse(superadminGlobalAuditHandlers, request);
  if (!response || scenario !== 'EMPTY' || request.method !== 'GET' || !response.ok) return response;
  if (!response.headers.get('content-type')?.includes('json')) return response;
  const body: unknown = await response.clone().json();
  if (!body || typeof body !== 'object' || !('data' in body)) return response;
  const envelope = body as Record<string, unknown>;
  return HttpResponse.json({ ...envelope, data: emptyData(envelope.data), ...(envelope.meta ? { meta: { ...(envelope.meta as Record<string, unknown>), total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } } : {}) });
 });
}
