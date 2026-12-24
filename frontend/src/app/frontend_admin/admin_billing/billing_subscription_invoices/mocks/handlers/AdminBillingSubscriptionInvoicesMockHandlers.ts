// RESPONSIBILITY: Strict 1:1 MSW handler for billing_subscription_invoices (FCR-100 — fetchInvoices only).
// DATA FLOW: AdminSubscriptionsApi.fetchInvoices → MSW handler → MOCK_INVOICES → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { MOCK_INVOICES } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/mocks/fixtures/AdminBillingSubscriptionInvoicesMockFixtures';
import { paginateAdminBillingSubscriptionInvoices } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesPaginateInvoices';
import { normalizeAdminSubscriptionInvoicesMockPage } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesMockPageBoundary';

const simulatedError = (request: Request) => new URL(request.url).searchParams.get('scenario') === 'error';
const errorResponse = (message: string, status = 500) => HttpResponse.json({ errorCode: 'ADMIN_API_ERROR', statusCode: status, requestId: globalThis.crypto.randomUUID(), success: false, message, data: null }, { status });

/** Stateless read-only invoices leaf reset hook (kept for harness compatibility). */
export function resetAdminSubscriptionsMockState(): void {
  // No mutable state in strict read-only invoices leaf.
}

export const adminSubscriptionsMockHandlers = [
  http.get('*/api/v1/admin/subscriptions/fetchInvoices', ({ request }) => {
    if (simulatedError(request)) return errorResponse('Invoices request failed');
    const url = new URL(request.url);
    const page = normalizeAdminSubscriptionInvoicesMockPage(url.searchParams.get('page'), 1);
    const limit = normalizeAdminSubscriptionInvoicesMockPage(url.searchParams.get('limit'), 10);
    const pagination = paginateAdminBillingSubscriptionInvoices(MOCK_INVOICES, page, limit);
    return HttpResponse.json({
      success: true,
      message: 'Invoice history loaded',
      data: pagination.items,
      meta: { total: pagination.total, page: pagination.page, limit: pagination.limit, totalPages: pagination.totalPages, hasNextPage: pagination.hasNextPage, hasPrevPage: pagination.hasPrevPage },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
];
