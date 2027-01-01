import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_order_management/config/manager_sales_billing_store_order_management.url_config';
import { MOCK_ORDERS } from '@/app/frontend_manager/manager_sales_billing/store_order_management/mocks/fixtures/ManagerStoreOrderManagementMockData';
import { MANAGERSTOREORDERMANAGEMENT_MOCK_SCENARIOS, type ManagerStoreOrderManagementMockScenario } from '@/app/frontend_manager/manager_sales_billing/store_order_management/mocks/scenarios/ManagerStoreOrderManagementMockScenarios';
import type { Order } from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';

let mockOrders: Order[] = structuredClone(MOCK_ORDERS);
const scenarioAttempts = new Map<string, number>();

export function resetManagerStoreOrderManagementMockState(): void {
  mockOrders = structuredClone(MOCK_ORDERS);
  scenarioAttempts.clear();
}

function positiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function failure(message: string, errorCode: string, statusCode: number): Response {
  return HttpResponse.json({ success: false as const, message, data: null, errorCode, statusCode, requestId: crypto.randomUUID() }, { status: statusCode });
}

/** Read-only order list handler mirroring BE filters, PaginationMeta, structuredClone & 8-state scenarios. */
export const managerStoreHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    const rawScenario = url.searchParams.get('scenario')?.toUpperCase();
    if (rawScenario && Object.hasOwn(MANAGERSTOREORDERMANAGEMENT_MOCK_SCENARIOS, rawScenario)) {
      const scenario = rawScenario as ManagerStoreOrderManagementMockScenario;
      if (scenario === 'EMPTY') return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Orders fetched', data: { orders: [], total: 0 }, meta: buildMeta(0, page, limit) });
      if (scenario === 'SERVER_500') return failure('Simulated server failure', 'STORE.ORDER.QUERY_FAILED', StatusCodes.INTERNAL_SERVER_ERROR);
      if (scenario === 'TIMEOUT') return failure('Simulated request timeout', 'REQUEST_TIMEOUT', StatusCodes.REQUEST_TIMEOUT);
      if (scenario === 'UNAUTHORIZED') return failure('Authentication is required', 'STORE.AUTH.UNAUTHENTICATED', StatusCodes.UNAUTHORIZED);
      if (scenario === 'INVALID') return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Invalid payload', data: { invalid: true } });
      if (scenario === 'CANCELLED') {
        return new Promise<Response>((_resolve, reject) => {
          const abort = () => reject(new DOMException('Request cancelled by MSW scenario', 'AbortError'));
          if (request.signal.aborted) { abort(); return; }
          request.signal.addEventListener('abort', abort, { once: true });
        });
      }
      if (scenario === 'RETRY') {
        const key = `${request.method}:${url.pathname}`;
        const attempt = (scenarioAttempts.get(key) ?? 0) + 1;
        scenarioAttempts.set(key, attempt);
        if (attempt === 1) return failure('Temporary failure', 'SERVICE_UNAVAILABLE', StatusCodes.SERVICE_UNAVAILABLE);
      }
    }

    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const method = (url.searchParams.get('method') ?? 'ALL').toUpperCase();
    const status = (url.searchParams.get('status') ?? 'ALL').toUpperCase();
    const startDate = url.searchParams.get('startDate') ?? '';
    const endDate = url.searchParams.get('endDate') ?? '';
    const sortOrder = url.searchParams.get('sortOrder')?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const filtered = structuredClone(mockOrders).filter((order) => {
      const matchesSearch = !search || order.id.toLowerCase().includes(search) || order.items?.some((item) => item.product.name.toLowerCase().includes(search));
      const matchesMethod = !method || method === 'ALL' || order.method.toUpperCase() === method;
      const matchesStatus = !status || status === 'ALL' || order.status.toUpperCase() === status;
      const matchesStart = !startDate || order.createdAt.slice(0, 10) >= startDate;
      const matchesEnd = !endDate || order.createdAt.slice(0, 10) <= endDate;
      return matchesSearch && matchesMethod && matchesStatus && matchesStart && matchesEnd;
    });
    const sorted = [...filtered].sort((a, b) => {
      const comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortOrder === 'ASC' ? comparison : -comparison;
    });
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Orders fetched',
      data: { orders: sorted.slice(start, start + limit), total: filtered.length },
      meta: buildMeta(filtered.length, page, limit),
    });
  }),
];
