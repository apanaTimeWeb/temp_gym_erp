// RESPONSIBILITY: Provides MSW mock HTTP handlers with idempotency replay semantics for membership_lifecycle tests.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_MEMBERSHIP_LIFECYCLE_API } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/config/manager_membership_lifecycle.url_config';



import { MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/constants/manager_membership_lifecycle.constants';
import { MOCK_PLANS_MEMBERSHIP_OVERVIEW } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/fixtures/ManagerMembershipLifecycleMembershipMockData';
import { MOCK_PLANS } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/fixtures/ManagerMembershipLifecycleMockData';
import type { Plan } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle.types';


let mockPlans = structuredClone(MOCK_PLANS);
let mockMembershipOverview = structuredClone(MOCK_PLANS_MEMBERSHIP_OVERVIEW);

let mockChangeRequestIdCounter = 1000;
let mockPlanIdCounter = 1000;
const idempotencyLedger = new Map<string, { fingerprint: string; body: Record<string, unknown>; status: number }>();

async function safeParseJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json() as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function invalidJsonResponse() {
  return HttpResponse.json(
    { success: false, message: 'Request body must be a valid JSON object', data: null, errorCode: 'MEMBERSHIP.PAYLOAD.INVALID_JSON', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() },
    { status: StatusCodes.BAD_REQUEST },
  );
}

function buildMockPaginationMeta(total: number, page: number, limit: number) {
  const safeTotal = Math.max(0, Math.trunc(total));
  const safePage = Math.max(1, Math.trunc(page));
  const safeLimit = Math.max(1, Math.trunc(limit));
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safeLimit);
  return { total: safeTotal, page: safePage, limit: safeLimit, totalPages, hasNextPage: totalPages > 0 && safePage < totalPages, hasPrevPage: totalPages > 0 && safePage > 1 };
}

