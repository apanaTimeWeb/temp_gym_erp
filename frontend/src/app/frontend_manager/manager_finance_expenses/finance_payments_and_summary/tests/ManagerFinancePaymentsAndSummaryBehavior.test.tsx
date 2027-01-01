// RESPONSIBILITY: Verifies user-visible behavior for Finance Payments & Summary using a module-local MSW server and isolated harness.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { ManagerFinancePaymentsAndSummaryApi } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/api/manager_finance_payments_and_summary.api';
import ManagerFinancePaymentsAndSummaryMain from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryMain';
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/config/manager_finance_payments_and_summary.url_config';
import managerFinanceMessagesHi from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/locales/manager_finance_payments_and_summary_hi.json';
import { managerFinanceHandlers, resetManagerFinancePaymentsAndSummaryMockState } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/mocks/handlers/ManagerFinancePaymentsAndSummaryMockHandlers';
import { ManagerFinancePaymentsAndSummaryHarness } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/tests/harness/ManagerFinancePaymentsAndSummaryHarness';

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    requestId: '11111111-1111-4111-8111-111111111111',
    message: 'Authenticated',
    data: {
      authenticated: true,
      user: {
        id: 'mgr-test-1',
        name: 'Test Manager',
        email: 'manager@example.com',
        role: 'MANAGER',
        tenantId: 'tenant-test-1',
      },
    },
  }),
);

const financeServer = setupServer(sessionHandler, ...managerFinanceHandlers);

beforeAll(() => financeServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  financeServer.resetHandlers();
  resetManagerFinancePaymentsAndSummaryMockState();
  window.history.replaceState({}, '', '/frontend_manager/manager_finance_expenses/finance_payments_and_summary');
  vi.restoreAllMocks();
});
afterAll(() => financeServer.close());

