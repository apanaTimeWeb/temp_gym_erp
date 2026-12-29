import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/config/manager_sales_billing_store_products_catalog.url_config';
import { MOCK_ORDERS, MOCK_PRODUCTS } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/mocks/fixtures/ManagerStoreProductsCatalogMockData';
import type { Product } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_sales_billing_store_products_catalog.types';

let mockProducts = structuredClone(MOCK_PRODUCTS);
let mockOrders = structuredClone(MOCK_ORDERS);
let mockProductIdCounter = 1000;
const idempotentProductMutations = new Map<string, { fingerprint: string; status: number; body: Record<string, unknown> }>();
const requestId = () => crypto.randomUUID();

export function resetManagerStoreProductsCatalogMockState(): void {
  mockProducts = structuredClone(MOCK_PRODUCTS);
  mockOrders = structuredClone(MOCK_ORDERS);
  mockProductIdCounter = 1000;
  idempotentProductMutations.clear();
}

function positiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function buildMeta(total: number, page: number, limit: number) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

function buildSummary() {
  const settledOrders = mockOrders.filter((order) => order.status === 'PAID' || order.status === 'COMPLETED');
  return {
    totalProducts: mockProducts.length,
    totalOrders: settledOrders.length,
    totalRevenue: settledOrders.reduce((sum, order) => sum + order.total, 0),
    lowStockProducts: structuredClone(mockProducts.filter((product) => product.stock <= (product.reorderThreshold ?? 0))),
    currency: 'INR',
  };
}

