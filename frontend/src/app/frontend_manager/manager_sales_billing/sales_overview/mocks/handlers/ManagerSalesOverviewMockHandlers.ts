import { MANAGER_SALES_OVERVIEW_API } from '@/app/frontend_manager/manager_sales_billing/sales_overview/config/manager_sales_overview.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MOCK_SALES_OVERVIEW, MOCK_MEMBERSHIP_REPORT, MOCK_PENDING_PAYMENTS, MOCK_ALL_MEMBERSHIPS } from '@/app/frontend_manager/manager_sales_billing/sales_overview/mocks/fixtures/ManagerSalesOverviewMockData';
import { MANAGERSALESOVERVIEW_MOCK_SCENARIOS, type ManagerSalesOverviewMockScenario } from '@/app/frontend_manager/manager_sales_billing/sales_overview/mocks/scenarios/ManagerSalesOverviewMockScenarios';
import type { MembershipTotals } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';

const scenarioAttempts = new Map<string, number>();

function nextRequestId(): string { return crypto.randomUUID(); }

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function success(data: unknown, message: string, meta?: ReturnType<typeof buildMeta>): Response {
  return HttpResponse.json({ success: true as const, message, data, ...(meta ? { meta } : {}), requestId: nextRequestId() });
}

function failure(message: string, errorCode: string, statusCode: number): Response {
  return HttpResponse.json({ success: false as const, message, data: null, errorCode, statusCode, requestId: nextRequestId() }, { status: statusCode });
}

function positiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/** Runs named catalog scenarios at the mock transport boundary. CANCELLED follows the request AbortSignal. */
async function scenarioResponse(request: Request, activeData: unknown, emptyData: unknown, meta?: ReturnType<typeof buildMeta>, emptyMeta?: ReturnType<typeof buildMeta>): Promise<Response | undefined> {
  const url = new URL(request.url);
  const rawScenario = url.searchParams.get('scenario')?.toUpperCase();
  if (!rawScenario || !Object.hasOwn(MANAGERSALESOVERVIEW_MOCK_SCENARIOS, rawScenario)) return undefined;
  const scenario = rawScenario as ManagerSalesOverviewMockScenario;
  if (scenario === 'ACTIVE') return success(activeData, 'Sales data fetched', meta);
  if (scenario === 'EMPTY') return success(emptyData, 'Empty result', emptyMeta);
  if (scenario === 'SERVER_500') return failure('Simulated server failure', 'INTERNAL_SERVER_ERROR', StatusCodes.INTERNAL_SERVER_ERROR);
  if (scenario === 'TIMEOUT') return failure('Simulated request timeout', 'REQUEST_TIMEOUT', StatusCodes.REQUEST_TIMEOUT);
  if (scenario === 'UNAUTHORIZED') return failure('Authentication is required', 'UNAUTHORIZED', StatusCodes.UNAUTHORIZED);
  if (scenario === 'INVALID') return success({ invalid: true }, 'Simulated invalid payload');
  if (scenario === 'CANCELLED') {
    return new Promise<Response>((_resolve, reject) => {
      const rejectAsCancelled = () => reject(new DOMException('Request cancelled by the active MSW scenario', 'AbortError'));
      if (request.signal.aborted) { rejectAsCancelled(); return; }
      request.signal.addEventListener('abort', rejectAsCancelled, { once: true });
    });
  }
  const attemptKey = `${request.method}:${url.pathname}`;
  const nextAttempt = (scenarioAttempts.get(attemptKey) ?? 0) + 1;
  scenarioAttempts.set(attemptKey, nextAttempt);
  if (nextAttempt === 1) return failure('Temporary service unavailable; retry the request', 'SERVICE_UNAVAILABLE', StatusCodes.SERVICE_UNAVAILABLE);
  return success(activeData, 'Sales data fetched after retry', meta);
}

export function resetManagerSalesOverviewMockScenarioState(): void { scenarioAttempts.clear(); }