describe('Manager Finance user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    expect(await screen.findByText('Branch Finance')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerFinancePaymentsAndSummaryApi.fetchPayments({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.payments?.length ?? 0).toBeGreaterThan(0);
  });

  it.each(['csv', 'pdf'] as const)('sends the documented %s export format through the API client and MSW handler', async (format) => {
    const response = await ManagerFinancePaymentsAndSummaryApi.exportPaymentsReport(format);
    expect(response.success).toBe(true);
    const exportUrl = response.data?.url;
    if (format === 'pdf') {
      expect(exportUrl).toMatch(/^data:application\/pdf;base64,/);
      expect(atob(exportUrl?.split(',')[1] ?? '').startsWith('%PDF-1.4')).toBe(true);
    } else {
      expect(exportUrl).toMatch(/^data:text\/csv;charset=utf-8,/);
      expect(decodeURIComponent(exportUrl?.split(',')[1] ?? '')).toMatch(/^date,member,amount/);
    }
  });

  it('renders the module empty state from an MSW empty response', async () => {
    financeServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), () =>
        HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { payments: [], total: 0 } }),
      ),
    );
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    expect(await screen.findByText('No payments found')).toBeInTheDocument();
  });

  it('renders a user-facing error state when the module API fails', async () => {
    financeServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), () =>
        HttpResponse.json(
          { success: false, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR', message: 'Simulated failure', data: null },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
    );
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    const errorText = await screen.findByText(/Simulated failure|Unable to complete|Failed to load/i);
    expect(errorText).toBeInTheDocument();
  });

  it('updates and clears the visible payment results from the search field and Clear Search button', async () => {
    const user = userEvent.setup();
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    const input = await screen.findByPlaceholderText('Search payments...');
    await user.type(input, 'Aarav');
    await waitFor(() => {
      expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
      expect(screen.queryByText('Priya Sharma')).not.toBeInTheDocument();
    }, { timeout: 4000 });

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => {
      expect((input as HTMLInputElement).value).toBe('');
      expect(screen.getByText('Priya Sharma')).toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('updates the mock finance summary after an idempotent payment creation', async () => {
    const before = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary();
    const payload = { amount: 100, method: 'UPI' as const, invoiceNumber: 'RBG05-IDEMPOTENT', memberId: 'rbg05-member', paidAt: '2026-10-01T10:00:00Z' };
    const first = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, 'rbg05-payment-same-intent');
    const retry = await ManagerFinancePaymentsAndSummaryApi.createPayment(payload, 'rbg05-payment-same-intent');
    const after = await ManagerFinancePaymentsAndSummaryApi.fetchFinanceSummary();
    expect(first.data?.id).toBe(retry.data?.id);
    expect(after.data?.totalPayments).toBe((before.data?.totalPayments ?? 0) + 1);
    expect(after.data?.totalRevenue).toBeGreaterThan(before.data?.totalRevenue ?? 0);
  });

  it('runs the declared mock unauthorized scenario through the payments handler', async () => {
    const response = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), {
      headers: { 'x-manager-mock-scenario': 'UNAUTHORIZED' },
    });
    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
  });

  it('submits a new payment from the modal with an Idempotency-Key header', async () => {
    const user = userEvent.setup();
    let capturedIdempotencyKey: string | null = null;
    financeServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), async ({ request }) => {
        capturedIdempotencyKey = request.headers.get('Idempotency-Key');
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Payment recorded',
          data: {
            id: 'pay-new-1',
            memberId: String(body.memberId ?? 'm1'),
            amount: 250000,
            method: 'UPI',
            status: 'PAID',
            invoiceNumber: 'INV-NEW-1',
            paidAt: '2026-05-01T10:00:00.000Z',
            gstAmount: 0,
            discountAmount: 0,
            taxableAmount: 250000,
          },
        });
      }),
    );

    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    await user.click(await screen.findByTestId('manager_finance-managerfinancecontent-button-record-payment'));
    await user.type(screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id'), 'mem-99');
    const amountInput = screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount');
    await user.clear(amountInput);
    await user.type(amountInput, '2500');
    await user.click(screen.getByTestId('manager_finance-managerfinancepaymentmodal-button-submit'));

    await waitFor(() => {
      expect(capturedIdempotencyKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(screen.queryByTestId('manager_finance-managerfinancepaymentmodal-dialog')).not.toBeInTheDocument();
    });
  });

  it('switches to Summary tab, renders live API defaulters with masked phones, and opens Collect Due prefill', async () => {
    const user = userEvent.setup();
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    const summaryTab = await screen.findByRole('tab', { name: 'Summary' });
    await user.click(summaryTab);

    expect(await screen.findByTestId('manager_finance-defaulters-list')).toBeInTheDocument();
    expect(await screen.findByText('Karan Malhotra')).toBeInTheDocument();
    expect(screen.getByText('98****3210')).toBeInTheDocument();
    expect(screen.queryByText('+91 9876543210')).not.toBeInTheDocument();

    const collectButtons = screen.getAllByRole('button', { name: /Collect Due Payment/i });
    await user.click(collectButtons[0]);

    const dialog = await screen.findByTestId('manager_finance-managerfinancepaymentmodal-dialog');
    expect(dialog).toBeInTheDocument();
    expect((screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id') as HTMLInputElement).value).toBe('mem-102');
    expect((screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount') as HTMLInputElement).value).toBe('5000');
  });

  it('surfaces real summary KPI errors, reuses UUIDv4 key on exact retry, and rotates key when edited', async () => {
    const user = userEvent.setup();
    const capturedKeys: Array<string | null> = [];
    let attempt = 0;

    financeServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.SUMMARY), () =>
        HttpResponse.json(
          {
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            errorCode: 'SUMMARY_DOWN',
            message: 'Summary analytics offline',
            data: null,
          },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        ),
      ),
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), async ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        attempt += 1;
        if (attempt <= 2) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.BAD_REQUEST,
              errorCode: 'VALIDATION_ERROR',
              message: 'Payment validation failed',
              data: null,
              validationErrors: [{ field: 'amount', message: 'Amount exceeds outstanding balance' }],
            },
            { status: StatusCodes.BAD_REQUEST },
          );
        }
        const body = await request.json() as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Payment recorded',
          data: {
            id: 'pay-retry-1',
            memberId: String(body.memberId ?? 'mem-77'),
            amount: 100000,
            method: 'UPI',
            status: 'PAID',
            invoiceNumber: 'INV-RETRY-1',
            paidAt: '2026-05-01T10:00:00.000Z',
            gstAmount: 0,
            discountAmount: 0,
            taxableAmount: 100000,
          },
        });
      }),
    );

    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    expect(await screen.findByTestId('manager_finance-summary-kpis-error')).toHaveTextContent('Summary analytics offline');

    await user.click(await screen.findByTestId('manager_finance-managerfinancecontent-button-record-payment'));
    await user.type(screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-member-id'), 'mem-77');
    const amountInput = screen.getByTestId('manager_finance-managerfinancepaymentmodal-input-amount');
    await user.clear(amountInput);
    await user.type(amountInput, '1200');

    const submitButton = screen.getByTestId('manager_finance-managerfinancepaymentmodal-button-submit');
    await user.click(submitButton);
    expect(await screen.findByText('Amount exceeds outstanding balance')).toBeInTheDocument();
    expect(await screen.findByTestId('manager_finance-payment-modal-root-error')).toHaveTextContent('Payment validation failed');

    // Exact retry must reuse the same UUIDv4 key.
    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));
    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);

    // Modifying the payload must rotate to a new UUIDv4 key.
    await user.clear(amountInput);
    await user.type(amountInput, '1000');
    await user.click(submitButton);
    await waitFor(() => expect(capturedKeys.length).toBe(3));
    expect(capturedKeys[2]).not.toBe(capturedKeys[0]);
  });

  it('blocks unsafe javascript: URLs returned by the PDF export endpoint', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    financeServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.EXPORT), () =>
        HttpResponse.json({
          success: true,
          requestId: crypto.randomUUID(),
          message: 'Export prepared',
          data: { url: 'javascript:alert(1)' },
        }),
      ),
    );
    render(<ManagerFinancePaymentsAndSummaryHarness><ManagerFinancePaymentsAndSummaryMain /></ManagerFinancePaymentsAndSummaryHarness>);
    await user.click(await screen.findByTestId('manager_finance-manager-finance-main-export-pdf'));
    await waitFor(() => expect(openSpy).not.toHaveBeenCalled());
  });

  it('renders localized Hindi headings and actions under the hi locale', async () => {
    render(
      <ManagerFinancePaymentsAndSummaryHarness locale="hi" messages={managerFinanceMessagesHi}>
        <ManagerFinancePaymentsAndSummaryMain />
      </ManagerFinancePaymentsAndSummaryHarness>,
    );
    expect(await screen.findByRole('heading', { name: 'शाखा वित्त' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'भुगतान दर्ज करें' })).toBeInTheDocument();
  });

  it('rejects malformed or non-integer amount POST payloads with 400 in module MSW', async () => {
    const res = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_API.PAYMENTS_BASE), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ memberId: 'mem-1', amount: 12.5, method: 'UPI' }),
    });
    expect(res.status).toBe(StatusCodes.BAD_REQUEST);
    expect((await res.json()).errorCode).toBe('VALIDATION_ERROR');
  });
});
