// RESPONSIBILITY: MSW handlers for Store Sales orders and summary only.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { ADMIN_SALES_STORE_SALES_API } from '@/app/frontend_admin/admin_sales/sales_store_sales/config/admin_sales_store_sales.url_config';
import { DATE_FILTERS } from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesConstants';
import { MOCK_ADMIN_STORE_ORDERS, MOCK_ADMIN_STORE_PRODUCTS } from '@/app/frontend_admin/admin_sales/sales_store_sales/mocks/fixtures/AdminSalesStoreSalesMockFixtures';
import {
  getAdminSalesStoreSalesPresetDateRange,
  isValidAdminSalesStoreSalesDateRange,
} from '@/app/frontend_admin/admin_sales/sales_store_sales/utils/AdminSalesStoreSalesDateRangeUtils';
import { normalizeAdminSalesStoreSalesMockPagination } from '@/app/frontend_admin/admin_sales/sales_store_sales/utils/AdminSalesStoreSalesMockPagination';

const fail = (message: string, code: number) =>
  HttpResponse.json(
    {
      success: false,
      requestId: globalThis.crypto.randomUUID(),
      message,
      errorCode: code === StatusCodes.BAD_REQUEST ? 'ADMIN_API_400' : 'ADMIN_API_500',
      statusCode: code,
      data: null,
    },
    { status: code },
  );

const dateWindow = (range: string, start: string, end: string) =>
  range === 'custom'
    ? { startDate: start, endDate: end }
    : getAdminSalesStoreSalesPresetDateRange(range as Parameters<typeof getAdminSalesStoreSalesPresetDateRange>[0]);

function filteredOrders(url: URL) {
  const branchId = url.searchParams.get('branchId') ?? 'all';
  const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
  const range = url.searchParams.get('range') ?? 'this_month';
  const startDate = url.searchParams.get('startDate') ?? '';
  const endDate = url.searchParams.get('endDate') ?? '';
  const window = dateWindow(range, startDate, endDate);
  return MOCK_ADMIN_STORE_ORDERS.filter(
    (order) =>
      (branchId === 'all' || order.branchId === branchId) &&
      (!search || [order.id, order.orderNumber, order.method, order.status, ...(order.items ?? []).map((item) => item.product.name)].some((value) => String(value ?? '').toLowerCase().includes(search))) &&
      (!window || (order.createdAt.slice(0, 10) >= window.startDate && order.createdAt.slice(0, 10) <= window.endDate)),
  );
}

function validate(url: URL) {
  const range = url.searchParams.get('range') ?? 'this_month';
  const startDate = url.searchParams.get('startDate') ?? '';
  const endDate = url.searchParams.get('endDate') ?? '';
  if (!(DATE_FILTERS as readonly string[]).includes(range)) {
    return { error: fail('Unsupported Store Sales range.', StatusCodes.BAD_REQUEST), range };
  }
  if (range === 'custom' && (!startDate || !endDate || !isValidAdminSalesStoreSalesDateRange(startDate, endDate))) {
    return { error: fail('A valid startDate and endDate are required for custom range.', StatusCodes.BAD_REQUEST), range };
  }
  return { error: null, range };
}

export const adminSalesMockHandlers = [
  http.get(`*${ADMIN_SALES_STORE_SALES_API.storeOrders}`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('scenario') === 'error' || url.searchParams.get('mockError') === 'true') {
      return fail('Simulated store-orders failure', StatusCodes.INTERNAL_SERVER_ERROR);
    }
    const checked = validate(url);
    if (checked.error) return checked.error;
    const rows = filteredOrders(url);
    const page = normalizeAdminSalesStoreSalesMockPagination(url.searchParams.get('page'), 1);
    const limit = normalizeAdminSalesStoreSalesMockPagination(url.searchParams.get('limit'), 10, 100);
    const offset = (page - 1) * limit;
    return HttpResponse.json(
      {
        success: true,
        requestId: globalThis.crypto.randomUUID(),
        message: 'Store orders fetched',
        data: { orders: rows.slice(offset, offset + limit), total: rows.length },
      },
      { status: StatusCodes.OK },
    );
  }),
  http.get(`*${ADMIN_SALES_STORE_SALES_API.storeSummary}`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('scenario') === 'error' || url.searchParams.get('mockError') === 'true') {
      return fail('Simulated store-summary failure', StatusCodes.INTERNAL_SERVER_ERROR);
    }
    const checked = validate(url);
    if (checked.error) return checked.error;
    const rows = filteredOrders(url);
    const totalRevenue = rows.reduce((sum, order) => sum + order.total, 0);
    return HttpResponse.json(
      {
        success: true,
        requestId: globalThis.crypto.randomUUID(),
        message: 'Store summary fetched',
        data: {
          summary: {
            totalProducts: MOCK_ADMIN_STORE_PRODUCTS.length,
            totalOrders: rows.length,
            totalRevenue,
            lowStockProducts: MOCK_ADMIN_STORE_PRODUCTS.filter((product) => product.stock <= 10),
          },
        },
      },
      { status: StatusCodes.OK },
    );
  }),
];