function calculateMembershipTotals(items: typeof MOCK_MEMBERSHIP_REPORT): MembershipTotals {
  return {
    activeCount: items.reduce((sum, item) => sum + (item.activeMembers ?? 0), 0),
    revenue: items.reduce((sum, item) => sum + (item.revenue ?? item.received ?? 0), 0),
    totalReceivable: items.reduce((sum, item) => sum + (item.receivable ?? 0), 0),
    totalReceived: items.reduce((sum, item) => sum + (item.received ?? 0), 0),
    remaining: items.reduce((sum, item) => sum + (item.remaining ?? 0), 0),
    refunds: items.reduce((sum, item) => sum + (item.refund ?? 0), 0),
  };
}

export const managerSalesHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.OVERVIEW), async ({ request }) => {
    const activeData = { monthlyRevenue: structuredClone(MOCK_SALES_OVERVIEW) };
    const response = await scenarioResponse(request, activeData, { monthlyRevenue: [] });
    if (response) return response;
    return success(activeData, 'Overview fetched');
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.MEMBERSHIP_REPORT), async ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    const filtered = structuredClone(MOCK_MEMBERSHIP_REPORT).filter((item) => !search || [item.name, item.plan].some((value) => value?.toLowerCase().includes(search)));
    const startIndex = (page - 1) * limit;
    const data = { report: filtered.slice(startIndex, startIndex + limit), totals: calculateMembershipTotals(filtered), total: filtered.length, page, limit };
    const meta = buildMeta(filtered.length, page, limit);
    const emptyData = { report: [], totals: calculateMembershipTotals([]), total: 0, page, limit };
    const response = await scenarioResponse(request, data, emptyData, meta, buildMeta(0, page, limit));
    if (response) return response;
    return success(data, 'Report fetched', meta);
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.PENDING_PAYMENTS), async ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    const filtered = structuredClone(MOCK_PENDING_PAYMENTS).filter((member) => !search || member.name?.toLowerCase().includes(search) || member.phone?.includes(search) || member.email?.toLowerCase().includes(search) || member.plan?.toLowerCase().includes(search));
    const startIndex = (page - 1) * limit;
    const data = { members: filtered.slice(startIndex, startIndex + limit), total: filtered.reduce((sum, item) => sum + (item.pendingAmount ?? 0), 0), totalCount: filtered.length, page, limit };
    const meta = buildMeta(filtered.length, page, limit);
    const emptyData = { members: [], total: 0, totalCount: 0, page, limit };
    const response = await scenarioResponse(request, data, emptyData, meta, buildMeta(0, page, limit));
    if (response) return response;
    return success(data, 'Pending payments fetched', meta);
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_SALES_OVERVIEW_API.ALL_MEMBERSHIPS), async ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const filter = (url.searchParams.get('membershipFilter') ?? '').trim().toLowerCase().replaceAll(' ', '-');
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    const now = Date.now();
    const filtered = structuredClone(MOCK_ALL_MEMBERSHIPS).filter((member) => {
      if (filter === 'active' && (member.status !== 'ACTIVE' || Date.parse(member.expiryDate) < now)) return false;
      if (filter === 'expired' && Date.parse(member.expiryDate) >= now) return false;
      if (filter === 'expiring-soon') {
        const daysLeft = Math.floor((Date.parse(member.expiryDate) - now) / 86400000);
        if (daysLeft < 0 || daysLeft > 7) return false;
      }
      return !search || [member.name, member.phone, member.email, member.plan?.name].some((value) => value?.toLowerCase().includes(search));
    });
    const startIndex = (page - 1) * limit;
    const data = { members: filtered.slice(startIndex, startIndex + limit), total: filtered.length, page, limit };
    const meta = buildMeta(filtered.length, page, limit);
    const emptyData = { members: [], total: 0, page, limit };
    const response = await scenarioResponse(request, data, emptyData, meta, buildMeta(0, page, limit));
    if (response) return response;
    return success(data, 'All memberships fetched', meta);
  }),
];
