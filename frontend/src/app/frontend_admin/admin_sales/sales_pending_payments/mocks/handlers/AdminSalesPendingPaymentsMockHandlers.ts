// RESPONSIBILITY: MSW handler for the Sales pending-payments endpoint only.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { ADMIN_SALES_PENDING_PAYMENTS_API } from '@/app/frontend_admin/admin_sales/sales_pending_payments/config/admin_sales_pending_payments.url_config';
import { DATE_FILTERS } from '@/app/frontend_admin/admin_sales/sales_pending_payments/constants/AdminSalesPendingPaymentsConstants';
import { MOCK_ADMIN_PENDING_PAYMENTS } from '@/app/frontend_admin/admin_sales/sales_pending_payments/mocks/fixtures/AdminSalesPendingPaymentsMockFixtures';
import {
  getAdminSalesPendingPaymentsPresetDateRange,
  isValidAdminSalesPendingPaymentsDateRange,
} from '@/app/frontend_admin/admin_sales/sales_pending_payments/utils/AdminSalesPendingPaymentsDateRangeUtils';
import { normalizeAdminSalesPendingPaymentsMockPagination } from '@/app/frontend_admin/admin_sales/sales_pending_payments/utils/AdminSalesPendingPaymentsMockPagination';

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
    : getAdminSalesPendingPaymentsPresetDateRange(range as Parameters<typeof getAdminSalesPendingPaymentsPresetDateRange>[0]);

const BRANCH_ID_TO_NAME: Record<string, string> = {
  '11111111-1111-4111-8111-111111111101': 'Andheri East',
  '11111111-1111-4111-8111-111111111102': 'Bandra West',
  '11111111-1111-4111-8111-111111111103': 'Powai',
  '11111111-1111-4111-8111-111111111104': 'Thane',
};

export const adminSalesMockHandlers = [
  http.get(`*${ADMIN_SALES_PENDING_PAYMENTS_API.pendingPayments}`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('scenario') === 'error' || url.searchParams.get('mockError') === 'true') {
      return fail('Simulated pending-payments failure', StatusCodes.INTERNAL_SERVER_ERROR);
    }
    const range = url.searchParams.get('range') ?? 'this_month';
    const startDate = url.searchParams.get('startDate') ?? '';
    const endDate = url.searchParams.get('endDate') ?? '';
    if (!(DATE_FILTERS as readonly string[]).includes(range)) {
      return fail('Unsupported Sales range.', StatusCodes.BAD_REQUEST);
    }
    if (range === 'custom' && (!startDate || !endDate || !isValidAdminSalesPendingPaymentsDateRange(startDate, endDate))) {
      return fail('A valid startDate and endDate are required for custom range.', StatusCodes.BAD_REQUEST);
    }
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const branchId = url.searchParams.get('branchId') ?? 'all';
    const page = normalizeAdminSalesPendingPaymentsMockPagination(url.searchParams.get('page'), 1);
    const limit = normalizeAdminSalesPendingPaymentsMockPagination(url.searchParams.get('limit'), 10);
    const window = dateWindow(range, startDate, endDate);
    const filtered = MOCK_ADMIN_PENDING_PAYMENTS.filter(
      (item) =>
        (branchId === 'all' || item.branch === BRANCH_ID_TO_NAME[branchId]) &&
        (!search || [item.name, item.email, item.phone, item.plan].some((value) => String(value ?? '').toLowerCase().includes(search))) &&
        (!window || (item.createdAt.slice(0, 10) >= window.startDate && item.createdAt.slice(0, 10) <= window.endDate)),
    );
    const offset = (page - 1) * limit;
    return HttpResponse.json(
      {
        success: true,
        requestId: globalThis.crypto.randomUUID(),
        message: 'Pending payments fetched',
        data: { members: filtered.slice(offset, offset + limit), total: filtered.length },
      },
      { status: StatusCodes.OK },
    );
  }),
];