/** Module-owned MSW handlers matching BE 201/IDEMPOTENCY_HIT/400/404/409, structuredClone & PaginationMeta contracts. */
export const managerStoreHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const category = url.searchParams.get('category') ?? 'ALL';
    const stock = (url.searchParams.get('stock') ?? 'ALL').toUpperCase();
    const sortBy = url.searchParams.get('sortBy') ?? '';
    const sortOrder = url.searchParams.get('sortOrder')?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const page = positiveInteger(url.searchParams.get('page'), 1);
    const limit = Math.min(positiveInteger(url.searchParams.get('limit'), 10), 100);
    let items = structuredClone(mockProducts).filter((product) => {
      const searchable = `${product.name} ${product.category} ${product.sku ?? ''} ${product.barcode ?? ''}`.toLowerCase();
      const matchesSearch = !search || searchable.includes(search);
      const matchesCategory = category === 'ALL' || product.category === category;
      const matchesStock =
        stock === 'ALL' ||
        (stock === 'IN_STOCK' && product.stock > 0) ||
        (stock === 'OUT_OF_STOCK' && product.stock <= 0) ||
        (stock === 'LOW_STOCK' && product.stock > 0 && product.stock <= (product.reorderThreshold ?? 0));
      return matchesSearch && matchesCategory && matchesStock;
    });
    if (sortBy === 'name' || sortBy === 'price' || sortBy === 'stock') {
      items = [...items].sort((left, right) => {
        const a = sortBy === 'name' ? left.name : left[sortBy as 'price' | 'stock'];
        const b = sortBy === 'name' ? right.name : right[sortBy as 'price' | 'stock'];
        const comparison = typeof a === 'string' && typeof b === 'string' ? a.localeCompare(b) : Number(a) - Number(b);
        return sortOrder === 'DESC' ? -comparison : comparison;
      });
    }
    const total = items.length;
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      message: 'Products fetched',
      data: { products: items.slice(start, start + limit), total },
      meta: buildMeta(total, page, limit),
      requestId: requestId(),
    });
  }),

  http.post(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), async ({ request }) => {
    let body: Partial<Product>;
    try {
      body = (await request.json()) as Partial<Product>;
    } catch {
      return HttpResponse.json({ success: false, message: 'Malformed JSON payload', data: null, errorCode: 'VALIDATION_ERROR', statusCode: StatusCodes.BAD_REQUEST, requestId: requestId() }, { status: StatusCodes.BAD_REQUEST });
    }
    const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
    const fingerprint = JSON.stringify({ op: 'POST', body });
    if (key) {
      const existing = idempotentProductMutations.get(key);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json({ success: false, message: 'Idempotency key conflict', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: requestId() }, { status: StatusCodes.CONFLICT });
        }
        return HttpResponse.json({ ...structuredClone(existing.body), requestId: requestId() }, { status: existing.status, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
      }
    }
    const product: Product = {
      id: `prod-${mockProductIdCounter++}`,
      name: String(body.name ?? 'New Product'),
      category: String(body.category ?? 'Others'),
      price: Number(body.price ?? 0),
      stock: Number(body.stock ?? 0),
      description: body.description,
      imageUrl: body.imageUrl,
      isActive: body.isActive ?? true,
      unit: body.unit,
      sku: body.sku,
      barcode: body.barcode,
      costPrice: body.costPrice,
      reorderThreshold: body.reorderThreshold,
    };
    mockProducts = [product, ...mockProducts];
    const responseBody = { success: true, message: 'Product created', data: structuredClone(product) };
    if (key) idempotentProductMutations.set(key, { fingerprint, status: StatusCodes.CREATED, body: structuredClone(responseBody) });
    return HttpResponse.json({ ...responseBody, requestId: requestId() }, { status: StatusCodes.CREATED });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE}/:id`), async ({ request, params }) => {
    const id = String(params.id);
    let body: Partial<Product>;
    try {
      body = (await request.json()) as Partial<Product>;
    } catch {
      return HttpResponse.json({ success: false, message: 'Malformed JSON payload', data: null, errorCode: 'VALIDATION_ERROR', statusCode: StatusCodes.BAD_REQUEST, requestId: requestId() }, { status: StatusCodes.BAD_REQUEST });
    }
    const key = request.headers.get('Idempotency-Key')?.trim() ?? '';
    const fingerprint = JSON.stringify({ op: 'PATCH', id, body });
    if (key) {
      const existing = idempotentProductMutations.get(key);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          return HttpResponse.json({ success: false, message: 'Idempotency key conflict', data: null, errorCode: 'IDEMPOTENCY_CONFLICT', statusCode: StatusCodes.CONFLICT, requestId: requestId() }, { status: StatusCodes.CONFLICT });
        }
        return HttpResponse.json({ ...structuredClone(existing.body), requestId: requestId() }, { status: existing.status, headers: { 'X-Cache': 'IDEMPOTENCY_HIT' } });
      }
    }
    const index = mockProducts.findIndex((product) => product.id === id);
    if (index < 0) return HttpResponse.json({ success: false, message: 'Product not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: requestId() }, { status: StatusCodes.NOT_FOUND });
    const current = mockProducts[index];
    if (!current) return HttpResponse.json({ success: false, message: 'Product not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: requestId() }, { status: StatusCodes.NOT_FOUND });
    const updated = { ...current, ...body, id: current.id };
    mockProducts[index] = updated;
    const responseBody = { success: true, message: 'Product updated', data: structuredClone(updated) };
    if (key) idempotentProductMutations.set(key, { fingerprint, status: StatusCodes.OK, body: structuredClone(responseBody) });
    return HttpResponse.json({ ...responseBody, requestId: requestId() });
  }),

  http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE}/:id`), ({ params }) => {
    const id = String(params.id);
    const before = mockProducts.length;
    mockProducts = mockProducts.filter((product) => product.id !== id);
    if (mockProducts.length === before) return HttpResponse.json({ success: false, message: 'Product not found', data: null, errorCode: 'NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: requestId() }, { status: StatusCodes.NOT_FOUND });
    return HttpResponse.json({ success: true, message: 'Product deleted', data: { id }, requestId: requestId() });
  }),

  http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.SUMMARY), () =>
    HttpResponse.json({ success: true, message: 'Store summary fetched', data: buildSummary(), requestId: requestId() }),
  ),
];
