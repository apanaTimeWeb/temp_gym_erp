import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';
import { MANAGER_STORE_PRODUCTS_STATUS_VALUES } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products.constants';
import { STORE_RETURN_NONE_STATUS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_shared.constants';
import { MOCK_ORDERS, MOCK_PRODUCTS } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/fixtures/ManagerStorePointOfSaleMockData';
import type { Order, Product } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';
import { resolveManagerStorePointOfSaleMockScenario } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/scenarios/ManagerStorePointOfSaleMockScenarios';

let mockProducts: Product[] = structuredClone(MOCK_PRODUCTS);
let mockOrders: Order[] = structuredClone(MOCK_ORDERS);
let mockOrderIdCounter = 1000;
const idempotentOrders = new Map<string, { fingerprint: string; response: Order }>();

export function resetManagerStorePointOfSaleMockState(): void {
  mockProducts = structuredClone(MOCK_PRODUCTS);
  mockOrders = structuredClone(MOCK_ORDERS);
  mockOrderIdCounter = 1000;
  idempotentOrders.clear();
}

function positiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function fail(message: string, errorCode: string, statusCode: number): Response {
  return HttpResponse.json({ success: false, message, data: null, errorCode, statusCode, requestId: crypto.randomUUID() }, { status: statusCode });
}

/** POS contract: product reads plus atomic idempotent order creation (201, PAID, X-Cache replay header). */
export const managerStoreHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 12), 100);
    const scenario = resolveManagerStorePointOfSaleMockScenario(request.headers.get('x-manager-mock-scenario'));
    if (scenario.kind === 'server-error') return fail('Mock server error', 'MOCK_SERVER_ERROR', StatusCodes.INTERNAL_SERVER_ERROR);
    if (scenario.kind === 'network-timeout') return fail('Request timeout', 'REQUEST_TIMEOUT', StatusCodes.REQUEST_TIMEOUT);
    if (scenario.kind === 'unauthorized') return fail('Unauthorized', 'STORE.POS.UNAUTHENTICATED', StatusCodes.UNAUTHORIZED);
    if (scenario.kind === 'invalid-payload') return HttpResponse.json({ success: true, message: 'Invalid payload', data: { invalid: true }, requestId: crypto.randomUUID() });
    if (scenario.kind === 'cancelled-request') {
      return new Promise<Response>((_resolve, reject) => {
        const abort = () => reject(new DOMException('Request cancelled by MSW scenario', 'AbortError'));
        if (request.signal.aborted) { abort(); return; }
        request.signal.addEventListener('abort', abort, { once: true });
      });
    }
    if (scenario.kind === 'empty') return HttpResponse.json({ success: true, message: 'Products fetched', data: { products: [], total: 0 }, meta: buildMeta(0, page, limit), requestId: crypto.randomUUID() });

    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const category = url.searchParams.get('category') ?? 'ALL';
    const stock = url.searchParams.get('stock') ?? 'ALL';
    const filtered = structuredClone(mockProducts).filter((product) => (!search || `${product.name} ${product.category}`.toLowerCase().includes(search)) && (category === 'ALL' || product.category === category) && (stock === 'ALL' || (stock === 'IN_STOCK' ? product.stock > 0 : product.stock <= 0)));
    const start = (page - 1) * limit;
    return HttpResponse.json({ success: true, message: 'Products fetched', data: { products: filtered.slice(start, start + limit), total: filtered.length }, meta: buildMeta(filtered.length, page, limit), requestId: crypto.randomUUID() });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE), async ({ request }) => {
    const scenario = resolveManagerStorePointOfSaleMockScenario(request.headers.get('x-manager-mock-scenario'));
    if (scenario.kind === 'server-error') return fail('Mock server error', 'STORE.POS.CHECKOUT_FAILED', StatusCodes.INTERNAL_SERVER_ERROR);
    if (scenario.kind === 'network-timeout') return fail('Request timeout', 'REQUEST_TIMEOUT', StatusCodes.REQUEST_TIMEOUT);
    if (scenario.kind === 'unauthorized') return fail('Unauthorized', 'STORE.POS.UNAUTHENTICATED', StatusCodes.UNAUTHORIZED);
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey?.trim()) return fail('Idempotency-Key is required', 'IDEMPOTENCY_KEY_REQUIRED', StatusCodes.BAD_REQUEST);

    let body: { items?: { productId: string; qty: number; price?: number }[]; method?: string; notes?: string; customerName?: string; total?: number; status?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return fail('Malformed JSON payload', 'STORE.POS.INVALID_ORDER', StatusCodes.BAD_REQUEST);
    }
    if (!body || typeof body !== 'object') return fail('Invalid order payload', 'STORE.POS.INVALID_ORDER', StatusCodes.BAD_REQUEST);

    const fingerprint = JSON.stringify({ items: body.items, method: body.method, notes: body.notes, customerName: body.customerName });
    const prior = idempotentOrders.get(idempotencyKey);
    if (prior) {
      if (prior.fingerprint !== fingerprint) return fail('Idempotency key was reused with a different order payload', 'IDEMPOTENCY_CONFLICT', StatusCodes.CONFLICT);
      return HttpResponse.json({ success: true, message: 'Order already created', data: structuredClone(prior.response), requestId: crypto.randomUUID() }, { status: StatusCodes.CREATED, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || typeof body.method !== 'string' || !body.method.trim()) return fail('Order items and payment method are required', 'STORE.POS.INVALID_ORDER', StatusCodes.BAD_REQUEST);

    const quantities = new Map<string, number>();
    for (const item of body.items) {
      if (!item || typeof item.productId !== 'string' || !Number.isSafeInteger(item.qty) || item.qty <= 0) return fail('Order items contain an invalid product or quantity', 'STORE.POS.INVALID_ORDER', StatusCodes.BAD_REQUEST);
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.qty);
    }
    const resolved: { product: Product; qty: number }[] = [];
    for (const [productId, qty] of quantities) {
      const product = mockProducts.find((candidate) => candidate.id === productId && candidate.isActive);
      if (!product) return fail('A selected product is unavailable', 'STORE.POS.PRODUCT_UNAVAILABLE', StatusCodes.NOT_FOUND);
      if (product.stock < qty) return fail(`Insufficient stock for ${product.name}`, 'STORE.POS.INSUFFICIENT_STOCK', StatusCodes.CONFLICT);
      resolved.push({ product, qty });
    }
    const items = resolved.map(({ product, qty }, index) => ({ id: `item-${mockOrderIdCounter}-${index}`, qty, price: product.price, product: { name: product.name, unit: product.unit } }));
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (!Number.isSafeInteger(total) || total < 0) return fail('Calculated order total is invalid', 'STORE.POS.INVALID_TOTAL', StatusCodes.BAD_REQUEST);
    for (const { product, qty } of resolved) product.stock -= qty;
    const id = `ord-${mockOrderIdCounter++}`;
    const order: Order = { id, orderNumber: `POS-20261229-${id.toUpperCase()}`, currency: 'INR', total, method: body.method.toUpperCase(), status: MANAGER_STORE_PRODUCTS_STATUS_VALUES.PAID, notes: body.notes, createdAt: new Date().toISOString(), returnStatus: STORE_RETURN_NONE_STATUS, items };
    mockOrders = [order, ...mockOrders];
    idempotentOrders.set(idempotencyKey, { fingerprint, response: structuredClone(order) });
    return HttpResponse.json({ success: true, message: 'Order created', data: structuredClone(order), requestId: crypto.randomUUID() }, { status: StatusCodes.CREATED });
  }),
];
