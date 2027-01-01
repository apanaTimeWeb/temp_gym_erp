// RESPONSIBILITY: Owns MSW handlers strictly for the finance_payments module.
// DATA FLOW: finance_payments API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { FINANCE_ITEMS_PER_PAGE, FINANCE_RECORD_STATUSES } from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';
import { MOCK_ADMIN_FINANCE_SUMMARY, MOCK_ADMIN_PAYMENTS_EXPANDED } from '@/app/frontend_admin/admin_finance/finance_payments/mocks/fixtures/AdminFinancePaymentsMockFixtures';
import type { Payment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsTypes';

// Keep mock pagination consistent with the validated, positive-integer API contract.
const normalizeMockPagination = (value: string | null, fallback: number): number => {
  if (value === null) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return fallback;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 && n <= 100 ? n : fallback;
};

const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

const financePaymentsState: Payment[] = structuredClone(MOCK_ADMIN_PAYMENTS_EXPANDED);

export const adminFinanceMockHandlers = [
  http.get(`*${ADMIN_FINANCE_PAYMENTS_API.payments}`, ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const method = (url.searchParams.get('method') ?? '').toLowerCase().replaceAll('_', '');
    const status = (url.searchParams.get('status') ?? '').toLowerCase();
    const page = normalizeMockPagination(url.searchParams.get('page'), 1);
    const limit = normalizeMockPagination(url.searchParams.get('limit'), FINANCE_ITEMS_PER_PAGE);
    const normalizedMethod = method === 'banktransfer' ? 'netbanking' : method;
    const filtered = financePaymentsState.filter(
      (p) =>
        (!search || `${p.member?.name || ''} ${p.invoiceNo || ''}`.toLowerCase().includes(search)) &&
        (!normalizedMethod || normalizedMethod === 'all' || p.method.toLowerCase().replaceAll(' ', '') === normalizedMethod || (p.paymentMode || '').toLowerCase().replaceAll('_', '') === normalizedMethod) &&
        (!status || status === 'all' || (status === 'due' ? p.status === FINANCE_RECORD_STATUSES.PENDING : p.status.toLowerCase() === status)),
    );
    const start = (page - 1) * limit;
    const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: { payments: filtered.slice(start, start + limit), total: filtered.length },
      meta: { total: filtered.length, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
  http.get(`*${ADMIN_FINANCE_PAYMENTS_API.summary}`, () => ok(MOCK_ADMIN_FINANCE_SUMMARY)),
];