function beginIdempotency(request: Request, payload: unknown) {
  const key = request.headers.get('Idempotency-Key');
  if (!key) return { scope: '', fingerprint: '', response: HttpResponse.json({ success: false, message: 'Idempotency-Key is required', data: null, errorCode: 'IDEMPOTENCY_KEY_REQUIRED', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() }, { status: StatusCodes.BAD_REQUEST }) };
  const scope = `${request.method}:${new URL(request.url).pathname}:${key}`;
  const fingerprint = JSON.stringify(payload);
  const prior = idempotencyLedger.get(scope);
  if (prior) return { scope, fingerprint, response: prior.fingerprint === fingerprint ? HttpResponse.json(prior.body, { status: prior.status, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } }) : HttpResponse.json({ success: false, message: 'Idempotency key was reused with a different payload', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() }, { status: StatusCodes.CONFLICT }) };
  return { scope, fingerprint, response: null };
}
function rememberIdempotency(scope: string, fingerprint: string, body: Record<string, unknown>, status = 200) { idempotencyLedger.set(scope, { fingerprint, body, status }); }
/**
 * @description Provides the ManagerMembershipLifecycleMockHandlers implementation for the plans module.
 * @dependencies Module-local contracts and approved host infrastructure only (no cross-submodule imports).
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export function resetManagerMembershipLifecycleMockState(): void {
  mockPlans = structuredClone(MOCK_PLANS);
  mockMembershipOverview = structuredClone(MOCK_PLANS_MEMBERSHIP_OVERVIEW);
  mockChangeRequestIdCounter = 1000;
  mockPlanIdCounter = 1000;
  idempotencyLedger.clear();
}

export const managerPlansHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.MEMBERSHIP_OVERVIEW), () =>
    HttpResponse.json({ success: true, message: 'Membership overview fetched', data: mockMembershipOverview, requestId: crypto.randomUUID() })
  ),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.MEMBERSHIP_ACTIVATE), async ({ request }) => {
    const rawBody = await safeParseJsonObject(request);
    if (!rawBody) return invalidJsonResponse();
    const body = rawBody as { memberId: string; planId: string; startDate: string };
    const idem = beginIdempotency(request, body); if (idem.response) return idem.response;
    if (!mockMembershipOverview.memberOptions.some((member) => member.id === body.memberId) || !mockPlans.some((plan) => plan.id === body.planId)) return HttpResponse.json({ success: false, message: 'Membership or plan not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    mockMembershipOverview = { ...mockMembershipOverview, memberOptions: mockMembershipOverview.memberOptions.map((member) => member.id === body.memberId ? { ...member, planId: body.planId, status: MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.ACTIVE, expiryDate: body.startDate } : member) };
    const result = { success: true, message: 'Membership activated successfully', data: {}, requestId: crypto.randomUUID() }; rememberIdempotency(idem.scope, idem.fingerprint, result); return HttpResponse.json(result);
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.MEMBERSHIP_RENEW), async ({ request }) => {
    const rawBody = await safeParseJsonObject(request);
    if (!rawBody) return invalidJsonResponse();
    const body = rawBody as { memberId: string; planId: string; newExpiryDate: string };
    const idem = beginIdempotency(request, body); if (idem.response) return idem.response;
    const update = (member: typeof mockMembershipOverview.memberOptions[number]) => member.id === body.memberId ? { ...member, planId: body.planId, expiryDate: body.newExpiryDate, status: MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.ACTIVE } : member;
    mockMembershipOverview = { memberOptions: mockMembershipOverview.memberOptions.map(update), renewalCandidates: mockMembershipOverview.renewalCandidates.map(update) };
    const result = { success: true, message: 'Membership renewed successfully', data: {}, requestId: crypto.randomUUID() }; rememberIdempotency(idem.scope, idem.fingerprint, result); return HttpResponse.json(result);
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.MEMBERSHIP_FREEZE), async ({ request }) => {
    const rawBody = await safeParseJsonObject(request);
    if (!rawBody) return invalidJsonResponse();
    const body = rawBody as { memberId: string; freezeFrom: string; freezeUntil: string };
    const idem = beginIdempotency(request, body); if (idem.response) return idem.response;
    if (!mockMembershipOverview.memberOptions.some((member) => member.id === body.memberId) || !Number.isFinite(Date.parse(body.freezeFrom)) || !Number.isFinite(Date.parse(body.freezeUntil)) || body.freezeUntil < body.freezeFrom) return HttpResponse.json({ success: false, message: 'Invalid membership freeze request', data: null, errorCode: 'INVALID_FREEZE', statusCode: StatusCodes.BAD_REQUEST, requestId: crypto.randomUUID() }, { status: StatusCodes.BAD_REQUEST });
    mockMembershipOverview = { ...mockMembershipOverview, memberOptions: mockMembershipOverview.memberOptions.map((member) => member.id === body.memberId ? { ...member, status: MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.FROZEN, expiryDate: body.freezeUntil } : member) };
    const result = { success: true, message: 'Membership freeze applied successfully', data: {}, requestId: crypto.randomUUID() }; rememberIdempotency(idem.scope, idem.fingerprint, result); return HttpResponse.json(result);
  }),
  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.CHANGE_REQUESTS), async ({ request }) => {
    const body = await safeParseJsonObject(request);
    if (!body) return invalidJsonResponse();
    const idem = beginIdempotency(request, body); if (idem.response) return idem.response;
    const result = { success: true, message: 'Plan change request submitted', data: { requestId: `change-${mockChangeRequestIdCounter++}`, status: MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.PENDING }, requestId: crypto.randomUUID() };
    rememberIdempotency(idem.scope, idem.fingerprint, result, StatusCodes.CREATED);
    return HttpResponse.json(result, { status: StatusCodes.CREATED });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const tier = (url.searchParams.get('tier') || '').trim();
    const status = (url.searchParams.get('status') || '').trim().toUpperCase();
    const filtered = mockPlans.filter((plan) => {
      const matchesSearch = !search || plan.name.toLowerCase().includes(search) || plan.tier.toLowerCase().includes(search);
      const matchesTier = !tier || tier.toUpperCase() === 'ALL' || plan.tier.toUpperCase() === tier.toUpperCase();
      const matchesStatus = !status || status === MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.ALL || (status === MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_VALUES.ACTIVE ? plan.isActive : !plan.isActive);
      return matchesSearch && matchesTier && matchesStatus;
    });
    const requestedPage = Number(url.searchParams.get('page') || '1');
    const requestedLimit = Number(url.searchParams.get('limit') || '10');
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 && requestedLimit <= 100 ? requestedLimit : 10;
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: { plans: filtered.slice(start, start + limit), total: filtered.length },
      meta: buildMockPaginationMeta(filtered.length, page, limit),
      requestId: crypto.randomUUID(),
    });
  }),

  http.get(ManagerInfrastructureMockApiUrl(`${MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE}/:id`), ({ params }) => {
    const plan = mockPlans.find(p => p.id === params.id);
    if (!plan) return HttpResponse.json({ success: false, message: 'Plan not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    return HttpResponse.json({ success: true, message: 'Success', data: plan, requestId: crypto.randomUUID() });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE), async ({ request }) => {
    const rawBody = await safeParseJsonObject(request);
    if (!rawBody) return invalidJsonResponse();
    const body = rawBody as Partial<Plan>;
    const idem = beginIdempotency(request, body); if (idem.response) return idem.response;
    const newPlan = { ...structuredClone(mockPlans[0] ?? MOCK_PLANS[0]), ...body, id: `plan-${mockPlanIdCounter++}` } as Plan;
    mockPlans = [newPlan, ...mockPlans];
    const result = { success: true, message: 'Created', data: newPlan, requestId: crypto.randomUUID() };
    rememberIdempotency(idem.scope, idem.fingerprint, result, StatusCodes.CREATED);
    return HttpResponse.json(result, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE}/:id`), async ({ request, params }) => {
    const rawBody = await safeParseJsonObject(request);
    if (!rawBody) return invalidJsonResponse();
    const body = rawBody as Partial<Plan>;
    const idem = beginIdempotency(request, { id: params.id, body }); if (idem.response) return idem.response;
    const idx = mockPlans.findIndex(p => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ success: false, message: 'Not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    mockPlans[idx] = { ...mockPlans[idx], ...body } as Plan;
    const result = { success: true, message: 'Updated', data: mockPlans[idx], requestId: crypto.randomUUID() }; rememberIdempotency(idem.scope, idem.fingerprint, result); return HttpResponse.json(result);
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE}/:id`), ({ params, request }) => {
    const idem = beginIdempotency(request, { id: params.id }); if (idem.response) return idem.response;
    const exists = mockPlans.some((plan) => plan.id === params.id);
    if (!exists) return HttpResponse.json({ success: false, message: 'Plan not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: crypto.randomUUID() }, { status: StatusCodes.NOT_FOUND });
    mockPlans = mockPlans.filter(p => p.id !== params.id);
    const result = { success: true, message: 'Removed', data: { id: params.id }, requestId: crypto.randomUUID() }; rememberIdempotency(idem.scope, idem.fingerprint, result); return HttpResponse.json(result);
  }),
];
